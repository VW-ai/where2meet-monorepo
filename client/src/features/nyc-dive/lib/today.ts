import 'server-only';
import { parseQuestion, type DiveQuestion } from '../model/dive';

const BACKEND_URL = process.env.NEXT_PUBLIC_BACKEND_URL || 'http://localhost:3000';
const REVALIDATE_SECONDS = 60;
const TIMEOUT_MS = 5000;

export async function loadTodayQuestion(): Promise<DiveQuestion | null> {
  try {
    const response = await fetch(`${BACKEND_URL}/api/dive/today`, {
      next: { revalidate: REVALIDATE_SECONDS },
      signal: AbortSignal.timeout(TIMEOUT_MS),
    });
    if (!response.ok) throw new Error(`status ${response.status}`);
    return parseQuestion(await response.json());
  } catch (error) {
    console.error('[nyc-dive] Today’s question could not load:', error);
    return null;
  }
}
