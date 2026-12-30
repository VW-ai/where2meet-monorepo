'use client';

import { useEffect, useRef, type MouseEvent } from 'react';
import Link from 'next/link';
import Image from 'next/image';
import { useAuthStore } from '@/features/auth/model/auth-store';
import { usePhotoGate } from '@/features/auth/model/photo-gate';
import { useSignInNudge } from '@/features/auth/model/sign-in-nudge';
import {
  GoogleSignInButton,
  isGoogleSignInEnabled,
} from '@/features/auth/ui/google-sign-in-button';
import { accountStyles as s } from '@/features/auth/ui/account-shell';
import { defineMessages, useMessages } from '@/shared/lib/i18n';
import catLogo from '@/components/cat/logo.svg';

const messages = defineMessages({
  en: {
    photos: { title: 'Sign in to keep looking', body: null },
    lock_in: {
      title: 'Sign in or you could lose this meetup',
      body: 'Only this browser knows it’s yours. Sign in to find it again on any device.',
    },
    email: 'Use email instead',
    later: 'Not now',
  },
  zh: {
    photos: { title: '登录后继续看', body: null },
    lock_in: {
      title: '不登录，可能会丢掉这次见面',
      body: '现在只有这个浏览器知道它是你的。登录后，换设备也能找到。',
    },
    email: '用邮箱注册',
    later: '以后再说',
  },
});

// The second tap of a double-tap on a photo must not land on the dialog that just opened
const DOUBLE_TAP_MS = 400;

export function SignInNudge({ eventId }: { eventId: string }) {
  const t = useMessages(messages);
  const isAuthenticated = useAuthStore((state) => state.isAuthenticated);
  const nudge = useSignInNudge((state) => state.nudge);
  const { dismiss, signedIn } = useSignInNudge.getState();
  const visible = nudge !== null && !isAuthenticated;
  const dialog = useRef<HTMLDivElement>(null);
  const openedAt = useRef(0);

  useEffect(() => {
    usePhotoGate.getState().load();
    // Leaving for the email form keeps the store alive, so coming back must not reopen it
    return () => useSignInNudge.setState({ nudge: null });
  }, []);

  // The session check can finish while this is up, and what follows must still run
  useEffect(() => {
    if (nudge && isAuthenticated) signedIn();
  }, [nudge, isAuthenticated, signedIn]);

  useEffect(() => {
    if (!visible) return;
    openedAt.current = Date.now();
    dialog.current?.focus();
    const onKey = (event: KeyboardEvent) => {
      if (event.key !== 'Escape') return;
      // Escape closes this dialog, not the place panel under it
      event.stopPropagation();
      dismiss();
    };
    document.addEventListener('keydown', onKey, true);
    return () => document.removeEventListener('keydown', onKey, true);
  }, [visible, dismiss]);

  if (!visible) return null;
  const { title, body } = t[nudge.trigger];
  const next = `/meet/${eventId}${nudge.trigger === 'lock_in' ? '?ticket=1' : ''}`;

  const ignoreDoubleTap = (event: MouseEvent) => {
    if (nudge.trigger !== 'photos' || Date.now() - openedAt.current >= DOUBLE_TAP_MS) return;
    event.preventDefault();
    event.stopPropagation();
  };

  return (
    <div
      className="fixed inset-0 z-[80] flex items-end justify-center bg-[rgba(23,37,45,0.35)] md:items-center"
      onClickCapture={ignoreDoubleTap}
      onClick={dismiss}
    >
      <div
        ref={dialog}
        tabIndex={-1}
        role="dialog"
        aria-modal="true"
        aria-labelledby="sign-in-nudge-title"
        onClick={(event) => event.stopPropagation()}
        className="w-full outline-none rounded-t-[28px] bg-white px-6 pb-[max(1.5rem,env(safe-area-inset-bottom))] pt-6 text-[#21252b] shadow-[0_-8px_32px_rgba(23,37,45,0.18)] md:max-w-sm md:rounded-[28px] md:pb-6 md:shadow-[0_8px_32px_rgba(23,37,45,0.22)]"
      >
        <Image src={catLogo} alt="" width={44} height={44} className="h-11 w-11" />
        <h2
          id="sign-in-nudge-title"
          className="mt-3 text-[22px] font-bold leading-tight tracking-[-0.6px]"
        >
          {title}
        </h2>
        {body && <p className="mt-2 text-[15px] leading-snug text-[#666b73]">{body}</p>}

        <div className="mt-5 space-y-3">
          {isGoogleSignInEnabled() && (
            <GoogleSignInButton text="continue_with" onSignedIn={signedIn} />
          )}
          <Link
            href={`/auth/signup?next=${encodeURIComponent(next)}`}
            // Coming back without signing up goes on to the ticket too
            onClick={() => window.history.replaceState(window.history.state, '', next)}
            className={`w-full ${s.secondaryButton}`}
          >
            {t.email}
          </Link>
        </div>

        <button
          onClick={dismiss}
          className="mt-4 w-full text-center text-sm font-semibold text-[#8b9098] hover:text-[#21252b]"
        >
          {t.later}
        </button>
      </div>
    </div>
  );
}
