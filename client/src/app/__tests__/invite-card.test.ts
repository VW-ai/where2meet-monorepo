import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import jsQR from 'jsqr';
import sharp from 'sharp';
import { SITE_CONFIG } from '@/lib/seo/metadata';
import { GET } from '@/app/meet/[id]/invite.png/route';
import type { Event, Venue } from '@/entities';
import { eventClient, venueClient } from '@/features/meeting/api';
import { APIError } from '@/lib/api/client';

vi.mock('@/features/meeting/api', () => ({
  eventClient: { get: vi.fn() },
  venueClient: { get: vi.fn() },
}));

const GREY_PIXEL_JPEG = Buffer.from(
  '/9j/2wBDABALDA4MChAODQ4SERATGCgaGBYWGDEjJR0oOjM9PDkzODdASFxOQERXRTc4UG1RV19iZ2hnPk1xeXBkeFxlZ2P/2wBDARESEhgVGC8aGi9jQjhCY2NjY2NjY2NjY2NjY2NjY2NjY2NjY2NjY2NjY2NjY2NjY2NjY2NjY2NjY2NjY2NjY2P/wAARCAABAAEDAREAAhEBAxEB/8QAFAABAAAAAAAAAAAAAAAAAAAAAP/EABQQAQAAAAAAAAAAAAAAAAAAAAD/xAAUAQEAAAAAAAAAAAAAAAAAAAAA/8QAFBEBAAAAAAAAAAAAAAAAAAAAAP/aAAwDAQACEQMRAD8AA//Z',
  'base64'
);

const coffee: Venue = {
  id: 'ChIJ787',
  name: '787 Coffee',
  address: '159 2nd Ave, New York, NY 10003',
  location: { lat: 40.7297, lng: -73.9868 },
  types: ['cafe', 'food'],
  rating: null,
  userRatingsTotal: null,
  priceLevel: null,
  openNow: null,
  photoUrl: 'https://photos.example/787.jpg',
};

const published: Event = {
  id: 'evt_1_abc',
  title: 'Coffee test',
  meetingTime: '2026-10-17T15:00:00Z',
  meetingTimeZone: 'America/New_York',
  mapProvider: 'google',
  createdAt: '2026-10-10T09:00:00Z',
  updatedAt: '2026-10-10T09:00:00Z',
  participants: [
    {
      id: 'p1',
      name: 'Victor',
      address: null,
      location: null,
      color: 'bg-coral-500',
      fuzzyLocation: false,
      isOrganizer: true,
    },
  ],
  mec: { center: { lat: 40.73, lng: -73.99 }, radiusMeters: 1200 },
  publishedVenueId: coffee.id,
  publishedAt: '2026-10-14T12:00:00Z',
  settings: { allowParticipantsAfterPublish: true },
};

const fetchMock = vi.fn(async (_url: string, _init?: RequestInit) => new Response(GREY_PIXEL_JPEG));

function invite(id = published.id, query = '') {
  return GET(new Request(`http://localhost/meet/${id}/invite.png${query}`), {
    params: Promise.resolve({ id }),
  });
}

async function pngSize(response: Response) {
  expect(response.headers.get('content-type')).toBe('image/png');
  const png = Buffer.from(await response.arrayBuffer());
  expect(png.subarray(1, 4).toString('ascii')).toBe('PNG');
  return [png.readUInt32BE(16), png.readUInt32BE(20)];
}

beforeEach(() => {
  vi.stubGlobal('fetch', fetchMock);
  fetchMock.mockClear();
  vi.mocked(eventClient.get).mockResolvedValue(published);
  vi.mocked(venueClient.get).mockResolvedValue(coffee);
});

afterEach(() => {
  vi.unstubAllGlobals();
});

// Each test renders full PNGs with embedded fonts, which takes over 5s on CI runners.
describe('GET /meet/[id]/invite.png', { timeout: 30_000 }, () => {
  it('draws a 1200x630 PNG from the venue photo, cached a minute at the edge', async () => {
    const response = await invite();
    expect(response.status).toBe(200);
    expect(response.headers.get('cache-control')).toBe(
      'public, max-age=0, s-maxage=60, stale-while-revalidate=600'
    );
    expect(await pngSize(response)).toEqual([1200, 630]);
    expect(fetchMock.mock.calls.map(([url]) => url)).toEqual([coffee.photoUrl]);
  });

  it('draws the 1080x1350 portrait for ?format=portrait', async () => {
    expect(await pngSize(await invite(published.id, '?format=portrait'))).toEqual([1080, 1350]);
    expect(await pngSize(await invite(published.id, '?format=square'))).toEqual([1200, 630]);
  });

  it.each(['', '?format=portrait'])(
    'prints the same case-sensitive URL as Copy link in %s',
    async (query) => {
      const id = 'evt_1702000000000_a8K3mX2pQrS7nBvW';
      vi.mocked(eventClient.get).mockResolvedValue({ ...published, id });
      const response = await invite(id, query);
      const { data, info } = await sharp(Buffer.from(await response.arrayBuffer()))
        .ensureAlpha()
        .raw()
        .toBuffer({ resolveWithObject: true });
      const code = jsQR(new Uint8ClampedArray(data), info.width, info.height);
      expect(code?.data).toBe(
        (process.env.NEXT_PUBLIC_APP_URL ?? SITE_CONFIG.url) + '/m/a8K3mX2pQr'
      );
    }
  );

  it('asks Google Fonts for the Chinese characters, and still draws when that fails', async () => {
    vi.mocked(eventClient.get).mockResolvedValue({
      ...published,
      title: '周末咖啡',
      mapProvider: 'amap',
      meetingTimeZone: 'Asia/Shanghai',
    });
    expect(await pngSize(await invite(published.id, '?format=portrait'))).toEqual([1080, 1350]);
    const fontRequest = fetchMock.mock.calls
      .map(([url]) => new URL(url))
      .find((url) => url.hostname === 'fonts.googleapis.com');
    expect(fontRequest?.searchParams.get('family')).toBe('Noto Sans SC:wght@400;700');
    expect([...(fontRequest?.searchParams.get('text') ?? '')].sort().join('')).toBe(
      [...new Set('周末咖啡邀请你来时间参加已确定发起月日周六')].sort().join('')
    );
  });

  it('asks for the Chinese words that stand in for a missing time', async () => {
    vi.mocked(eventClient.get).mockResolvedValue({
      ...published,
      mapProvider: 'amap',
      meetingTime: null,
      meetingTimeZone: null,
    });
    await invite(published.id, '?format=portrait');
    const fontRequest = fetchMock.mock.calls
      .map(([url]) => new URL(url))
      .find((url) => url.hostname === 'fonts.googleapis.com');
    expect(fontRequest?.searchParams.get('text')).toContain('待');
    expect(fontRequest?.searchParams.get('text')).toContain('定');
  });

  it('still draws the card when the photo or the venue cannot be loaded', async () => {
    fetchMock.mockResolvedValueOnce(new Response(null, { status: 502 }));
    expect(await pngSize(await invite())).toEqual([1200, 630]);

    vi.mocked(venueClient.get).mockRejectedValueOnce(new APIError(500, 'INTERNAL', 'down'));
    expect(await pngSize(await invite())).toEqual([1200, 630]);
  });

  it('answers 404 for a draft event and for an unknown one', async () => {
    vi.mocked(eventClient.get).mockResolvedValueOnce({
      ...published,
      publishedAt: null,
      publishedVenueId: null,
    });
    expect((await invite()).status).toBe(404);

    vi.mocked(eventClient.get).mockRejectedValueOnce(new APIError(404, 'NOT_FOUND', 'no event'));
    expect((await invite('evt_0_nope')).status).toBe(404);
  });
});
