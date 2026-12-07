export type MediaType = 'movie' | 'music' | 'book';

export type MoodType =
  | 'Focused'
  | 'Uplifted'
  | 'Melancholic'
  | 'Adventurous'
  | 'Cozy'
  | 'Curious';

export interface MediaCastMember {
  realName: string;
  characterName: string;
  bio: string;
}

export interface MediaKeyDetails {
  castOrFeaturing: string;
  notableFact: string;
  studioOrLabel: string;
  ageOrContentRating: string;
}

export interface MediaItem {
  id: string;
  title: string;
  wikiSlug?: string;
  mediaType: MediaType;
  language: string;
  year: number;
  releaseDate: string;
  avenueInfo: string;
  nextPart: string;
  creatorRole: 'Director' | 'Artist & Video' | 'Author';
  creatorName: string;
  creatorBio: string;
  genres: string[];
  moodTags: MoodType[];
  recommendationSource: string;
  criticScoreLabel: string;
  baseRating: number;
  baseRatingCount: number;
  spoilerFreeHook: string;
  keyDetails: MediaKeyDetails;
  castList: MediaCastMember[];
  featureTokens: string[];
  posterImage?: string;
  aspectRatio: '3:4' | '1:1' | '16:9';
  palette: {
    primary: string;
    secondary: string;
    accent: string;
  };
  durationOrLength: string;
  superheroTag?: string;
}

export interface SuperheroCurator {
  id: string;
  heroName: string;
  alterEgo: string;
  titleTagline: string;
  effectTheme: 'lightning' | 'reactor' | 'web' | 'batlight' | 'speed' | 'gamma' | 'quantum';
  bannerImage?: string;
  accentBlue: string;
  accentYellow: string;
  featuredMovieId: string;
  featuredSongId: string;
  quote: string;
}

export interface MediaStatsRecord {
  itemId: string;
  ratingSum: number;
  ratingCount: number;
  lastMoodTag: MoodType;
}

export interface MediaCommentRecord {
  id: string;
  userId: string;
  authorName: string;
  itemId: string;
  mediaType: MediaType;
  text: string;
  rating: number;
  createdAtMs: number;
}

export interface UserProfileRecord {
  uid: string;
  displayName: string;
  favoriteGenres: string[];
  savedItemIds: string[];
  watchedItemIds: string[];
  preferredMood: MoodType;
}

export interface RankedRecommendation {
  item: MediaItem;
  matchScore: number;
  cosineSimilarity: number;
  moodAffinity: number;
  genreBoost: number;
  matchedTerms: string[];
  communityRating: number;
  communityRatingCount: number;
}

export interface LiveEnrichment {
  status: 'live' | 'cached';
  bannerUrl: string | null;
  wikipediaUrl: string | null;
  wikipediaSummary: string | null;
  previewAudioUrl: string | null;
  appleMusicUrl: string | null;
  openLibraryUrl: string | null;
  pageCount: number | null;
  publisher: string | null;
  fetchedAt: string;
}
