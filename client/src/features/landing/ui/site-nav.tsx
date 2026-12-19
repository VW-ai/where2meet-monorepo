'use client';

import type { Ref } from 'react';
import Image from 'next/image';
import Link from 'next/link';
import catLogo from '@/components/cat/logo.svg';
import { useAuthStore } from '@/features/auth/model/auth-store';
import { UserMenu } from '@/features/auth/ui/user-menu';
import { SantaHat } from './christmas';
import { defineMessages, useMessages } from '@/shared/lib/i18n';

const messages = defineMessages({ en: { signIn: 'Sign in' }, zh: { signIn: '登录' } });

/** The logo and account bar of the home and create pages. */
export function SiteNav({ logoRef, hat }: { logoRef?: Ref<HTMLImageElement>; hat?: boolean }) {
  const t = useMessages(messages);
  const isAuthenticated = useAuthStore((state) => state.isAuthenticated);
  return (
    <nav className="site-nav" data-leave="120">
      <Link href="/" className="site-nav-logo">
        <span className="site-nav-cat">
          <Image
            ref={logoRef}
            src={catLogo}
            alt=""
            width={26}
            height={26}
            className="portal-logo"
            priority
          />
          {hat && <SantaHat />}
        </span>
        where2meet
      </Link>
      {isAuthenticated ? (
        <UserMenu />
      ) : (
        <Link href="/auth/signin" className="site-nav-account">
          {t.signIn}
        </Link>
      )}
    </nav>
  );
}
