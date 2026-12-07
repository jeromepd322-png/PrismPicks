import React, { useState } from 'react';
import { Check, Copy, Download } from 'lucide-react';
import { STREAMLIT_PYTHON_SOURCE } from '../engine/streamlitTemplate';
import { MoodType, RankedRecommendation } from '../types/media';

interface PipelineViewProps {
  activeMood: MoodType;
  favoriteGenres: string[];
  recommendations: RankedRecommendation[];
}

export const PipelineView: React.FC<PipelineViewProps> = ({
  activeMood,
  favoriteGenres,
  recommendations,
}) => {
  const [copied, setCopied] = useState(false);

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(STREAMLIT_PYTHON_SOURCE);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      // Clipboard fallback ignored
    }
  };

  const handleDownloadPython = () => {
    const blob = new Blob([STREAMLIT_PYTHON_SOURCE], { type: 'text/x-python' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'recommender_streamlit.py';
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="space-y-8">
      <div>
        <h1 className="font-display text-2xl md:text-3xl font-bold text-[#0F172A] text-balance">
          TF-IDF Similarity Engine & Python Pipeline
        </h1>
        <p className="mt-1 text-sm text-[#475569] max-w-3xl">
          Every movie, song, and book recommendation runs on smooth TF-IDF vectorization and cosine similarity matching scikit-learn’s algorithm, with an exportable Pandas + Streamlit script.
        </p>
      </div>

      {/* Live Scoring Matrix */}
      <section className="rounded-2xl border border-[#BFDBFE] bg-white overflow-hidden">
        <div className="px-6 py-4 border-b border-[#E2E8F0] bg-[#F8FAFF] flex flex-wrap items-center justify-between gap-4">
          <div>
            <h2 className="font-display text-lg font-bold text-[#0F172A]">
              Live Feature Vector Scoring Matrix
            </h2>
            <p className="text-xs text-[#475569]">
              Query vector: Mood = <span className="font-semibold text-[#1A73E8]">{activeMood}</span>
              {favoriteGenres.length > 0
                ? ` · Saved Genres = ${favoriteGenres.join(', ')}`
                : ' · No saved genre bias'}
            </p>
          </div>
          <span className="font-mono text-xs text-[#1A73E8] font-semibold tabular-nums">
            {recommendations.length} vectors evaluated
          </span>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs md:text-sm">
            <thead className="bg-[#F8FAFF] text-xs text-[#475569] border-b border-[#E2E8F0]">
              <tr>
                <th className="px-6 py-3 font-semibold">Title</th>
                <th className="px-4 py-3 font-semibold">Type</th>
                <th className="px-4 py-3 font-semibold text-right">Cosine Sim</th>
                <th className="px-4 py-3 font-semibold text-right">Mood Weight</th>
                <th className="px-4 py-3 font-semibold text-right">Genre Boost</th>
                <th className="px-4 py-3 font-semibold">Matched Tokens</th>
                <th className="px-6 py-3 font-semibold text-right">Final Match</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#F1F5F9]">
              {recommendations.map((rec) => (
                <tr key={rec.item.id} className="hover:bg-[#EFF6FF]/50 transition-colors">
                  <td className="px-6 py-3 font-semibold text-[#0F172A]">
                    {rec.item.title}
                  </td>
                  <td className="px-4 py-3 text-[#475569] capitalize">
                    {rec.item.mediaType}
                  </td>
                  <td className="px-4 py-3 text-right font-mono tabular-nums text-[#0F172A]">
                    {rec.cosineSimilarity.toFixed(3)}
                  </td>
                  <td className="px-4 py-3 text-right font-mono tabular-nums text-[#B45309] font-semibold">
                    {rec.moodAffinity.toFixed(2)}
                  </td>
                  <td className="px-4 py-3 text-right font-mono tabular-nums text-[#475569]">
                    {rec.genreBoost.toFixed(2)}
                  </td>
                  <td className="px-4 py-3 text-xs text-[#475569]">
                    {rec.matchedTerms.length > 0 ? rec.matchedTerms.join(', ') : 'baseline'}
                  </td>
                  <td className="px-6 py-3 text-right font-mono font-bold tabular-nums text-[#1A73E8]">
                    {rec.matchScore}%
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      {/* Exportable Python / Pandas / Scikit-Learn / Streamlit Script */}
      <section className="rounded-2xl border border-[#BFDBFE] bg-white overflow-hidden">
        <div className="px-6 py-4 border-b border-[#E2E8F0] bg-[#F8FAFF] flex flex-wrap items-center justify-between gap-4">
          <div>
            <h2 className="font-display text-lg font-bold text-[#0F172A]">
              Python + Pandas + Scikit-Learn + Streamlit Companion
            </h2>
            <p className="text-xs text-[#475569]">
              Download or copy this standalone script to run the matching Streamlit pipeline locally.
            </p>
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={handleCopy}
              className="inline-flex items-center gap-1.5 rounded-xl border border-[#CBD5E1] bg-white px-3.5 py-2 text-xs font-semibold text-[#0F172A] hover:bg-[#EFF6FF] transition-colors cursor-pointer"
            >
              {copied ? <Check className="w-3.5 h-3.5 text-[#1A73E8]" /> : <Copy className="w-3.5 h-3.5" />}
              <span>{copied ? 'Copied' : 'Copy Code'}</span>
            </button>
            <button
              type="button"
              onClick={handleDownloadPython}
              className="inline-flex items-center gap-1.5 rounded-xl bg-[#1A73E8] px-3.5 py-2 text-xs font-semibold text-white hover:bg-[#0B57D0] transition-colors cursor-pointer"
            >
              <Download className="w-3.5 h-3.5 text-[#FBBC04]" />
              <span>Download .py</span>
            </button>
          </div>
        </div>

        <pre className="p-6 overflow-x-auto bg-[#0F172A] text-[#F8FAFF] font-mono text-xs leading-relaxed">
          <code>{STREAMLIT_PYTHON_SOURCE}</code>
        </pre>
      </section>
    </div>
  );
};
