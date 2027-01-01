'use client';

import { useEffect } from 'react';
import { useParams } from 'next/navigation';
import {
  PhoneHeader,
  PhoneSheetHeading,
  PhoneShareButton,
} from '@/features/meeting/ui/mobile/phone-chrome';
import { Header } from '@/features/meeting/ui/header';
import { Sidebar } from '@/features/meeting/ui/sidebar';
import { MapArea } from '@/features/meeting/ui/map';
import { VersionedVenuePanel } from '@/features/meeting/ui/sidebar/versioned-venue-panel';
import { ParticipantStats } from '@/features/meeting/ui/sidebar/participant-stats';
import { ModalProvider } from '@/features/meeting/ui/modals';
import { ToastHost } from '@/features/meeting/ui/toast-host';
import { SignInNudge } from '@/features/auth/ui/sign-in-nudge';
import { InviteLanding } from '@/features/meeting/ui/invite-landing';
import { TutorialProvider } from '@/features/tutorial/ui';
import { useMeetingStore } from '@/features/meeting/model/meeting-store';
import { rememberPlan } from '@/features/meeting/model/recent-plans';
import { useParticipantStore } from '@/features/meeting/model/participant-store';
import { useUIStore } from '@/features/meeting/model/ui-store';
import { useAuthStore } from '@/features/auth/model/auth-store';
import { useVotingStore } from '@/features/voting/model/voting-store';
import { useTutorialStore } from '@/features/tutorial/model/tutorial-store';
import { eventClient } from '@/features/meeting/api';
import { useEventStream } from '@/features/meeting/hooks/useEventStream';
import { useUiVersionSwitch } from '@/features/meeting/hooks/useUiVersionSwitch';
import { usePhonePlan } from '@/features/meeting/hooks/usePhonePlan';
import { PhonePlan } from '@/features/meeting/ui/mobile/phone-plan';
import { analyticsEvents } from '@/lib/analytics/events';
import { usePortalStore } from '@/features/portal/model/portal-store';
import { LANGUAGE_TAGS, LocaleProvider, localeFor } from '@/shared/lib/i18n';

export default function MeetPage() {
  useUiVersionSwitch();
  const phonePlan = usePhonePlan();
  const sheetExpanded = useUIStore((state) => state.isSheetExpanded);
  const setSheetExpanded = useUIStore((state) => state.setSheetExpanded);
  const params = useParams();
  const eventId = params.id as string;
  const {
    currentEvent,
    setCurrentEvent,
    setLoadingEvent,
    setEventError,
    isLoadingEvent,
    eventError,
  } = useMeetingStore();
  const { loadVoteStatistics, setMyParticipantId } = useVotingStore();
  const {
    initializeOrganizerMode,
    initializeParticipantMode,
    organizerToken,
    participantToken,
    organizerParticipantId,
    currentParticipantId,
  } = useAuthStore();
  const { setParticipants } = useParticipantStore();
  const { hasSeenOrganizerTutorial, startTutorial } = useTutorialStore();
  // Arriving from the create page, the tutorial waits for the transition to finish.
  const arriving = usePortalStore((state) => state.status !== 'idle');

  // Get authentication token (prefer organizer token, fallback to participant token)
  const token = organizerToken || participantToken || null;

  // Initialize organizer and participant modes based on localStorage tokens
  useEffect(() => {
    if (eventId) {
      initializeOrganizerMode(eventId);
      initializeParticipantMode(eventId);
    }
  }, [eventId, initializeOrganizerMode, initializeParticipantMode]);

  // Set participant ID for voting (organizer's participant ID takes precedence)
  useEffect(() => {
    // Null too: undoing a claim makes the viewer nobody again
    setMyParticipantId(organizerParticipantId || currentParticipantId || null);
  }, [organizerParticipantId, currentParticipantId, setMyParticipantId]);

  // Restore user identity using /me endpoint after page refresh
  useEffect(() => {
    async function restoreIdentity() {
      if (!eventId || !token) return;

      try {
        const participant = await eventClient.getMe(eventId, token);
        console.log('[MeetPage] Restored participant identity:', {
          id: participant.id,
          name: participant.name,
          isOrganizer: participant.isOrganizer,
        });

        // Update auth store with participant info if needed
        // This ensures the participant ID is available for voting operations
        const { setParticipantInfo } = useAuthStore.getState();
        if (!participantToken && participant.participantToken) {
          setParticipantInfo(eventId, participant.id, participant.participantToken);
        }
      } catch (error) {
        console.error('[MeetPage] Failed to restore identity:', error);
        // Silently fail - user may not have a token or it may be invalid
      }
    }

    restoreIdentity();
  }, [eventId, token, participantToken]);

  // Connect to SSE stream for real-time updates
  // Trigger snapshot reconciliation on (re)connect to prevent drift
  useEventStream(eventId, token, {
    onConnect: () => {
      console.log(
        '[SSE] Connection established - loading vote statistics snapshot for reconciliation'
      );
      loadVoteStatistics(eventId);
    },
  });

  // Sync participants from event to participant store
  useEffect(() => {
    if (!currentEvent?.participants) {
      return;
    }

    // Sync participants to participant store for SSE updates and UI rendering
    console.log('[MeetPage] Syncing participants to store:', currentEvent.participants.length);
    setParticipants(currentEvent.participants);
  }, [currentEvent, setParticipants]);

  // Load initial vote statistics once event is loaded
  // Real-time updates are handled via SSE connection
  useEffect(() => {
    if (!eventId || !currentEvent) {
      return;
    }

    // Load initial vote statistics
    loadVoteStatistics(eventId);
  }, [eventId, currentEvent, loadVoteStatistics]);

  useEffect(() => {
    async function loadEvent() {
      if (!eventId) return;

      try {
        setLoadingEvent(true);
        setEventError(null);
        const event = await eventClient.getAsViewer(eventId);
        setCurrentEvent(event);
        rememberPlan(event);
      } catch (error) {
        console.error('Failed to load event:', error);
        setEventError(error instanceof Error ? error.message : 'Failed to load event');
      } finally {
        setLoadingEvent(false);
      }
    }

    loadEvent();
  }, [eventId, setCurrentEvent, setLoadingEvent, setEventError]);

  // Trigger tutorial for first-time organizers
  useEffect(() => {
    // Only trigger after event loads successfully
    if (!currentEvent || isLoadingEvent) return;

    // Only for organizers (has organizer token)
    if (!organizerToken) return;

    // The phone flow leads with its own first step
    if (phonePlan) return;

    if (arriving) return;

    // Check if first time
    if (!hasSeenOrganizerTutorial) {
      // Small delay to let page render
      setTimeout(() => {
        startTutorial();
        analyticsEvents.tutorialStarted(eventId);
      }, 800);
    }
  }, [
    currentEvent,
    isLoadingEvent,
    organizerToken,
    hasSeenOrganizerTutorial,
    startTutorial,
    eventId,
    arriving,
    phonePlan,
  ]);

  // Loading state
  if (isLoadingEvent) {
    return (
      <div
        className="flex items-center justify-center h-screen bg-background"
        role="status"
        aria-live="polite"
      >
        <div className="text-center space-y-4">
          <div
            className="inline-block animate-spin rounded-full h-12 w-12 border-b-2 border-coral-500"
            aria-hidden="true"
          />
          <p className="text-sm text-muted-foreground">Loading event...</p>
        </div>
      </div>
    );
  }

  // Error state
  if (eventError) {
    return (
      <div className="flex items-center justify-center h-screen bg-background p-8">
        <div className="bg-red-50 border-2 border-red-200 rounded-xl p-6 max-w-md">
          <h2 className="text-lg font-semibold text-red-900 mb-2">Failed to load event</h2>
          <p className="text-sm text-red-700">{eventError}</p>
          <button
            onClick={() => window.location.reload()}
            className="mt-4 px-4 py-2 bg-red-600 text-white rounded-full text-sm font-medium hover:bg-red-700 transition-colors focus:outline-none focus:ring-2 focus:ring-red-500 focus:ring-offset-2"
          >
            Try Again
          </button>
        </div>
      </div>
    );
  }

  // Meetings in mainland China show Chinese to everyone who opens them
  const locale = localeFor(currentEvent?.mapProvider);

  return (
    <LocaleProvider locale={locale}>
      <TutorialProvider>
        <div
          className="meeting-screen relative h-screen w-screen overflow-clip"
          data-expanded={sheetExpanded}
          data-plan={phonePlan || undefined}
          lang={LANGUAGE_TAGS[locale]}
        >
          {/* Map - Full Screen Background */}
          <div className="meeting-map absolute inset-0">
            <MapArea />
          </div>

          {phonePlan ? (
            <PhonePlan />
          ) : (
            <div className="relative z-10 h-full w-full pointer-events-none">
              {/* Header - Floating at top */}
              <div className="meeting-header pointer-events-auto hidden md:block">
                <Header eventId={eventId} />
              </div>

              <PhoneHeader eventId={eventId} />

              {/* Sidebar - Floating overlay (bottom on mobile, left on desktop) */}
              <div className="meeting-sheet pointer-events-auto md:absolute md:top-[10vh] md:left-0 md:bottom-3 md:right-auto md:h-auto md:max-h-[calc(90vh-1rem)]">
                <PhoneSheetHeading
                  expanded={sheetExpanded}
                  onToggle={() => setSheetExpanded(!sheetExpanded)}
                />
                <div id="meeting-sheet-content" className="meeting-sheet-content md:h-full">
                  <Sidebar />
                </div>
                <PhoneShareButton />
              </div>

              {/* Venue Info Slide-out - Global overlay */}
              <div className="pointer-events-auto">
                <VersionedVenuePanel />
              </div>

              {/* Participant Stats Slide-out */}
              <div className="pointer-events-auto">
                <ParticipantStats />
              </div>
            </div>
          )}

          {/* Modals */}
          <ModalProvider />
          <InviteLanding eventId={eventId} phone={phonePlan} />
          <SignInNudge eventId={eventId} />
          {!phonePlan && <ToastHost />}
        </div>
      </TutorialProvider>
    </LocaleProvider>
  );
}
