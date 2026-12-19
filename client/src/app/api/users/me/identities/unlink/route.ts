/**
 * POST /api/users/me/identities/unlink - Unlink a sign-in method
 */

import type { NextRequest } from 'next/server';
import { proxyToBackend } from '@/lib/api/auth-user-router';

export function POST(request: NextRequest) {
  return proxyToBackend(request, '/api/users/me/identities/unlink');
}
