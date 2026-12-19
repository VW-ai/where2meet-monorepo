'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { useParams, useRouter } from 'next/navigation';
import { useAuthStore } from '@/features/auth/model/auth-store';
import { eventClient } from '@/features/meeting/api';

const button =
  'inline-flex min-h-11 items-center rounded-full bg-[#c83f49] px-5 text-sm font-semibold text-white hover:bg-[#b73540] focus:outline-none focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#b73540]';

/**
 * One-time organizer link from an AI agent: /meet/<id>/claim#<code>.
 * The code sits in the fragment so it never reaches server logs or referrers.
 */
export default function ClaimOrganizerPage() {
  const { id } = useParams<{ id: string }>();
  const router = useRouter();
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    const code = window.location.hash.slice(1);
    // Clear the code from the address bar and history before anything else.
    window.history.replaceState(null, '', window.location.pathname);
    if (!code) {
      setFailed(true);
      return;
    }
    eventClient
      .claimOrganizer(id, code)
      .then(({ participantToken, organizerParticipantId }) => {
        useAuthStore.getState().setOrganizerInfo(id, participantToken, organizerParticipantId);
        router.replace(`/meet/${id}`);
      })
      .catch(() => setFailed(true));
  }, [id, router]);

  return (
    <div className="min-h-screen bg-[#eef1f4] text-[#21252b]">
      <main className="mx-auto max-w-xl px-4 pb-10 pt-16">
        {failed ? (
          <>
            <h1 className="mb-4 text-2xl font-bold tracking-[-0.6px]">
              This organizer link no longer works
            </h1>
            <div className="rounded-[28px] bg-white p-5 shadow-[0_4px_24px_rgba(23,37,45,0.1)] sm:p-6">
              <p className="text-sm leading-relaxed text-[#666b73]">
                Organizer links work once and expire after 7 days. You can still open the meeting as
                a guest, or ask your assistant to make a new one.
              </p>
              <div className="mt-4">
                <Link href={`/meet/${id}`} className={button}>
                  Open the meeting
                </Link>
              </div>
            </div>
          </>
        ) : (
          <p className="text-sm text-[#666b73]" role="status">
            Opening your meeting as organizer…
          </p>
        )}
      </main>
    </div>
  );
}
