/**
 * POST /api/users/me/events/claim - Attach a plan to the signed-in user
 */

import type { NextRequest } from 'next/server';
import { proxyToBackend } from '@/lib/api/auth-user-router';

export function POST(request: NextRequest) {
  return proxyToBackend(request, '/api/users/me/events/claim');
}
