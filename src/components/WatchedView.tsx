import React, { useMemo, useState } from 'react';
import { CheckCircle2, Eye, Plus, Star } from 'lucide-react';
import { MEDIA_CATALOG } from '../data/catalog';
import { RankedRecommendation } from '../types/media';
import { GenrePieChart } from './GenrePieChart';
import { MediaCard } from './MediaCard';

interface WatchedViewProps {
  watchedItemIds: string[];
  savedItemIds: string[];
  favoriteGenres: string[];
  userRatingsMap: Record<string, number>;
  unfilteredRanked: RankedRecommendation[];
  onToggleWatched: (itemId: string) => void;
  onToggleSave: (itemId: string) => void;
  onRate: (itemId: string, score: number) => void;
  onSelect: (rec: RankedRecommendation) => void;
  onBrowseCatalog: () => void;
}

export const WatchedView: React.FC<WatchedViewProps> = ({
  watchedItemIds,
  savedItemIds,
  favoriteGenres,
  userRatingsMap,
  unfilteredRanked,
  onToggleWatched,
  onToggleSave,
  onRate,
  onSelect,
  onBrowseCatalog,
}) => {
  const [chartScope, setChartScope] = useState<'watched' | 'interests'>('watched');
  const [quickAddId, setQuickAddId] = useState<string>('');

  const watchedRanked = useMemo(
    () => unfilteredRanked.filter((rec) => watchedItemIds.includes(rec.item.id)),
    [unfilteredRanked, watchedItemIds]
  );

  const unwatchedOptions = useMemo(
    () =>
      MEDIA_CATALOG.filter((item) => !watchedItemIds.includes(item.id)).sort((a, b) =>
        a.title.localeCompare(b.title)
      ),
    [watchedItemIds]
  );

  const watchedGenreCounts = useMemo(() => {
    const counts: Record<string, number> = {};
    watchedRanked.forEach(({ item }) => {
      item.genres.forEach((g) => {
        counts[g] = (counts[g] ?? 0) + 1;
      });
    });
    return counts;
  }, [watchedRanked]);

  const combinedInterestCounts = useMemo(() => {
    const counts: Record<string, number> = {};
    // Weight watched items, saved items, and explicit favorite genres
    unfilteredRanked.forEach(({ item }) => {
      const isWatched = watchedItemIds.includes(item.id);
      const isSaved = savedItemIds.includes(item.id);
      if (isWatched || isSaved) {
        item.genres.forEach((g) => {
          counts[g] = (counts[g] ?? 0) + (isWatched ? 2 : 1);
        });
      }
    });
    favoriteGenres.forEach((g) => {
      counts[g] = (counts[g] ?? 0) + 1;
    });
    return counts;
  }, [unfilteredRanked, watchedItemIds, savedItemIds, favoriteGenres]);

  const activeGenreCounts =
    chartScope === 'watched' ? watchedGenreCounts : combinedInterestCounts;

  const topGenreEntry = useMemo(() => {
    const sorted = Object.entries(activeGenreCounts).sort((a, b) => b[1] - a[1]);
    return sorted[0]?.[0] ?? 'None yet';
  }, [activeGenreCounts]);

  const avgWatchedRating = useMemo(() => {
    const ratedWatched = watchedRanked
      .map((r) => userRatingsMap[r.item.id])
      .filter((v): v is number => typeof v === 'number');
    if (ratedWatched.length === 0) return '—';
    const avg = ratedWatched.reduce((s, n) => s + n, 0) / ratedWatched.length;
    return avg.toFixed(1);
  }, [watchedRanked, userRatingsMap]);

  const distinctLanguages = useMemo(() => {
    return new Set(watchedRanked.map((r) => r.item.language)).size;
  }, [watchedRanked]);

  const handleQuickAdd = () => {
    if (!quickAddId) return;
    onToggleWatched(quickAddId);
    setQuickAddId('');
  };

  return (
    <div className="space-y-8">
      {/* Header */}
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl md:text-3xl font-bold text-[#0F172A]">
            Watched History & Genre Interest Chart
          </h1>
          <p className="mt-1 text-sm text-[#475569]">
            Keep track of every movie and song you watched, rate each one, and explore your multi-color genre breakdown.
          </p>
        </div>

        {/* Quick-Add Watched Title */}
        {unwatchedOptions.length > 0 && (
          <div className="flex items-center gap-2">
            <select
              value={quickAddId}
              onChange={(e) => setQuickAddId(e.target.value)}
              aria-label="Select a movie or song to mark as watched"
              className="rounded-xl border border-[#CBD5E1] bg-white px-3 py-2 text-xs font-medium text-[#0F172A] focus:border-[#1A73E8] focus:outline-none max-w-[230px]"
            >
              <option value="">+ Quick mark watched...</option>
              {unwatchedOptions.map((item) => (
                <option key={item.id} value={item.id}>
                  {item.title} ({item.language})
                </option>
              ))}
            </select>
            <button
              type="button"
              disabled={!quickAddId}
              onClick={handleQuickAdd}
              className="inline-flex items-center gap-1 rounded-xl bg-[#1A73E8] px-3.5 py-2 text-xs font-semibold text-white hover:bg-[#0B57D0] disabled:opacity-50 cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5 text-[#FBBC04]" />
              <span>Add</span>
            </button>
          </div>
        )}
      </div>

      {/* 4-Card Summary */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="rounded-2xl border border-[#BFDBFE] bg-white p-5">
          <div className="text-xs font-semibold text-[#475569]">Watched Titles</div>
          <div className="mt-2 font-mono text-2xl font-bold text-[#1A73E8] tabular-nums">
            {watchedRanked.length}
          </div>
          <div className="mt-1 text-xs text-[#64748B]">Movies, music & books</div>
        </div>

        <div className="rounded-2xl border border-[#FDE68A] bg-[#FEF7E0] p-5">
          <div className="text-xs font-semibold text-[#92400E]">Your Avg Rating</div>
          <div className="mt-2 font-mono text-2xl font-bold text-[#B45309] tabular-nums flex items-center gap-1.5">
            <span>{avgWatchedRating}</span>
            <Star className="w-5 h-5 fill-[#FBBC04] text-[#F9AB00]" />
          </div>
          <div className="mt-1 text-xs text-[#92400E]">Across watched titles</div>
        </div>

        <div className="rounded-2xl border border-[#BFDBFE] bg-white p-5">
          <div className="text-xs font-semibold text-[#475569]">Top Interest Genre</div>
          <div className="mt-2 font-display text-xl font-bold text-[#0F172A] truncate">
            {topGenreEntry}
          </div>
          <div className="mt-1 text-xs text-[#64748B]">Leading chart slice</div>
        </div>

        <div className="rounded-2xl border border-[#1A73E8] bg-[#1A73E8] p-5 text-white">
          <div className="text-xs font-semibold text-white/85">Languages Explored</div>
          <div className="mt-2 font-mono text-2xl font-bold text-[#FBBC04] tabular-nums">
            {distinctLanguages}
          </div>
          <div className="mt-1 text-xs text-white/80">Global cinema reach</div>
        </div>
      </div>

      {/* Multi-Color Pie Chart + Scope Switcher */}
      <div className="space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <span className="text-xs font-semibold uppercase tracking-wide text-[#1A73E8]">
            Chart View Mode
          </span>
          <div className="inline-flex rounded-xl bg-[#E2E8F0]/70 p-1">
            <button
              type="button"
              onClick={() => setChartScope('watched')}
              className={`rounded-lg px-3 py-1.5 text-xs font-semibold transition-colors cursor-pointer ${
                chartScope === 'watched'
                  ? 'bg-[#1A73E8] text-white'
                  : 'text-[#475569] hover:text-[#0F172A]'
              }`}
            >
              Watched Genres Only
            </button>
            <button
              type="button"
              onClick={() => setChartScope('interests')}
              className={`rounded-lg px-3 py-1.5 text-xs font-semibold transition-colors cursor-pointer ${
                chartScope === 'interests'
                  ? 'bg-[#1A73E8] text-white'
                  : 'text-[#475569] hover:text-[#0F172A]'
              }`}
            >
              All Interests (Watched + Saved + Favorites)
            </button>
          </div>
        </div>

        <GenrePieChart
          genreCounts={activeGenreCounts}
          title={
            chartScope === 'watched'
              ? 'Your Watched Movies & Music Genre Pie Chart'
              : 'Your Overall Taste & Interest Genre Pie Chart'
          }
          subtitle="Every genre has its own dedicated color. Hover or tap any slice to inspect your breakdown."
        />
      </div>

      {/* Watched Titles Grid with Direct Star Rating */}
      {watchedRanked.length > 0 ? (
        <section>
          <div className="mb-4 flex items-center justify-between">
            <h2 className="font-display text-xl font-bold text-[#0F172A] flex items-center gap-2">
              <CheckCircle2 className="w-5 h-5 text-[#1A73E8]" />
              <span>Watched Titles ({watchedRanked.length})</span>
            </h2>
            <span className="text-xs text-[#475569]">
              Click stars on any card to update your personal rating
            </span>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-5">
            {watchedRanked.map((rec) => (
              <MediaCard
                key={rec.item.id}
                recommendation={rec}
                isSaved={savedItemIds.includes(rec.item.id)}
                isWatched
                userRating={userRatingsMap[rec.item.id]}
                onToggleSave={onToggleSave}
                onToggleWatched={onToggleWatched}
                onRate={onRate}
                onSelect={onSelect}
              />
            ))}
          </div>
        </section>
      ) : (
        <div className="rounded-2xl border border-[#CBD5E1] bg-white p-10 text-center">
          <Eye className="w-8 h-8 text-[#1A73E8] mx-auto mb-2" />
          <h2 className="font-display text-lg font-bold text-[#0F172A]">
            No watched movies or songs logged yet
          </h2>
          <p className="mt-1 text-sm text-[#475569]">
            Click the Watched button on any card or pick a title above to track your history and rate it.
          </p>
          <button
            type="button"
            onClick={onBrowseCatalog}
            className="mt-4 rounded-xl bg-[#FBBC04] px-4 py-2 text-sm font-bold text-[#0F172A] hover:bg-[#F9AB00] cursor-pointer"
          >
            Browse Global Catalog
          </button>
        </div>
      )}
    </div>
  );
};
