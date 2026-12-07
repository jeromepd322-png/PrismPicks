import React, { useState } from 'react';
import { Star } from 'lucide-react';

interface StarRatingProps {
  communityRating: number;
  communityCount: number;
  userRating?: number;
  onRate: (score: number) => void;
  disabled?: boolean;
  compact?: boolean;
}

export const StarRating: React.FC<StarRatingProps> = ({
  communityRating,
  communityCount,
  userRating,
  onRate,
  disabled = false,
  compact = false,
}) => {
  const [hoverScore, setHoverScore] = useState<number | null>(null);
  const activeDisplay = hoverScore ?? userRating ?? Math.round(communityRating);

  return (
    <div className="flex items-center justify-between gap-2">
      <div
        className="flex items-center"
        role="group"
        aria-label="Rate this recommendation"
        onMouseLeave={() => setHoverScore(null)}
      >
        {[1, 2, 3, 4, 5].map((star) => {
          const filled = star <= activeDisplay;
          const isUserVote = hoverScore === null && userRating !== undefined && star <= userRating;
          return (
            <button
              key={star}
              type="button"
              disabled={disabled}
              onClick={(e) => {
                e.stopPropagation();
                onRate(star);
              }}
              onMouseEnter={() => setHoverScore(star)}
              aria-label={`Rate ${star} out of 5 stars`}
              className={`p-1 rounded-md transition-transform duration-150 focus-visible:outline-2 focus-visible:outline-[#1A73E8] ${
                disabled ? 'opacity-60 cursor-not-allowed' : 'hover:scale-110 cursor-pointer'
              }`}
            >
              <Star
                className={`${compact ? 'w-4 h-4' : 'w-4.5 h-4.5'} transition-colors ${
                  filled
                    ? isUserVote
                      ? 'fill-[#1A73E8] text-[#1A73E8]'
                      : 'fill-[#FBBC04] text-[#FBBC04]'
                    : 'fill-transparent text-[#BDC1C6]'
                }`}
              />
            </button>
          );
        })}
      </div>

      <div className="flex items-center gap-1.5 text-xs text-[#5F6368] font-mono tabular-nums shrink-0">
        <span className="font-semibold text-[#202124]">
          {communityRating.toFixed(1)}
        </span>
        <span>({communityCount})</span>
      </div>
    </div>
  );
};
