import type { NextRequest } from 'next/server';
import { proxyToBackend } from '@/lib/api/auth-user-router';

export function GET(request: NextRequest) {
  return proxyToBackend(request, `/api/dive/progress${request.nextUrl.search}`);
}
