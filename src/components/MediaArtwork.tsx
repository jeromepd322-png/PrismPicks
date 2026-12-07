import React, { useEffect, useState } from 'react';
import { BookOpen, Disc3, Film } from 'lucide-react';
import { LiveEnrichment, MediaItem } from '../types/media';

interface MediaArtworkProps {
  item: MediaItem;
  className?: string;
  preferRealBanner?: boolean;
}

const BANNER_CACHE_KEY = 'prismpicks_banner_urls_v1';
const memoryBannerCache = new Map<string, string>();

function readBannerCache(id: string): string | null {
  if (memoryBannerCache.has(id)) return memoryBannerCache.get(id) ?? null;
  try {
    const raw = localStorage.getItem(BANNER_CACHE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Record<string, string>;
    if (parsed[id]) {
      memoryBannerCache.set(id, parsed[id]);
      return parsed[id];
    }
  } catch {
    // Ignore storage errors
  }
  return null;
}

function writeBannerCache(id: string, url: string) {
  memoryBannerCache.set(id, url);
  try {
    const raw = localStorage.getItem(BANNER_CACHE_KEY);
    const parsed = raw ? (JSON.parse(raw) as Record<string, string>) : {};
    parsed[id] = url;
    localStorage.setItem(BANNER_CACHE_KEY, JSON.stringify(parsed));
  } catch {
    // Ignore storage errors
  }
}

export const MediaArtwork: React.FC<MediaArtworkProps> = ({
  item,
  className = '',
  preferRealBanner = true,
}) => {
  const [liveBannerUrl, setLiveBannerUrl] = useState<string | null>(() =>
    preferRealBanner ? readBannerCache(item.id) : null
  );
  const [liveImgFailed, setLiveImgFailed] = useState(false);
  const [localImgFailed, setLocalImgFailed] = useState(false);

  useEffect(() => {
    setLiveImgFailed(false);
    setLocalImgFailed(false);

    if (!preferRealBanner) return;

    const cached = readBannerCache(item.id);
    if (cached) {
      setLiveBannerUrl(cached);
      return;
    }

    if (typeof navigator !== 'undefined' && !navigator.onLine) return;

    let cancelled = false;
    const params = new URLSearchParams({
      title: item.title,
      type: item.mediaType,
      creator: item.creatorName,
    });
    if (item.wikiSlug) params.set('wikiSlug', item.wikiSlug);

    fetch(`/api/media/enrich?${params.toString()}`)
      .then((res) => (res.ok ? res.json() : null))
      .then((data: LiveEnrichment | null) => {
        if (cancelled || !data?.bannerUrl) return;
        writeBannerCache(item.id, data.bannerUrl);
        setLiveBannerUrl(data.bannerUrl);
      })
      .catch(() => {
        // Offline fallback handled cleanly
      });

    return () => {
      cancelled = true;
    };
  }, [item.id, item.title, item.mediaType, item.creatorName, item.wikiSlug, preferRealBanner]);

  const activeImgSrc =
    preferRealBanner && liveBannerUrl && !liveImgFailed
      ? liveBannerUrl
      : item.posterImage && !localImgFailed
        ? item.posterImage
        : null;

  if (activeImgSrc) {
    const isUsingLive = preferRealBanner && liveBannerUrl && !liveImgFailed;
    return (
      <div className={`relative overflow-hidden bg-[#0F172A] ${className}`}>
        {/* Atmospheric blurred stage so non-matching aspect ratios never look stretched or boxed */}
        <img
          src={activeImgSrc}
          alt=""
          aria-hidden="true"
          referrerPolicy="no-referrer"
          className="pointer-events-none absolute inset-0 h-full w-full object-cover blur-xl scale-110 opacity-45"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 bg-[#0F172A]/35"
        />

        {/* Published official banner fitted cleanly with object-contain (never stretched or cropped) */}
        <img
          src={activeImgSrc}
          alt={`${item.title} official published banner`}
          referrerPolicy="no-referrer"
          loading="lazy"
          onError={() => {
            if (isUsingLive) setLiveImgFailed(true);
            else setLocalImgFailed(true);
          }}
          className="relative z-10 h-full w-full object-contain p-1.5 transition-transform duration-300 group-hover:scale-[1.02]"
        />

        <div
          aria-hidden="true"
          className="pointer-events-none relative z-20 -mt-14 h-14 bg-gradient-to-t from-[#0F172A]/90 via-[#0F172A]/45 to-transparent"
        />
        <div className="pointer-events-none absolute bottom-2.5 left-3 right-3 z-20 flex items-center justify-between text-xs font-medium text-white">
          <span className="truncate">
            {item.language} · {item.creatorName}
          </span>
          <span className="font-mono tabular-nums shrink-0 ml-2 text-[#FBBC04] font-semibold">
            {item.year}
          </span>
        </div>
      </div>
    );
  }

  const TypeIcon =
    item.mediaType === 'movie' ? Film : item.mediaType === 'music' ? Disc3 : BookOpen;

  return (
    <div
      className={`relative overflow-hidden flex flex-col justify-between p-5 select-none ${className}`}
      style={{
        background: `linear-gradient(140deg, ${item.palette.primary} 0%, ${item.palette.secondary} 100%)`,
      }}
    >
      <svg
        aria-hidden="true"
        viewBox="0 0 280 220"
        className="pointer-events-none absolute inset-0 h-full w-full opacity-25"
        preserveAspectRatio="xMidYMid slice"
      >
        {item.mediaType === 'music' ? (
          <>
            <circle cx="210" cy="110" r="88" fill="none" stroke="#FFFFFF" strokeWidth="1.5" />
            <circle cx="210" cy="110" r="56" fill="none" stroke="#FBBC04" strokeWidth="2.5" />
            <circle cx="210" cy="110" r="18" fill="#FBBC04" fillOpacity="0.65" />
          </>
        ) : item.mediaType === 'movie' ? (
          <>
            <rect x="16" y="18" width="248" height="184" rx="10" fill="none" stroke="#FFFFFF" strokeWidth="1.5" />
            <line x1="16" y1="54" x2="264" y2="54" stroke="#FBBC04" strokeWidth="2" />
            <circle cx="218" cy="146" r="48" fill="#FBBC04" fillOpacity="0.3" />
          </>
        ) : (
          <>
            <rect x="24" y="16" width="12" height="188" fill="#FBBC04" fillOpacity="0.65" />
            <circle cx="176" cy="108" r="64" fill="none" stroke="#FFFFFF" strokeWidth="1.5" />
            <rect x="128" y="138" width="96" height="58" fill="#FBBC04" fillOpacity="0.3" />
          </>
        )}
      </svg>

      <div className="relative z-10 flex items-center justify-between text-white/95">
        <span className="inline-flex items-center gap-1.5 text-xs font-medium tracking-wide">
          <TypeIcon className="w-3.5 h-3.5 text-[#FBBC04]" />
          <span>
            {item.language} ·{' '}
            {item.mediaType === 'movie'
              ? 'Movie Banner'
              : item.mediaType === 'music'
                ? 'Music Banner'
                : 'Book Edition'}
          </span>
        </span>
        <span className="font-mono text-xs tabular-nums text-[#FBBC04] font-semibold">
          {item.year}
        </span>
      </div>

      <div className="relative z-10 my-auto py-3">
        <div className="mb-2.5 h-1 w-10 rounded-full bg-[#FBBC04]" />
        <h4 className="font-display text-lg sm:text-xl font-bold leading-snug text-white text-balance">
          {item.title}
        </h4>
        <p className="mt-1 text-xs font-medium text-white/85 truncate">{item.creatorName}</p>
      </div>

      <div className="relative z-10 flex items-center justify-between border-t border-white/20 pt-2.5 text-[11px] text-white/85">
        <span className="truncate">{item.genres.join(' · ')}</span>
        <span className="font-mono tabular-nums shrink-0 ml-2">{item.durationOrLength}</span>
      </div>
    </div>
  );
};
