import React, { useMemo, useState } from 'react';
import { CheckCircle2, RotateCcw, Sparkles } from 'lucide-react';
import { MEDIA_CATALOG, SUPERHERO_CURATORS } from '../data/catalog';
import { rankRecommendations } from '../engine/recommender';
import { MediaStatsRecord, MoodType, RankedRecommendation } from '../types/media';
import { MediaCard } from './MediaCard';

interface QuizQuestion {
  id: string;
  prompt: string;
  options: {
    label: string;
    detail: string;
    genres: string[];
    mood: MoodType;
    heroId: string;
  }[];
}

const QUIZ_QUESTIONS: QuizQuestion[] = [
  {
    id: 'pacing',
    prompt: '1. What kind of story pacing hooks you right away?',
    options: [
      {
        label: 'High-stakes superhero action & epic spectacle',
        detail: 'Big battles, heroic teamwork, and electric momentum',
        genres: ['Superhero', 'Action'],
        mood: 'Adventurous',
        heroId: 'hero-ironman',
      },
      {
        label: 'Mind-bending twists & clever mysteries',
        detail: 'Puzzles, suspense, and sharp detective clues',
        genres: ['Mystery', 'Thriller', 'Sci-Fi'],
        mood: 'Curious',
        heroId: 'hero-batman',
      },
      {
        label: 'Warm comedy, heist capers & heartfelt characters',
        detail: 'Witty dialogue, charm, and feel-good energy',
        genres: ['Comedy', 'Animation', 'Romance'],
        mood: 'Cozy',
        heroId: 'hero-antman',
      },
      {
        label: 'Intense human drama & real-world obsession',
        detail: 'Award-winning performances and inspiring grit',
        genres: ['Drama', 'Biography', 'Documentary'],
        mood: 'Focused',
        heroId: 'hero-hulk',
      },
    ],
  },
  {
    id: 'soundtrack',
    prompt: '2. Which soundtrack matches your ideal Friday night?',
    options: [
      {
        label: 'Classic Rock guitars & stadium energy',
        detail: 'AC/DC, Led Zeppelin, Radiohead',
        genres: ['Classic Rock', 'Indie'],
        mood: 'Uplifted',
        heroId: 'hero-thor',
      },
      {
        label: 'Neon Synthwave & upbeat Pop hooks',
        detail: 'The Weeknd, Daft Punk, analog synthesizers',
        genres: ['Synthwave', 'Pop'],
        mood: 'Adventurous',
        heroId: 'hero-flash',
      },
      {
        label: 'Melodic Hip-Hop & Neo-Soul grooves',
        detail: 'Post Malone, Kendrick Lamar, Frank Ocean',
        genres: ['Hip-Hop', 'Neo-Soul'],
        mood: 'Cozy',
        heroId: 'hero-spiderman',
      },
      {
        label: 'Jazz, Lo-Fi beats & towering Film Scores',
        detail: 'Hans Zimmer, John Coltrane, Nujabes',
        genres: ['Film Score', 'Jazz', 'Lo-Fi'],
        mood: 'Focused',
        heroId: 'hero-batman',
      },
    ],
  },
  {
    id: 'world',
    prompt: '3. Which world do you want to step into tonight?',
    options: [
      {
        label: 'Deep space, wormholes & futuristic labs',
        detail: 'Interstellar horizons and hard-science wonder',
        genres: ['Sci-Fi', 'Speculative', 'Science'],
        mood: 'Curious',
        heroId: 'hero-ironman',
      },
      {
        label: 'Rain-lit cities & shadowy thrillers',
        detail: 'Gotham rooftops, noir tension, or eerie suspense',
        genres: ['Thriller', 'Horror', 'Mystery'],
        mood: 'Melancholic',
        heroId: 'hero-batman',
      },
      {
        label: 'Vibrant animated multiverses & fantasy realms',
        detail: 'Hand-drawn magic or comic-book energy',
        genres: ['Animation', 'Superhero'],
        mood: 'Uplifted',
        heroId: 'hero-spiderman',
      },
      {
        label: 'Quiet studios, biographies & true adventures',
        detail: 'Stories of craft, climbing, and human psychology',
        genres: ['Documentary', 'Biography', 'Psychology'],
        mood: 'Focused',
        heroId: 'hero-antman',
      },
    ],
  },
  {
    id: 'hero',
    prompt: '4. Pick the Superhero Curator whose vibe feels most like yours:',
    options: [
      {
        label: 'Iron Man or Thor — Bold, witty & electric',
        detail: 'Futuristic tech or mythic thunderous rock',
        genres: ['Superhero', 'Action', 'Classic Rock'],
        mood: 'Uplifted',
        heroId: 'hero-thor',
      },
      {
        label: 'Spider-Man or The Flash — Fast, bright & optimistic',
        detail: 'Multiverse heart with Hip-Hop & Synthwave',
        genres: ['Animation', 'Hip-Hop', 'Synthwave'],
        mood: 'Adventurous',
        heroId: 'hero-spiderman',
      },
      {
        label: 'Batman — Sharp detective & orchestral tension',
        detail: 'Mystery thrillers paired with Hans Zimmer scores',
        genres: ['Thriller', 'Mystery', 'Film Score'],
        mood: 'Focused',
        heroId: 'hero-batman',
      },
      {
        label: 'Ant-Man or Hulk — Clever capers & ensemble power',
        detail: 'Heist comedy, sci-fi, and rhythmic grooves',
        genres: ['Comedy', 'Sci-Fi', 'Hip-Hop'],
        mood: 'Cozy',
        heroId: 'hero-antman',
      },
    ],
  },
];

interface GenreQuizViewProps {
  savedItemIds: string[];
  watchedItemIds: string[];
  userRatingsMap: Record<string, number>;
  statsMap: Record<string, MediaStatsRecord>;
  onApplyQuizResults: (genres: string[], mood: MoodType, shortlistIds: string[]) => void;
  onToggleSave: (itemId: string) => void;
  onToggleWatched: (itemId: string) => void;
  onRate: (itemId: string, score: number) => void;
  onSelect: (rec: RankedRecommendation) => void;
}

export const GenreQuizView: React.FC<GenreQuizViewProps> = ({
  savedItemIds,
  watchedItemIds,
  userRatingsMap,
  statsMap,
  onApplyQuizResults,
  onToggleSave,
  onToggleWatched,
  onRate,
  onSelect,
}) => {
  const [step, setStep] = useState(0);
  const [answers, setAnswers] = useState<number[]>([]);
  const [applied, setApplied] = useState(false);

  const isComplete = answers.length === QUIZ_QUESTIONS.length;

  const quizSummary = useMemo(() => {
    if (!isComplete) return null;

    const genreCounts = new Map<string, number>();
    const moodCounts = new Map<MoodType, number>();
    const heroCounts = new Map<string, number>();

    answers.forEach((optIdx, qIdx) => {
      const opt = QUIZ_QUESTIONS[qIdx].options[optIdx];
      if (!opt) return;
      opt.genres.forEach((g) => genreCounts.set(g, (genreCounts.get(g) ?? 0) + 1));
      moodCounts.set(opt.mood, (moodCounts.get(opt.mood) ?? 0) + 1);
      heroCounts.set(opt.heroId, (heroCounts.get(opt.heroId) ?? 0) + 1);
    });

    const topGenres = Array.from(genreCounts.entries())
      .sort((a, b) => b[1] - a[1])
      .slice(0, 5)
      .map(([g]) => g);

    const topMood =
      Array.from(moodCounts.entries()).sort((a, b) => b[1] - a[1])[0]?.[0] ?? 'Uplifted';

    const topHeroId =
      Array.from(heroCounts.entries()).sort((a, b) => b[1] - a[1])[0]?.[0] ?? 'hero-ironman';
    const matchedHero =
      SUPERHERO_CURATORS.find((h) => h.id === topHeroId) ?? SUPERHERO_CURATORS[0];

    const ranked = rankRecommendations({
      catalog: MEDIA_CATALOG,
      mood: topMood,
      favoriteGenres: topGenres,
      mediaFilter: 'all',
      searchQuery: '',
      statsMap,
      userRatingsMap,
    });

    const movies = ranked.filter((r) => r.item.mediaType === 'movie').slice(0, 3);
    const songs = ranked.filter((r) => r.item.mediaType === 'music').slice(0, 3);

    return {
      topGenres,
      topMood,
      matchedHero,
      shortlist: [...movies, ...songs],
    };
  }, [isComplete, answers, statsMap, userRatingsMap]);

  const handleChoose = (optionIndex: number) => {
    const next = [...answers.slice(0, step), optionIndex];
    setAnswers(next);
    setApplied(false);
    if (step < QUIZ_QUESTIONS.length - 1) {
      setStep(step + 1);
    }
  };

  const handleReset = () => {
    setAnswers([]);
    setStep(0);
    setApplied(false);
  };

  if (isComplete && quizSummary) {
    return (
      <div className="space-y-8">
        <div className="rounded-2xl border border-[#1A73E8]/30 bg-white p-6 md:p-8 shadow-sm">
          <div className="flex flex-wrap items-start justify-between gap-4">
            <div>
              <div className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#1A73E8]">
                <Sparkles className="w-4 h-4 text-[#FBBC04]" />
                <span>Your Taste Quiz Results</span>
              </div>
              <h1 className="mt-1 font-display text-2xl md:text-3xl font-bold text-[#0F172A]">
                Matched Mood: {quizSummary.topMood} · Curator: {quizSummary.matchedHero.heroName}
              </h1>
              <p className="mt-1.5 text-sm text-[#475569] max-w-2xl">
                Top genres discovered for you:{' '}
                <strong className="text-[#1A73E8]">
                  {quizSummary.topGenres.join(' · ')}
                </strong>
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-2.5">
              <button
                type="button"
                onClick={handleReset}
                className="inline-flex items-center gap-1.5 rounded-xl border border-[#CBD5E1] bg-white px-3.5 py-2 text-xs font-semibold text-[#1E293B] hover:bg-[#F8FAFF] cursor-pointer"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                <span>Retake Quiz</span>
              </button>

              <button
                type="button"
                onClick={() => {
                  onApplyQuizResults(
                    quizSummary.topGenres,
                    quizSummary.topMood,
                    quizSummary.shortlist.map((s) => s.item.id)
                  );
                  setApplied(true);
                }}
                className="inline-flex items-center gap-1.5 rounded-xl bg-[#1A73E8] px-4 py-2 text-xs font-semibold text-white hover:bg-[#0B57D0] transition-colors cursor-pointer"
              >
                <CheckCircle2 className="w-4 h-4 text-[#FBBC04]" />
                <span>
                  {applied ? 'Saved Genres & Shortlist!' : 'Save Genres & Shortlist All'}
                </span>
              </button>
            </div>
          </div>
        </div>

        <div>
          <div className="mb-4 flex items-center justify-between">
            <h2 className="font-display text-lg font-bold text-[#0F172A]">
              Your Shortlisted Movies & Songs ({quizSummary.shortlist.length})
            </h2>
            <span className="font-mono text-xs text-[#475569] tabular-nums">
              3 Movies + 3 Songs
            </span>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-5">
            {quizSummary.shortlist.map((rec) => (
              <MediaCard
                key={rec.item.id}
                recommendation={rec}
                isSaved={savedItemIds.includes(rec.item.id)}
                isWatched={watchedItemIds.includes(rec.item.id)}
                userRating={userRatingsMap[rec.item.id]}
                onToggleSave={onToggleSave}
                onToggleWatched={onToggleWatched}
                onRate={onRate}
                onSelect={onSelect}
              />
            ))}
          </div>
        </div>
      </div>
    );
  }

  const currentQuestion = QUIZ_QUESTIONS[step];
  const progressPct = Math.round(((step + 1) / QUIZ_QUESTIONS.length) * 100);

  return (
    <div className="mx-auto max-w-3xl space-y-6">
      <div className="rounded-2xl border border-[#BFDBFE] bg-white p-6 md:p-8 shadow-sm">
        <div className="flex items-center justify-between gap-4 text-xs font-semibold">
          <span className="text-[#1A73E8]">
            Genre & Mood Discovery Quiz
          </span>
          <span className="font-mono tabular-nums text-[#475569]">
            Question {step + 1} of {QUIZ_QUESTIONS.length}
          </span>
        </div>

        <div className="mt-3 h-2 w-full overflow-hidden rounded-full bg-[#E2E8F0]">
          <div
            className="h-full rounded-full bg-gradient-to-r from-[#1A73E8] to-[#FBBC04] transition-all duration-300"
            style={{ width: `${progressPct}%` }}
          />
        </div>

        <h1 className="mt-6 font-display text-xl md:text-2xl font-bold text-[#0F172A] text-balance">
          {currentQuestion.prompt}
        </h1>

        <div className="mt-6 grid grid-cols-1 sm:grid-cols-2 gap-3.5">
          {currentQuestion.options.map((opt, idx) => {
            const chosen = answers[step] === idx;
            return (
              <button
                key={opt.label}
                type="button"
                onClick={() => handleChoose(idx)}
                className={`flex flex-col text-left rounded-2xl border p-4 transition-all cursor-pointer ${
                  chosen
                    ? 'border-[#1A73E8] bg-[#EFF6FF] shadow-sm'
                    : 'border-[#CBD5E1] bg-white hover:border-[#1A73E8] hover:bg-[#F8FAFF]'
                }`}
              >
                <span className="font-display text-sm font-bold text-[#0F172A]">
                  {opt.label}
                </span>
                <span className="mt-1 text-xs text-[#475569] leading-relaxed">
                  {opt.detail}
                </span>
                <span className="mt-3 text-[11px] font-medium text-[#1A73E8]">
                  {opt.genres.join(' · ')}
                </span>
              </button>
            );
          })}
        </div>

        {step > 0 && (
          <div className="mt-6 flex justify-between items-center pt-4 border-t border-[#F1F5F9]">
            <button
              type="button"
              onClick={() => setStep(step - 1)}
              className="text-xs font-semibold text-[#475569] hover:text-[#1A73E8] cursor-pointer"
            >
              ← Previous question
            </button>
            <button
              type="button"
              onClick={handleReset}
              className="text-xs font-medium text-[#64748B] hover:text-[#0F172A] cursor-pointer"
            >
              Start over
            </button>
          </div>
        )}
      </div>
    </div>
  );
};
