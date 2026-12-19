/**
 * GET /api/users/me - The signed-in user's profile
 * PATCH /api/users/me - Update it
 */

import type { NextRequest } from 'next/server';
import { proxyToBackend } from '@/lib/api/auth-user-router';

export function GET(request: NextRequest) {
  return proxyToBackend(request, '/api/users/me');
}

export function PATCH(request: NextRequest) {
  return proxyToBackend(request, '/api/users/me');
}
