/**
 * Public MCP endpoint at www.where2meet.org/mcp.
 *
 * The MCP server runs in the API (POST /mcp there). This route passes requests
 * through so AI clients get a stable address on our own domain, and forwards
 * the caller's IP with the shared secret so the API's per-IP limit still works.
 */

import { forwardedClientHeaders } from '@/lib/api/forwarded-client';

export const dynamic = 'force-dynamic';

const BACKEND_URL = process.env.NEXT_PUBLIC_BACKEND_URL || 'http://localhost:3000';

const PASSED_REQUEST_HEADERS = ['accept', 'content-type', 'user-agent', 'last-event-id'];

function passesThrough(name: string, allowed: string[]) {
  const lower = name.toLowerCase();
  return allowed.includes(lower) || lower.startsWith('mcp-');
}

async function proxy(request: Request): Promise<Response> {
  const headers = new Headers(forwardedClientHeaders(request.headers));
  request.headers.forEach((value, name) => {
    if (passesThrough(name, PASSED_REQUEST_HEADERS)) headers.set(name, value);
  });

  const upstream = await fetch(`${BACKEND_URL}/mcp`, {
    method: request.method,
    headers,
    body: request.method === 'POST' ? await request.text() : undefined,
  });

  const responseHeaders = new Headers({ 'cache-control': 'no-store' });
  upstream.headers.forEach((value, name) => {
    if (passesThrough(name, ['content-type', 'allow', 'retry-after', 'www-authenticate'])) {
      responseHeaders.set(name, value);
    }
  });
  return new Response(upstream.body, { status: upstream.status, headers: responseHeaders });
}

export { proxy as POST, proxy as GET, proxy as DELETE };
