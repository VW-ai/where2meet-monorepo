'use client';

import { useEffect, useId, useLayoutEffect, useRef, useState } from 'react';
import { X, Copy, Check, Link2 } from 'lucide-react';
import { useMeetingStore } from '@/features/meeting/model/meeting-store';
import { useUIStore } from '@/features/meeting/model/ui-store';
import { invitationFor, isPublished } from '@/features/invitation/model/invitation';
import { InvitationScreen } from '@/features/invitation/ui/invitation-screen';
import { analyticsEvents } from '@/lib/analytics/events';
import { defineMessages, useMessages } from '@/shared/lib/i18n';
import { meetingShareUrl } from '@/shared/lib/meeting-link';

const messages = defineMessages({
  en: {
    title: 'Invite friends',
    close: 'Close',
    link: 'Invitation link',
    copied: 'Copied',
    copyLink: 'Copy link',
    manual: 'Copy the selected link manually.',
  },
  zh: {
    title: '邀请朋友',
    close: '关闭',
    link: '邀请链接',
    copied: '已复制',
    copyLink: '复制链接',
    manual: '请手动复制选中的链接。',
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

  if (!isShareModalOpen || !currentEvent) return null;
  if (!published) {
    return (
      <LinkShareModal
        key={currentEvent.id}
        eventId={currentEvent.id}
        title={currentEvent.title}
        onClose={closeShareModal}
      />
    );
  }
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

function LinkShareModal({
  eventId,
  title,
  onClose,
}: {
  eventId: string;
  title: string;
  onClose: () => void;
}) {
  const t = useMessages(messages);
  const dialog = useRef<HTMLDialogElement>(null);
  const field = useRef<HTMLInputElement>(null);
  const titleId = useId();
  const [status, setStatus] = useState<'idle' | 'copied' | 'manual'>('idle');
  const shareUrl =
    typeof window !== 'undefined' ? meetingShareUrl(window.location.origin, eventId) : '';

  useLayoutEffect(() => {
    const element = dialog.current;
    if (!element) return;
    element.showModal();
    return () => element.close();
  }, []);

  useEffect(() => {
    if (status !== 'copied') return;
    const timer = setTimeout(() => setStatus('idle'), 2000);
    return () => clearTimeout(timer);
  }, [status]);

  async function handleCopy() {
    const input = field.current;
    if (!input) return;
    try {
      if (navigator.clipboard?.writeText) {
        await navigator.clipboard.writeText(shareUrl);
      } else {
        input.focus();
        input.select();
        if (!document.execCommand('copy')) {
          setStatus('manual');
          return;
        }
      }
    } catch {
      input.focus();
      input.select();
      setStatus('manual');
      return;
    }
    setStatus('copied');
    analyticsEvents.shareEvent(eventId, 'link');
  }

  return (
    <dialog
      ref={dialog}
      aria-label={t.title}
      aria-describedby={titleId}
      onCancel={onClose}
      onClick={(event) => {
        if (event.target === event.currentTarget) onClose();
      }}
      className="m-auto w-[calc(100%-2rem)] max-w-sm rounded-3xl bg-white p-0 text-v2-ink shadow-2xl backdrop:bg-black/40 backdrop:backdrop-blur-sm"
    >
      <div className="grid grid-cols-1 gap-4 p-5">
        <div className="flex items-center justify-between gap-3">
          <h2 id={titleId} className="min-w-0 text-xl font-semibold [overflow-wrap:anywhere]">
            {title}
          </h2>
          <button
            type="button"
            onClick={onClose}
            className="-mr-1 grid size-10 shrink-0 place-items-center rounded-full hover:bg-v2-wash"
            aria-label={t.close}
          >
            <X size={20} aria-hidden="true" />
          </button>
        </div>
        <label className="flex min-w-0 items-center gap-2 rounded-xl bg-v2-wash px-3 py-3 text-sm focus-within:ring-2 focus-within:ring-v2-ink">
          <Link2 size={17} aria-hidden="true" />
          <input
            ref={field}
            type="text"
            aria-label={t.link}
            value={shareUrl}
            readOnly
            onFocus={(event) => event.target.select()}
            onClick={(event) => event.currentTarget.select()}
            className="min-w-0 flex-1 bg-transparent outline-none"
          />
        </label>
        <button
          type="button"
          onClick={handleCopy}
          aria-live="polite"
          className="flex h-11 items-center justify-center gap-2 rounded-full bg-v2-ink text-sm font-semibold text-white hover:bg-black active:scale-[.98]"
        >
          {status === 'copied' ? (
            <Check size={17} aria-hidden="true" />
          ) : (
            <Copy size={17} aria-hidden="true" />
          )}
          {status === 'copied' ? t.copied : t.copyLink}
        </button>
        {status === 'manual' && (
          <p role="alert" className="text-center text-sm">
            {t.manual}
          </p>
        )}
      </div>
    </dialog>
  );
}
