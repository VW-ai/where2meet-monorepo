/**
 * POST /api/auth/register - Create an account
 */

import type { NextRequest } from 'next/server';
import { proxyToBackend } from '@/lib/api/auth-user-router';

export function POST(request: NextRequest) {
  return proxyToBackend(request, '/api/auth/register');
}
