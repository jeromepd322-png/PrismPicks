import React, { useMemo } from 'react';
import { ArrowRight, Disc3, Film, Sparkles } from 'lucide-react';
import { recommendFromFavoriteMovie } from '../engine/recommender';
import { MediaItem, MediaStatsRecord, RankedRecommendation } from '../types/media';
import { MediaArtwork } from './MediaArtwork';

interface FavoriteMovieChainProps {
  catalog: MediaItem[];
  statsMap: Record<string, MediaStatsRecord>;
  selectedMovieId: string;
  onChangeMovieId: (movieId: string) => void;
  onSelectItem: (rec: RankedRecommendation) => void;
}

export const FavoriteMovieChain: React.FC<FavoriteMovieChainProps> = ({
  catalog,
  statsMap,
  selectedMovieId,
  onChangeMovieId,
  onSelectItem,
}) => {
  const movieOptions = useMemo(
    () => catalog.filter((m) => m.mediaType === 'movie'),
    [catalog]
  );

  const { sourceMovie, relatedMovies, relatedSongs } = useMemo(
    () =>
      recommendFromFavoriteMovie({
        favoriteMovieId: selectedMovieId,
        catalog,
        statsMap,
      }),
    [selectedMovieId, catalog, statsMap]
  );

  if (!sourceMovie) return null;

  return (
    <section className="rounded-2xl border border-[#BFDBFE] bg-white p-6 shadow-sm space-y-5">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 border-b border-[#E2E8F0] pb-4">
        <div>
          <div className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#1A73E8]">
            <Sparkles className="w-3.5 h-3.5 text-[#FBBC04]" />
            <span>Movie-to-Movie & Movie-to-Song Engine</span>
          </div>
          <h2 className="mt-1 font-display text-xl font-bold text-[#0F172A]">
            Pick Your Favorite Movie → Next Related Movie & Song
          </h2>
          <p className="text-xs text-[#475569] mt-0.5">
            Select any favorite film below to compute the closest next movies and matching songs via TF-IDF cosine similarity.
          </p>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <label htmlFor="favorite-movie-select" className="text-xs font-semibold text-[#475569]">
            Favorite Movie:
          </label>
          <select
            id="favorite-movie-select"
            value={selectedMovieId}
            onChange={(e) => onChangeMovieId(e.target.value)}
            className="rounded-xl border border-[#1A73E8]/40 bg-[#F8FAFF] px-3.5 py-2 text-sm font-semibold text-[#0F172A] focus:border-[#1A73E8] focus:outline-none cursor-pointer"
          >
            {movieOptions.map((m) => (
              <option key={m.id} value={m.id}>
                {m.title} ({m.year}) — {m.genres[0]}
              </option>
            ))}
          </select>
        </div>
      </div>

      {/* Quick movie selector strip */}
      <div className="flex items-center gap-2 overflow-x-auto pb-1">
        {movieOptions.slice(0, 10).map((m) => {
          const active = m.id === selectedMovieId;
          return (
            <button
              key={m.id}
              type="button"
              onClick={() => onChangeMovieId(m.id)}
              className={`rounded-lg px-3 py-1.5 text-xs font-medium whitespace-nowrap shrink-0 transition-colors cursor-pointer border ${
                active
                  ? 'bg-[#FEF7E0] border-[#FBBC04] text-[#92400E] font-semibold'
                  : 'bg-[#F8FAFF] border-[#E2E8F0] text-[#475569] hover:border-[#1A73E8] hover:text-[#1A73E8]'
              }`}
            >
              {m.title}
            </button>
          );
        })}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-stretch">
        {/* Selected Source Movie */}
        <div className="lg:col-span-4 rounded-2xl border border-[#1A73E8]/30 bg-[#F8FAFF] p-4 flex flex-col justify-between">
          <div>
            <div className="text-xs font-semibold text-[#1A73E8] mb-2">
              Your Selected Favorite
            </div>
            <div className="overflow-hidden rounded-xl border border-[#CBD5E1]">
              <MediaArtwork item={sourceMovie} className="h-44 w-full" />
            </div>
            <h3 className="mt-3 font-display text-lg font-bold text-[#0F172A]">
              {sourceMovie.title}
            </h3>
            <p className="text-xs text-[#475569] mt-0.5">
              Dir. {sourceMovie.creatorName} · {sourceMovie.genres.join(' / ')}
            </p>
            <p className="mt-2 text-xs text-[#334155] leading-relaxed line-clamp-3">
              {sourceMovie.spoilerFreeHook}
            </p>
          </div>
          <div className="mt-3 pt-2.5 border-t border-[#E2E8F0] text-xs font-medium text-[#1A73E8] flex items-center gap-1">
            <span>Matching next picks</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </div>
        </div>

        {/* Next Related Movies */}
        <div className="lg:col-span-4 space-y-3">
          <div className="flex items-center gap-1.5 text-xs font-semibold text-[#1A73E8]">
            <Film className="w-4 h-4" />
            <span>Next Related Movies</span>
          </div>
          <div className="space-y-3">
            {relatedMovies.map((rec) => (
              <div
                key={rec.item.id}
                onClick={() => onSelectItem(rec)}
                className="group flex items-center gap-3 rounded-xl border border-[#E2E8F0] bg-white p-2.5 hover:border-[#1A73E8] hover:shadow-sm transition-all cursor-pointer"
              >
                <MediaArtwork item={rec.item} className="h-18 w-24 rounded-lg shrink-0" />
                <div className="min-w-0 flex-1">
                  <div className="flex items-center justify-between gap-2 text-[11px]">
                    <span className="text-[#64748B] truncate">{rec.item.genres.join(' · ')}</span>
                    <span className="font-mono font-semibold text-[#1A73E8] tabular-nums shrink-0">
                      {rec.matchScore}%
                    </span>
                  </div>
                  <h4 className="mt-0.5 font-display text-sm font-bold text-[#0F172A] truncate group-hover:text-[#1A73E8]">
                    {rec.item.title}
                  </h4>
                  <p className="text-[11px] text-[#475569] truncate">
                    Dir. {rec.item.creatorName}
                  </p>
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      onChangeMovieId(rec.item.id);
                    }}
                    className="mt-1 text-[11px] font-semibold text-[#1A73E8] hover:underline cursor-pointer"
                  >
                    Chain from this movie
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Related Songs & Soundtracks */}
        <div className="lg:col-span-4 space-y-3">
          <div className="flex items-center gap-1.5 text-xs font-semibold text-[#B45309]">
            <Disc3 className="w-4 h-4 text-[#F9AB00]" />
            <span>Related Songs & Soundtracks</span>
          </div>
          <div className="space-y-3">
            {relatedSongs.map((rec) => (
              <div
                key={rec.item.id}
                onClick={() => onSelectItem(rec)}
                className="group flex items-center gap-3 rounded-xl border border-[#E2E8F0] bg-white p-2.5 hover:border-[#FBBC04] hover:shadow-sm transition-all cursor-pointer"
              >
                <MediaArtwork item={rec.item} className="h-18 w-24 rounded-lg shrink-0" />
                <div className="min-w-0 flex-1">
                  <div className="flex items-center justify-between gap-2 text-[11px]">
                    <span className="text-[#64748B] truncate">{rec.item.genres.join(' · ')}</span>
                    <span className="font-mono font-semibold text-[#D97706] tabular-nums shrink-0">
                      {rec.matchScore}%
                    </span>
                  </div>
                  <h4 className="mt-0.5 font-display text-sm font-bold text-[#0F172A] truncate group-hover:text-[#1A73E8]">
                    {rec.item.title}
                  </h4>
                  <p className="text-[11px] text-[#475569] truncate">
                    {rec.item.creatorName}
                  </p>
                  <span className="mt-1 inline-block text-[11px] text-[#64748B] truncate max-w-full">
                    {rec.item.recommendationSource}
                  </span>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
};
