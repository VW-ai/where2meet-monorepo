'use client';

import { useState, useEffect, useRef, type ReactNode } from 'react';
import { useRouter } from 'next/navigation';
import Image from 'next/image';
import catLogo from '@/components/cat/logo.svg';
import { HeroInput } from '@/features/landing/ui/hero-input';
import { ActionButtons } from '@/features/landing/ui/action-buttons';
import { StoryPreview } from '@/features/landing/ui/story-preview';
import { LandingBackdrop } from '@/features/landing/ui/landing-backdrop';
import { eventClient, participantClient } from '@/features/meeting/api';
import { useAuthStore } from '@/features/auth/model/auth-store';
import { SignInButton } from '@/features/auth/ui/sign-in-button';
import { UserMenu } from '@/features/auth/ui/user-menu';
import { analyticsEvents } from '@/lib/analytics/events';
import { SITE_CONFIG } from '@/lib/seo/metadata';
import { usePortalStore } from '@/features/portal/model/portal-store';
import { browserTimeZone } from '@/shared/lib/meeting-times';
import { missingDetailsMessage } from '@/features/landing/lib/meeting-draft';
import { HOME_OCCASIONS } from '@/features/landing/lib/occasions';
import { readPlanSeed, type PlanSeed } from '@/features/landing/model/plan-seed';
import { voteForSeedPlace } from '@/features/landing/model/seed-vote';
import { isMainlandChinaTimeZone } from '@/shared/lib/map-provider';
import type { MapProvider } from '@/shared/types/map';
import { useUiVersionSwitch } from '@/features/meeting/hooks/useUiVersionSwitch';
import { useUiVersion } from '@/features/meeting/model/ui-version-store';
import { NycEntry } from './nyc-entry';
import { OpenInvitation, PlanComposer } from './plan-composer';
import { SiteFooter } from './site-footer';
import styles from './planner.module.css';
import { RecentPlans } from '@/features/meeting/ui/recent-plans';
import { LANGUAGE_TAGS, LocaleProvider, defineMessages, localeFor } from '@/shared/lib/i18n';

const messages = defineMessages({
  en: {
    pickAddress: 'Pick an address from the suggestions, or clear it to add it later.',
    createFailed: "We couldn't create your meeting. Check your connection and try again.",
  },
  zh: {
    pickAddress: '请从建议里选一个地址，或者先清空，之后再添加。',
    createFailed: '没能创建见面。请检查网络后重试。',
  },
});

export function LandingView({ children }: { children: ReactNode }) {
  useUiVersionSwitch();
  const version = useUiVersion();
  const router = useRouter();
  const { isAuthenticated, user } = useAuthStore();
  const [title, setTitle] = useState('');
  const [meetingTime, setMeetingTime] = useState('');
  const [organizerName, setOrganizerName] = useState('');
  const [address, setAddress] = useState('');
  const [placeId, setPlaceId] = useState('');
  const [locationError, setLocationError] = useState<string | null>(null);
  const [mapProvider, setMapProvider] = useState<MapProvider>('google');
  const [createError, setCreateError] = useState<string | null>(null);
  const [triedToCreate, setTriedToCreate] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [now, setNow] = useState<Date | null>(null);
  const [seed, setSeed] = useState<PlanSeed>({});
  // Browsers in mainland China get Amap, and the form and meeting are in Chinese
  const locale = localeFor(mapProvider);
  const t = messages[locale];
  const missingDetails = missingDetailsMessage({ title, meetingTime, organizerName }, locale);
  const logoRef = useRef<HTMLImageElement>(null);
  // While the create-meeting transition runs, the page steps aside for the cat.
  const leaving = usePortalStore((state) => state.status === 'running');

  // Signed-in users start with their profile name and default address
  useEffect(() => {
    if (!user) return;
    if (user.name) setOrganizerName((current) => current || user.name || '');
    if (user.defaultAddress && user.defaultPlaceId) {
      setAddress((current) => current || user.defaultAddress || '');
      setPlaceId((current) => current || user.defaultPlaceId || '');
    }
  }, [user]);

  // Browsers in mainland China start on Amap, where Google Maps doesn't load. A link
  // from the blog brings a draft to start from. Read after mount: the server render
  // can't know the visitor's time zone, and the home page renders without its query.
  useEffect(() => {
    if (isMainlandChinaTimeZone(browserTimeZone())) setMapProvider('amap');
    const today = new Date();
    setNow(today);
    const next = readPlanSeed(new URLSearchParams(window.location.search), today);
    setSeed(next);
    if (next.title) setTitle(next.title);
    if (next.time) setMeetingTime(next.time);
  }, []);

  const handleLocationChange = (nextAddress: string, nextPlaceId: string) => {
    setAddress(nextAddress);
    setPlaceId(nextPlaceId);
    setLocationError(null);
  };

  // The server creates the organizer as a placeholder participant; fill in who they
  // are and where they start so they land on the map ready to invite people.
  // Resolves to whether their starting point was saved.
  const saveOrganizerDetails = async (
    eventId: string,
    participantId: string,
    token: string
  ): Promise<boolean> => {
    const name = organizerName.trim();
    try {
      await participantClient.update(
        eventId,
        participantId,
        placeId ? { name, address: address.trim() } : { name },
        token
      );
      if (placeId) analyticsEvents.addLocation(eventId, address.trim());
      return !!placeId;
    } catch (error) {
      console.error('[LandingPage] Could not save organizer details:', error);
      // The address may not geocode; keep the name at least. The meeting page
      // then asks for the location again.
      if (placeId) {
        await participantClient.update(eventId, participantId, { name }, token).catch(() => {});
      }
      return false;
    }
  };

  const createPlan = async (draft: { title: string; when: Date; placeId?: string }) => {
    if (isLoading || leaving) return;
    setIsLoading(true);
    setCreateError(null);
    const portal = usePortalStore.getState();
    const logo = logoRef.current?.getBoundingClientRect();
    portal.start(
      logo ? { left: logo.left, top: logo.top, width: logo.width, height: logo.height } : null,
      locale
    );

    try {
      const event = await eventClient.create({
        title: draft.title.trim(),
        meetingTime: draft.when.toISOString(),
        meetingTimeZone: browserTimeZone(),
        mapProvider,
      });
      const { id, participantToken, organizerParticipantId } = event;
      let hasPin = false;
      let seededPlace: boolean | undefined;
      if (participantToken && organizerParticipantId) {
        useAuthStore.getState().setOrganizerInfo(id, participantToken, organizerParticipantId);
        if (version === 'classic') {
          hasPin = await saveOrganizerDetails(id, organizerParticipantId, participantToken);
        } else if (user?.name) {
          await participantClient
            .update(id, organizerParticipantId, { name: user.name }, participantToken)
            .catch((error) => console.error('Could not save the organizer name:', error));
        }
        if (draft.placeId) {
          seededPlace = await voteForSeedPlace(
            id,
            organizerParticipantId,
            participantToken,
            draft.placeId
          );
        }
        if (isAuthenticated) {
          try {
            const { userClient } = await import('@/features/user/api');
            await userClient.claimEvent({ eventId: id, participantToken });
          } catch (error) {
            console.error('Could not claim the meeting:', error);
          }
        }
      }
      analyticsEvents.createEvent(id, { src: seed.src, seededPlace });
      portal.created(id, hasPin);
      router.push(`/meet/${id}`);
    } catch (error) {
      console.error('Could not create the meeting:', error);
      portal.fail();
      setCreateError(t.createFailed);
    } finally {
      setIsLoading(false);
    }
  };

  if (version === 'v2') {
    return (
      <LocaleProvider locale={locale}>
        <div data-portal-leaving={leaving || undefined} className="bg-[#faf8f3] text-[#211d18]">
          <main>
            <PlanComposer
              key={now ? 'ready' : 'initial'}
              now={now}
              seed={seed}
              logoRef={logoRef}
              onCreate={createPlan}
              busy={isLoading || leaving}
              error={createError}
              onDismissError={() => setCreateError(null)}
            />
            <div className="mx-auto w-full max-w-6xl px-5 pt-7 sm:px-8">
              <RecentPlans className="mb-5" />
              <div className={styles.links}>
                <OpenInvitation />
                <NycEntry compact />
              </div>
              <div className={styles.discover}>{children}</div>
            </div>
          </main>
          <SiteFooter className="mx-auto max-w-6xl px-4 py-10" data-leave="0" />
        </div>
      </LocaleProvider>
    );
  }

  const handleCreateEvent = () => {
    if (missingDetails) {
      setTriedToCreate(true);
      return;
    }

    if (address.trim() && !placeId) {
      setLocationError(t.pickAddress);
      return;
    }

    void createPlan({ title, when: new Date(meetingTime), placeId: seed.placeId });
  };

  return (
    <div
      className="flex min-h-screen flex-col text-[#21252b]"
      data-portal-leaving={leaving || undefined}
    >
      <LandingBackdrop />
      <header className="mx-auto flex w-full max-w-xl items-center justify-between px-4 pt-4 sm:pt-5 lg:max-w-5xl lg:px-8 lg:pt-6">
        <div
          className="rounded-full bg-white p-1.5 shadow-[0_3px_16px_rgba(23,37,45,0.15)]"
          data-leave="60"
        >
          <Image
            ref={logoRef}
            src={catLogo}
            alt="Where2Meet"
            width={44}
            height={44}
            className="portal-logo h-9 w-9 lg:h-11 lg:w-11"
            priority
          />
        </div>
        {isAuthenticated ? (
          // The cat-head avatar is its own shape; a circle behind it would show around the ears
          <div data-leave="120">
            <UserMenu />
          </div>
        ) : (
          <div
            className="rounded-full bg-white shadow-[0_3px_16px_rgba(23,37,45,0.15)]"
            data-leave="120"
          >
            <SignInButton />
          </div>
        )}
      </header>

      <main className="mx-auto flex w-full max-w-xl flex-1 flex-col px-4 py-8 lg:max-w-5xl lg:px-8 lg:py-10">
        {/* On wide screens the form fills the first view, so the sections below it start under the fold. */}
        <div className="lg:grid lg:min-h-[calc(100svh-10rem)] lg:grid-cols-[minmax(0,26rem)_minmax(0,1fr)] lg:content-center lg:items-stretch lg:gap-10">
          <div className="flex flex-col">
            <h1
              data-leave="140"
              className="mb-5 text-center text-2xl font-bold tracking-[-0.6px] lg:mb-6 lg:text-left lg:text-[44px] lg:leading-[1.05]"
            >
              {SITE_CONFIG.tagline}
            </h1>

            <div
              className="mb-3 flex flex-wrap justify-center gap-2 lg:mb-6 lg:grid lg:w-full lg:grid-cols-2 lg:gap-2.5"
              aria-label="Meeting types"
              role="group"
              data-leave="100"
            >
              {HOME_OCCASIONS.map(({ label: en, zh, icon: Icon }) => {
                const label = locale === 'zh' ? zh : en;
                const selected = title === label;
                return (
                  <button
                    key={label}
                    type="button"
                    aria-pressed={selected}
                    onClick={() => setTitle(label)}
                    className={`inline-flex cursor-pointer items-center justify-center gap-1.5 whitespace-nowrap rounded-full px-3.5 py-2 text-sm font-semibold shadow-[0_2px_8px_rgba(23,37,45,0.12)] transition-[background-color,color,box-shadow,translate] duration-150 hover:-translate-y-px hover:shadow-[0_4px_14px_rgba(23,37,45,0.16)] focus:outline-none focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#b73540] active:translate-y-0 motion-reduce:transition-none motion-reduce:hover:translate-y-0 lg:px-3 lg:py-2.5 lg:text-[15px] ${
                      selected
                        ? 'bg-[#fff0ef] text-[#bc3942] hover:bg-[#ffe6e4]'
                        : 'bg-white text-[#21252b] hover:bg-[#fff6f5] hover:text-[#bc3942]'
                    }`}
                  >
                    <Icon size={15} className="lg:h-[18px] lg:w-[18px]" aria-hidden="true" />
                    {label}
                  </button>
                );
              })}
            </div>

            <div
              className="rounded-[28px] bg-white p-5 shadow-[0_4px_24px_rgba(23,37,45,0.1)] sm:p-6 lg:p-7"
              data-leave="40"
              lang={LANGUAGE_TAGS[locale]}
            >
              <LocaleProvider locale={locale}>
                <HeroInput
                  title={title}
                  meetingTime={meetingTime}
                  organizerName={organizerName}
                  address={address}
                  locationError={locationError}
                  mapProvider={mapProvider}
                  onTitleChange={setTitle}
                  onMeetingTimeChange={setMeetingTime}
                  onOrganizerNameChange={setOrganizerName}
                  onLocationChange={handleLocationChange}
                  onLocationError={setLocationError}
                />

                <ActionButtons onCreateEvent={handleCreateEvent} isLoading={isLoading} />

                {triedToCreate && missingDetails && (
                  <p role="alert" className="mt-3 text-sm text-red-600">
                    {missingDetails}
                  </p>
                )}

                {createError && (
                  <p role="alert" className="mt-3 text-sm text-red-600">
                    {createError}
                  </p>
                )}
              </LocaleProvider>
            </div>
          </div>

          <div className="mt-3 lg:mt-0 lg:h-full" data-leave="0">
            <StoryPreview />
          </div>
        </div>

        <RecentPlans className="mt-6 lg:max-w-md" />

        <NycEntry />

        {children}
      </main>

      <SiteFooter
        className="mx-auto w-full max-w-xl px-4 py-6 lg:max-w-5xl lg:px-8"
        data-leave="0"
      />
    </div>
  );
}
