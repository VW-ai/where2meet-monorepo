'use client';

import { useState } from 'react';
import { Send } from 'lucide-react';
import type { Venue } from '@/entities';
import { useAuthStore } from '@/features/auth/model/auth-store';
import { useMeetingStore } from '@/features/meeting/model/meeting-store';
import { publishErrorMessage, publishVenue } from '@/features/meeting/model/publish-venue';
import { cn } from '@/shared/lib/cn';
import { defineMessages, useLocale, useMessages } from '@/shared/lib/i18n';
import { BUTTON } from './venue-v2-parts';

const messages = defineMessages({
  en: {
    pick: () => 'Pick this, send to the group',
    picking: 'Locking it in…',
    hint: 'Locks it in and makes a card for your group chat.',
  },
  zh: {
    pick: () => '就定这家，发给大家',
    picking: '正在定…',
    hint: '定下后会生成一张卡片，直接发到群里。',
  },
});

/** The organizer's one-tap pick, right under the leading spot in the list. */
export function PickAndSend({ venue }: { venue: Venue }) {
  const t = useMessages(messages);
  const locale = useLocale();
  const eventId = useMeetingStore((state) => state.currentEvent?.id);
  const organizerToken = useAuthStore((state) => state.organizerToken);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const pick = async () => {
    if (!eventId || !organizerToken || busy) return;
    setBusy(true);
    setError(null);
    try {
      await publishVenue(eventId, venue, organizerToken);
    } catch (err) {
      setError(publishErrorMessage(err, locale));
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="grid gap-1 px-2.5 pb-2">
      <button type="button" className={cn(BUTTON.ink, 'w-full')} disabled={busy} onClick={pick}>
        <Send aria-hidden="true" />
        <span className="truncate">{busy ? t.picking : t.pick()}</span>
      </button>
      <p className="text-center text-xs text-v2-ink-3 text-balance">{t.hint}</p>
      {error && (
        <p role="alert" className="text-center text-[12.5px] text-v2-coral-deep">
          {error}
        </p>
      )}
    </div>
  );
}
