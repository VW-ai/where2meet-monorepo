'use client';

import { useState, useEffect, useCallback } from 'react';
import { X, Copy, Check, Link } from 'lucide-react';
import dynamic from 'next/dynamic';
import { CreditLine } from '@/features/blog/ui/photo-figure';
import { findPoster, parseTitleFont } from '@/features/poster/model/posters';
import { useMeetingStore } from '@/features/meeting/model/meeting-store';
import { useUIStore } from '@/features/meeting/model/ui-store';
import { invitationFor, isPublished } from '@/features/invitation/model/invitation';
import { InvitationScreen } from '@/features/invitation/ui/invitation-screen';
import { analyticsEvents } from '@/lib/analytics/events';
import { defineMessages, useMessages } from '@/shared/lib/i18n';
import { meetingShareUrl } from '@/shared/lib/meeting-link';

// Its fonts load only for a plan that has a poster.
const Poster = dynamic(() => import('@/features/poster/ui/poster').then((m) => m.Poster));

const messages = defineMessages({
  en: {
    title: 'Share Event',
    close: 'Close',
    description: 'Share this link with participants so they can join and vote on venues.',
    copied: 'Copied!',
    copyLink: 'Copy link',
    linkCopied: 'Link copied to clipboard!',
    done: 'Done',
  },
  zh: {
    title: '分享见面',
    close: '关闭',
    description: '把链接发给朋友，大家就能加入并给地点投票。',
    copied: '已复制！',
    copyLink: '复制链接',
    linkCopied: '链接已复制！',
    done: '完成',
  },
});

/** A published event shares its invitation ticket; a draft shares its link. */
export function ShareModal() {
  const { isShareModalOpen, closeShareModal } = useUIStore();
  const { currentEvent, venueById, hydrateVenue } = useMeetingStore();
  const published = currentEvent && isPublished(currentEvent) ? currentEvent : null;
  const publishedVenueId = published?.publishedVenueId ?? null;

  useEffect(() => {
    if (isShareModalOpen && publishedVenueId) hydrateVenue(publishedVenueId);
  }, [isShareModalOpen, publishedVenueId, hydrateVenue]);

  if (!isShareModalOpen) return null;
  if (!published) return <LinkShareModal />;
  return (
    <InvitationScreen
      invitation={invitationFor(
        published,
        (publishedVenueId && venueById[publishedVenueId]) || null,
        window.location.origin
      )}
      eventId={published.id}
      onClose={closeShareModal}
    />
  );
}

function LinkShareModal() {
  const t = useMessages(messages);
  const { isShareModalOpen, closeShareModal } = useUIStore();
  const { currentEvent } = useMeetingStore();

  const poster = findPoster(currentEvent?.poster);
  const [copied, setCopied] = useState(false);

  // Reset copied state when modal opens
  useEffect(() => {
    if (isShareModalOpen) {
      setCopied(false);
    }
  }, [isShareModalOpen]);

  // Handle escape key
  const handleEscape = useCallback(
    (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        closeShareModal();
      }
    },
    [closeShareModal]
  );

  useEffect(() => {
    if (isShareModalOpen) {
      document.addEventListener('keydown', handleEscape);
    }
    return () => document.removeEventListener('keydown', handleEscape);
  }, [isShareModalOpen, handleEscape]);

  const shareUrl =
    typeof window !== 'undefined' && currentEvent
      ? meetingShareUrl(window.location.origin, currentEvent.id)
      : '';

  const handleCopy = async () => {
    try {
      if (navigator.clipboard && navigator.clipboard.writeText) {
        await navigator.clipboard.writeText(shareUrl);
      } else {
        // Fallback for non-secure contexts or unsupported browsers
        const textArea = document.createElement('textarea');
        textArea.value = shareUrl;
        textArea.style.position = 'fixed';
        textArea.style.left = '-9999px';
        document.body.appendChild(textArea);
        textArea.select();
        document.execCommand('copy');
        document.body.removeChild(textArea);
      }
      setCopied(true);

      // Track share event in analytics
      if (currentEvent?.id) {
        analyticsEvents.shareEvent(currentEvent.id, 'link');
      }

      setTimeout(() => setCopied(false), 2000);
    } catch (err) {
      console.error('Failed to copy:', err);
    }
  };

  if (!isShareModalOpen) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-sm animate-in fade-in duration-200"
      onClick={closeShareModal}
    >
      <div
        className="bg-white rounded-2xl shadow-2xl max-w-md w-full p-6 animate-in zoom-in-95 duration-200"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex items-center justify-between mb-6">
          <h2 className="text-xl font-semibold text-foreground">{t.title}</h2>
          <button
            onClick={closeShareModal}
            className="p-2 rounded-full hover:bg-gray-100 transition-colors"
            aria-label={t.close}
          >
            <X className="w-5 h-5 text-muted-foreground" />
          </button>
        </div>

        {/* Content */}
        <div className="space-y-4">
          <p className="text-sm text-muted-foreground">{t.description}</p>

          {/* The poster, like the link's preview, or the title of a plan without one */}
          {currentEvent && poster ? (
            <div>
              <div className="mx-auto w-52 overflow-hidden rounded-[22px] shadow-[0_12px_32px_rgba(23,37,45,0.22)]">
                <Poster
                  poster={poster}
                  title={currentEvent.title}
                  font={parseTitleFont(currentEvent.titleFont)}
                />
              </div>
              {poster.kind === 'photo' && (
                <p className="mt-3 text-center text-xs text-muted-foreground">
                  <CreditLine credit={poster.credit} />
                </p>
              )}
            </div>
          ) : (
            currentEvent?.title && (
              <div className="p-3 bg-coral-50 rounded-xl border border-coral-100">
                <p className="text-sm font-medium text-coral-700">{currentEvent.title}</p>
              </div>
            )
          )}

          {/* Share Link */}
          <div className="flex items-center gap-2">
            <div className="flex-1 min-w-0 flex items-center gap-2 px-4 py-3 bg-gray-50 rounded-xl border border-border overflow-hidden">
              <Link className="w-4 h-4 text-muted-foreground flex-shrink-0" />
              <span className="text-sm text-foreground truncate font-mono min-w-0">{shareUrl}</span>
            </div>
            <button
              onClick={handleCopy}
              className={`p-3 rounded-xl transition-all duration-200 flex-shrink-0 ${
                copied ? 'bg-mint-500 text-white' : 'bg-coral-500 text-white hover:bg-coral-600'
              }`}
              aria-label={copied ? t.copied : t.copyLink}
            >
              {copied ? <Check className="w-5 h-5" /> : <Copy className="w-5 h-5" />}
            </button>
          </div>

          {/* Success message */}
          {copied && (
            <p className="text-sm text-mint-600 text-center animate-in fade-in duration-200">
              {t.linkCopied}
            </p>
          )}
        </div>

        {/* Actions */}
        <div className="pt-6">
          <button
            onClick={closeShareModal}
            className="w-full px-4 py-3 text-sm font-medium bg-white border-2 border-border text-foreground rounded-full hover:bg-gray-50 transition-all duration-200"
          >
            {t.done}
          </button>
        </div>
      </div>
    </div>
  );
}
