import React, { useEffect, useMemo, useState } from 'react';
import {
  BookOpen,
  Code2,
  Compass,
  Disc3,
  Film,
  Globe,
  Layers,
  LogOut,
  Menu,
  Search,
  Sparkles,
  X,
} from 'lucide-react';
import { onAuthStateChanged, User } from 'firebase/auth';
import {
  auth,
  ensureUserProfile,
  signInWithGoogle,
  signOutUser,
  submitAtomicRating,
  subscribeToMediaStats,
  subscribeToUserRatings,
  updateUserPreferences,
} from './firebase';
import {
  ALL_GENRES,
  ALL_LANGUAGES,
  HERO_BANNER_IMAGE,
  MEDIA_CATALOG,
  MOOD_OPTIONS,
} from './data/catalog';
import { rankRecommendations } from './engine/recommender';
import {
  MediaItem,
  MediaStatsRecord,
  MediaType,
  MoodType,
  RankedRecommendation,
} from './types/media';
import { MediaCard } from './components/MediaCard';
import { MediaDetailModal } from './components/MediaDetailModal';
import { DashboardView } from './components/DashboardView';
import { PipelineView } from './components/PipelineView';
import { SuperheroCurators } from './components/SuperheroCurators';
import { FavoriteMovieChain } from './components/FavoriteMovieChain';
import { GenreQuizView } from './components/GenreQuizView';
import { WatchedView } from './components/WatchedView';
import { RexyChatbot } from './components/RexyChatbot';
import { PWAInstallButton } from './components/PWAInstallButton';
import { OfflineIndicator } from './components/OfflineIndicator';

type NavTab = 'discover' | 'quiz' | 'saved' | 'watched' | 'dashboard' | 'pipeline';

const LOCAL_PREFS_KEY = 'prismpicks_local_prefs_v2';
const LOCAL_RATINGS_KEY = 'prismpicks_local_ratings_v2';

interface LocalPrefs {
  mood: MoodType;
  favoriteGenres: string[];
  savedItemIds: string[];
  watchedItemIds: string[];
}

function loadLocalPrefs(): LocalPrefs {
  try {
    const raw = localStorage.getItem(LOCAL_PREFS_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as Partial<LocalPrefs>;
      return {
        mood: parsed.mood ?? 'Adventurous',
        favoriteGenres: Array.isArray(parsed.favoriteGenres)
          ? parsed.favoriteGenres
          : ['Superhero', 'Sci-Fi', 'Classic Rock', 'Synthwave'],
        savedItemIds: Array.isArray(parsed.savedItemIds) ? parsed.savedItemIds : [],
        watchedItemIds: Array.isArray(parsed.watchedItemIds)
          ? parsed.watchedItemIds
          : ['mov-iron-man', 'mov-3-idiots', 'mov-dark-knight'],
      };
    }
  } catch {
    // Ignore storage parse error
  }
  return {
    mood: 'Adventurous',
    favoriteGenres: ['Superhero', 'Sci-Fi', 'Classic Rock', 'Synthwave'],
    savedItemIds: ['mov-dark-knight', 'mov-iron-man', 'mus-back-in-black'],
    watchedItemIds: ['mov-iron-man', 'mov-3-idiots', 'mov-dark-knight'],
  };
}

function loadLocalRatings(): Record<string, number> {
  try {
    const raw = localStorage.getItem(LOCAL_RATINGS_KEY);
    if (raw) return JSON.parse(raw) as Record<string, number>;
  } catch {
    // Ignore storage parse error
  }
  return {};
}

export default function App() {
  const initialPrefs = useMemo(() => loadLocalPrefs(), []);
  const [activeTab, setActiveTab] = useState<NavTab>('discover');
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const [activeMood, setActiveMood] = useState<MoodType>(initialPrefs.mood);
  const [favoriteGenres, setFavoriteGenres] = useState<string[]>(initialPrefs.favoriteGenres);
  const [savedItemIds, setSavedItemIds] = useState<string[]>(initialPrefs.savedItemIds);
  const [watchedItemIds, setWatchedItemIds] = useState<string[]>(initialPrefs.watchedItemIds);

  const [mediaFilter, setMediaFilter] = useState<MediaType | 'all'>('all');
  const [genreFilter, setGenreFilter] = useState<string>('All');
  const [languageFilter, setLanguageFilter] = useState<string>('All Languages');
  const [searchQuery, setSearchQuery] = useState('');
  const [favoriteMovieId, setFavoriteMovieId] = useState<string>('mov-iron-man');
  const [selectedRec, setSelectedRec] = useState<RankedRecommendation | null>(null);

  const [user, setUser] = useState<User | null>(null);
  const [authReady, setAuthReady] = useState(false);
  const [authLoading, setAuthLoading] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);

  const [statsMap, setStatsMap] = useState<Record<string, MediaStatsRecord>>({});
  const [userRatingsMap, setUserRatingsMap] = useState<Record<string, number>>(() =>
    loadLocalRatings()
  );

  useEffect(() => {
    try {
      localStorage.setItem(
        LOCAL_PREFS_KEY,
        JSON.stringify({ mood: activeMood, favoriteGenres, savedItemIds, watchedItemIds })
      );
    } catch {
      // Ignore quota errors
    }
  }, [activeMood, favoriteGenres, savedItemIds, watchedItemIds]);

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, async (nextUser) => {
      setUser(nextUser);
      setAuthReady(true);

      if (nextUser) {
        try {
          const profile = await ensureUserProfile(nextUser, {
            favoriteGenres,
            savedItemIds,
            watchedItemIds,
            preferredMood: activeMood,
          });
          setFavoriteGenres(profile.favoriteGenres);
          setSavedItemIds(profile.savedItemIds);
          setWatchedItemIds(profile.watchedItemIds);
          setActiveMood(profile.preferredMood);
        } catch (err) {
          console.error(err);
        }
      }
    });
    return unsubscribe;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const uid = user?.uid ?? null;
  useEffect(() => {
    if (!authReady || !uid) return;

    const unsubStats = subscribeToMediaStats(
      (nextStats) => setStatsMap(nextStats),
      (err) => setNotice(err.message)
    );

    const unsubRatings = subscribeToUserRatings(
      uid,
      (nextRatings) => setUserRatingsMap(nextRatings),
      (err) => setNotice(err.message)
    );

    return () => {
      unsubStats();
      unsubRatings();
    };
  }, [authReady, uid]);

  const showToast = (msg: string) => {
    setNotice(msg);
    window.setTimeout(() => {
      setNotice((prev) => (prev === msg ? null : prev));
    }, 4500);
  };

  const handleSignIn = async () => {
    setAuthLoading(true);
    try {
      await signInWithGoogle();
      showToast('Signed in with Google. Preferences, watched history, ratings & comments sync live.');
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Google sign-in was cancelled.';
      showToast(message);
    } finally {
      setAuthLoading(false);
    }
  };

  const handleSignOut = async () => {
    await signOutUser();
    setStatsMap({});
    setUserRatingsMap(loadLocalRatings());
    showToast('Signed out. Offline catalog remains available.');
  };

  const handleSelectMood = (mood: MoodType) => {
    setActiveMood(mood);
    if (uid) {
      updateUserPreferences(uid, { preferredMood: mood }).catch(console.error);
    }
  };

  const handleToggleGenre = (genre: string) => {
    const exists = favoriteGenres.includes(genre);
    if (!exists && favoriteGenres.length >= 15) {
      showToast('You can save up to 15 favorite categories.');
      return;
    }
    const next = exists
      ? favoriteGenres.filter((g) => g !== genre)
      : [...favoriteGenres, genre];
    setFavoriteGenres(next);
    if (uid) {
      updateUserPreferences(uid, { favoriteGenres: next }).catch(console.error);
    }
  };

  const handleToggleSave = (itemId: string) => {
    const exists = savedItemIds.includes(itemId);
    if (!exists && savedItemIds.length >= 50) {
      showToast('Saved library limit (50 items) reached.');
      return;
    }
    const next = exists
      ? savedItemIds.filter((id) => id !== itemId)
      : [...savedItemIds, itemId];
    setSavedItemIds(next);
    if (uid) {
      updateUserPreferences(uid, { savedItemIds: next }).catch(console.error);
    }
  };

  const handleToggleWatched = (itemId: string) => {
    const exists = watchedItemIds.includes(itemId);
    if (!exists && watchedItemIds.length >= 100) {
      showToast('Watched history limit (100 items) reached.');
      return;
    }
    const next = exists
      ? watchedItemIds.filter((id) => id !== itemId)
      : [...watchedItemIds, itemId];
    setWatchedItemIds(next);
    if (!exists) {
      showToast('Added to Watched & updated your Genre Pie Chart.');
    }
    if (uid) {
      updateUserPreferences(uid, { watchedItemIds: next }).catch(console.error);
    }
  };

  const handleApplyQuizResults = (
    genres: string[],
    mood: MoodType,
    shortlistIds: string[]
  ) => {
    const mergedGenres = Array.from(new Set([...genres, ...favoriteGenres])).slice(0, 15);
    const mergedSaved = Array.from(new Set([...shortlistIds, ...savedItemIds])).slice(0, 50);
    setFavoriteGenres(mergedGenres);
    setActiveMood(mood);
    setSavedItemIds(mergedSaved);
    if (uid) {
      updateUserPreferences(uid, {
        favoriteGenres: mergedGenres,
        preferredMood: mood,
        savedItemIds: mergedSaved,
      }).catch(console.error);
    }
    showToast(`Quiz saved! Active mood set to ${mood} with ${shortlistIds.length} shortlisted picks.`);
  };

  const handleRate = async (itemId: string, score: number) => {
    const item = MEDIA_CATALOG.find((m) => m.id === itemId);
    if (!item) return;

    const prevScore = userRatingsMap[itemId];
    const nextRatings = { ...userRatingsMap, [itemId]: score };
    setUserRatingsMap(nextRatings);
    try {
      localStorage.setItem(LOCAL_RATINGS_KEY, JSON.stringify(nextRatings));
    } catch {
      // Ignore quota errors
    }

    if (!uid) {
      showToast('Rating saved locally. Sign in with Google to publish live updates.');
      return;
    }

    setStatsMap((prev) => {
      const existing = prev[itemId];
      const ratingCount = existing
        ? prevScore !== undefined
          ? existing.ratingCount
          : existing.ratingCount + 1
        : 1;
      const ratingSum = existing
        ? prevScore !== undefined
          ? existing.ratingSum - prevScore + score
          : existing.ratingSum + score
        : score;
      return {
        ...prev,
        [itemId]: {
          itemId,
          ratingSum,
          ratingCount,
          lastMoodTag: activeMood,
        },
      };
    });

    try {
      await submitAtomicRating({
        uid,
        itemId,
        mediaType: item.mediaType,
        score,
        moodTag: activeMood,
      });
    } catch (err) {
      console.error(err);
      showToast('Could not sync rating right now. Saved locally.');
    }
  };

  const allRanked = useMemo(
    () =>
      rankRecommendations({
        catalog: MEDIA_CATALOG,
        mood: activeMood,
        favoriteGenres,
        mediaFilter,
        genreFilter,
        languageFilter,
        searchQuery,
        statsMap,
        userRatingsMap,
      }),
    [
      activeMood,
      favoriteGenres,
      mediaFilter,
      genreFilter,
      languageFilter,
      searchQuery,
      statsMap,
      userRatingsMap,
    ]
  );

  const unfilteredRanked = useMemo(
    () =>
      rankRecommendations({
        catalog: MEDIA_CATALOG,
        mood: activeMood,
        favoriteGenres,
        mediaFilter: 'all',
        genreFilter: 'All',
        languageFilter: 'All Languages',
        searchQuery: '',
        statsMap,
        userRatingsMap,
      }),
    [activeMood, favoriteGenres, statsMap, userRatingsMap]
  );

  const rankedMap = useMemo(() => {
    const map: Record<string, RankedRecommendation> = {};
    unfilteredRanked.forEach((r) => {
      map[r.item.id] = r;
    });
    return map;
  }, [unfilteredRanked]);

  const savedRanked = useMemo(
    () => unfilteredRanked.filter((rec) => savedItemIds.includes(rec.item.id)),
    [unfilteredRanked, savedItemIds]
  );

  const activeModalRec = useMemo(() => {
    if (!selectedRec) return null;
    return rankedMap[selectedRec.item.id] ?? selectedRec;
  }, [selectedRec, rankedMap]);

  const currentMoodInfo = MOOD_OPTIONS.find((m) => m.id === activeMood) ?? MOOD_OPTIONS[0];

  const availableGenreChips = useMemo(() => {
    const list =
      mediaFilter === 'all'
        ? [...ALL_GENRES.movie, ...ALL_GENRES.music, ...ALL_GENRES.book]
        : ALL_GENRES[mediaFilter];
    return ['All', ...Array.from(new Set(list))];
  }, [mediaFilter]);

  const handleOpenItemFromRexy = (item: MediaItem) => {
    const rec = rankedMap[item.id];
    if (rec) setSelectedRec(rec);
  };

  return (
    <div className="min-h-screen flex flex-col bg-[#F8FAFF] text-[#0F172A]">
      {/* Strict 3-Zone Top Navigation Bar (White / Blue / Yellow) */}
      <header className="sticky top-0 z-30 border-b border-[#BFDBFE] bg-white/95 backdrop-blur-sm">
        <div className="mx-auto flex h-16 max-w-[1440px] items-center justify-between gap-8 px-4 sm:px-6 lg:px-8">
          {/* Zone 1: Brand Wordmark */}
          <div className="flex items-center gap-3 shrink-0">
            <button
              type="button"
              onClick={() => setMobileMenuOpen((v) => !v)}
              aria-label="Toggle mood and genre sidebar"
              className="lg:hidden p-2 -ml-2 rounded-lg text-[#475569] hover:bg-[#EFF6FF]"
            >
              {mobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
            </button>
            <a
              href="#discover"
              onClick={(e) => {
                e.preventDefault();
                setActiveTab('discover');
              }}
              className="flex items-center gap-2.5 font-display text-xl font-bold tracking-tight text-[#0F172A] whitespace-nowrap shrink-0"
            >
              <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-[#1A73E8] text-[#FBBC04]">
                <Film className="w-4.5 h-4.5" />
              </span>
              <span>PrismPicks</span>
            </a>
          </div>

          {/* Zone 2: 5 Single-Line Navigation Links (Watched directly next to Saved) */}
          <nav className="hidden md:flex items-center gap-6 text-sm font-semibold text-[#475569]">
            {(
              [
                { id: 'discover', label: 'Discover' },
                { id: 'quiz', label: 'Genre Quiz' },
                { id: 'saved', label: `Saved (${savedItemIds.length})` },
                { id: 'watched', label: `Watched (${watchedItemIds.length})` },
                { id: 'dashboard', label: 'Dashboard' },
              ] as const
            ).map((nav) => {
              const active = activeTab === nav.id;
              return (
                <button
                  key={nav.id}
                  type="button"
                  onClick={() => setActiveTab(nav.id)}
                  className={`relative py-5 transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                    active ? 'text-[#1A73E8]' : 'hover:text-[#0F172A]'
                  }`}
                >
                  <span>{nav.label}</span>
                  {active && (
                    <span className="absolute inset-x-0 bottom-0 h-1 rounded-t-full bg-[#FBBC04]" />
                  )}
                </button>
              );
            })}
          </nav>

          {/* Zone 3: 1 Primary Action (Google OAuth Sign-In / Profile) */}
          <div className="flex items-center gap-3 shrink-0">
            {user ? (
              <div className="flex items-center gap-2.5">
                {user.photoURL ? (
                  <img
                    src={user.photoURL}
                    alt={user.displayName ?? 'User avatar'}
                    referrerPolicy="no-referrer"
                    className="h-8 w-8 rounded-full border-2 border-[#FBBC04] object-cover"
                  />
                ) : (
                  <div className="flex h-8 w-8 items-center justify-center rounded-full bg-[#1A73E8] text-xs font-bold text-[#FBBC04]">
                    {(user.displayName ?? 'U')[0]}
                  </div>
                )}
                <span className="hidden sm:inline text-sm font-semibold text-[#0F172A] max-w-[140px] truncate">
                  {user.displayName ?? 'Explorer'}
                </span>
                <button
                  type="button"
                  onClick={handleSignOut}
                  aria-label="Sign out"
                  className="inline-flex items-center gap-1.5 rounded-xl border border-[#CBD5E1] bg-white px-3 py-1.5 text-xs font-semibold text-[#475569] hover:border-[#1A73E8] hover:text-[#1A73E8] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                >
                  <LogOut className="w-3.5 h-3.5" />
                  <span className="hidden sm:inline">Sign out</span>
                </button>
              </div>
            ) : (
              <button
                type="button"
                disabled={authLoading}
                onClick={handleSignIn}
                className="inline-flex items-center gap-2 rounded-xl bg-[#1A73E8] px-4 py-2 text-sm font-semibold text-white hover:bg-[#0B57D0] disabled:opacity-60 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                <span>{authLoading ? 'Connecting...' : 'Sign in with Google'}</span>
              </button>
            )}
          </div>
        </div>

        {/* Mobile Tab Strip */}
        <div className="flex md:hidden border-t border-[#E2E8F0] px-2 overflow-x-auto bg-white">
          {(
            [
              { id: 'discover', label: 'Discover' },
              { id: 'quiz', label: 'Quiz' },
              { id: 'saved', label: `Saved (${savedItemIds.length})` },
              { id: 'watched', label: `Watched (${watchedItemIds.length})` },
              { id: 'dashboard', label: 'Dashboard' },
            ] as const
          ).map((nav) => {
            const active = activeTab === nav.id;
            return (
              <button
                key={nav.id}
                type="button"
                onClick={() => setActiveTab(nav.id)}
                className={`flex-1 py-2.5 px-3 text-xs font-semibold whitespace-nowrap shrink-0 border-b-2 transition-colors ${
                  active
                    ? 'border-[#1A73E8] text-[#1A73E8]'
                    : 'border-transparent text-[#475569]'
                }`}
              >
                {nav.label}
              </button>
            );
          })}
        </div>
      </header>

      {/* Main Workspace Frame */}
      <div className="mx-auto flex w-full max-w-[1440px] flex-1 gap-8 px-4 sm:px-6 lg:px-8 py-6">
        {/* Material Navigation Rail / Mood & Quick Filters */}
        <aside
          className={`${
            mobileMenuOpen ? 'fixed inset-0 z-40 flex bg-[#0F172A]/40 lg:static lg:bg-transparent' : 'hidden lg:block'
          } lg:w-64 shrink-0`}
          onClick={() => setMobileMenuOpen(false)}
        >
          <div
            className="w-72 lg:w-64 bg-white lg:bg-transparent h-full lg:h-auto p-5 lg:p-0 overflow-y-auto flex flex-col gap-5"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between lg:hidden">
              <span className="font-display font-bold text-[#0F172A]">Mood & Categories</span>
              <button
                type="button"
                onClick={() => setMobileMenuOpen(false)}
                className="p-1.5 rounded-lg text-[#475569] hover:bg-[#EFF6FF]"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* Current Mood Selector */}
            <section className="rounded-2xl border border-[#BFDBFE] bg-white p-4">
              <h2 className="text-xs font-semibold uppercase tracking-wide text-[#1A73E8] mb-3">
                Current Mood
              </h2>
              <div className="space-y-1.5">
                {MOOD_OPTIONS.map((mood) => {
                  const selected = activeMood === mood.id;
                  return (
                    <button
                      key={mood.id}
                      type="button"
                      onClick={() => {
                        handleSelectMood(mood.id);
                        setMobileMenuOpen(false);
                      }}
                      className={`w-full flex items-center justify-between rounded-xl px-3 py-2 text-left text-sm font-semibold transition-colors cursor-pointer ${
                        selected
                          ? 'bg-[#1A73E8] text-white'
                          : 'text-[#1E293B] hover:bg-[#EFF6FF]'
                      }`}
                    >
                      <span>{mood.label}</span>
                      <span
                        className="h-2.5 w-2.5 rounded-full shrink-0"
                        style={{ backgroundColor: selected ? '#FBBC04' : mood.color }}
                        aria-hidden="true"
                      />
                    </button>
                  );
                })}
              </div>
              <p className="mt-3 pt-3 border-t border-[#E2E8F0] text-xs leading-relaxed text-[#475569]">
                {currentMoodInfo.description}
              </p>
            </section>

            {/* Quick Favorite Genres */}
            <section className="rounded-2xl border border-[#BFDBFE] bg-white p-4">
              <div className="flex items-center justify-between mb-3">
                <h2 className="text-xs font-semibold uppercase tracking-wide text-[#1A73E8]">
                  Saved Genres
                </h2>
                <button
                  type="button"
                  onClick={() => {
                    setActiveTab('quiz');
                    setMobileMenuOpen(false);
                  }}
                  className="text-xs font-semibold text-[#B45309] hover:underline cursor-pointer"
                >
                  Take Quiz
                </button>
              </div>
              <div className="flex flex-wrap gap-1.5">
                {[
                  'Superhero',
                  'Action',
                  'Sci-Fi',
                  'Horror',
                  'Romance',
                  'Comedy',
                  'Thriller',
                  'Classic Rock',
                  'Hip-Hop',
                  'Synthwave',
                ].map((genre) => {
                  const active = favoriteGenres.includes(genre);
                  return (
                    <button
                      key={genre}
                      type="button"
                      onClick={() => handleToggleGenre(genre)}
                      className={`rounded-lg border px-2.5 py-1 text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap ${
                        active
                          ? 'border-[#FBBC04] bg-[#FEF7E0] text-[#92400E]'
                          : 'border-[#CBD5E1] bg-white text-[#475569] hover:border-[#1A73E8]'
                      }`}
                    >
                      {genre}
                    </button>
                  );
                })}
              </div>
            </section>

            {/* Python & Streamlit ML Pipeline Access + Offline PWA */}
            <section className="rounded-2xl border border-[#BFDBFE] bg-white p-4 space-y-3">
              <div>
                <h2 className="text-xs font-semibold uppercase tracking-wide text-[#1A73E8]">
                  Offline Cinema & ML Tools
                </h2>
                <p className="mt-1 text-xs text-[#475569] leading-relaxed">
                  {MEDIA_CATALOG.length} global movies, songs & books work offline with Rexy AI.
                </p>
              </div>
              <button
                type="button"
                onClick={() => {
                  setActiveTab('pipeline');
                  setMobileMenuOpen(false);
                }}
                className={`w-full inline-flex items-center justify-center gap-2 rounded-xl border px-3 py-2 text-xs font-semibold transition-colors cursor-pointer ${
                  activeTab === 'pipeline'
                    ? 'border-[#1A73E8] bg-[#1A73E8] text-white'
                    : 'border-[#BFDBFE] bg-[#EFF6FF] text-[#1A73E8] hover:bg-[#DBEAFE]'
                }`}
              >
                <Code2 className="w-3.5 h-3.5" />
                <span>Python / Streamlit ML Code</span>
              </button>
              <PWAInstallButton />
            </section>
          </div>
        </aside>

        {/* Main Content Viewport */}
        <main className="min-w-0 flex-1 space-y-8">
          {notice && (
            <div
              role="status"
              className="flex items-center justify-between gap-4 rounded-xl border border-[#1A73E8] bg-[#EFF6FF] px-4 py-2.5 text-xs font-semibold text-[#174EA6]"
            >
              <span>{notice}</span>
              <button
                type="button"
                onClick={() => setNotice(null)}
                aria-label="Dismiss notification"
                className="p-1 rounded-md hover:bg-[#DBEAFE]"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            </div>
          )}

          {activeTab === 'discover' && (
            <div className="space-y-8">
              {/* Bright White-Blue-Yellow Hero Cinema Showcase */}
              <section className="relative overflow-hidden rounded-2xl border border-[#BFDBFE] bg-white shadow-sm">
                <div className="grid grid-cols-1 lg:grid-cols-12 items-stretch">
                  <div className="lg:col-span-7 p-6 md:p-8 flex flex-col justify-between gap-5">
                    <div>
                      <div className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#1A73E8]">
                        <Sparkles className="w-4 h-4 text-[#FBBC04]" />
                        <span>Global Netflix-Style Cinema, Music & Superhero Curators</span>
                      </div>
                      <h1 className="mt-2 font-display text-2xl sm:text-3xl lg:text-4xl font-bold text-[#0F172A] text-balance leading-tight">
                        Global Movies, Music & Superhero Curators in Every Genre
                      </h1>
                      <p className="mt-3 text-sm sm:text-base text-[#475569] leading-relaxed max-w-2xl">
                        Explore English, Hindi, Indonesian, Korean, Japanese, and Spanish hits with crisp unstretched official banners, actor profiles, Watched genre pie charts, and Rexy—your offline T-Rex guide.
                      </p>
                    </div>

                    <div className="flex flex-wrap items-center gap-3">
                      <button
                        type="button"
                        onClick={() => setActiveTab('quiz')}
                        className="inline-flex items-center gap-2 rounded-xl bg-[#FBBC04] px-5 py-2.5 text-sm font-bold text-[#0F172A] hover:bg-[#F9AB00] transition-colors cursor-pointer"
                      >
                        <Compass className="w-4 h-4" />
                        <span>Take Genre Quiz & Shortlist</span>
                      </button>

                      <button
                        type="button"
                        onClick={() => setActiveTab('watched')}
                        className="inline-flex items-center gap-2 rounded-xl border border-[#1A73E8] bg-[#EFF6FF] px-4 py-2.5 text-sm font-semibold text-[#1A73E8] hover:bg-[#DBEAFE] transition-colors cursor-pointer"
                      >
                        <Film className="w-4 h-4" />
                        <span>Watched & Genre Pie Chart</span>
                      </button>
                    </div>
                  </div>

                  <div className="lg:col-span-5 relative min-h-[210px] bg-[#1A73E8]">
                    <img
                      src={HERO_BANNER_IMAGE}
                      alt="White blue and yellow modern cinema showcase"
                      referrerPolicy="no-referrer"
                      className="h-full w-full object-cover"
                    />
                  </div>
                </div>
              </section>

              {/* Superhero Character Curators (Thor, Iron Man, Spider-Man, Batman, Flash, Hulk, Ant-Man) */}
              <SuperheroCurators
                catalog={MEDIA_CATALOG}
                rankedMap={rankedMap}
                onSelectItem={setSelectedRec}
                onFilterByHeroGenre={(genre) => {
                  setMediaFilter('movie');
                  setGenreFilter(genre);
                  setLanguageFilter('All Languages');
                }}
              />

              {/* Pick Favorite Movie -> Recommend Next Movie & Related Song */}
              <FavoriteMovieChain
                catalog={MEDIA_CATALOG}
                statsMap={statsMap}
                selectedMovieId={favoriteMovieId}
                onChangeMovieId={setFavoriteMovieId}
                onSelectItem={setSelectedRec}
              />

              {/* Search, Medium, Language & All-Genre Filter Toolbar */}
              <section className="space-y-4">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                  <div className="relative flex-1 max-w-md">
                    <Search className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-[#475569]" />
                    <input
                      type="search"
                      value={searchQuery}
                      onChange={(e) => setSearchQuery(e.target.value)}
                      placeholder="Search Hindi, Indonesian, English movies, actors, songs..."
                      aria-label="Search recommendations"
                      className="w-full rounded-xl border border-[#CBD5E1] bg-white py-2.5 pl-10 pr-4 text-sm text-[#0F172A] placeholder:text-[#64748B] focus:border-[#1A73E8] focus:outline-none"
                    />
                  </div>

                  <div className="flex items-center gap-1 rounded-xl bg-[#E2E8F0]/70 p-1 self-start sm:self-auto">
                    {(
                      [
                        { id: 'all', label: 'All', icon: Layers },
                        { id: 'movie', label: 'Movies', icon: Film },
                        { id: 'music', label: 'Music', icon: Disc3 },
                        { id: 'book', label: 'Books', icon: BookOpen },
                      ] as const
                    ).map((tab) => {
                      const Icon = tab.icon;
                      const active = mediaFilter === tab.id;
                      return (
                        <button
                          key={tab.id}
                          type="button"
                          onClick={() => {
                            setMediaFilter(tab.id);
                            setGenreFilter('All');
                          }}
                          className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                            active
                              ? 'bg-[#1A73E8] text-white shadow-sm'
                              : 'text-[#475569] hover:text-[#0F172A]'
                          }`}
                        >
                          <Icon className="w-3.5 h-3.5" />
                          <span>{tab.label}</span>
                        </button>
                      );
                    })}
                  </div>
                </div>

                {/* Global Language Filter Bar */}
                <div className="flex items-center gap-2 overflow-x-auto pb-1">
                  <span className="inline-flex items-center gap-1 text-xs font-semibold text-[#1A73E8] shrink-0 mr-1">
                    <Globe className="w-3.5 h-3.5" />
                    <span>Language:</span>
                  </span>
                  {ALL_LANGUAGES.map((lang) => {
                    const active = languageFilter === lang;
                    return (
                      <button
                        key={lang}
                        type="button"
                        onClick={() => setLanguageFilter(lang)}
                        className={`rounded-xl px-3 py-1.5 text-xs font-semibold whitespace-nowrap shrink-0 transition-colors cursor-pointer border ${
                          active
                            ? 'bg-[#1A73E8] border-[#1A73E8] text-white'
                            : 'bg-white border-[#CBD5E1] text-[#475569] hover:border-[#1A73E8] hover:text-[#1A73E8]'
                        }`}
                      >
                        {lang}
                      </button>
                    );
                  })}
                </div>

                {/* All-Genre Interactive Selector Strip */}
                <div className="flex items-center gap-2 overflow-x-auto pb-1">
                  {availableGenreChips.map((genre) => {
                    const active = genreFilter === genre;
                    return (
                      <button
                        key={genre}
                        type="button"
                        onClick={() => setGenreFilter(genre)}
                        className={`rounded-xl px-3 py-1.5 text-xs font-semibold whitespace-nowrap shrink-0 transition-colors cursor-pointer border ${
                          active
                            ? 'bg-[#FEF7E0] border-[#FBBC04] text-[#92400E]'
                            : 'bg-white border-[#CBD5E1] text-[#475569] hover:border-[#1A73E8] hover:text-[#1A73E8]'
                        }`}
                      >
                        {genre}
                      </button>
                    );
                  })}
                </div>
              </section>

              {/* Ranked Catalog Grid */}
              {allRanked.length > 0 ? (
                <section>
                  <div className="mb-4 flex items-center justify-between">
                    <h2 className="font-display text-xl font-bold text-[#0F172A]">
                      {languageFilter !== 'All Languages' ? `${languageFilter} · ` : ''}
                      {genreFilter === 'All'
                        ? `All Recommendations for ${activeMood} Mood`
                        : `${genreFilter} Recommendations`}
                    </h2>
                    <span className="font-mono text-xs font-semibold text-[#1A73E8] tabular-nums">
                      {allRanked.length} entries
                    </span>
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-5">
                    {allRanked.map((rec) => (
                      <MediaCard
                        key={rec.item.id}
                        recommendation={rec}
                        isSaved={savedItemIds.includes(rec.item.id)}
                        isWatched={watchedItemIds.includes(rec.item.id)}
                        userRating={userRatingsMap[rec.item.id]}
                        onToggleSave={handleToggleSave}
                        onToggleWatched={handleToggleWatched}
                        onRate={handleRate}
                        onSelect={setSelectedRec}
                      />
                    ))}
                  </div>
                </section>
              ) : (
                <div className="rounded-2xl border border-[#CBD5E1] bg-white p-10 text-center">
                  <h2 className="font-display text-lg font-bold text-[#0F172A]">
                    No matching titles in this filter
                  </h2>
                  <p className="mt-1 text-sm text-[#475569]">
                    Reset your search, language, or genre filter to view the complete catalog.
                  </p>
                  <button
                    type="button"
                    onClick={() => {
                      setSearchQuery('');
                      setMediaFilter('all');
                      setGenreFilter('All');
                      setLanguageFilter('All Languages');
                    }}
                    className="mt-4 rounded-xl bg-[#1A73E8] px-4 py-2 text-sm font-semibold text-white hover:bg-[#0B57D0] cursor-pointer"
                  >
                    Reset Filters
                  </button>
                </div>
              )}
            </div>
          )}

          {activeTab === 'quiz' && (
            <GenreQuizView
              savedItemIds={savedItemIds}
              watchedItemIds={watchedItemIds}
              userRatingsMap={userRatingsMap}
              statsMap={statsMap}
              onApplyQuizResults={handleApplyQuizResults}
              onToggleSave={handleToggleSave}
              onToggleWatched={handleToggleWatched}
              onRate={handleRate}
              onSelect={setSelectedRec}
            />
          )}

          {activeTab === 'saved' && (
            <div className="space-y-6">
              <div className="flex flex-wrap items-end justify-between gap-4">
                <div>
                  <h1 className="font-display text-2xl md:text-3xl font-bold text-[#0F172A]">
                    Saved Shortlist & Offline Library
                  </h1>
                  <p className="mt-1 text-sm text-[#475569]">
                    Your bookmarked movies, music tracks, and quiz shortlist are ready offline anytime.
                  </p>
                </div>
                <span className="font-mono text-xs font-semibold text-[#1A73E8] tabular-nums">
                  {savedRanked.length} saved items
                </span>
              </div>

              {savedRanked.length > 0 ? (
                <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-5">
                  {savedRanked.map((rec) => (
                    <MediaCard
                      key={rec.item.id}
                      recommendation={rec}
                      isSaved
                      isWatched={watchedItemIds.includes(rec.item.id)}
                      userRating={userRatingsMap[rec.item.id]}
                      onToggleSave={handleToggleSave}
                      onToggleWatched={handleToggleWatched}
                      onRate={handleRate}
                      onSelect={setSelectedRec}
                    />
                  ))}
                </div>
              ) : (
                <div className="rounded-2xl border border-[#CBD5E1] bg-white p-10 text-center">
                  <h2 className="font-display text-lg font-bold text-[#0F172A]">
                    Your shortlist is empty
                  </h2>
                  <p className="mt-1 text-sm text-[#475569]">
                    Take the Genre Quiz or bookmark any movie or song to save it here.
                  </p>
                  <button
                    type="button"
                    onClick={() => setActiveTab('quiz')}
                    className="mt-4 rounded-xl bg-[#FBBC04] px-4 py-2 text-sm font-bold text-[#0F172A] hover:bg-[#F9AB00] cursor-pointer"
                  >
                    Take Genre Quiz
                  </button>
                </div>
              )}
            </div>
          )}

          {activeTab === 'watched' && (
            <WatchedView
              watchedItemIds={watchedItemIds}
              savedItemIds={savedItemIds}
              favoriteGenres={favoriteGenres}
              userRatingsMap={userRatingsMap}
              unfilteredRanked={unfilteredRanked}
              onToggleWatched={handleToggleWatched}
              onToggleSave={handleToggleSave}
              onRate={handleRate}
              onSelect={setSelectedRec}
              onBrowseCatalog={() => setActiveTab('discover')}
            />
          )}

          {activeTab === 'dashboard' && (
            <DashboardView
              displayName={user?.displayName ?? 'Explorer'}
              isSignedIn={Boolean(user)}
              activeMood={activeMood}
              favoriteGenres={favoriteGenres}
              savedItemIds={savedItemIds}
              watchedItemIds={watchedItemIds}
              userRatingsMap={userRatingsMap}
              statsMap={statsMap}
              recommendations={unfilteredRanked}
              onToggleGenre={handleToggleGenre}
              onToggleSave={handleToggleSave}
              onToggleWatched={handleToggleWatched}
              onRate={handleRate}
              onSelect={setSelectedRec}
              onSignIn={handleSignIn}
              onOpenPipeline={() => setActiveTab('pipeline')}
            />
          )}

          {activeTab === 'pipeline' && (
            <PipelineView
              activeMood={activeMood}
              favoriteGenres={favoriteGenres}
              recommendations={unfilteredRanked}
            />
          )}
        </main>
      </div>

      {/* Quiet White-Blue Footer */}
      <footer className="border-t border-[#BFDBFE] bg-white mt-12">
        <div className="mx-auto max-w-[1440px] px-4 sm:px-6 lg:px-8 py-5 flex flex-wrap items-center justify-between gap-4 text-xs text-[#475569]">
          <span>PrismPicks · Global Multilingual Cinema, Music & Superhero Recommender</span>
          <span>Real fitted banners via Wikipedia & iTunes · Offline Rexy T-Rex AI</span>
        </div>
      </footer>

      <MediaDetailModal
        recommendation={activeModalRec}
        isSaved={activeModalRec ? savedItemIds.includes(activeModalRec.item.id) : false}
        isWatched={activeModalRec ? watchedItemIds.includes(activeModalRec.item.id) : false}
        userRating={activeModalRec ? userRatingsMap[activeModalRec.item.id] : undefined}
        currentUid={uid}
        currentUserName={user?.displayName ?? 'Explorer'}
        onClose={() => setSelectedRec(null)}
        onToggleSave={handleToggleSave}
        onToggleWatched={handleToggleWatched}
        onRate={handleRate}
        onSignIn={handleSignIn}
      />

      <RexyChatbot statsMap={statsMap} onOpenItem={handleOpenItemFromRexy} />

      <OfflineIndicator />
    </div>
  );
}
