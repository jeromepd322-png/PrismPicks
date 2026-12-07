import React, { useMemo, useState } from 'react';

export interface GenreSlice {
  genre: string;
  count: number;
  percentage: number;
  color: string;
}

const GENRE_COLOR_MAP: Record<string, string> = {
  Superhero: '#1A73E8',
  Action: '#EF4444',
  'Sci-Fi': '#06B6D4',
  Drama: '#8B5CF6',
  Comedy: '#FBBC04',
  Thriller: '#334155',
  Horror: '#DC2626',
  Animation: '#EC4899',
  Mystery: '#6366F1',
  Romance: '#F43F5E',
  Documentary: '#10B981',
  Biography: '#F97316',
  'Classic Rock': '#D97706',
  Synthwave: '#A855F7',
  'Hip-Hop': '#2563EB',
  Pop: '#14B8A6',
  Jazz: '#0EA5E9',
  'Lo-Fi': '#84CC16',
  Indie: '#E11D48',
  'Film Score': '#0284C7',
  Ambient: '#22C55E',
  Speculative: '#7C3AED',
  Philosophy: '#0D9488',
  Science: '#0369A1',
};

const FALLBACK_COLORS = [
  '#1A73E8',
  '#FBBC04',
  '#10B981',
  '#EF4444',
  '#8B5CF6',
  '#F97316',
  '#06B6D4',
  '#EC4899',
  '#6366F1',
  '#84CC16',
];

export function getGenreColor(genre: string, idx: number): string {
  return GENRE_COLOR_MAP[genre] ?? FALLBACK_COLORS[idx % FALLBACK_COLORS.length];
}

interface GenrePieChartProps {
  genreCounts: Record<string, number>;
  title: string;
  subtitle: string;
  emptyMessage?: string;
}

function polarToCartesian(cx: number, cy: number, r: number, angleDeg: number) {
  const rad = ((angleDeg - 90) * Math.PI) / 180;
  return {
    x: cx + r * Math.cos(rad),
    y: cy + r * Math.sin(rad),
  };
}

function describeArcSlice(
  cx: number,
  cy: number,
  rOuter: number,
  rInner: number,
  startAngle: number,
  endAngle: number
): string {
  const safeEnd = endAngle - startAngle >= 359.99 ? startAngle + 359.99 : endAngle;
  const startOuter = polarToCartesian(cx, cy, rOuter, safeEnd);
  const endOuter = polarToCartesian(cx, cy, rOuter, startAngle);
  const startInner = polarToCartesian(cx, cy, rInner, safeEnd);
  const endInner = polarToCartesian(cx, cy, rInner, startAngle);
  const largeArc = safeEnd - startAngle <= 180 ? '0' : '1';

  return [
    'M',
    startOuter.x,
    startOuter.y,
    'A',
    rOuter,
    rOuter,
    0,
    largeArc,
    0,
    endOuter.x,
    endOuter.y,
    'L',
    endInner.x,
    endInner.y,
    'A',
    rInner,
    rInner,
    0,
    largeArc,
    1,
    startInner.x,
    startInner.y,
    'Z',
  ].join(' ');
}

export const GenrePieChart: React.FC<GenrePieChartProps> = ({
  genreCounts,
  title,
  subtitle,
  emptyMessage = 'Mark movies or songs as watched to see your personalized multi-color genre breakdown.',
}) => {
  const [hoveredGenre, setHoveredGenre] = useState<string | null>(null);

  const slices: GenreSlice[] = useMemo(() => {
    const entries = Object.entries(genreCounts)
      .filter(([, count]) => count > 0)
      .sort((a, b) => b[1] - a[1]);

    const total = entries.reduce((sum, [, c]) => sum + c, 0);
    if (total === 0) return [];

    return entries.map(([genre, count], idx) => ({
      genre,
      count,
      percentage: Math.round((count / total) * 1000) / 10,
      color: getGenreColor(genre, idx),
    }));
  }, [genreCounts]);

  const totalSelections = useMemo(
    () => slices.reduce((sum, s) => sum + s.count, 0),
    [slices]
  );

  const activeSlice = useMemo(
    () => slices.find((s) => s.genre === hoveredGenre) ?? slices[0] ?? null,
    [slices, hoveredGenre]
  );

  let currentAngle = 0;

  return (
    <section className="rounded-2xl border border-[#BFDBFE] bg-white p-6 shadow-sm">
      <div className="mb-5">
        <h2 className="font-display text-lg font-bold text-[#0F172A]">{title}</h2>
        <p className="mt-0.5 text-sm text-[#475569]">{subtitle}</p>
      </div>

      {slices.length === 0 ? (
        <div className="rounded-xl border border-dashed border-[#CBD5E1] bg-[#F8FAFF] p-8 text-center text-sm text-[#475569]">
          {emptyMessage}
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-center">
          {/* Interactive SVG Donut/Pie Chart */}
          <div className="lg:col-span-5 flex flex-col items-center justify-center">
            <div className="relative w-60 h-60 sm:w-64 sm:h-64">
              <svg viewBox="0 0 240 240" className="w-full h-full overflow-visible" role="img" aria-label={title}>
                {slices.map((slice) => {
                  const sweep = (slice.count / totalSelections) * 360;
                  const pathD = describeArcSlice(
                    120,
                    120,
                    hoveredGenre === slice.genre ? 104 : 98,
                    54,
                    currentAngle,
                    currentAngle + sweep
                  );
                  currentAngle += sweep;
                  const isHighlighted = !hoveredGenre || hoveredGenre === slice.genre;

                  return (
                    <path
                      key={slice.genre}
                      d={pathD}
                      fill={slice.color}
                      stroke="#FFFFFF"
                      strokeWidth="2.5"
                      opacity={isHighlighted ? 1 : 0.45}
                      onMouseEnter={() => setHoveredGenre(slice.genre)}
                      onMouseLeave={() => setHoveredGenre(null)}
                      onClick={() =>
                        setHoveredGenre((prev) => (prev === slice.genre ? null : slice.genre))
                      }
                      className="transition-all duration-200 cursor-pointer"
                    />
                  );
                })}
              </svg>

              {/* Center Readout */}
              {activeSlice && (
                <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center text-center px-12">
                  <span
                    className="h-2.5 w-2.5 rounded-full mb-1"
                    style={{ backgroundColor: activeSlice.color }}
                  />
                  <span className="text-xs font-bold text-[#0F172A] leading-tight truncate max-w-full">
                    {activeSlice.genre}
                  </span>
                  <span className="font-mono text-lg font-bold text-[#1A73E8] tabular-nums">
                    {activeSlice.percentage}%
                  </span>
                  <span className="text-[11px] text-[#64748B] font-mono tabular-nums">
                    {activeSlice.count} {activeSlice.count === 1 ? 'tag' : 'tags'}
                  </span>
                </div>
              )}
            </div>
          </div>

          {/* Distinct Color Legend Table */}
          <div className="lg:col-span-7 grid grid-cols-1 sm:grid-cols-2 gap-2.5 max-h-72 overflow-y-auto pr-1">
            {slices.map((slice) => {
              const selected = hoveredGenre === slice.genre;
              return (
                <button
                  key={slice.genre}
                  type="button"
                  onMouseEnter={() => setHoveredGenre(slice.genre)}
                  onMouseLeave={() => setHoveredGenre(null)}
                  onClick={() =>
                    setHoveredGenre((prev) => (prev === slice.genre ? null : slice.genre))
                  }
                  className={`flex items-center justify-between gap-3 rounded-xl border px-3.5 py-2.5 text-left transition-colors cursor-pointer ${
                    selected
                      ? 'border-[#1A73E8] bg-[#EFF6FF]'
                      : 'border-[#E2E8F0] bg-[#F8FAFF] hover:border-[#BFDBFE]'
                  }`}
                >
                  <div className="flex items-center gap-2.5 min-w-0">
                    <span
                      className="h-3.5 w-3.5 rounded-sm shrink-0 border border-black/10"
                      style={{ backgroundColor: slice.color }}
                      aria-hidden="true"
                    />
                    <span className="text-xs font-semibold text-[#0F172A] truncate">
                      {slice.genre}
                    </span>
                  </div>
                  <div className="flex items-center gap-2 shrink-0 font-mono text-xs tabular-nums">
                    <span className="text-[#475569]">{slice.count}</span>
                    <span className="font-bold text-[#1A73E8]">{slice.percentage}%</span>
                  </div>
                </button>
              );
            })}
          </div>
        </div>
      )}
    </section>
  );
};
