/**
 * POST /api/auth/recovery/reset - Set a new password
 */

import type { NextRequest } from 'next/server';
import { proxyToBackend } from '@/lib/api/auth-user-router';

export function POST(request: NextRequest) {
  return proxyToBackend(request, '/api/auth/recovery/reset');
}
