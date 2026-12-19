'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { ChevronRight } from 'lucide-react';
import { readRecentPlans, type RecentPlan } from '@/features/meeting/model/recent-plans';
import { cn } from '@/shared/lib/cn';
import { defineMessages, LANGUAGE_TAGS, useLocale, useMessages } from '@/shared/lib/i18n';

const messages = defineMessages({
  en: { heading: 'Your plans on this device', noTime: 'Time to be decided' },
  zh: { heading: '这台设备上的计划', noTime: '时间待定' },
});

function whenText(plan: RecentPlan, tag: string): string | null {
  if (!plan.meetingTime) return null;
  try {
    return new Intl.DateTimeFormat(tag, {
      weekday: 'short',
      month: 'short',
      day: 'numeric',
      hour: 'numeric',
      minute: '2-digit',
    }).format(new Date(plan.meetingTime));
  } catch {
    return null;
  }
}

/**
 * Meetings opened here before, so nobody needs an account or the original link to get back.
 * Renders nothing until it has read storage, and nothing when there are none.
 */
export function RecentPlans({ limit = 6, className }: { limit?: number; className?: string }) {
  const t = useMessages(messages);
  const tag = LANGUAGE_TAGS[useLocale()];
  const [plans, setPlans] = useState<RecentPlan[]>([]);

  useEffect(() => {
    setPlans(readRecentPlans());
  }, []);

  if (plans.length === 0) return null;

  return (
    <nav aria-label={t.heading} className={cn('text-left', className)}>
      <h2 className="mb-2 text-[10px] font-semibold uppercase tracking-[1.5px] text-[#8b9098]">
        {t.heading}
      </h2>
      <ul className="divide-y divide-[#eef1f4] overflow-hidden rounded-[18px] bg-white shadow-[0_2px_12px_rgba(23,37,45,0.08)]">
        {plans.slice(0, limit).map((plan) => (
          <li key={plan.id}>
            <Link
              href={`/meet/${plan.id}`}
              className="flex min-h-12 items-center gap-3 px-4 py-2.5 hover:bg-[#f7f8fa] focus:outline-none focus-visible:bg-[#f7f8fa]"
            >
              <span className="min-w-0 flex-1">
                <span className="block truncate text-[15px] font-semibold text-[#21252b]">
                  {plan.title}
                </span>
                <span className="block truncate text-xs text-[#666b73]">
                  {whenText(plan, tag) ?? t.noTime}
                </span>
              </span>
              <ChevronRight className="size-4 shrink-0 text-[#8b9098]" aria-hidden="true" />
            </Link>
          </li>
        ))}
      </ul>
    </nav>
  );
}
