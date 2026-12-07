import React from 'react';
import { Check, Star } from 'lucide-react';
import { ALL_GENRES } from '../data/catalog';
import {
  MediaStatsRecord,
  MoodType,
  RankedRecommendation,
} from '../types/media';
import { MediaCard } from './MediaCard';

interface DashboardViewProps {
  displayName: string;
  isSignedIn: boolean;
  activeMood: MoodType;
  favoriteGenres: string[];
  savedItemIds: string[];
  watchedItemIds: string[];
  userRatingsMap: Record<string, number>;
  statsMap: Record<string, MediaStatsRecord>;
  recommendations: RankedRecommendation[];
  onToggleGenre: (genre: string) => void;
  onToggleSave: (itemId: string) => void;
  onToggleWatched: (itemId: string) => void;
  onRate: (itemId: string, score: number) => void;
  onSelect: (rec: RankedRecommendation) => void;
  onSignIn: () => void;
  onOpenPipeline: () => void;
}

export const DashboardView: React.FC<DashboardViewProps> = ({
  displayName,
  isSignedIn,
  activeMood,
  favoriteGenres,
  savedItemIds,
  watchedItemIds,
  userRatingsMap,
  statsMap,
  recommendations,
  onToggleGenre,
  onToggleSave,
  onToggleWatched,
  onRate,
  onSelect,
  onSignIn,
  onOpenPipeline,
}) => {
  const userRatingCount = Object.keys(userRatingsMap).length;

  const topMovie = recommendations.find((r) => r.item.mediaType === 'movie');
  const topMusic = recommendations.find((r) => r.item.mediaType === 'music');
  const topBook = recommendations.find((r) => r.item.mediaType === 'book');
  const trio = [topMovie, topMusic, topBook].filter(
    (x): x is RankedRecommendation => Boolean(x)
  );

  const liveActivityRows = recommendations
    .map((rec) => {
      const liveStat = statsMap[rec.item.id];
      return {
        rec,
        liveVotes: liveStat?.ratingCount ?? 0,
        lastMood: liveStat?.lastMoodTag ?? rec.item.moodTags[0],
      };
    })
    .sort((a, b) => b.liveVotes - a.liveVotes || b.rec.communityRating - a.rec.communityRating)
    .slice(0, 8);

  return (
    <div className="space-y-8">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl md:text-3xl font-bold text-[#0F172A] text-balance">
            {isSignedIn ? `${displayName}’s Recommendation Dashboard` : 'Personal Taste Dashboard'}
          </h1>
          <p className="mt-1 text-sm text-[#475569]">
            Save your favorite genres across movies, music, and books while tracking real-time community ratings.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <button
            type="button"
            onClick={onOpenPipeline}
            className="rounded-xl border border-[#BFDBFE] bg-[#EFF6FF] px-4 py-2.5 text-sm font-semibold text-[#1A73E8] hover:bg-[#DBEAFE] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            Python / Streamlit ML Code
          </button>

          {!isSignedIn && (
            <button
              type="button"
              onClick={onSignIn}
              className="rounded-xl bg-[#1A73E8] px-4 py-2.5 text-sm font-semibold text-white hover:bg-[#0B57D0] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              Sign in with Google to Sync
            </button>
          )}
        </div>
      </div>

      {/* 4-Column KPI Strip in White / Blue / Yellow */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="rounded-2xl border border-[#BFDBFE] bg-white p-5">
          <div className="text-xs font-semibold text-[#475569]">Favorite Categories</div>
          <div className="mt-2 font-mono text-2xl font-bold text-[#1A73E8] tabular-nums">
            {favoriteGenres.length}
          </div>
          <div className="mt-1 text-xs text-[#64748B]">Active genre weights</div>
        </div>

        <div className="rounded-2xl border border-[#FDE68A] bg-[#FEF7E0] p-5">
          <div className="text-xs font-semibold text-[#92400E]">Saved Shortlist</div>
          <div className="mt-2 font-mono text-2xl font-bold text-[#B45309] tabular-nums">
            {savedItemIds.length}
          </div>
          <div className="mt-1 text-xs text-[#92400E]">Available offline</div>
        </div>

        <div className="rounded-2xl border border-[#BFDBFE] bg-white p-5">
          <div className="text-xs font-semibold text-[#475569]">Your Live Ratings</div>
          <div className="mt-2 font-mono text-2xl font-bold text-[#F9AB00] tabular-nums">
            {userRatingCount}
          </div>
          <div className="mt-1 text-xs text-[#64748B]">Synced to consensus</div>
        </div>

        <div className="rounded-2xl border border-[#1A73E8] bg-[#1A73E8] p-5 text-white">
          <div className="text-xs font-semibold text-white/85">Current Mood</div>
          <div className="mt-2 font-display text-2xl font-bold text-[#FBBC04]">
            {activeMood}
          </div>
          <div className="mt-1 text-xs text-white/80">Cosine vector active</div>
        </div>
      </div>

      {/* Favorite Categories Editor */}
      <section className="rounded-2xl border border-[#BFDBFE] bg-white p-6">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="font-display text-lg font-bold text-[#0F172A]">
              Saved Favorite Categories (All Genres)
            </h2>
            <p className="mt-0.5 text-sm text-[#475569]">
              Select genres across Movies, Music, and Books to personalize your TF-IDF similarity weights.
            </p>
          </div>
          <span className="font-mono text-xs text-[#1A73E8] font-semibold tabular-nums">
            {favoriteGenres.length} / 15 selected
          </span>
        </div>

        <div className="mt-5 grid grid-cols-1 md:grid-cols-3 gap-6">
          {(
            [
              { key: 'movie', title: 'Movies (All Genres)' },
              { key: 'music', title: 'Music & Soundtracks' },
              { key: 'book', title: 'Books & Non-Fiction' },
            ] as const
          ).map((group) => (
            <div key={group.key}>
              <h3 className="text-xs font-semibold tracking-wide text-[#475569] mb-2.5">
                {group.title}
              </h3>
              <div className="flex flex-wrap gap-2">
                {ALL_GENRES[group.key].map((genre) => {
                  const active = favoriteGenres.includes(genre);
                  return (
                    <button
                      key={genre}
                      type="button"
                      onClick={() => onToggleGenre(genre)}
                      className={`inline-flex items-center gap-1.5 rounded-xl border px-3 py-1.5 text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap ${
                        active
                          ? 'bg-[#EFF6FF] text-[#1A73E8] border-[#1A73E8]'
                          : 'border-[#CBD5E1] bg-white text-[#334155] hover:border-[#1A73E8]'
                      }`}
                    >
                      {active && <Check className="w-3.5 h-3.5 text-[#FBBC04] shrink-0" />}
                      <span>{genre}</span>
                    </button>
                  );
                })}
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* Tailored Cross-Media Trio */}
      <section>
        <div className="mb-4">
          <h2 className="font-display text-lg font-bold text-[#0F172A]">
            Top Tailored Pick per Medium ({activeMood})
          </h2>
          <p className="text-sm text-[#475569]">
            Highest-scoring movie, song/album, and book based on your saved categories and active mood.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
          {trio.map((rec) => (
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
      </section>

      {/* Real-Time Rating Updates Table */}
      <section className="rounded-2xl border border-[#BFDBFE] bg-white overflow-hidden">
        <div className="px-6 py-4 border-b border-[#E2E8F0] bg-[#F8FAFF] flex items-center justify-between gap-4">
          <div>
            <h2 className="font-display text-lg font-bold text-[#0F172A]">
              Real-Time Rating Consensus
            </h2>
            <p className="text-xs text-[#475569]">
              Live community rating averages synchronized across Firestore sessions.
            </p>
          </div>
          <span className="font-mono text-xs text-[#1A73E8] font-semibold">
            {isSignedIn ? 'Live Firestore Stream' : 'Local Preview Mode'}
          </span>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="bg-[#F8FAFF] text-xs text-[#475569] border-b border-[#E2E8F0]">
              <tr>
                <th className="px-6 py-3 font-semibold">Title</th>
                <th className="px-4 py-3 font-semibold">Medium</th>
                <th className="px-4 py-3 font-semibold">Critic Source</th>
                <th className="px-4 py-3 font-semibold">Latest Mood</th>
                <th className="px-4 py-3 font-semibold text-right">Community Rating</th>
                <th className="px-6 py-3 font-semibold text-right">Live Votes</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#F1F5F9]">
              {liveActivityRows.map(({ rec, liveVotes, lastMood }) => (
                <tr
                  key={rec.item.id}
                  onClick={() => onSelect(rec)}
                  className="hover:bg-[#EFF6FF]/60 transition-colors cursor-pointer"
                >
                  <td className="px-6 py-3 font-semibold text-[#0F172A]">
                    {rec.item.title}
                  </td>
                  <td className="px-4 py-3 text-[#475569] capitalize">
                    {rec.item.mediaType}
                  </td>
                  <td className="px-4 py-3 text-xs text-[#475569]">
                    {rec.item.recommendationSource}
                  </td>
                  <td className="px-4 py-3 text-xs font-medium text-[#1A73E8]">{lastMood}</td>
                  <td className="px-4 py-3 text-right font-mono tabular-nums text-[#0F172A]">
                    <span className="inline-flex items-center gap-1 justify-end">
                      <Star className="w-3.5 h-3.5 fill-[#FBBC04] text-[#F9AB00]" />
                      {rec.communityRating.toFixed(2)}
                    </span>
                  </td>
                  <td className="px-6 py-3 text-right font-mono tabular-nums text-[#475569]">
                    {rec.communityRatingCount} ({liveVotes} live)
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
};
