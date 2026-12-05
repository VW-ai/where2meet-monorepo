/**
 * GET /api/users/me/events - The signed-in user's plans
 */

import type { NextRequest } from 'next/server';
import { proxyToBackend } from '@/lib/api/auth-user-router';

export function GET(request: NextRequest) {
  return proxyToBackend(request, '/api/users/me/events');
}
