import React from 'react';
import { ArrowUpRight, Bookmark, Eye, MessageSquare } from 'lucide-react';
import { RankedRecommendation } from '../types/media';
import { MediaArtwork } from './MediaArtwork';
import { StarRating } from './StarRating';

interface MediaCardProps {
  recommendation: RankedRecommendation;
  isSaved: boolean;
  isWatched: boolean;
  userRating?: number;
  onToggleSave: (itemId: string) => void;
  onToggleWatched: (itemId: string) => void;
  onRate: (itemId: string, score: number) => void;
  onSelect: (recommendation: RankedRecommendation) => void;
}

export const MediaCard: React.FC<MediaCardProps> = ({
  recommendation,
  isSaved,
  isWatched,
  userRating,
  onToggleSave,
  onToggleWatched,
  onRate,
  onSelect,
}) => {
  const {
    item,
    matchScore,
    communityRating,
    communityRatingCount,
  } = recommendation;

  const typeLabel =
    item.mediaType === 'movie'
      ? 'Movie'
      : item.mediaType === 'music'
        ? 'Music'
        : 'Book';

  return (
    <article
      onClick={() => onSelect(recommendation)}
      className="group flex flex-col overflow-hidden rounded-2xl border border-[#CBD5E1] bg-white transition-all duration-200 hover:-translate-y-0.5 hover:border-[#1A73E8] hover:shadow-md cursor-pointer"
    >
      <MediaArtwork item={item} className="aspect-[16/10] w-full shrink-0" />

      <div className="flex flex-1 flex-col p-5">
        {/* Clean unboxed metadata line */}
        <div className="flex items-center justify-between gap-2 text-xs text-[#475569]">
          <span className="truncate">
            {typeLabel} · {item.language} · {item.genres.slice(0, 2).join(' / ')}
            {item.superheroTag ? ` · ${item.superheroTag}` : ''}
          </span>
          <span className="font-mono font-semibold text-[#1A73E8] tabular-nums shrink-0">
            {matchScore}% match
          </span>
        </div>

        <h3 className="mt-2 font-display text-lg font-bold leading-snug text-[#0F172A] group-hover:text-[#1A73E8] transition-colors">
          {item.title}
        </h3>

        <p className="mt-1 text-xs font-medium text-[#475569] truncate">
          {item.creatorRole}: <span className="text-[#0F172A]">{item.creatorName}</span>
        </p>

        <p className="mt-2.5 text-sm leading-relaxed text-[#334155] line-clamp-2">
          {item.spoilerFreeHook}
        </p>

        <div className="mt-3 text-xs text-[#475569] truncate">
          <span className="font-semibold text-[#0F172A]">Cast / Key: </span>
          {item.keyDetails.castOrFeaturing}
        </div>

        <div className="mt-3 pt-3 border-t border-[#E2E8F0] text-xs text-[#475569] flex items-center justify-between gap-2">
          <span className="truncate" title={item.recommendationSource}>
            Source: <span className="text-[#1A73E8] font-medium">{item.recommendationSource}</span>
          </span>
          <span className="font-mono tabular-nums shrink-0 text-[#B45309] font-semibold">
            {item.criticScoreLabel}
          </span>
        </div>

        <div className="mt-auto pt-3 flex items-center justify-between gap-2">
          <div className="flex-1 min-w-0">
            <StarRating
              compact
              communityRating={communityRating}
              communityCount={communityRatingCount}
              userRating={userRating}
              onRate={(score) => onRate(item.id, score)}
            />
          </div>

          <div className="flex items-center gap-1 shrink-0">
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                onToggleWatched(item.id);
              }}
              aria-label={isWatched ? 'Remove from watched' : 'Mark as watched'}
              title={isWatched ? 'Watched (click to remove)' : 'Mark as watched'}
              className={`p-2 rounded-xl transition-colors cursor-pointer ${
                isWatched
                  ? 'bg-[#EFF6FF] text-[#1A73E8]'
                  : 'text-[#475569] hover:bg-[#EFF6FF] hover:text-[#1A73E8]'
              }`}
            >
              <Eye className="w-4 h-4" />
            </button>

            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                onSelect(recommendation);
              }}
              aria-label={`Rate or comment on ${item.title}`}
              className="p-2 rounded-xl text-[#475569] hover:bg-[#EFF6FF] hover:text-[#1A73E8] transition-colors cursor-pointer"
            >
              <MessageSquare className="w-4 h-4" />
            </button>

            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                onToggleSave(item.id);
              }}
              aria-label={isSaved ? 'Remove from saved' : 'Save recommendation'}
              title={isSaved ? 'Saved' : 'Save to shortlist'}
              className={`p-2 rounded-xl transition-colors cursor-pointer ${
                isSaved
                  ? 'bg-[#FEF7E0] text-[#B45309]'
                  : 'text-[#475569] hover:bg-[#EFF6FF] hover:text-[#1A73E8]'
              }`}
            >
              <Bookmark className={`w-4 h-4 ${isSaved ? 'fill-[#FBBC04] text-[#F9AB00]' : ''}`} />
            </button>

            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                onSelect(recommendation);
              }}
              aria-label={`Open details for ${item.title}`}
              className="p-2 rounded-xl text-[#475569] hover:bg-[#EFF6FF] hover:text-[#1A73E8] transition-colors cursor-pointer"
            >
              <ArrowUpRight className="w-4 h-4" />
            </button>
          </div>
        </div>
      </div>
    </article>
  );
};
