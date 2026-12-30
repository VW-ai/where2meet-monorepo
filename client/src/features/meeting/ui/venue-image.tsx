'use client';

import type { MouseEvent } from 'react';
import { Lock } from 'lucide-react';
import { usePhotosLocked } from '@/features/auth/model/photo-gate';
import { useSignInNudge } from '@/features/auth/model/sign-in-nudge';
import { cn } from '@/shared/lib/cn';
import { defineMessages, useMessages } from '@/shared/lib/i18n';

const messages = defineMessages({
  en: { unlock: 'Sign in to see photos' },
  zh: { unlock: '登录看图片' },
});

interface VenueImageProps {
  src: string;
  alt: string;
  /** The big photo spells out what a tap does. Small ones show a lock. */
  large?: boolean;
  /** A row that is a button cannot hold another one. It leads to the panel's big photo instead. */
  insideButton?: boolean;
}

/** A place photo that blurs from the second search, and asks for sign-in when tapped. */
export function VenueImage({ src, alt, large = false, insideButton = false }: VenueImageProps) {
  const t = useMessages(messages);
  const locked = usePhotosLocked();
  if (!locked) {
    return <img src={src} alt={alt} loading="lazy" className="block size-full object-cover" />;
  }

  const wrapper = {
    className: 'relative block size-full cursor-pointer overflow-hidden',
    'data-photo-locked': true,
    onClick: (event: MouseEvent) => {
      event.stopPropagation();
      useSignInNudge.getState().open('photos');
    },
  };
  const content = (
    <>
      <img
        src={src}
        alt=""
        loading="lazy"
        className={cn(
          'block size-full scale-125 object-cover',
          large ? 'blur-[14px]' : 'blur-[5px]'
        )}
      />
      {large ? (
        <span className="absolute left-1/2 top-1/2 flex -translate-x-1/2 -translate-y-1/2 items-center gap-1.5 whitespace-nowrap rounded-full bg-white px-4 py-2.5 text-sm font-semibold text-[#21252b] shadow-[0_4px_16px_rgba(23,37,45,0.25)]">
          <Lock className="size-3.5" aria-hidden="true" />
          {t.unlock}
        </span>
      ) : (
        <Lock
          className="absolute inset-0 m-auto size-4 text-white drop-shadow"
          aria-hidden="true"
        />
      )}
    </>
  );
  return insideButton ? (
    <span {...wrapper}>{content}</span>
  ) : (
    <button type="button" aria-label={t.unlock} {...wrapper}>
      {content}
    </button>
  );
}
