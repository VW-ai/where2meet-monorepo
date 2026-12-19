'use client';

import { useState, useEffect } from 'react';
import { useUIStore } from '@/features/meeting/model/ui-store';
import { useUiVersion } from '@/features/meeting/model/ui-version-store';
import { ParticipantSection } from './participant-section';
import { VenueSection } from './venue-section';
import { PlanTicket } from './plan-ticket';
import { EveryoneAgrees } from './everyone-agrees';
import { cn } from '@/shared/lib/cn';

export function Sidebar() {
  const { activeView, isSidebarVisible } = useUIStore();
  const version = useUiVersion();
  const [isTransitioning, setIsTransitioning] = useState(false);
  const [displayView, setDisplayView] = useState(activeView);

  useEffect(() => {
    if (activeView !== displayView) {
      setIsTransitioning(true);

      // Wait for fade-out to complete, then switch content and fade-in
      const timer = setTimeout(() => {
        setDisplayView(activeView);
        setIsTransitioning(false);
      }, 200); // Half of total transition time for fade-out

      return () => clearTimeout(timer);
    }
  }, [activeView, displayView]);

  return (
    <aside
      className={cn(
        'h-full w-full',
        // Progressive width scaling
        'sm:w-full md:w-[300px] lg:w-[360px] xl:w-[400px]',
        'md:max-w-[35vw] lg:max-w-[30vw]',
        // Progressive spacing
        'md:ml-2 lg:ml-3',
        'rounded-b-2xl md:rounded-2xl',
        // Scroll behavior (prevents stuck scrolling on mobile)
        'overflow-y-auto overflow-x-visible overscroll-contain',
        'transition-transform duration-300 ease-in-out',
        // Semi-transparent background
        'bg-white/90 backdrop-blur-md',
        'border border-border/50',
        'shadow-xl',
        // Mobile: slide from bottom
        isSidebarVisible ? 'translate-y-0' : 'translate-y-full md:translate-y-0',
        // Desktop: slide from left
        isSidebarVisible ? 'md:translate-x-0' : 'md:-translate-x-full'
      )}
    >
      <div className="p-4 md:p-5 lg:p-6 space-y-4 md:space-y-5 lg:space-y-6 relative">
        {version === 'v2' && <PlanTicket />}
        {version === 'v2' && <EveryoneAgrees />}

        {/* Content based on active view with smooth cross-fade transitions */}
        <div
          className={cn(
            'transition-opacity duration-200 ease-in-out',
            isTransitioning ? 'opacity-0' : 'opacity-100'
          )}
        >
          {displayView === 'participant' ? <ParticipantSection /> : <VenueSection />}
        </div>
      </div>
    </aside>
  );
}
