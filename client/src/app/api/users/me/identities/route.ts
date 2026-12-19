/**
 * GET /api/users/me/identities - The signed-in user's linked sign-in methods
 */

import type { NextRequest } from 'next/server';
import { proxyToBackend } from '@/lib/api/auth-user-router';

export function GET(request: NextRequest) {
  return proxyToBackend(request, '/api/users/me/identities');
}
