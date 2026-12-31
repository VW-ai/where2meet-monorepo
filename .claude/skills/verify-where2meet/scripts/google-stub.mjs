// Local-only: made-up Google answers for calls the dev key may not make from a server.
const real = globalThis.fetch;
const names = [
  'Copper Kettle Coffee',
  'The Long Table',
  'Harbor Street Kitchen & Oyster Bar',
  'Juniper Room',
  'Blue Door Bakery',
  'Northside Noodle House',
  'Maple & Rye',
  'Lantern Tea House',
  'Fifth Corner Tavern',
  'Olive Branch',
  'Paper Crane Cafe',
  'Garden Court',
];
const venues = new Map();
const json = (o) =>
  new Response(JSON.stringify(o), { headers: { 'content-type': 'application/json' } });
globalThis.fetch = async (u, i) => {
  const s = String(u?.url ?? u);
  if (!s.startsWith('https://maps.googleapis.com/maps/api/')) return real(u, i);
  const q = new URL(s).searchParams;
  if (/nearbysearch|textsearch/.test(s)) {
    const [lat, lng] = q.get('location').split(',').map(Number);
    const results = names.map((n, k) => ({
      place_id: 'test_' + k,
      name: n,
      vicinity: `${100 + k * 7} Test Street, New York`,
      formatted_address: `${100 + k * 7} Test Street, New York`,
      types: ['cafe', 'food'],
      rating: 4.9 - k * 0.1,
      user_ratings_total: 900 - k * 50,
      price_level: 2,
      geometry: {
        location: { lat: lat + Math.sin(k * 2) * 0.012, lng: lng + Math.cos(k * 2) * 0.014 },
      },
    }));
    for (const v of results) venues.set(v.place_id, v);
    return json({ status: 'OK', results });
  }
  if (/place\/details/.test(s) && venues.has(q.get('place_id')))
    return json({ status: 'OK', result: venues.get(q.get('place_id')) });
  const r = await real(u, i);
  const c = await r
    .clone()
    .json()
    .catch(() => null);
  if (c?.status !== 'REQUEST_DENIED') return r;
  if (/directions/.test(s)) {
    const [a, b] = ['origin', 'destination'].map((k) => q.get(k).split(',').map(Number));
    const km = Math.hypot((a[0] - b[0]) * 111, (a[1] - b[1]) * 84) * 1.3;
    const speed = { driving: 22, transit: 18, bicycling: 14, walking: 5 }[q.get('mode')] ?? 20;
    const enc = (n) => {
      n = n < 0 ? ~(n << 1) : n << 1;
      let o = '';
      while (n >= 32) {
        o += String.fromCharCode((32 | (n & 31)) + 63);
        n >>= 5;
      }
      return o + String.fromCharCode(n + 63);
    };
    const e = (x) => Math.round(x * 1e5);
    const points = enc(e(a[0])) + enc(e(a[1])) + enc(e(b[0]) - e(a[0])) + enc(e(b[1]) - e(a[1]));
    return json({
      status: 'OK',
      routes: [
        {
          legs: [
            {
              distance: { value: Math.round(km * 1000) },
              duration: { value: Math.round((km / speed) * 3600) + 240 },
            },
          ],
          overview_polyline: { points },
        },
      ],
    });
  }
  console.error('STUB denied by Google:', s.split('?')[0]);
  return r;
};
