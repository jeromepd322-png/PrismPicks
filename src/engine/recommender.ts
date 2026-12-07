import { MOOD_OPTIONS } from '../data/catalog';
import {
  MediaItem,
  MediaStatsRecord,
  MediaType,
  MoodType,
  RankedRecommendation,
} from '../types/media';

function buildDocumentTokens(item: MediaItem): string[] {
  return [
    ...item.featureTokens.map((t) => t.toLowerCase()),
    ...item.genres.map((g) => g.toLowerCase().replace(/[^a-z0-9]+/g, '_')),
    ...item.moodTags.map((m) => `mood_${m.toLowerCase()}`),
    item.mediaType,
  ];
}

function buildQueryTokens(
  mood: MoodType,
  favoriteGenres: string[],
  searchQuery: string
): string[] {
  const moodConfig = MOOD_OPTIONS.find((m) => m.id === mood);
  const tokens: string[] = [`mood_${mood.toLowerCase()}`];

  if (moodConfig) {
    tokens.push(...moodConfig.keywords.map((k) => k.toLowerCase()));
  }

  for (const genre of favoriteGenres) {
    tokens.push(genre.toLowerCase().replace(/[^a-z0-9]+/g, '_'));
  }

  if (searchQuery.trim()) {
    const words = searchQuery
      .toLowerCase()
      .split(/[^a-z0-9]+/)
      .filter((w) => w.length >= 2);
    tokens.push(...words);
  }

  return tokens;
}

function computeStatsRating(
  item: MediaItem,
  statsMap: Record<string, MediaStatsRecord>
) {
  const stats = statsMap[item.id];
  const liveSum = stats ? stats.ratingSum : 0;
  const liveCount = stats ? stats.ratingCount : 0;
  const combinedCount = item.baseRatingCount + liveCount;
  const combinedAverage =
    (item.baseRating * item.baseRatingCount + liveSum) / Math.max(1, combinedCount);
  return {
    communityRating: Number(combinedAverage.toFixed(2)),
    communityRatingCount: combinedCount,
  };
}

export function rankRecommendations(params: {
  catalog: MediaItem[];
  mood: MoodType;
  favoriteGenres: string[];
  mediaFilter: MediaType | 'all';
  genreFilter?: string;
  languageFilter?: string;
  searchQuery: string;
  statsMap: Record<string, MediaStatsRecord>;
  userRatingsMap: Record<string, number>;
}): RankedRecommendation[] {
  const {
    catalog,
    mood,
    favoriteGenres,
    mediaFilter,
    genreFilter = 'All',
    languageFilter = 'All Languages',
    searchQuery,
    statsMap,
    userRatingsMap,
  } = params;

  const docs = catalog.map((item) => ({
    item,
    tokens: [
      ...buildDocumentTokens(item),
      ...item.title.toLowerCase().split(/[^a-z0-9]+/).filter((w) => w.length >= 2),
      ...item.creatorName.toLowerCase().split(/[^a-z0-9]+/).filter((w) => w.length >= 2),
      item.language.toLowerCase(),
    ],
  }));

  const queryTokens = buildQueryTokens(mood, favoriteGenres, searchQuery);

  const docCount = docs.length;
  const df = new Map<string, number>();
  for (const doc of docs) {
    const unique = new Set(doc.tokens);
    unique.forEach((token) => {
      df.set(token, (df.get(token) ?? 0) + 1);
    });
  }

  const idf = (term: string): number => {
    const freq = df.get(term) ?? 0;
    return Math.log((1 + docCount) / (1 + freq)) + 1;
  };

  const toTfIdfVector = (tokens: string[]): Map<string, number> => {
    const tf = new Map<string, number>();
    for (const t of tokens) {
      tf.set(t, (tf.get(t) ?? 0) + 1);
    }
    const vec = new Map<string, number>();
    let normSq = 0;
    tf.forEach((count, term) => {
      const weight = (1 + Math.log(count)) * idf(term);
      vec.set(term, weight);
      normSq += weight * weight;
    });
    const norm = Math.sqrt(normSq) || 1;
    vec.forEach((val, term) => {
      vec.set(term, val / norm);
    });
    return vec;
  };

  const queryVec = toTfIdfVector(queryTokens);

  return docs
    .filter(({ item }) => mediaFilter === 'all' || item.mediaType === mediaFilter)
    .filter(({ item }) => genreFilter === 'All' || item.genres.includes(genreFilter))
    .filter(({ item }) => languageFilter === 'All Languages' || item.language === languageFilter)
    .filter(({ item }) => {
      if (!searchQuery.trim()) return true;
      const q = searchQuery.toLowerCase();
      return (
        item.title.toLowerCase().includes(q) ||
        item.creatorName.toLowerCase().includes(q) ||
        item.language.toLowerCase().includes(q) ||
        item.genres.some((g) => g.toLowerCase().includes(q)) ||
        item.recommendationSource.toLowerCase().includes(q) ||
        item.spoilerFreeHook.toLowerCase().includes(q) ||
        item.castList.some((c) => c.realName.toLowerCase().includes(q) || c.characterName.toLowerCase().includes(q)) ||
        (item.superheroTag && item.superheroTag.toLowerCase().includes(q))
      );
    })
    .map(({ item, tokens }) => {
      const itemVec = toTfIdfVector(tokens);
      let dot = 0;
      const matchedTerms: string[] = [];
      queryVec.forEach((qVal, term) => {
        const dVal = itemVec.get(term) ?? 0;
        if (dVal > 0) {
          dot += qVal * dVal;
          matchedTerms.push(term.replace(/^mood_/, '').replace(/_/g, ' '));
        }
      });

      const moodIndex = item.moodTags.indexOf(mood);
      const moodAffinity = moodIndex === 0 ? 1 : moodIndex > 0 ? 0.75 : 0.15;

      const genreMatches = item.genres.filter((g) => favoriteGenres.includes(g)).length;
      const genreBoost = favoriteGenres.length > 0 ? Math.min(1, genreMatches / 1.5) : 0.3;

      const { communityRating, communityRatingCount } = computeStatsRating(item, statsMap);
      const userRating = userRatingsMap[item.id];

      const ratingQuality = Math.min(1, Math.max(0, (communityRating - 3) / 2));
      const userFeedbackBoost = userRating ? (userRating >= 4 ? 0.08 : -0.05) : 0;

      const rawScore =
        dot * 0.45 +
        moodAffinity * 0.35 +
        genreBoost * 0.12 +
        ratingQuality * 0.08 +
        userFeedbackBoost;

      const matchScore = Math.min(99, Math.max(45, Math.round(rawScore * 100 + 28)));

      return {
        item,
        matchScore,
        cosineSimilarity: Number(dot.toFixed(3)),
        moodAffinity: Number(moodAffinity.toFixed(2)),
        genreBoost: Number(genreBoost.toFixed(2)),
        matchedTerms: Array.from(new Set(matchedTerms)).slice(0, 4),
        communityRating,
        communityRatingCount,
      };
    })
    .sort((a, b) => b.matchScore - a.matchScore || b.communityRating - a.communityRating);
}

/**
 * Given a user's favorite movie, uses TF-IDF cosine similarity over themes,
 * mood tags, creator keywords, and genres to recommend the next related movies
 * AND matching songs/albums.
 */
export function recommendFromFavoriteMovie(params: {
  favoriteMovieId: string;
  catalog: MediaItem[];
  statsMap: Record<string, MediaStatsRecord>;
}): {
  sourceMovie: MediaItem | null;
  relatedMovies: RankedRecommendation[];
  relatedSongs: RankedRecommendation[];
} {
  const { favoriteMovieId, catalog, statsMap } = params;
  const sourceMovie = catalog.find((m) => m.id === favoriteMovieId && m.mediaType === 'movie') ?? null;

  if (!sourceMovie) {
    return { sourceMovie: null, relatedMovies: [], relatedSongs: [] };
  }

  const docs = catalog.map((item) => ({
    item,
    tokens: [
      ...item.featureTokens.map((t) => t.toLowerCase()),
      ...item.genres.map((g) => g.toLowerCase().replace(/[^a-z0-9]+/g, '_')),
      ...item.moodTags.map((m) => `mood_${m.toLowerCase()}`),
      ...item.creatorName.toLowerCase().split(/[^a-z0-9]+/).filter((w) => w.length >= 3),
    ],
  }));

  const docCount = docs.length;
  const df = new Map<string, number>();
  for (const doc of docs) {
    new Set(doc.tokens).forEach((t) => df.set(t, (df.get(t) ?? 0) + 1));
  }
  const idf = (t: string) => Math.log((1 + docCount) / (1 + (df.get(t) ?? 0))) + 1;

  const toVec = (tokens: string[]) => {
    const tf = new Map<string, number>();
    tokens.forEach((t) => tf.set(t, (tf.get(t) ?? 0) + 1));
    const vec = new Map<string, number>();
    let normSq = 0;
    tf.forEach((c, term) => {
      const w = (1 + Math.log(c)) * idf(term);
      vec.set(term, w);
      normSq += w * w;
    });
    const norm = Math.sqrt(normSq) || 1;
    vec.forEach((v, k) => vec.set(k, v / norm));
    return vec;
  };

  const sourceDoc = docs.find((d) => d.item.id === sourceMovie.id)!;
  const sourceVec = toVec(sourceDoc.tokens);

  const scoreAgainstSource = (targetType: MediaType) =>
    docs
      .filter((d) => d.item.mediaType === targetType && d.item.id !== sourceMovie.id)
      .map(({ item, tokens }) => {
        const vec = toVec(tokens);
        let dot = 0;
        const matchedTerms: string[] = [];
        sourceVec.forEach((sVal, term) => {
          const tVal = vec.get(term) ?? 0;
          if (tVal > 0) {
            dot += sVal * tVal;
            matchedTerms.push(term.replace(/^mood_/, '').replace(/_/g, ' '));
          }
        });
        const sharedMoods = item.moodTags.filter((m) => sourceMovie.moodTags.includes(m)).length;
        const moodAffinity = Math.min(1, sharedMoods / Math.max(1, sourceMovie.moodTags.length));
        const { communityRating, communityRatingCount } = computeStatsRating(item, statsMap);
        const composite = dot * 0.7 + moodAffinity * 0.3;
        const matchScore = Math.min(99, Math.max(54, Math.round(composite * 100 + 38)));

        return {
          item,
          matchScore,
          cosineSimilarity: Number(dot.toFixed(3)),
          moodAffinity: Number(moodAffinity.toFixed(2)),
          genreBoost: 0,
          matchedTerms: Array.from(new Set(matchedTerms)).slice(0, 4),
          communityRating,
          communityRatingCount,
        };
      })
      .sort((a, b) => b.matchScore - a.matchScore || b.communityRating - a.communityRating)
      .slice(0, 3);

  return {
    sourceMovie,
    relatedMovies: scoreAgainstSource('movie'),
    relatedSongs: scoreAgainstSource('music'),
  };
}
