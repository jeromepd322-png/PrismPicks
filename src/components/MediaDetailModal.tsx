import React, { useEffect, useState } from 'react';
import {
  Bookmark,
  CheckCircle2,
  ExternalLink,
  Eye,
  Globe,
  Headphones,
  Loader2,
  MessageSquare,
  Send,
  Star,
  Trash2,
  Users,
  X,
} from 'lucide-react';
import {
  addMediaComment,
  deleteMediaComment,
  subscribeToItemComments,
} from '../firebase';
import {
  LiveEnrichment,
  MediaCommentRecord,
  RankedRecommendation,
} from '../types/media';
import { MediaArtwork } from './MediaArtwork';
import { StarRating } from './StarRating';

interface MediaDetailModalProps {
  recommendation: RankedRecommendation | null;
  isSaved: boolean;
  isWatched: boolean;
  userRating?: number;
  currentUid: string | null;
  currentUserName: string;
  onClose: () => void;
  onToggleSave: (itemId: string) => void;
  onToggleWatched: (itemId: string) => void;
  onRate: (itemId: string, score: number) => void;
  onSignIn: () => void;
}

const ENRICH_CACHE_PREFIX = 'prismpicks_enrich_v2_';
const LOCAL_COMMENTS_KEY = 'prismpicks_local_comments_v1';

function loadLocalComments(itemId: string): MediaCommentRecord[] {
  try {
    const raw = localStorage.getItem(LOCAL_COMMENTS_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw) as Record<string, MediaCommentRecord[]>;
    return parsed[itemId] ?? [];
  } catch {
    return [];
  }
}

function saveLocalComment(itemId: string, comment: MediaCommentRecord) {
  try {
    const raw = localStorage.getItem(LOCAL_COMMENTS_KEY);
    const parsed = raw ? (JSON.parse(raw) as Record<string, MediaCommentRecord[]>) : {};
    parsed[itemId] = [comment, ...(parsed[itemId] ?? [])].slice(0, 20);
    localStorage.setItem(LOCAL_COMMENTS_KEY, JSON.stringify(parsed));
  } catch {
    // Ignore quota error
  }
}

function removeLocalComment(itemId: string, commentId: string) {
  try {
    const raw = localStorage.getItem(LOCAL_COMMENTS_KEY);
    if (!raw) return;
    const parsed = JSON.parse(raw) as Record<string, MediaCommentRecord[]>;
    parsed[itemId] = (parsed[itemId] ?? []).filter((c) => c.id !== commentId);
    localStorage.setItem(LOCAL_COMMENTS_KEY, JSON.stringify(parsed));
  } catch {
    // Ignore storage error
  }
}

export const MediaDetailModal: React.FC<MediaDetailModalProps> = ({
  recommendation,
  isSaved,
  isWatched,
  userRating,
  currentUid,
  currentUserName,
  onClose,
  onToggleSave,
  onToggleWatched,
  onRate,
  onSignIn,
}) => {
  const [enrichment, setEnrichment] = useState<LiveEnrichment | null>(null);
  const [loading, setLoading] = useState(false);

  const [comments, setComments] = useState<MediaCommentRecord[]>([]);
  const [commentText, setCommentText] = useState('');
  const [commentRating, setCommentRating] = useState<number>(userRating ?? 5);
  const [submittingComment, setSubmittingComment] = useState(false);

  useEffect(() => {
    if (userRating) setCommentRating(userRating);
    else setCommentRating(5);
  }, [userRating, recommendation?.item.id]);

  // Fetch external API enrichment + real banner
  useEffect(() => {
    if (!recommendation) {
      setEnrichment(null);
      return;
    }

    const { item } = recommendation;
    const cacheKey = `${ENRICH_CACHE_PREFIX}${item.id}`;
    try {
      const cached = localStorage.getItem(cacheKey);
      if (cached) setEnrichment(JSON.parse(cached) as LiveEnrichment);
      else setEnrichment(null);
    } catch {
      setEnrichment(null);
    }

    if (!navigator.onLine) return;

    let cancelled = false;
    setLoading(true);

    const params = new URLSearchParams({
      title: item.title,
      type: item.mediaType,
      creator: item.creatorName,
    });
    if (item.wikiSlug) params.set('wikiSlug', item.wikiSlug);

    fetch(`/api/media/enrich?${params.toString()}`)
      .then((res) => (res.ok ? res.json() : null))
      .then((data: LiveEnrichment | null) => {
        if (cancelled || !data) return;
        setEnrichment(data);
        try {
          localStorage.setItem(cacheKey, JSON.stringify(data));
        } catch {
          // Ignore quota error
        }
      })
      .catch(() => {})
      .finally(() => {
        if (!cancelled) setLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [recommendation]);

  // Subscribe to real-time Firestore comments when signed in, else localStorage comments
  useEffect(() => {
    if (!recommendation) {
      setComments([]);
      return;
    }

    const itemId = recommendation.item.id;
    if (!currentUid) {
      setComments(loadLocalComments(itemId));
      return;
    }

    const unsub = subscribeToItemComments(
      itemId,
      (cloudComments) => {
        setComments(cloudComments);
      },
      () => {
        setComments(loadLocalComments(itemId));
      }
    );
    return unsub;
  }, [recommendation, currentUid]);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    if (recommendation) {
      window.addEventListener('keydown', onKeyDown);
    }
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [recommendation, onClose]);

  if (!recommendation) return null;

  const { item, matchScore, communityRating, communityRatingCount } = recommendation;

  const handleSubmitComment = async (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = commentText.trim();
    if (!trimmed) return;

    setSubmittingComment(true);
    try {
      onRate(item.id, commentRating);

      if (currentUid) {
        await addMediaComment({
          uid: currentUid,
          authorName: currentUserName,
          itemId: item.id,
          mediaType: item.mediaType,
          text: trimmed,
          rating: commentRating,
        });
      } else {
        const localEntry: MediaCommentRecord = {
          id: `local_${Date.now()}`,
          userId: 'guest',
          authorName: 'Guest Explorer',
          itemId: item.id,
          mediaType: item.mediaType,
          text: trimmed,
          rating: commentRating,
          createdAtMs: Date.now(),
        };
        saveLocalComment(item.id, localEntry);
        setComments((prev) => [localEntry, ...prev]);
      }
      setCommentText('');
    } finally {
      setSubmittingComment(false);
    }
  };

  const handleDeleteComment = async (commentId: string) => {
    if (currentUid && !commentId.startsWith('local_')) {
      await deleteMediaComment(commentId);
    } else {
      removeLocalComment(item.id, commentId);
      setComments((prev) => prev.filter((c) => c.id !== commentId));
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#0F172A]/60 p-4 md:p-6 overflow-y-auto"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-labelledby="modal-media-title"
    >
      <div
        className="relative w-full max-w-4xl overflow-hidden rounded-2xl border border-[#BFDBFE] bg-white shadow-2xl my-auto max-h-[92vh] overflow-y-auto"
        onClick={(e) => e.stopPropagation()}
      >
        <button
          type="button"
          onClick={onClose}
          aria-label="Close detail dialog"
          className="fixed md:absolute right-6 md:right-4 top-6 md:top-4 z-30 rounded-full bg-white/95 p-2 text-[#475569] shadow-md border border-[#CBD5E1] hover:bg-[#EFF6FF] hover:text-[#1A73E8] transition-colors cursor-pointer"
        >
          <X className="w-4 h-4" />
        </button>

        {/* Top Official Fitted Banner (never stretched) */}
        <MediaArtwork item={item} className="h-64 sm:h-80 w-full" />

        <div className="p-6 md:p-8 space-y-6">
          {/* Header & Save + Watched Actions */}
          <div className="flex flex-wrap items-start justify-between gap-4">
            <div>
              <div className="flex flex-wrap items-center gap-2 text-xs text-[#475569]">
                <span className="font-semibold text-[#1A73E8] font-mono tabular-nums">
                  {matchScore}% Match
                </span>
                <span aria-hidden="true">·</span>
                <span className="font-semibold text-[#0F172A]">{item.language}</span>
                <span aria-hidden="true">·</span>
                <span>{item.genres.join(' / ')}</span>
                <span aria-hidden="true">·</span>
                <span className="font-mono tabular-nums">{item.year}</span>
                <span aria-hidden="true">·</span>
                <span className="font-mono tabular-nums">{item.durationOrLength}</span>
              </div>

              <h2
                id="modal-media-title"
                className="mt-1.5 font-display text-2xl sm:text-3xl font-bold text-[#0F172A]"
              >
                {item.title}
              </h2>

              <p className="mt-1 text-sm text-[#475569]">
                {item.creatorRole}:{' '}
                <span className="font-semibold text-[#0F172A]">{item.creatorName}</span>
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-2.5">
              <button
                type="button"
                onClick={() => onToggleWatched(item.id)}
                className={`inline-flex items-center gap-2 rounded-xl px-4 py-2.5 text-sm font-semibold transition-colors cursor-pointer border ${
                  isWatched
                    ? 'border-[#1A73E8] bg-[#EFF6FF] text-[#1A73E8]'
                    : 'border-[#CBD5E1] bg-white text-[#334155] hover:border-[#1A73E8] hover:text-[#1A73E8]'
                }`}
              >
                {isWatched ? (
                  <CheckCircle2 className="w-4 h-4 text-[#1A73E8]" />
                ) : (
                  <Eye className="w-4 h-4" />
                )}
                <span>{isWatched ? 'Watched' : 'Mark Watched'}</span>
              </button>

              <button
                type="button"
                onClick={() => onToggleSave(item.id)}
                className={`inline-flex items-center gap-2 rounded-xl px-4 py-2.5 text-sm font-semibold transition-colors cursor-pointer border ${
                  isSaved
                    ? 'border-[#FBBC04] bg-[#FEF7E0] text-[#92400E]'
                    : 'border-[#1A73E8] bg-[#1A73E8] text-white hover:bg-[#0B57D0]'
                }`}
              >
                <Bookmark className={`w-4 h-4 ${isSaved ? 'fill-[#FBBC04] text-[#F9AB00]' : ''}`} />
                <span>{isSaved ? 'Saved' : 'Save Favorite'}</span>
              </button>
            </div>
          </div>

          {/* Storyline & Key Details Grid */}
          <div className="grid grid-cols-1 md:grid-cols-12 gap-6 border-y border-[#E2E8F0] py-5">
            <div className="md:col-span-7 space-y-4">
              <div>
                <h3 className="text-xs font-semibold uppercase tracking-wide text-[#1A73E8]">
                  Spoiler-Free Description
                </h3>
                <p className="mt-1.5 text-sm leading-relaxed text-[#1E293B]">
                  {item.spoilerFreeHook}
                </p>
              </div>

              <div>
                <h3 className="text-xs font-semibold uppercase tracking-wide text-[#1A73E8]">
                  About the {item.creatorRole}
                </h3>
                <p className="mt-1 text-sm leading-relaxed text-[#475569]">
                  {item.creatorBio}
                </p>
              </div>
            </div>

            <div className="md:col-span-5 rounded-xl bg-[#F8FAFF] border border-[#BFDBFE] p-4 space-y-2.5 text-xs">
              <h3 className="font-semibold text-[#0F172A] uppercase tracking-wide">
                Release, Avenue & Sequel Info
              </h3>
              <div>
                <span className="text-[#64748B]">Release Date: </span>
                <span className="font-medium text-[#0F172A]">{item.releaseDate}</span>
              </div>
              <div>
                <span className="text-[#64748B]">Avenue / Streaming: </span>
                <span className="font-medium text-[#0F172A]">{item.avenueInfo}</span>
              </div>
              <div>
                <span className="text-[#64748B]">Next Part / Follow-up: </span>
                <span className="font-medium text-[#0F172A]">{item.nextPart}</span>
              </div>
              <div>
                <span className="text-[#64748B]">Studio / Label: </span>
                <span className="font-medium text-[#0F172A]">{item.keyDetails.studioOrLabel}</span>
              </div>
              <div>
                <span className="text-[#64748B]">Format / Rating: </span>
                <span className="font-medium text-[#0F172A]">{item.keyDetails.ageOrContentRating}</span>
              </div>
              <div>
                <span className="text-[#64748B]">Highlight: </span>
                <span className="font-medium text-[#0F172A]">{item.keyDetails.notableFact}</span>
              </div>
              <div className="pt-2 border-t border-[#E2E8F0] flex items-center justify-between">
                <span className="font-semibold text-[#1A73E8] truncate pr-2">
                  {item.recommendationSource}
                </span>
                <span className="font-mono font-bold text-[#B45309] shrink-0">
                  {item.criticScoreLabel}
                </span>
              </div>
            </div>
          </div>

          {/* Dedicated Cast & Actors Section (Real Life Name + Character Name + 5-6 Line Summary) */}
          {item.castList && item.castList.length > 0 && (
            <section className="space-y-3">
              <div className="flex items-center justify-between gap-2">
                <h3 className="font-display text-base font-bold text-[#0F172A] flex items-center gap-2">
                  <Users className="w-4 h-4 text-[#1A73E8]" />
                  <span>
                    {item.mediaType === 'movie'
                      ? 'Cast, Real-Life Actors & Character Profiles'
                      : 'Artists, Performers & Creator Profiles'}
                  </span>
                </h3>
                <span className="font-mono text-xs text-[#475569] tabular-nums">
                  {item.castList.length} featured
                </span>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {item.castList.map((member) => (
                  <div
                    key={`${member.realName}-${member.characterName}`}
                    className="rounded-xl border border-[#BFDBFE] bg-[#F8FAFF] p-4"
                  >
                    <div className="flex flex-wrap items-baseline justify-between gap-2 border-b border-[#E2E8F0] pb-2 mb-2.5">
                      <span className="font-display text-sm font-bold text-[#0F172A]">
                        {member.realName}
                      </span>
                      <span className="text-xs font-semibold text-[#1A73E8]">
                        as {member.characterName}
                      </span>
                    </div>
                    <p className="text-xs leading-relaxed text-[#334155]">
                      {member.bio}
                    </p>
                  </div>
                ))}
              </div>
            </section>
          )}

          {/* Live External API Reference & Audio Preview */}
          <div className="rounded-xl bg-[#F8FAFF] p-4 border border-[#E2E8F0]">
            <div className="flex items-center justify-between gap-2 text-xs font-semibold text-[#0F172A]">
              <span className="inline-flex items-center gap-1.5">
                <Globe className="w-4 h-4 text-[#1A73E8]" />
                <span>Live Wikipedia / iTunes / Open Library Details</span>
              </span>
              {loading && (
                <span className="inline-flex items-center gap-1 text-[#475569] font-normal">
                  <Loader2 className="w-3.5 h-3.5 animate-spin text-[#1A73E8]" />
                  <span>Loading live info</span>
                </span>
              )}
            </div>

            {enrichment?.wikipediaSummary && (
              <p className="mt-2 text-xs leading-relaxed text-[#334155]">
                {enrichment.wikipediaSummary}
              </p>
            )}

            {enrichment?.previewAudioUrl && (
              <div className="mt-3">
                <div className="flex items-center gap-1.5 text-xs font-semibold text-[#0F172A] mb-1.5">
                  <Headphones className="w-3.5 h-3.5 text-[#1A73E8]" />
                  <span>30-Second Audio Preview</span>
                </div>
                <audio controls preload="none" src={enrichment.previewAudioUrl} className="w-full h-9" />
              </div>
            )}

            <div className="mt-3 flex flex-wrap items-center gap-4 text-xs">
              {enrichment?.wikipediaUrl && (
                <a
                  href={enrichment.wikipediaUrl}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-1 font-semibold text-[#1A73E8] hover:underline"
                >
                  <span>Wikipedia</span>
                  <ExternalLink className="w-3 h-3" />
                </a>
              )}
              {enrichment?.appleMusicUrl && (
                <a
                  href={enrichment.appleMusicUrl}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-1 font-semibold text-[#B45309] hover:underline"
                >
                  <span>Apple Music</span>
                  <ExternalLink className="w-3 h-3" />
                </a>
              )}
              {enrichment?.openLibraryUrl && (
                <a
                  href={enrichment.openLibraryUrl}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-1 font-semibold text-[#1A73E8] hover:underline"
                >
                  <span>Open Library</span>
                  <ExternalLink className="w-3 h-3" />
                </a>
              )}
            </div>
          </div>

          {/* Interactive Star Rating + Comment System */}
          <div className="space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-4">
              <div>
                <h3 className="font-display text-base font-bold text-[#0F172A] flex items-center gap-2">
                  <MessageSquare className="w-4 h-4 text-[#1A73E8]" />
                  <span>Ratings & Community Comments ({comments.length})</span>
                </h3>
                <p className="text-xs text-[#475569]">
                  Rate this {item.mediaType} and leave a short review for other viewers.
                </p>
              </div>
              <StarRating
                communityRating={communityRating}
                communityCount={communityRatingCount}
                userRating={userRating}
                onRate={(score) => onRate(item.id, score)}
              />
            </div>

            <form
              onSubmit={handleSubmitComment}
              className="rounded-xl border border-[#BFDBFE] bg-[#F8FAFF] p-4 space-y-3"
            >
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="text-xs font-semibold text-[#0F172A]">
                  Your Star Rating & Comment
                </span>
                <div className="flex items-center gap-1">
                  {[1, 2, 3, 4, 5].map((star) => (
                    <button
                      key={star}
                      type="button"
                      onClick={() => setCommentRating(star)}
                      aria-label={`Attach ${star} star rating`}
                      className="p-0.5 cursor-pointer"
                    >
                      <Star
                        className={`w-4 h-4 ${
                          star <= commentRating
                            ? 'fill-[#FBBC04] text-[#F9AB00]'
                            : 'text-[#CBD5E1]'
                        }`}
                      />
                    </button>
                  ))}
                </div>
              </div>

              <textarea
                rows={2}
                maxLength={500}
                value={commentText}
                onChange={(e) => setCommentText(e.target.value)}
                placeholder={`Share what you liked about ${item.title}...`}
                className="w-full rounded-xl border border-[#CBD5E1] bg-white px-3.5 py-2.5 text-sm text-[#0F172A] placeholder:text-[#64748B] focus:border-[#1A73E8] focus:outline-none"
              />

              <div className="flex flex-wrap items-center justify-between gap-3">
                {!currentUid ? (
                  <button
                    type="button"
                    onClick={onSignIn}
                    className="text-xs font-semibold text-[#1A73E8] hover:underline cursor-pointer"
                  >
                    Sign in with Google to publish comments live across devices
                  </button>
                ) : (
                  <span className="text-xs text-[#64748B]">
                    Posting as <strong className="text-[#0F172A]">{currentUserName}</strong>
                  </span>
                )}

                <button
                  type="submit"
                  disabled={submittingComment || !commentText.trim()}
                  className="inline-flex items-center gap-1.5 rounded-xl bg-[#1A73E8] px-4 py-2 text-xs font-semibold text-white hover:bg-[#0B57D0] disabled:opacity-50 transition-colors cursor-pointer"
                >
                  <Send className="w-3.5 h-3.5 text-[#FBBC04]" />
                  <span>{submittingComment ? 'Posting...' : 'Post Comment'}</span>
                </button>
              </div>
            </form>

            {comments.length > 0 ? (
              <div className="space-y-2.5">
                {comments.map((c) => (
                  <div
                    key={c.id}
                    className="rounded-xl border border-[#E2E8F0] bg-white p-3.5 flex items-start justify-between gap-3"
                  >
                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-center gap-2 text-xs">
                        <span className="font-semibold text-[#0F172A]">{c.authorName}</span>
                        <span className="font-mono font-semibold text-[#D97706] tabular-nums">
                          ★ {c.rating}/5
                        </span>
                        <span className="text-[#64748B]">
                          · {new Date(c.createdAtMs).toLocaleDateString()}
                        </span>
                      </div>
                      <p className="mt-1 text-sm text-[#334155] leading-relaxed break-words">
                        {c.text}
                      </p>
                    </div>

                    {(c.userId === currentUid || c.id.startsWith('local_')) && (
                      <button
                        type="button"
                        onClick={() => handleDeleteComment(c.id)}
                        aria-label="Delete comment"
                        className="p-1.5 rounded-lg text-[#64748B] hover:bg-[#FEF7E0] hover:text-[#B45309] cursor-pointer"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    )}
                  </div>
                ))}
              </div>
            ) : (
              <p className="text-xs text-[#64748B] py-2">
                No comments yet. Be the first to rate and review {item.title}!
              </p>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
