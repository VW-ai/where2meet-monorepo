/**
 * POST /api/dive/answers - A player's answer to one NYC Deep Dive round.
 * It goes through here so the API rate limits by the visitor's IP, not Vercel's.
 */

import type { NextRequest } from 'next/server';
import { proxyToBackend } from '@/lib/api/auth-user-router';

export function POST(request: NextRequest) {
  return proxyToBackend(request, '/api/dive/answers');
}
