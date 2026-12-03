import type { NextRequest } from 'next/server';
import { proxyToBackend } from '@/lib/api/auth-user-router';

export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ questionId: string }> }
) {
  const { questionId } = await params;
  return proxyToBackend(
    request,
    `/api/dive/${encodeURIComponent(questionId)}/results${request.nextUrl.search}`
  );
}
