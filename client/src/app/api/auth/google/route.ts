/**
 * POST /api/auth/google - Exchange a Google ID token for a session
 */

import type { NextRequest } from 'next/server';
import { proxyToBackend } from '@/lib/api/auth-user-router';

export function POST(request: NextRequest) {
  return proxyToBackend(request, '/api/auth/google');
}
