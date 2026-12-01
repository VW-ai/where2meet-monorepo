/** GET /api/admin/theme-submissions - Place suggestions waiting for an admin's review. */

import type { NextRequest } from 'next/server';
import { proxyToBackend } from '@/lib/api/auth-user-router';

export function GET(request: NextRequest) {
  return proxyToBackend(request, '/api/admin/theme-submissions');
}
