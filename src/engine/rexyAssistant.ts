import { MEDIA_CATALOG, SUPERHERO_CURATORS } from '../data/catalog';
import { recommendFromFavoriteMovie } from './recommender';
import { MediaItem, MediaStatsRecord } from '../types/media';

export interface RexyReply {
  text: string;
  matchedItemId?: string;
}

const STOP_WORDS = new Set([
  'the',
  'a',
  'an',
  'is',
  'are',
  'was',
  'were',
  'what',
  'when',
  'where',
  'who',
  'which',
  'how',
  'tell',
  'me',
  'about',
  'movie',
  'film',
  'song',
  'music',
  'track',
  'album',
  'book',
  'of',
  'in',
  'on',
  'for',
  'to',
  'and',
  'or',
  'any',
  'can',
  'you',
  'show',
  'give',
  'recommend',
  'next',
  'part',
  'sequel',
  'date',
  'release',
  'released',
  'avenue',
  'platform',
  'watch',
  'stream',
  'streaming',
  'related',
  'similar',
  'like',
  'cast',
  'actors',
  'actor',
  'actress',
  'please',
  'rexy',
  'hi',
  'hello',
  'hey',
]);

function normalize(s: string): string {
  return s
    .toLowerCase()
    .replace(/[^a-z0-9\s]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

function findBestCatalogMatch(query: string): MediaItem | null {
  const normQuery = normalize(query);
  if (!normQuery) return null;

  // 1. Direct substring match on full title (longest title wins)
  const sortedByTitleLen = [...MEDIA_CATALOG].sort(
    (a, b) => b.title.length - a.title.length
  );
  for (const item of sortedByTitleLen) {
    const cleanTitle = normalize(item.title.split('—')[0].split('(')[0]);
    if (cleanTitle.length >= 3 && normQuery.includes(cleanTitle)) {
      return item;
    }
  }

  // 2. Token overlap across title, creator, cast, superhero tag, and tokens
  const queryWords = normQuery
    .split(' ')
    .filter((w) => w.length >= 2 && !STOP_WORDS.has(w));
  if (queryWords.length === 0) return null;

  let bestItem: MediaItem | null = null;
  let bestScore = 0;

  for (const item of MEDIA_CATALOG) {
    const titleWords = normalize(item.title).split(' ');
    const creatorWords = normalize(item.creatorName).split(' ');
    const castWords = item.castList.flatMap((c) =>
      `${normalize(c.realName)} ${normalize(c.characterName)}`.split(' ')
    );
    const heroWords = item.superheroTag ? normalize(item.superheroTag).split(' ') : [];

    let score = 0;
    for (const w of queryWords) {
      if (titleWords.includes(w)) score += 5;
      else if (titleWords.some((tw) => tw.startsWith(w) || (w.length >= 4 && tw.includes(w)))) score += 3;

      if (creatorWords.includes(w)) score += 3;
      if (castWords.includes(w)) score += 2.5;
      if (heroWords.includes(w)) score += 3;
    }

    if (score > bestScore) {
      bestScore = score;
      bestItem = item;
    }
  }

  return bestScore >= 3 ? bestItem : null;
}

export function generateRexyResponse(
  rawQuery: string,
  statsMap: Record<string, MediaStatsRecord>
): RexyReply {
  const q = normalize(rawQuery);
  if (!q) {
    return {
      text: 'Roar! Ask me about any movie or song release date, where to watch (avenue), sequel/next part, related movies & songs, actors, or app features!',
    };
  }

  // Greetings
  if (/^(hi|hello|hey|yo|roar|hola|namaste|halo)(\s+rexy)?$/.test(q)) {
    return {
      text: `Rawr! I'm Rexy, your offline T-Rex cinema & music guide (no API key required!). Ask me things like:\n• "When was RRR released and what is its next part?"\n• "Where can I watch Impetigore (avenue)?"\n• "Related movies and songs for Interstellar"\n• "Who acts in 3 Idiots?"\n• "Show me Hindi or Indonesian Netflix movies"`,
    };
  }

  // App feature help
  if (
    q.includes('feature') ||
    q.includes('how does this app') ||
    q.includes('what can you do') ||
    q.includes('quiz') ||
    q.includes('pie chart') ||
    q.includes('watched') ||
    q.includes('sign in') ||
    q.includes('offline')
  ) {
    if (q.includes('pie chart') || q.includes('watched')) {
      return {
        text: 'The Watched tab sits right next to Saved in the top bar! Every movie or song you mark as Watched updates your personal multi-color Genre Pie Chart (with a unique color per genre) and lets you adjust your 1-5 star rating anytime.',
      };
    }
    if (q.includes('quiz')) {
      return {
        text: 'Open the Genre Quiz tab to answer 4 quick questions about pacing, soundtracks, worlds, and Superhero Curators. Rexy & PrismPicks automatically shortlist 3 matching movies and 3 songs for your Saved library!',
      };
    }
    if (q.includes('sign in') || q.includes('google') || q.includes('save')) {
      return {
        text: 'Click "Sign in with Google" at the top-right to save your favorite genres, mood, Watched list, Saved shortlist, star ratings, and comments across devices via Firebase.',
      };
    }
    if (q.includes('offline')) {
      return {
        text: 'PrismPicks works 100% offline as a PWA! All movie/song metadata, actor bios, TF-IDF recommendations, your Watched/Saved lists, and Rexy (me!) run locally in your browser without needing an API key.',
      };
    }
    return {
      text: 'PrismPicks features:\n1. Global Netflix-style catalog (English, Hindi, Indonesian, Korean, Japanese, Spanish)\n2. Superhero Curators (Thor, Iron Man, Spider-Man, Batman, The Flash, Hulk, Ant-Man)\n3. Pick Favorite Movie -> Next Related Movie & Song chain\n4. 4-Step Genre Quiz\n5. Watched Tracker with Multi-Color Genre Pie Chart\n6. Live Ratings, Comments & Offline Rexy Chat!',
    };
  }

  // Language / Netflix / Genre discovery queries when no single title is named
  const matchedItem = findBestCatalogMatch(rawQuery);
  const asksRelease = q.includes('release') || q.includes('date') || q.includes('when') || q.includes('year');
  const asksAvenue =
    q.includes('avenue') ||
    q.includes('where') ||
    q.includes('watch') ||
    q.includes('stream') ||
    q.includes('netflix') ||
    q.includes('platform') ||
    q.includes('venue') ||
    q.includes('studio');
  const asksNextPart =
    q.includes('next part') ||
    q.includes('sequel') ||
    q.includes('part 2') ||
    q.includes('part ii') ||
    q.includes('followup') ||
    q.includes('follow up');
  const asksRelated =
    q.includes('related') ||
    q.includes('similar') ||
    q.includes('like ') ||
    q.includes('recommend') ||
    q.includes('song') ||
    q.includes('next movie');
  const asksCast =
    q.includes('cast') ||
    q.includes('actor') ||
    q.includes('actress') ||
    q.includes('starring') ||
    q.includes('who is in') ||
    q.includes('who plays');

  // Superhero curator check
  const matchedHero = SUPERHERO_CURATORS.find(
    (h) => q.includes(normalize(h.heroName)) || q.includes(normalize(h.alterEgo))
  );
  if (matchedHero && !matchedItem) {
    const heroMovie = MEDIA_CATALOG.find((m) => m.id === matchedHero.featuredMovieId);
    const heroSong = MEDIA_CATALOG.find((m) => m.id === matchedHero.featuredSongId);
    return {
      text: `${matchedHero.heroName} (${matchedHero.alterEgo}) — ${matchedHero.titleTagline}:\n"${matchedHero.quote}"\n• Featured Movie: ${heroMovie?.title ?? ''} (${heroMovie?.releaseDate ?? ''})\n• Featured Song: ${heroSong?.title ?? ''}\n• Avenue: ${heroMovie?.avenueInfo ?? ''}`,
      matchedItemId: heroMovie?.id,
    };
  }

  // Language/genre browse if query asks for "hindi", "indonesian", "horror", "romantic", "netflix", etc. without a specific title
  const languages = ['english', 'hindi', 'indonesian', 'korean', 'japanese', 'spanish'];
  const requestedLang = languages.find((lang) => q.includes(lang));
  const genresList = [
    'superhero',
    'action',
    'sci-fi',
    'sci fi',
    'horror',
    'romance',
    'romantic',
    'comedy',
    'thriller',
    'drama',
    'animation',
    'mystery',
    'documentary',
    'classic rock',
    'synthwave',
    'hip-hop',
    'hip hop',
    'jazz',
    'lo-fi',
    'film score',
  ];
  const requestedGenre = genresList.find((g) => q.includes(g));

  if (!matchedItem && (requestedLang || requestedGenre || q.includes('netflix'))) {
    const matches = MEDIA_CATALOG.filter((item) => {
      const langOk = !requestedLang || item.language.toLowerCase() === requestedLang;
      const genreOk =
        !requestedGenre ||
        item.genres.some((g) => {
          const gl = g.toLowerCase();
          if (requestedGenre === 'romantic') return gl === 'romance';
          if (requestedGenre === 'sci fi') return gl === 'sci-fi';
          if (requestedGenre === 'hip hop') return gl === 'hip-hop';
          return gl === requestedGenre;
        });
      const netflixOk =
        !q.includes('netflix') || item.avenueInfo.toLowerCase().includes('netflix');
      return langOk && genreOk && netflixOk;
    }).slice(0, 5);

    if (matches.length > 0) {
      const lines = matches.map(
        (m) => `• ${m.title} (${m.language}, ${m.year}) — ${m.avenueInfo}`
      );
      return {
        text: `Rexy found ${matches.length} top matches for your filter:\n${lines.join('\n')}\nAsk me about any title above for its release date, cast, next part, or related songs!`,
        matchedItemId: matches[0].id,
      };
    }
  }

  if (matchedItem) {
    const lines: string[] = [];
    lines.push(`${matchedItem.title} (${matchedItem.language} ${matchedItem.mediaType.toUpperCase()})`);

    const specificAsked = asksRelease || asksAvenue || asksNextPart || asksRelated || asksCast;

    if (!specificAsked || asksRelease) {
      lines.push(`• Release Date: ${matchedItem.releaseDate}`);
    }
    if (!specificAsked || asksAvenue) {
      lines.push(`• Avenue / Streaming: ${matchedItem.avenueInfo}`);
    }
    if (!specificAsked || asksNextPart) {
      lines.push(`• Next Part / Sequel: ${matchedItem.nextPart}`);
    }
    if (asksCast && matchedItem.castList.length > 0) {
      const castSummary = matchedItem.castList
        .map((c) => `  - ${c.realName} (${c.characterName})`)
        .join('\n');
      lines.push(`• Cast & Performers:\n${castSummary}`);
    } else if (!specificAsked) {
      lines.push(`• ${matchedItem.creatorRole}: ${matchedItem.creatorName}`);
      lines.push(`• Cast: ${matchedItem.keyDetails.castOrFeaturing}`);
    }

    if (!specificAsked || asksRelated) {
      if (matchedItem.mediaType === 'movie') {
        const chain = recommendFromFavoriteMovie({
          favoriteMovieId: matchedItem.id,
          catalog: MEDIA_CATALOG,
          statsMap,
        });
        const nextMov = chain.relatedMovies[0]?.item;
        const nextSong = chain.relatedSongs[0]?.item;
        if (nextMov || nextSong) {
          lines.push(
            `• Related Recommendations: Watch "${nextMov?.title ?? 'The Dark Knight'}" next & listen to "${nextSong?.title ?? 'Time'}"!`
          );
        }
      } else {
        const similar = MEDIA_CATALOG.filter(
          (m) =>
            m.id !== matchedItem.id &&
            m.genres.some((g) => matchedItem.genres.includes(g))
        ).slice(0, 2);
        if (similar.length > 0) {
          lines.push(
            `• Related Picks: ${similar.map((s) => `${s.title} (${s.mediaType})`).join(' & ')}`
          );
        }
      }
    }

    return {
      text: lines.join('\n'),
      matchedItemId: matchedItem.id,
    };
  }

  // Fallback
  return {
    text: `Hmm, my tiny T-Rex arms couldn't spot that exact title! Try asking about movies or songs like "RRR", "3 Idiots", "Impetigore", "The Raid", "Parasite", "The Dark Knight", "Iron Man", "Before Sunrise", "Naatu Naatu", or ask about "Hindi movies", "Indonesian horror", or "Watched Pie Chart".`,
  };
}
