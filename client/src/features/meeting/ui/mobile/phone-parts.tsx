'use client';

import { CatAvatar } from '@/components/cat/cat-avatar';
import { getMutedHexColor } from '@/features/meeting/lib/participant-colors';
import type { ReactNode } from 'react';
import type { Participant } from '@/entities';
import { initials } from '@/features/meeting/lib/phone-plan';
import { useToastStore } from '@/features/meeting/model/toast-store';
import { defineMessages, useMessages } from '@/shared/lib/i18n';

const messages = defineMessages({
  en: { you: 'You' },
  zh: { you: '我' },
});

export function useYouLabel() {
  return useMessages(messages).you;
}

export function Avatar({
  person,
  size,
  isYou,
}: {
  person: Pick<Participant, 'name' | 'color'>;
  size: number;
  isYou?: boolean;
}) {
  const you = useYouLabel();
  return (
    <CatAvatar
      size={size}
      className="pp-avatar"
      fill={getMutedHexColor(person.color)}
      title={person.name}
    >
      {isYou ? you : initials(person.name)}
    </CatAvatar>
  );
}

export function AvatarStack({
  people,
  size,
  max,
  myId,
}: {
  people: readonly Participant[];
  size: number;
  max: number;
  myId?: string | null;
}) {
  return (
    <span className="pp-stack">
      {people.slice(0, max).map((person) => (
        <Avatar key={person.id} person={person} size={size} isYou={person.id === myId} />
      ))}
    </span>
  );
}

export function Cta({
  children,
  disabled,
  onClick,
}: {
  children: ReactNode;
  disabled?: boolean;
  onClick?: () => void;
}) {
  return (
    <button type="button" className="pp-cta" data-off={disabled || undefined} onClick={onClick}>
      {children}
    </button>
  );
}

export function PhoneToast() {
  const { toast, dismissToast } = useToastStore();
  if (!toast) return null;
  return (
    <div role="status" className="pp-toast">
      <span>{toast.message}</span>
      {toast.action && (
        <button
          type="button"
          onClick={() => {
            dismissToast();
            toast.action?.run();
          }}
        >
          {toast.action.label}
        </button>
      )}
    </div>
  );
}
