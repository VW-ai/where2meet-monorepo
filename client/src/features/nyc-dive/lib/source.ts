import 'server-only';
import { parseDailyDive, parsePack, parsePacks, type Dive, type PackSummary } from '../model/dive';

const BACKEND_URL = process.env.NEXT_PUBLIC_BACKEND_URL || 'http://localhost:3000';
const TIMEOUT_MS = 5000;

async function load<T>(path: string, revalidate: number, parse: (body: unknown) => T): Promise<T> {
  const response = await fetch(`${BACKEND_URL}${path}`, {
    next: { revalidate },
    signal: AbortSignal.timeout(TIMEOUT_MS),
  });
  if (!response.ok) throw new Error(`${path} answered ${response.status}`);
  return parse(await response.json());
}

export async function loadTodayDive(): Promise<Dive | null> {
  try {
    return await load('/api/dive/today', 60, parseDailyDive);
  } catch (error) {
    console.error('[nyc-dive] Today’s dive could not load:', error);
    return null;
  }
}

export async function loadPacks(): Promise<PackSummary[]> {
  try {
    return await load('/api/dive/packs', 300, parsePacks);
  } catch (error) {
    console.error('[nyc-dive] The packs could not load:', error);
    return [];
  }
}

export async function loadPack(slug: string): Promise<Dive | null> {
  const response = await fetch(`${BACKEND_URL}/api/dive/packs/${encodeURIComponent(slug)}`, {
    next: { revalidate: 300 },
    signal: AbortSignal.timeout(TIMEOUT_MS),
  });
  if (response.status === 404) return null;
  if (!response.ok) throw new Error(`The ${slug} pack answered ${response.status}`);
  return parsePack(await response.json());
}
