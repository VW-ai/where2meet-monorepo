/** POST /api/admin/theme-submissions/:id/review - An admin approves or rejects a suggestion. */

import type { NextRequest } from 'next/server';
import { proxyToBackend } from '@/lib/api/auth-user-router';

export async function POST(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  return proxyToBackend(request, `/api/admin/theme-submissions/${encodeURIComponent(id)}/review`);
}
