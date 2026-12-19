'use client';

import { useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import { useAuthStore } from '@/features/auth/model/auth-store';
import { apiErrorFromResponse } from '@/lib/api/client';
import { mapsUrl, NYC_PATH } from '../model/themes';

interface Suggestion {
  id: string;
  themeSlug: string;
  placeId: string;
  label: string;
  note: string;
  createdAt: string;
  submitter: string;
}

type Queue =
  | { status: 'loading' }
  | { status: 'ready'; suggestions: Suggestion[] }
  | { status: 'denied' }
  | { status: 'failed'; message: string };

const button =
  'min-h-10 cursor-pointer rounded-xl px-4 text-sm font-semibold focus:outline-none focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1d2a4a] disabled:opacity-50';

/** The admin's queue of visitor suggestions for the /nyc maps, oldest first. */
export function ReviewQueue() {
  const user = useAuthStore((state) => state.user);
  const authReady = useAuthStore((state) => state.isAuthInitialized);
  const [queue, setQueue] = useState<Queue>({ status: 'loading' });
  const [busy, setBusy] = useState<string | null>(null);

  const load = useCallback(async () => {
    const response = await fetch('/api/admin/theme-submissions', { cache: 'no-store' });
    if (response.status === 401 || response.status === 403) return setQueue({ status: 'denied' });
    const body: unknown = await response.json().catch(() => ({}));
    if (!response.ok) {
      return setQueue({
        status: 'failed',
        message: apiErrorFromResponse(response.status, body).message,
      });
    }
    setQueue({ status: 'ready', suggestions: (body as { submissions: Suggestion[] }).submissions });
  }, []);

  useEffect(() => {
    if (authReady && user) void load();
  }, [authReady, user, load]);

  async function review(id: string, decision: 'approved' | 'rejected') {
    setBusy(id);
    const response = await fetch(`/api/admin/theme-submissions/${id}/review`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ decision }),
    });
    setBusy(null);
    if (!response.ok) {
      const body: unknown = await response.json().catch(() => ({}));
      window.alert(apiErrorFromResponse(response.status, body).message);
    }
    await load();
  }

  return (
    <main className="mx-auto min-h-screen max-w-2xl px-4 py-8 text-[#1d2a4a]">
      <h1 className="text-2xl font-bold">Place suggestions</h1>
      <p className="mt-1 text-sm text-[#5d6782]">
        Approved places show on their{' '}
        <Link href={NYC_PATH} className="underline underline-offset-2">
          /nyc map
        </Link>{' '}
        within five minutes.
      </p>
      <div className="mt-6">
        {!authReady || (user && queue.status === 'loading') ? (
          <p className="text-sm text-[#5d6782]">Loading…</p>
        ) : !user ? (
          <Link href="/auth/signin?next=/nyc/review" className="font-semibold underline">
            Sign in to review suggestions
          </Link>
        ) : queue.status === 'denied' ? (
          <p>This account can&apos;t review suggestions.</p>
        ) : queue.status === 'failed' ? (
          <p role="alert">The queue didn&apos;t load: {queue.message}</p>
        ) : queue.status === 'ready' && queue.suggestions.length === 0 ? (
          <p>Nothing is waiting for review.</p>
        ) : (
          queue.status === 'ready' && (
            <ul className="grid gap-3">
              {queue.suggestions.map((suggestion) => (
                <li key={suggestion.id} className="rounded-2xl border border-[#e3e6ea] p-4">
                  <p className="text-xs font-semibold uppercase tracking-wide text-[#5d6782]">
                    {suggestion.themeSlug} · {suggestion.submitter} ·{' '}
                    {new Date(suggestion.createdAt).toLocaleDateString()}
                  </p>
                  <a
                    href={mapsUrl(suggestion)}
                    target="_blank"
                    rel="noopener"
                    className="mt-1 block text-lg font-bold underline underline-offset-2"
                  >
                    {suggestion.label}
                  </a>
                  <p className="mt-1 text-[15px] leading-relaxed">{suggestion.note}</p>
                  <div className="mt-3 flex gap-2">
                    <button
                      type="button"
                      disabled={busy === suggestion.id}
                      onClick={() => void review(suggestion.id, 'approved')}
                      className={`${button} bg-[#1d2a4a] text-white`}
                    >
                      Approve
                    </button>
                    <button
                      type="button"
                      disabled={busy === suggestion.id}
                      onClick={() => void review(suggestion.id, 'rejected')}
                      className={`${button} bg-[#f1f2f4]`}
                    >
                      Reject
                    </button>
                  </div>
                </li>
              ))}
            </ul>
          )
        )}
      </div>
    </main>
  );
}
