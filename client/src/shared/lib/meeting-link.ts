/** Matches a short link code: the first 10 characters of a meeting ID's random part. */
export const SHORT_CODE_PATTERN = /^[a-zA-Z0-9]{10}$/;

/** The short link code for a meeting ID like `evt_1702000000000_a8K3mX2pQrS7nBvW`. */
export function shortCodeOf(eventId: string): string {
  return (eventId.split('_')[2] ?? '').slice(0, 10);
}

const EVENT_ID_PATTERN = /^evt_\d+_[a-zA-Z0-9]+$/;

/**
 * Where a pasted invitation leads: a full or partial meeting link, a short link, a meeting ID or a
 * short code. Null for anything else, so a stray word never turns into a 404.
 */
export function invitationPath(input: string): string | null {
  const parts = input.trim().split(/[/?#\s]+/).filter(Boolean);
  const meet = parts.indexOf('meet');
  const short = parts.indexOf('m');
  const candidate = meet >= 0 ? parts[meet + 1] : short >= 0 ? parts[short + 1] : parts.at(-1);
  if (!candidate) return null;
  if (EVENT_ID_PATTERN.test(candidate)) return `/meet/${candidate}`;
  if (SHORT_CODE_PATTERN.test(candidate)) return `/m/${candidate}`;
  return null;
}

/** The link people share: `https://www.where2meet.org/m/a8K3mX2pQr`, which redirects to the meeting. */
export function meetingShareUrl(origin: string, eventId: string): string {
  return `${origin}/m/${shortCodeOf(eventId)}`;
}
