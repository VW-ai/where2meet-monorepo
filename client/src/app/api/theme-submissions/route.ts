/**
 * POST /api/theme-submissions - A signed-in visitor suggests a place for a /nyc theme.
 * The session cookie lives on this site, so the call goes through here to the API.
 */

import type { NextRequest } from 'next/server';
import { proxyToBackend } from '@/lib/api/auth-user-router';

export function POST(request: NextRequest) {
  return proxyToBackend(request, '/api/theme-submissions');
}
