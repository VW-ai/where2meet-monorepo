import { atTime, defaultMeetingDate } from '@/features/meeting/lib/phone-plan';
import type { Locale } from '@/shared/lib/locale';
import type { PlanSeed } from '../model/plan-seed';

export const SCENES = ['dinner', 'basketball', 'museum', 'custom'] as const;
export type Scene = (typeof SCENES)[number];
export type PhotoScene = Exclude<Scene, 'custom'>;

export const TITLES = {
  en: {
    dinner: ['Dinner', 'with ', 'friends'],
    basketball: ['Pickup', '', 'basketball'],
    museum: ['A day at', 'the ', 'museum'],
    custom: ['What’s', 'the ', 'plan'],
  },
  zh: {
    dinner: ['和朋友', '一起', '吃饭'],
    basketball: ['约朋友', '去打', '篮球'],
    museum: ['一起去', '逛', '博物馆'],
    custom: ['这次', '想做', '什么'],
  },
} as const;

export function sceneTitle(scene: Scene, locale: Locale) {
  if (scene === 'custom') return '';
  const [first, plain, accent] = TITLES[locale][scene];
  return first + (locale === 'zh' ? '' : ' ') + plain + accent;
}

export interface SceneDraft {
  title: string;
  when: Date | null;
  placeId?: string;
}

export function sceneForTitle(title: string): PhotoScene {
  if (/basketball|hoops|篮球/i.test(title)) return 'basketball';
  if (/museum|gallery|weekend hangout|博物馆|看展/i.test(title)) return 'museum';
  return 'dinner';
}

export function sceneDate(scene: Scene, now: Date) {
  if (scene === 'dinner' || scene === 'custom') return defaultMeetingDate(now);
  const next = scene === 'museum' ? atTime(now, 13, 0) : atTime(now, 17, 30);
  if (next <= now) next.setDate(next.getDate() + 1);
  return next;
}

export function sceneDrafts(locale: Locale, seed: PlanSeed, now: Date | null) {
  const selected = sceneForTitle(seed.title ?? '');
  const make = (scene: Scene): SceneDraft => {
    const initial = scene === selected ? seed : {};
    return {
      title: initial.title ?? sceneTitle(scene, locale),
      when: initial.time ? new Date(initial.time) : now && sceneDate(scene, now),
      placeId: initial.placeId,
    };
  };
  return {
    dinner: make('dinner'),
    basketball: make('basketball'),
    museum: make('museum'),
    custom: make('custom'),
  };
}
