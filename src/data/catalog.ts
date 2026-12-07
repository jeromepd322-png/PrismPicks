import { MoodType, SuperheroCurator } from '../types/media';
import { MOVIE_CATALOG } from './catalogMovies';
import { MUSIC_AND_BOOK_CATALOG } from './catalogMusicBooks';

export const HERO_BANNER_IMAGE = '/src/assets/images/hero_white_blue_yellow_1796621798169.jpg';

export const ALL_LANGUAGES = [
  'All Languages',
  'English',
  'Hindi',
  'Indonesian',
  'Korean',
  'Japanese',
  'Spanish',
] as const;

export const MOOD_OPTIONS: {
  id: MoodType;
  label: string;
  description: string;
  color: string;
  softBg: string;
  keywords: string[];
}[] = [
  {
    id: 'Focused',
    label: 'Focused',
    description: 'Precision craft, ambient rhythms, and intellectual depth',
    color: '#1A73E8',
    softBg: '#E8F0FE',
    keywords: ['precision', 'minimal', 'systems', 'ambient', 'logic', 'contemplative', 'craft', 'deep'],
  },
  {
    id: 'Uplifted',
    label: 'Uplifted',
    description: 'Heroic energy, anthems, and luminous storytelling',
    color: '#D97706',
    softBg: '#FEF7E0',
    keywords: ['luminous', 'wonder', 'kinetic', 'euphoric', 'triumph', 'warmth', 'hope', 'bright', 'heroic'],
  },
  {
    id: 'Melancholic',
    label: 'Melancholic',
    description: 'Bittersweet memory, rain-lit cinema, and soulful resonance',
    color: '#174EA6',
    softBg: '#E8F0FE',
    keywords: ['memory', 'bittersweet', 'longing', 'rain', 'intimate', 'soul', 'nostalgia', 'poetic'],
  },
  {
    id: 'Adventurous',
    label: 'Adventurous',
    description: 'Superhero stakes, cosmic horizons, and bold discoveries',
    color: '#1A73E8',
    softBg: '#E8F0FE',
    keywords: ['cosmos', 'expedition', 'survival', 'horizon', 'discovery', 'epic', 'odyssey', 'heroic', 'action'],
  },
  {
    id: 'Cozy',
    label: 'Cozy',
    description: 'Gentle warmth, comforting worlds, and acoustic textures',
    color: '#B45309',
    softBg: '#FEF7E0',
    keywords: ['gentle', 'warm', 'analog', 'wonder', 'sanctuary', 'calm', 'lofi', 'nostalgia', 'comedy'],
  },
  {
    id: 'Curious',
    label: 'Curious',
    description: 'Mind-bending mysteries, science, and philosophical puzzles',
    color: '#1A73E8',
    softBg: '#E8F0FE',
    keywords: ['mystery', 'linguistics', 'time', 'cognition', 'labyrinth', 'philosophy', 'science', 'puzzle', 'detective'],
  },
];

export const ALL_GENRES: Record<'movie' | 'music' | 'book', string[]> = {
  movie: [
    'Superhero',
    'Action',
    'Sci-Fi',
    'Drama',
    'Comedy',
    'Thriller',
    'Horror',
    'Animation',
    'Mystery',
    'Romance',
    'Documentary',
    'Biography',
  ],
  music: [
    'Classic Rock',
    'Synthwave',
    'Hip-Hop',
    'Pop',
    'Jazz',
    'Lo-Fi',
    'Indie',
    'Film Score',
    'Ambient',
  ],
  book: ['Speculative', 'Philosophy', 'Science'],
};

export const SUPERHERO_CURATORS: SuperheroCurator[] = [
  {
    id: 'hero-thor',
    heroName: 'Thor',
    alterEgo: 'God of Thunder',
    titleTagline: 'Mythic Battles & Thunderous Rock',
    effectTheme: 'lightning',
    bannerImage: '/src/assets/images/hero_thor_storm_1796621798275.jpg',
    accentBlue: '#1A73E8',
    accentYellow: '#FBBC04',
    featuredMovieId: 'mov-thor-ragnarok',
    featuredSongId: 'mus-immigrant-song',
    quote: 'Bring the thunder, colorful cosmic humor, and unstoppable classic rock riffs.',
  },
  {
    id: 'hero-ironman',
    heroName: 'Iron Man',
    alterEgo: 'Tony Stark',
    titleTagline: 'Genius Tech & Heavy Metal Riffs',
    effectTheme: 'reactor',
    bannerImage: '/src/assets/images/hero_iron_reactor_1796621799062.jpg',
    accentBlue: '#0B57D0',
    accentYellow: '#F9AB00',
    featuredMovieId: 'mov-iron-man',
    featuredSongId: 'mus-back-in-black',
    quote: 'Sharp wit, arc-reactor engineering, and stadium rock built for midnight workshop sprints.',
  },
  {
    id: 'hero-spiderman',
    heroName: 'Spider-Man',
    alterEgo: 'Peter Parker & Miles',
    titleTagline: 'Multiverse Heart & Hip-Hop Beats',
    effectTheme: 'web',
    bannerImage: '/src/assets/images/hero_spider_skyline_1796621799894.jpg',
    accentBlue: '#1A73E8',
    accentYellow: '#FBBC04',
    featuredMovieId: 'mov-spiderverse',
    featuredSongId: 'mus-sunflower',
    quote: 'Anyone can wear the mask—pair bold kinetic animation with effortless skyline hip-hop.',
  },
  {
    id: 'hero-batman',
    heroName: 'Batman',
    alterEgo: 'Bruce Wayne',
    titleTagline: 'Noir Detective & Orchestral Tension',
    effectTheme: 'batlight',
    bannerImage: '/src/assets/images/hero_batman_gotham_1796621798705.jpg',
    accentBlue: '#174EA6',
    accentYellow: '#FBBC04',
    featuredMovieId: 'mov-dark-knight',
    featuredSongId: 'mus-time-zimmer',
    quote: 'Rain-soaked mysteries, moral intensity, and ticking orchestral scores that grip every scene.',
  },
  {
    id: 'hero-flash',
    heroName: 'The Flash',
    alterEgo: 'Barry Allen',
    titleTagline: 'Speed Force & High-Tempo Synthwave',
    effectTheme: 'speed',
    bannerImage: '/src/assets/images/hero_flash_speed_1796621800851.jpg',
    accentBlue: '#1A73E8',
    accentYellow: '#F9AB00',
    featuredMovieId: 'mov-the-flash',
    featuredSongId: 'mus-blinding-lights',
    quote: 'Time-bending velocity, bright electric synth hooks, and kinetic adrenaline at 800 BPM.',
  },
  {
    id: 'hero-hulk',
    heroName: 'Hulk',
    alterEgo: 'Dr. Bruce Banner',
    titleTagline: 'Gamma Power & Unstoppable Anthems',
    effectTheme: 'gamma',
    accentBlue: '#1A73E8',
    accentYellow: '#FBBC04',
    featuredMovieId: 'mov-avengers',
    featuredSongId: 'mus-humble',
    quote: 'Raw ensemble spectacle paired with seismic basslines and scientific grit.',
  },
  {
    id: 'hero-antman',
    heroName: 'Ant-Man',
    alterEgo: 'Scott Lang',
    titleTagline: 'Quantum Heists & Clever Grooves',
    effectTheme: 'quantum',
    accentBlue: '#0B57D0',
    accentYellow: '#F9AB00',
    featuredMovieId: 'mov-ant-man',
    featuredSongId: 'mus-ram',
    quote: 'Fast-talking heist comedy, miniature marvels, and crisp analog electronic funk.',
  },
];

export const MEDIA_CATALOG = [...MOVIE_CATALOG, ...MUSIC_AND_BOOK_CATALOG];
