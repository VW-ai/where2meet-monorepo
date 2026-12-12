'use client';

import '@fontsource-variable/geist';
import '@fontsource/instrument-serif/latin-400.css';
import '@fontsource/instrument-serif/latin-400-italic.css';
import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import Image from 'next/image';
import { CalendarPlus, Check, Copy, Download, Link2, Share, X } from 'lucide-react';
import { analyticsEvents, type ShareSource } from '@/lib/analytics/events';
import { defineMessages, useMessages } from '@/shared/lib/i18n';
import { calendarFile } from '../model/calendar';
import { shareText, type InviteDetails } from '../model/invitation';
import { drawInvitation, PAPERS } from './postcard';
import styles from './invitation.module.css';

const messages = defineMessages({
  en: {
    title: 'Invite friends',
    published: 'Invitation',
    close: 'Close',
    color: 'Card color',
    share: 'Share',
    link: 'Copy link',
    url: 'Invitation link',
    image: 'Copy image',
    calendar: 'Calendar',
    save: 'Save image',
    manual: 'Copy the selected link manually.',
    failed: 'Try saving the image or copying the link.',
    linkOnly: 'Image unavailable. You can still share the link.',
    copied: 'Copied',
    saved: 'Saved',
    qr: 'Scan to open the plan',
    retry: 'Try again',
  },
  zh: {
    title: '邀请朋友',
    published: '邀请函',
    close: '关闭',
    color: '请柬颜色',
    share: '分享',
    link: '复制链接',
    url: '邀请链接',
    image: '复制图片',
    calendar: '日历',
    save: '保存图片',
    manual: '请手动复制选中的链接。',
    failed: '请尝试保存图片或复制链接。',
    linkOnly: '暂时无法生成图片，仍可分享链接。',
    copied: '已复制',
    saved: '已保存',
    qr: '扫码打开计划',
    retry: '重试',
  },
});

type Action = 'link' | 'save' | 'image' | 'calendar' | 'share';

function download(file: Blob, filename: string) {
  const url = URL.createObjectURL(file);
  const anchor = document.createElement('a');
  anchor.href = url;
  anchor.download = filename;
  anchor.click();
  setTimeout(() => URL.revokeObjectURL(url), 30000);
}

function usePicture(invitation: InviteDetails, index: number) {
  const [picture, setPicture] = useState<{
    file: File;
    src: string;
    index: number;
    invitation: InviteDetails;
  } | null>(null);
  const [failed, setFailed] = useState(false);
  const [attempt, retry] = useState(0);
  useEffect(() => {
    let current = true;
    let src: string | undefined;
    setFailed(false);
    drawInvitation(document.createElement('canvas'), invitation, PAPERS[index])
      .then((blob) => {
        if (!current) return;
        const file = new File([blob], 'where2meet.png', { type: 'image/png' });
        src = URL.createObjectURL(file);
        setPicture({ file, src, index, invitation });
      })
      .catch(() => {
        if (current) setFailed(true);
      });
    return () => {
      current = false;
      if (src) URL.revokeObjectURL(src);
    };
  }, [invitation, index, attempt]);
  return {
    picture: picture?.index === index && picture.invitation === invitation ? picture : null,
    failed,
    retry: () => retry((n) => n + 1),
  };
}

export function InvitationScreen({
  invitation,
  eventId,
  source,
  onClose,
}: {
  invitation: InviteDetails;
  eventId: string;
  source?: ShareSource;
  onClose: () => void;
}) {
  const t = useMessages(messages);
  const dialog = useRef<HTMLDialogElement>(null);
  const link = useRef<HTMLInputElement>(null);
  const touch = useRef<number | null>(null);
  const [index, choose] = useState(0);
  const { picture, failed, retry } = usePicture(invitation, index);
  const [done, setDone] = useState<Action | null>(null);
  const [problem, setProblem] = useState<'manual' | 'failed' | null>(null);
  const canShare = typeof navigator !== 'undefined' && typeof navigator.share === 'function';
  const canCopy =
    typeof ClipboardItem !== 'undefined' && typeof navigator.clipboard?.write === 'function';
  const calendar = invitation.published && invitation.when;
  const title = invitation.published ? t.published : t.title;
  const caption = shareText(invitation);

  useLayoutEffect(() => {
    const element = dialog.current;
    if (!element) return;
    element.showModal();
    return () => element.close();
  }, []);

  useEffect(() => {
    if (!done) return;
    const timer = setTimeout(() => setDone(null), 2000);
    return () => clearTimeout(timer);
  }, [done]);

  async function run(action: Action) {
    setDone(null);
    setProblem(null);
    const file = picture?.file;
    try {
      if (action === 'link') {
        if (navigator.clipboard?.writeText) await navigator.clipboard.writeText(invitation.url);
        else {
          link.current?.select();
          if (!document.execCommand('copy')) throw new Error('Manual copy required');
        }
        analyticsEvents.shareEvent(eventId, 'link', source);
      } else if (action === 'share') {
        const data: ShareData = { title: invitation.title, text: caption, url: invitation.url };
        if (file && navigator.canShare?.({ ...data, files: [file] })) data.files = [file];
        await navigator.share(data);
        analyticsEvents.shareEvent(eventId, 'social', source);
        return;
      } else if (action === 'image' && file) {
        await navigator.clipboard.write([new ClipboardItem({ 'image/png': file })]);
      } else if (action === 'save' && file) download(file, file.name);
      else if (action === 'calendar') {
        const ics = calendarFile(invitation, new Date());
        if (!ics) return;
        download(new Blob([ics], { type: 'text/calendar' }), 'invitation.ics');
      } else return;
      setDone(action);
    } catch (error) {
      if (action === 'share' && error instanceof Error && error.name === 'AbortError') return;
      if (action === 'link') {
        link.current?.focus();
        link.current?.select();
        setProblem('manual');
      } else setProblem('failed');
    }
  }

  function action(id: Action) {
    const imageAction = id === 'save' || id === 'image';
    const Icon =
      done === id
        ? Check
        : { link: Link2, image: Copy, save: Download, share: Share, calendar: CalendarPlus }[id];
    const label = done === id ? (id === 'image' || id === 'link' ? t.copied : t.saved) : t[id];
    return (
      <button
        key={id}
        type="button"
        data-action={id}
        disabled={imageAction && !picture}
        onClick={() => void run(id)}
        aria-label={label}
        title={label}
        aria-live="polite"
      >
        <Icon size={19} aria-hidden="true" />
        {id !== 'image' && id !== 'calendar' && label}
      </button>
    );
  }

  return (
    <dialog
      ref={dialog}
      className={styles.dialog}
      onCancel={onClose}
      aria-label={title}
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className={styles.sheet}>
        <header>
          <h2>{title}</h2>
          <button type="button" onClick={onClose} aria-label={t.close}>
            <X aria-hidden="true" size={20} />
          </button>
        </header>
        <div
          className={styles.preview}
          onTouchStart={(e) => {
            touch.current = e.touches.length === 1 ? e.touches[0].clientY : null;
          }}
          onTouchEnd={(e) => {
            if (
              touch.current !== null &&
              e.changedTouches[0].clientY - touch.current > 96 &&
              dialog.current?.scrollTop === 0
            )
              onClose();
            touch.current = null;
          }}
          aria-busy={!picture && !failed}
        >
          {picture ? (
            <Image
              src={picture.src}
              width={1080}
              height={1350}
              alt={caption + '. ' + t.qr}
              unoptimized
              priority
              draggable={false}
            />
          ) : failed ? (
            <div role="alert">
              {t.linkOnly}
              <button type="button" onClick={retry}>
                {t.retry}
              </button>
            </div>
          ) : null}
        </div>
        <div className={styles.colors} role="group" aria-label={t.color}>
          {PAPERS.map((p, i) => (
            <button
              key={p.name.en}
              type="button"
              aria-label={p.name[invitation.locale]}
              title={p.name[invitation.locale]}
              aria-pressed={i === index}
              onClick={() => {
                choose(i);
                setDone(null);
                setProblem(null);
              }}
            >
              <span
                style={{ background: `linear-gradient(135deg,${p.ground} 50%,${p.paper} 50%)` }}
              />
            </button>
          ))}
          {canCopy && action('image')}
          {calendar && action('calendar')}
        </div>
        <div className={styles.link}>
          <input
            ref={link}
            aria-label={t.url}
            value={invitation.url}
            readOnly
            onFocus={(e) => e.target.select()}
            onClick={(e) => e.currentTarget.select()}
          />
          {action('link')}
        </div>
        <div className={styles.actions}>
          {action('save')}
          {canShare && action('share')}
        </div>
        {problem && (
          <p role="alert" className={styles.problem}>
            {t[problem]}
          </p>
        )}
      </div>
    </dialog>
  );
}
