import fc from 'fast-check';
import { describe, expect, it } from 'vitest';
import { forwardedClientHeaders } from '@/lib/api/forwarded-client';

const SECRET = 's'.repeat(40);

describe('forwardedClientHeaders', () => {
  it('names the visitor Vercel saw, with the secret', () => {
    const incoming = new Headers({ 'x-real-ip': '203.0.113.7', 'x-forwarded-for': '203.0.113.7' });
    expect(forwardedClientHeaders(incoming, SECRET)).toEqual({
      'x-w2m-proxy-secret': SECRET,
      'x-w2m-client-ip': '203.0.113.7',
    });
  });

  it('falls back to the first X-Forwarded-For entry', () => {
    const incoming = new Headers({ 'x-forwarded-for': '198.51.100.4, 10.0.0.1' });
    expect(forwardedClientHeaders(incoming, SECRET)['x-w2m-client-ip']).toBe('198.51.100.4');
  });

  it('sends nothing without a secret or a visitor address', () => {
    expect(forwardedClientHeaders(new Headers({ 'x-real-ip': '203.0.113.7' }), undefined)).toEqual(
      {}
    );
    expect(forwardedClientHeaders(new Headers(), SECRET)).toEqual({});
  });

  it('names the visitor Cloudflare saw when www is proxied through it', () => {
    const incoming = new Headers({
      'x-real-ip': '172.70.42.9',
      'x-forwarded-for': '172.70.42.9',
      'cf-connecting-ip': '203.0.113.7',
    });
    expect(forwardedClientHeaders(incoming, SECRET)['x-w2m-client-ip']).toBe('203.0.113.7');
  });

  it('accepts Cloudflare edges on IPv6 too', () => {
    const incoming = new Headers({
      'x-real-ip': '2a06:98c0:3600::103',
      'cf-connecting-ip': '2001:db8::7',
    });
    expect(forwardedClientHeaders(incoming, SECRET)['x-w2m-client-ip']).toBe('2001:db8::7');
  });

  it('ignores CF-Connecting-IP from a caller that reached Vercel without Cloudflare', () => {
    const incoming = new Headers({
      'x-real-ip': '198.51.100.4',
      'cf-connecting-ip': '203.0.113.7',
    });
    expect(forwardedClientHeaders(incoming, SECRET)['x-w2m-client-ip']).toBe('198.51.100.4');
  });
});

// https://www.cloudflare.com/ips/, as listed on 2026-11-08
const CLOUDFLARE_V4 = [
  '173.245.48.0/20',
  '103.21.244.0/22',
  '103.22.200.0/22',
  '103.31.4.0/22',
  '141.101.64.0/18',
  '108.162.192.0/18',
  '190.93.240.0/20',
  '188.114.96.0/20',
  '197.234.240.0/22',
  '198.41.128.0/17',
  '162.158.0.0/15',
  '104.16.0.0/13',
  '104.24.0.0/14',
  '172.64.0.0/13',
  '131.0.72.0/22',
];
const CLOUDFLARE_V6 = [
  '2400:cb00::/32',
  '2606:4700::/32',
  '2803:f800::/32',
  '2405:b500::/32',
  '2405:8100::/32',
  '2a06:98c0::/29',
  '2c0f:f248::/32',
];

const v4Number = (ip: string) => ip.split('.').reduce((n, part) => n * 256 + Number(part), 0);
const v4Text = (n: number) => [24, 16, 8, 0].map((shift) => (n >>> shift) & 255).join('.');
const v4Ranges = CLOUDFLARE_V4.map((range) => {
  const [network, prefix] = range.split('/');
  return { start: v4Number(network), size: 2 ** (32 - Number(prefix)) };
});
const inCloudflareV4 = (ip: string) =>
  v4Ranges.some(({ start, size }) => v4Number(ip) >= start && v4Number(ip) < start + size);

/** Any address inside a listed range, IPv4 or IPv6, written in full. */
const cloudflareEdge = fc.oneof(
  fc
    .tuple(fc.constantFrom(...v4Ranges), fc.nat())
    .map(([{ start, size }, host]) => v4Text(start + (host % size))),
  fc
    .tuple(
      fc.constantFrom(...CLOUDFLARE_V6),
      fc.array(fc.nat(0xffff), { minLength: 7, maxLength: 7 })
    )
    .map(([range, rest]) => {
      const [network, prefix] = range.split('/');
      const [first, second] = network.split(':').map((part) => parseInt(part, 16));
      const free = 2 ** (32 - Number(prefix));
      const low = (second & ~(free - 1)) | (rest[0] & (free - 1));
      return [first, low, ...rest.slice(1)].map((part) => part.toString(16)).join(':');
    })
);
// Leaves out any IPv6 that starts like a listed range, which covers every address in one.
const otherPeer = fc.oneof(
  fc.ipV4().filter((ip) => !inCloudflareV4(ip)),
  fc
    .ipV6()
    .filter(
      (ip) =>
        !ip.includes('.') &&
        !CLOUDFLARE_V6.some((range) => ip.toLowerCase().startsWith(range.slice(0, 7)))
    )
);
const visitor = fc.oneof(fc.ipV4(), fc.ipV6());

describe('forwardedClientHeaders properties', () => {
  it('#141: trusts CF-Connecting-IP only from a Cloudflare peer', () => {
    fc.assert(
      fc.property(
        fc.boolean(),
        cloudflareEdge,
        otherPeer,
        visitor,
        (viaEdge, edge, other, claimed) => {
          const peer = viaEdge ? edge : other;
          const incoming = new Headers({ 'x-real-ip': peer, 'cf-connecting-ip': claimed });
          expect(forwardedClientHeaders(incoming, SECRET)['x-w2m-client-ip']).toBe(
            viaEdge ? claimed : peer
          );
        }
      )
    );
  });
});
