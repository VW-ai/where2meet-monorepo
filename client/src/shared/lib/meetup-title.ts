import { LANGUAGE_TAGS, type Locale } from '@/shared/lib/locale';

const TITLES: Record<Locale, { hosted: (host: string) => string; untitled: string }> = {
  en: { hosted: (host) => `${host}’s meetup`, untitled: 'Let’s meet up' },
  zh: { hosted: (host) => `${host}发起的见面`, untitled: '见个面吧' },
};

const HOST_MAX = 50;

/** The end of a name that carries its date: ` · Sat, Jun 12`. No zone means the browser's. */
function daySuffix(when: Date, locale: Locale, timeZone?: string): string {
  const day = new Intl.DateTimeFormat(LANGUAGE_TAGS[locale], {
    weekday: 'short',
    month: 'short',
    day: 'numeric',
    timeZone,
  }).format(when);
  return ` · ${day}`;
}

/** What to call a meetup its organizer left unnamed, from what they did fill in. */
export function defaultTitle(host: string, when: Date | undefined, locale: Locale): string {
  const { hosted, untitled } = TITLES[locale];
  // An account name can be longer than the host field allows, and the server caps titles at 100.
  const shortHost = host.slice(0, HOST_MAX).trim();
  return (shortHost ? hosted(shortHost) : untitled) + (when ? daySuffix(when, locale) : '');
}

interface Day {
  at: Date;
  timeZone?: string;
}

/** `title` with the date it ends in moved to the new day. A title without that date is unchanged. */
export function redateTitle(title: string, from: Day, to: Day): string {
  for (const locale of ['en', 'zh'] as const) {
    const suffix = daySuffix(from.at, locale, from.timeZone);
    if (title.endsWith(suffix)) {
      return title.slice(0, -suffix.length) + daySuffix(to.at, locale, to.timeZone);
    }
  }
  return title;
}
