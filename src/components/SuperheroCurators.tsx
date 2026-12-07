import React, { useState } from 'react';
import { Disc3, Film, Shield, Sparkles, Zap } from 'lucide-react';
import { SUPERHERO_CURATORS } from '../data/catalog';
import { MediaItem, RankedRecommendation, SuperheroCurator } from '../types/media';
import { MediaArtwork } from './MediaArtwork';

interface SuperheroCuratorsProps {
  catalog: MediaItem[];
  rankedMap: Record<string, RankedRecommendation>;
  onSelectItem: (rec: RankedRecommendation) => void;
  onFilterByHeroGenre: (genre: string) => void;
}

function HeroVisualEffect({ theme }: { theme: SuperheroCurator['effectTheme'] }) {
  if (theme === 'lightning') {
    return (
      <svg aria-hidden="true" viewBox="0 0 320 140" className="w-full h-full opacity-55">
        <path
          d="M40 120 L110 72 L95 62 L185 15 L155 68 L175 78 L280 25"
          fill="none"
          stroke="#FBBC04"
          strokeWidth="3"
          strokeLinecap="round"
        />
        <circle cx="185" cy="15" r="24" fill="#1A73E8" fillOpacity="0.35" />
      </svg>
    );
  }
  if (theme === 'reactor') {
    return (
      <svg aria-hidden="true" viewBox="0 0 320 140" className="w-full h-full opacity-60">
        <circle cx="240" cy="70" r="52" fill="none" stroke="#FBBC04" strokeWidth="2.5" strokeDasharray="10 6" />
        <circle cx="240" cy="70" r="34" fill="none" stroke="#60A5FA" strokeWidth="3" />
        <circle cx="240" cy="70" r="14" fill="#93C5FD" fillOpacity="0.7" />
      </svg>
    );
  }
  if (theme === 'web') {
    return (
      <svg aria-hidden="true" viewBox="0 0 320 140" className="w-full h-full opacity-45">
        <line x1="250" y1="0" x2="120" y2="140" stroke="#FFFFFF" strokeWidth="1.5" />
        <line x1="250" y1="0" x2="210" y2="140" stroke="#FFFFFF" strokeWidth="1.5" />
        <line x1="250" y1="0" x2="310" y2="140" stroke="#FBBC04" strokeWidth="2" />
        <circle cx="250" cy="10" r="54" fill="none" stroke="#FFFFFF" strokeWidth="1" />
        <circle cx="250" cy="10" r="96" fill="none" stroke="#FBBC04" strokeWidth="1.5" />
      </svg>
    );
  }
  if (theme === 'batlight') {
    return (
      <svg aria-hidden="true" viewBox="0 0 320 140" className="w-full h-full opacity-55">
        <polygon points="40,140 190,10 280,45 90,140" fill="#FBBC04" fillOpacity="0.28" />
        <ellipse cx="228" cy="34" rx="44" ry="22" fill="#FBBC04" fillOpacity="0.55" />
      </svg>
    );
  }
  if (theme === 'speed') {
    return (
      <svg aria-hidden="true" viewBox="0 0 320 140" className="w-full h-full opacity-65">
        <path d="M10 110 Q130 90 310 35" fill="none" stroke="#FBBC04" strokeWidth="3.5" />
        <path d="M20 128 Q150 105 315 62" fill="none" stroke="#60A5FA" strokeWidth="2.5" />
      </svg>
    );
  }
  if (theme === 'gamma') {
    return (
      <svg aria-hidden="true" viewBox="0 0 320 140" className="w-full h-full opacity-55">
        <circle cx="235" cy="70" r="60" fill="none" stroke="#FBBC04" strokeWidth="2" />
        <circle cx="235" cy="70" r="40" fill="none" stroke="#FFFFFF" strokeWidth="2.5" />
        <circle cx="235" cy="70" r="20" fill="#FBBC04" fillOpacity="0.45" />
      </svg>
    );
  }
  return (
    <svg aria-hidden="true" viewBox="0 0 320 140" className="w-full h-full opacity-55">
      <circle cx="220" cy="70" r="56" fill="none" stroke="#60A5FA" strokeWidth="1.5" />
      <circle cx="220" cy="70" r="36" fill="none" stroke="#FBBC04" strokeWidth="2" />
      <circle cx="220" cy="70" r="16" fill="none" stroke="#FFFFFF" strokeWidth="2" />
      <circle cx="220" cy="70" r="5" fill="#FBBC04" />
    </svg>
  );
}

export const SuperheroCurators: React.FC<SuperheroCuratorsProps> = ({
  catalog,
  rankedMap,
  onSelectItem,
  onFilterByHeroGenre,
}) => {
  const [selectedHeroId, setSelectedHeroId] = useState<string>(SUPERHERO_CURATORS[0].id);

  const activeHero =
    SUPERHERO_CURATORS.find((h) => h.id === selectedHeroId) ?? SUPERHERO_CURATORS[0];

  const heroMovie = catalog.find((m) => m.id === activeHero.featuredMovieId);
  const heroSong = catalog.find((m) => m.id === activeHero.featuredSongId);

  const fallbackRec = (item: MediaItem): RankedRecommendation =>
    rankedMap[item.id] ?? {
      item,
      matchScore: 95,
      cosineSimilarity: 0.88,
      moodAffinity: 0.9,
      genreBoost: 0.5,
      matchedTerms: item.genres,
      communityRating: item.baseRating,
      communityRatingCount: item.baseRatingCount,
    };

  return (
    <section className="rounded-2xl border border-[#BFDBFE] bg-white overflow-hidden shadow-sm">
      <div className="px-6 py-4 border-b border-[#E2E8F0] bg-[#F8FAFF] flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-2.5">
          <div className="flex h-8 w-8 items-center justify-center rounded-xl bg-[#1A73E8] text-[#FBBC04]">
            <Shield className="w-4 h-4" />
          </div>
          <div>
            <h2 className="font-display text-lg font-bold text-[#0F172A]">
              Superhero Curators & Character Cinema Picks
            </h2>
            <p className="text-xs text-[#475569]">
              Select Thor, Iron Man, Spider-Man, Batman, The Flash, Hulk, or Ant-Man for themed movie effects and signature soundtracks.
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={() => onFilterByHeroGenre('Superhero')}
          className="inline-flex items-center gap-1.5 rounded-xl bg-[#FEF7E0] border border-[#FBBC04] px-3 py-1.5 text-xs font-semibold text-[#92400E] hover:bg-[#FDE68A] transition-colors cursor-pointer"
        >
          <Zap className="w-3.5 h-3.5 text-[#D97706]" />
          <span>Browse All Superhero Films</span>
        </button>
      </div>

      {/* 7 Character Selector Buttons */}
      <div className="px-6 pt-4 pb-3 flex items-center gap-2 overflow-x-auto border-b border-[#F1F5F9]">
        {SUPERHERO_CURATORS.map((hero) => {
          const active = hero.id === activeHero.id;
          return (
            <button
              key={hero.id}
              type="button"
              onClick={() => setSelectedHeroId(hero.id)}
              className={`inline-flex items-center gap-2 rounded-xl px-3.5 py-2 text-xs font-semibold transition-all whitespace-nowrap shrink-0 cursor-pointer border ${
                active
                  ? 'bg-[#1A73E8] text-white border-[#1A73E8] shadow-sm -translate-y-0.5'
                  : 'bg-white text-[#1E293B] border-[#CBD5E1] hover:border-[#1A73E8] hover:bg-[#EFF6FF]'
              }`}
            >
              <span
                className="h-2.5 w-2.5 rounded-full shrink-0"
                style={{ backgroundColor: active ? '#FBBC04' : hero.accentBlue }}
                aria-hidden="true"
              />
              <span>{hero.heroName}</span>
            </button>
          );
        })}
      </div>

      {/* Active Hero Showcase with Thematic Banner & Effects */}
      <div className="p-6 grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
        {/* Character Banner Card */}
        <div className="lg:col-span-5 relative overflow-hidden rounded-2xl border border-[#1E3A8A]/20 min-h-[220px] flex flex-col justify-between p-6 text-white bg-gradient-to-br from-[#0B57D0] via-[#1A73E8] to-[#0F172A]">
          {activeHero.bannerImage && (
            <img
              src={activeHero.bannerImage}
              alt={`${activeHero.heroName} thematic cinema banner`}
              referrerPolicy="no-referrer"
              className="absolute inset-0 h-full w-full object-cover opacity-50 transition-opacity duration-300"
            />
          )}
          <div
            aria-hidden="true"
            className="absolute inset-0 bg-gradient-to-t from-[#0F172A]/90 via-[#0F172A]/45 to-[#0B57D0]/40"
          />
          <div className="pointer-events-none absolute inset-0">
            <HeroVisualEffect theme={activeHero.effectTheme} />
          </div>

          <div className="relative z-10 flex items-center justify-between text-xs font-medium">
            <span className="inline-flex items-center gap-1.5 text-[#FBBC04] font-semibold">
              <Sparkles className="w-3.5 h-3.5" />
              <span>{activeHero.alterEgo}</span>
            </span>
            <span className="font-mono text-white/80 uppercase tracking-wider text-[11px]">
              {activeHero.effectTheme} mode
            </span>
          </div>

          <div className="relative z-10 mt-8">
            <h3 className="font-display text-2xl font-bold text-white">
              {activeHero.heroName}
            </h3>
            <p className="mt-0.5 text-xs font-semibold text-[#FBBC04]">
              {activeHero.titleTagline}
            </p>
            <p className="mt-3 text-sm text-white/90 leading-relaxed">
              “{activeHero.quote}”
            </p>
          </div>
        </div>

        {/* Hero's Movie & Signature Song Picks */}
        <div className="lg:col-span-7 grid grid-cols-1 sm:grid-cols-2 gap-4">
          {heroMovie && (
            <div
              onClick={() => onSelectItem(fallbackRec(heroMovie))}
              className="group flex flex-col overflow-hidden rounded-2xl border border-[#CBD5E1] bg-white hover:border-[#1A73E8] hover:shadow-md transition-all cursor-pointer"
            >
              <MediaArtwork item={heroMovie} className="h-40 w-full" />
              <div className="p-4 flex flex-col flex-1 justify-between">
                <div>
                  <div className="flex items-center gap-1.5 text-xs font-semibold text-[#1A73E8]">
                    <Film className="w-3.5 h-3.5" />
                    <span>{activeHero.heroName}’s Movie Pick</span>
                  </div>
                  <h4 className="mt-1.5 font-display text-base font-bold text-[#0F172A] group-hover:text-[#1A73E8]">
                    {heroMovie.title}
                  </h4>
                  <p className="mt-1 text-xs text-[#475569] line-clamp-2">
                    {heroMovie.spoilerFreeHook}
                  </p>
                </div>
                <div className="mt-3 pt-2.5 border-t border-[#F1F5F9] flex items-center justify-between text-xs">
                  <span className="text-[#64748B] truncate">{heroMovie.genres.join(' · ')}</span>
                  <span className="font-mono font-semibold text-[#D97706] tabular-nums shrink-0 ml-2">
                    ★ {heroMovie.baseRating.toFixed(1)}
                  </span>
                </div>
              </div>
            </div>
          )}

          {heroSong && (
            <div
              onClick={() => onSelectItem(fallbackRec(heroSong))}
              className="group flex flex-col overflow-hidden rounded-2xl border border-[#CBD5E1] bg-white hover:border-[#FBBC04] hover:shadow-md transition-all cursor-pointer"
            >
              <MediaArtwork item={heroSong} className="h-40 w-full" />
              <div className="p-4 flex flex-col flex-1 justify-between">
                <div>
                  <div className="flex items-center gap-1.5 text-xs font-semibold text-[#B45309]">
                    <Disc3 className="w-3.5 h-3.5 text-[#F9AB00]" />
                    <span>{activeHero.heroName}’s Theme Song</span>
                  </div>
                  <h4 className="mt-1.5 font-display text-base font-bold text-[#0F172A] group-hover:text-[#1A73E8]">
                    {heroSong.title}
                  </h4>
                  <p className="mt-1 text-xs text-[#475569] line-clamp-2">
                    {heroSong.spoilerFreeHook}
                  </p>
                </div>
                <div className="mt-3 pt-2.5 border-t border-[#F1F5F9] flex items-center justify-between text-xs">
                  <span className="text-[#64748B] truncate">{heroSong.creatorName}</span>
                  <span className="font-mono font-semibold text-[#1A73E8] tabular-nums shrink-0 ml-2">
                    {heroSong.durationOrLength.split('·')[0]}
                  </span>
                </div>
              </div>
            </div>
          )}
        </div>
      </div>
    </section>
  );
};
