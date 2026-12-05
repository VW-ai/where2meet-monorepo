/**
 * GET /api/auth/session - The current session's user.
 * Signed-out visitors get 200 with `{ user: null }`, because browsers log a 401 as an
 * error on every page. The iOS app calls the API directly and still gets the 401.
 */

import { NextResponse, type NextRequest } from 'next/server';
import { proxyToBackend } from '@/lib/api/auth-user-router';

export async function GET(request: NextRequest) {
  if (!request.cookies.has('session_token')) return NextResponse.json({ user: null });
  const response = await proxyToBackend(request, '/api/auth/session');
  return response.status === 401 ? NextResponse.json({ user: null }) : response;
}
