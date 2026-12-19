const NEW_YORK_DAY = new Intl.DateTimeFormat('en-US', {
  timeZone: 'America/New_York',
  month: 'numeric',
  day: 'numeric',
});

/** December 1 to January 1 in New York, when the site wears its holiday look. */
export function isChristmas(now: Date): boolean {
  const day = NEW_YORK_DAY.format(now);
  return day.startsWith('12/') || day === '1/1';
}
