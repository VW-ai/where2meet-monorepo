'use client';

import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import Link from 'next/link';
import { List, Plus, Users } from 'lucide-react';
import { loadGooglePlaces } from '@/shared/lib/google-maps/loader';
import {
  clusterPoints,
  fitCamera,
  spreadOffsets,
  type GeoPoint,
  type Padding,
} from '../lib/cluster';
import { mapStyle } from '../lib/map-style';
import { createPinLayer, type PinLayer } from '../lib/pin-layer';
import { fetchLocations } from '../lib/place-locations';
import type { MapPlace } from '../model/community';
import { hasEnded, inRange, type EventFeed, type EventPin, type EventRange } from '../model/events';
import { NYC_PATH, themePath, type LiveTheme } from '../model/themes';
import { EventListSheet, EventSheet, NYU_BADGE } from './event-sheet';
import { ICON_VIEWBOX, ThemeIcon } from './icons';
import { ListSheet, PlaceSheet } from './place-sheet';
import { SuggestSheet } from './suggest-sheet';
import { patternBackground, themeStyle } from './theme-style';

const NYC_CENTER = { lat: 40.73, lng: -73.95 };
const PIN_HEIGHT = 44;
const DESKTOP = '(min-width: 768px)';
const REDUCED_MOTION = '(prefers-reduced-motion: reduce)';
const MAX_ZOOM = 18;
const EVENT_MAX_FIT_ZOOM = 15;

type Locations = ReadonlyMap<string, google.maps.LatLngLiteral>;
type MapState =
  | { status: 'loading' }
  | { status: 'ready'; maps: typeof google.maps; map: google.maps.Map; layer: PinLayer }
  | { status: 'failed' };
/** Pins fanned out on a ring around the spot they share. */
type Spread = { center: google.maps.LatLngLiteral; ids: readonly string[] };
/** One pin: a curated place, keyed by its place ID, or an event, keyed by its own ID. */
type Spot = { id: string; label: string; nyuOnly: boolean; community: boolean };

const RANGES: readonly { value: EventRange; label: string }[] = [
  { value: 'today', label: 'Today' },
  { value: 'week', label: 'This week' },
];
const NO_PINS: readonly EventPin[] = [];
const NO_PLACES: readonly MapPlace[] = [];

/**
 * A full-screen NYC map in the theme's style, with its pins, card and list. An event
 * theme passes `feed`, and its pins are this week's live events instead of places. A place
 * theme passes `places`: ours, then the visitor suggestions an admin approved.
 */
export function ThemeMap({
  theme,
  themes,
  places = NO_PLACES,
  feed = null,
}: {
  theme: LiveTheme;
  themes: readonly { slug: string; name: string }[];
  places?: readonly MapPlace[];
  feed?: EventFeed | null;
}) {
  const mapRef = useRef<HTMLDivElement>(null);
  const headerRef = useRef<HTMLElement>(null);
  const [state, setState] = useState<MapState>({ status: 'loading' });
  const [placeLocations, setPlaceLocations] = useState<Locations | null>(null);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [listOpen, setListOpen] = useState(false);
  const [suggestOpen, setSuggestOpen] = useState(false);
  const [zoom, setZoom] = useState<number | null>(null);
  const [spread, setSpread] = useState<Spread | null>(null);
  // The place whose pin or bubble takes focus once a bubble's zoom settles.
  const focusAfterZoom = useRef<string | null>(null);
  // The view the map last fit, so a clock tick does not move it again.
  const fitted = useRef<string | null>(null);

  // Events hydrate with the server's clock, then follow the visitor's, so one that ends
  // while the page is open leaves the map.
  const [now, setNow] = useState(() => new Date(feed?.now ?? 0));
  const [range, setRange] = useState<EventRange>('week');
  const hasFeed = feed !== null;
  useEffect(() => {
    if (!hasFeed) return;
    const tick = () => setNow(new Date());
    tick();
    const timer = setInterval(tick, 60_000);
    return () => clearInterval(timer);
  }, [hasFeed]);
  const feedPins = feed?.status === 'ok' ? feed.pins : NO_PINS;
  const weekPins = useMemo(
    () =>
      inRange(
        feedPins.filter((pin) => !hasEnded(pin, now)),
        'week',
        now
      ),
    [feedPins, now]
  );
  const rangePins = useMemo(
    () => (range === 'week' ? weekPins : inRange(weekPins, range, now)),
    [weekPins, range, now]
  );
  // A failed feed or an empty week shows a message instead of a map.
  const mapless = hasFeed && (feed.status === 'failed' || weekPins.length === 0);

  const spots = useMemo(
    (): Spot[] =>
      hasFeed
        ? rangePins.map((pin) => ({
            id: pin.id,
            label: pin.title,
            nyuOnly: pin.nyuOnly,
            community: false,
          }))
        : places.map((place) => ({
            id: place.placeId,
            label: place.label,
            nyuOnly: false,
            community: place.community,
          })),
    [hasFeed, rangePins, places]
  );
  const eventLocations = useMemo(
    () => new Map(rangePins.map((pin) => [pin.id, { lat: pin.lat, lng: pin.lng }])),
    [rangePins]
  );
  const locations = hasFeed ? eventLocations : placeLocations;
  const selectedPlace = places.find((place) => place.placeId === selectedId) ?? null;
  const selectedEvent = rangePins.find((pin) => pin.id === selectedId) ?? null;
  const selected = selectedPlace ?? selectedEvent;

  useEffect(() => {
    const element = mapRef.current;
    if (!element || mapless) return;
    let active = true;
    let cleanup = () => {};
    loadGooglePlaces()
      .then((maps) => {
        if (!active) return;
        const map = new maps.Map(element, {
          center: NYC_CENTER,
          zoom: 11,
          minZoom: 9,
          maxZoom: MAX_ZOOM,
          styles: mapStyle(theme.palette),
          backgroundColor: theme.palette.land,
          disableDefaultUI: true,
          zoomControl: window.matchMedia(DESKTOP).matches,
          clickableIcons: false,
          gestureHandling: 'greedy',
        });
        const layer = createPinLayer(maps, map);
        let lastZoom: number | null = null;
        const listeners = [
          map.addListener('click', () => {
            setSelectedId(null);
            setSpread(null);
          }),
          // Clusters follow the zoom once a pan or zoom ends.
          map.addListener('idle', () => {
            const next = map.getZoom() ?? null;
            if (next === lastZoom) return;
            lastZoom = next;
            setZoom(next);
            setSpread(null);
          }),
        ];
        cleanup = () => {
          listeners.forEach((listener) => listener.remove());
          layer.remove();
        };
        setState({ status: 'ready', maps, map, layer });
        if (hasFeed) return;
        return fetchLocations(
          maps,
          places.map((place) => place.placeId)
        ).then((found) => {
          if (active) setPlaceLocations(found);
        });
      })
      .catch((error) => {
        console.error('[nyc-map] Google Maps failed:', error);
        if (active) setState({ status: 'failed' });
      });
    return () => {
      active = false;
      cleanup();
      fitted.current = null;
      setZoom(null);
      setSpread(null);
    };
  }, [theme, places, hasFeed, mapless]);

  // Fit the pins once they are known, and again when the range changes.
  useEffect(() => {
    if (state.status !== 'ready' || !locations?.size) return;
    const view = hasFeed ? range : 'places';
    if (fitted.current === view) return;
    fitted.current = view;
    const { maps, map } = state;
    map.fitBounds(boundsOf(maps, locations.values()), mapPadding(headerRef.current));
    // Events often share a campus block, and street level hides where that block is.
    if (hasFeed) {
      maps.event.addListenerOnce(map, 'idle', () => {
        if ((map.getZoom() ?? 0) > EVENT_MAX_FIT_ZOOM) map.setZoom(EVENT_MAX_FIT_ZOOM);
      });
    }
  }, [state, locations, hasFeed, range]);

  const shown = useMemo(
    () => (locations ? spots.filter((spot) => locations.has(spot.id)) : []),
    [locations, spots]
  );

  // The open pin and fanned-out pins stay single, so clustering skips them.
  const markers = useMemo(() => {
    if (!locations || zoom === null) return [];
    const loose = shown.flatMap((spot): GeoPoint[] =>
      spot.id === selectedId || spread?.ids.includes(spot.id)
        ? []
        : [{ id: spot.id, ...locations.get(spot.id)! }]
    );
    return clusterPoints(loose, zoom);
  }, [locations, shown, zoom, selectedId, spread]);

  // React added or removed pins, so place them on the map again.
  useLayoutEffect(() => {
    if (state.status !== 'ready') return;
    state.layer.redraw();
    const id = focusAfterZoom.current;
    if (!id) return;
    const target = [
      ...state.layer.container.querySelectorAll<HTMLElement>('[data-place-ids]'),
    ].find((element) => element.dataset.placeIds!.split(' ').includes(id));
    if (target) {
      focusAfterZoom.current = null;
      target.focus({ preventScroll: true });
    }
  }, [state, markers, spread]);

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (event.key !== 'Escape') return;
      setSelectedId(null);
      setListOpen(false);
      setSuggestOpen(false);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);

  const select = useCallback(
    (id: string) => {
      setSelectedId(id);
      setListOpen(false);
      const location = locations?.get(id);
      if (state.status !== 'ready' || !location) return;
      state.map.panTo(location);
      // On a phone the card covers the lower half, so the pin moves up into the free part.
      if (!window.matchMedia(DESKTOP).matches) state.map.panBy(0, window.innerHeight * 0.22);
    },
    [locations, state]
  );

  const openCluster = useCallback(
    (points: readonly GeoPoint[], center: google.maps.LatLngLiteral) => {
      if (state.status !== 'ready') return;
      const { maps, map } = state;
      const camera = clusterCamera(map, points, headerRef.current);
      focusAfterZoom.current = points[0].id;
      if (camera.zoom <= (map.getZoom() ?? MAX_ZOOM)) {
        // Zooming in would not pull them apart, so fan them out where they are.
        setSpread({ center, ids: points.map((point) => point.id) });
        return;
      }
      if (window.matchMedia(REDUCED_MOTION).matches) map.moveCamera(camera);
      else map.fitBounds(boundsOf(maps, points), mapPadding(headerRef.current));
    },
    [state]
  );

  const spotById = useMemo(() => new Map(spots.map((spot) => [spot.id, spot])), [spots]);
  const pinProps = { theme, onSelect: select };
  const chooseRange = (next: EventRange) => {
    setRange(next);
    setSpread(null);
  };

  return (
    <div
      className="fixed inset-0 overflow-hidden text-[var(--ink)]"
      style={{ ...themeStyle(theme), backgroundColor: theme.palette.land }}
    >
      {!mapless && (
        <div
          ref={mapRef}
          className="absolute inset-0"
          aria-label={`Map of ${theme.title}`}
          role="region"
        />
      )}
      {theme.pattern !== 'none' && (
        <div
          aria-hidden="true"
          className={`pointer-events-none absolute inset-0 ${theme.pattern === 'grid' ? 'opacity-50 mix-blend-multiply' : 'opacity-80'}`}
          style={patternBackground(theme, 22)}
        />
      )}

      {state.status === 'ready' &&
        locations &&
        createPortal(
          <>
            {markers.map((marker, index) =>
              marker.kind === 'pin' ? (
                <Pin
                  key={marker.point.id}
                  {...pinProps}
                  spot={spotById.get(marker.point.id)!}
                  location={marker.point}
                  index={index}
                  selected={marker.point.id === selectedId}
                />
              ) : (
                <ClusterBubble
                  key={`cluster:${marker.points[0].id}`}
                  theme={theme}
                  marker={marker}
                  willSpread={
                    clusterCamera(state.map, marker.points, headerRef.current).zoom <=
                    (zoom ?? MAX_ZOOM)
                  }
                  onOpen={openCluster}
                />
              )
            )}
            {spread &&
              spreadOffsets(spread.ids.length, PIN_HEIGHT).map((offset, index) => {
                const id = spread.ids[index];
                return (
                  <Pin
                    key={id}
                    {...pinProps}
                    spot={spotById.get(id)!}
                    location={spread.center}
                    offset={offset}
                    index={index}
                    selected={id === selectedId}
                  />
                );
              })}
            {selectedId && !spread?.ids.includes(selectedId) && locations.has(selectedId) && (
              <Pin
                key={selectedId}
                {...pinProps}
                spot={spotById.get(selectedId)!}
                location={locations.get(selectedId)!}
                index={0}
                selected
              />
            )}
          </>,
          state.layer.container
        )}

      <header
        ref={headerRef}
        className="pointer-events-none absolute inset-x-0 top-0 z-20 grid gap-2 p-3 md:p-4"
      >
        <div className="pointer-events-auto flex max-w-full items-center gap-3 justify-self-start rounded-[22px] bg-white py-2.5 pl-2.5 pr-4 shadow-[0_4px_16px_rgba(20,30,40,0.14)] md:max-w-[34rem]">
          <span className="grid h-[52px] w-[52px] shrink-0 place-items-center rounded-2xl bg-[var(--soft)]">
            <ThemeIcon
              name={theme.art}
              fill={theme.palette.pin}
              detail={
                theme.palette.pinDetail === '#ffffff' ? theme.palette.ink : theme.palette.pinDetail
              }
              className="h-11 w-11"
            />
          </span>
          <div className="min-w-0">
            <h1
              className="font-bold leading-[1.05] tracking-[-0.2px] text-balance"
              style={{
                fontFamily: 'var(--display)',
                fontSize: 'calc(clamp(19px, 4.6vw, 24px) * var(--display-scale))',
              }}
            >
              {theme.title}
            </h1>
            <p className="mt-0.5 text-[13px] leading-snug text-[var(--muted)]">{theme.line}</p>
            {hasFeed && !mapless && (
              <div
                role="group"
                aria-label="When"
                className="mt-2 inline-flex rounded-full bg-[var(--soft)] p-[3px]"
              >
                {RANGES.map(({ value, label }) => (
                  <button
                    key={value}
                    type="button"
                    aria-pressed={range === value}
                    onClick={() => chooseRange(value)}
                    className={`cursor-pointer rounded-full px-3 py-1 text-[13px] font-semibold transition-colors ${range === value ? 'bg-[var(--ink)] text-white' : 'text-[var(--ink)]'} ${markerFocus}`}
                  >
                    {label}
                  </button>
                ))}
              </div>
            )}
          </div>
        </div>
        <nav
          aria-label="Themes"
          className="pointer-events-auto -mx-3 flex gap-1.5 overflow-x-auto px-3 pb-1.5 pt-0.5 [scrollbar-width:none] md:mx-0 md:px-0"
        >
          <Link href={NYC_PATH} className={`${chip} bg-white text-[var(--muted)]`}>
            All themes
          </Link>
          {themes.map(({ slug, name }) => {
            const current = slug === theme.slug;
            return (
              <Link
                key={slug}
                href={themePath({ slug })}
                aria-current={current ? 'page' : undefined}
                className={`${chip} ${current ? 'bg-[var(--ink)] text-white' : 'bg-white text-[var(--ink)]'}`}
              >
                {name}
              </Link>
            );
          })}
        </nav>
      </header>

      {hasFeed && (mapless || rangePins.length === 0) && (
        <p
          role="status"
          className="absolute left-1/2 top-1/2 z-10 w-[min(22rem,calc(100%-2rem))] -translate-x-1/2 -translate-y-1/2 rounded-2xl bg-white p-4 text-center text-[15px] leading-snug shadow-[0_4px_16px_rgba(20,30,40,0.14)]"
        >
          {feed.status === 'failed'
            ? 'Events could not load. Try again in a few minutes.'
            : weekPins.length === 0
              ? `No ${theme.placeNoun} are listed this week. Check back soon.`
              : `No ${theme.placeNoun} are left today. This week has ${weekPins.length}.`}
        </p>
      )}

      {state.status === 'failed' && !hasFeed && (
        <p
          role="status"
          className="absolute left-1/2 top-1/2 z-10 w-[min(22rem,calc(100%-2rem))] -translate-x-1/2 -translate-y-1/2 rounded-2xl bg-white p-4 text-center text-sm shadow-[0_4px_16px_rgba(20,30,40,0.14)]"
        >
          The map didn&apos;t load. The list still has every place.
        </p>
      )}

      {!selected && !listOpen && !suggestOpen && (spots.length > 0 || !hasFeed) && (
        <div className="absolute bottom-[max(20px,env(safe-area-inset-bottom))] left-1/2 z-20 flex -translate-x-1/2 gap-2">
          {spots.length > 0 && (
            <button
              type="button"
              onClick={() => setListOpen(true)}
              className={`${floating} bg-[var(--ink)] text-white`}
            >
              <List size={17} aria-hidden="true" />
              List · {spots.length} {hasFeed ? (spots.length === 1 ? 'event' : 'events') : 'places'}
            </button>
          )}
          {!hasFeed && (
            <button
              type="button"
              onClick={() => setSuggestOpen(true)}
              className={`${floating} bg-white text-[var(--ink)]`}
            >
              <Plus size={17} aria-hidden="true" />
              Suggest a place
            </button>
          )}
        </div>
      )}

      {hasFeed ? (
        <EventListSheet
          theme={theme}
          pins={rangePins}
          now={now}
          open={listOpen}
          onClose={() => setListOpen(false)}
          onSelect={select}
        />
      ) : (
        <ListSheet
          theme={theme}
          places={places}
          open={listOpen}
          onClose={() => setListOpen(false)}
          onSelect={(place) => select(place.placeId)}
        />
      )}
      {selectedPlace && (
        <PlaceSheet theme={theme} place={selectedPlace} onClose={() => setSelectedId(null)} />
      )}
      {suggestOpen && (
        <SuggestSheet theme={theme} places={places} onClose={() => setSuggestOpen(false)} />
      )}
      {selectedEvent && (
        <EventSheet
          theme={theme}
          pin={selectedEvent}
          now={now}
          onClose={() => setSelectedId(null)}
        />
      )}
    </div>
  );
}

const floating =
  'inline-flex cursor-pointer items-center gap-2 whitespace-nowrap rounded-full px-5 py-3 text-[15px] font-semibold shadow-[0_8px_20px_rgba(20,30,40,0.3)] focus:outline-none focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--accent)]';

const chip =
  'inline-flex shrink-0 items-center whitespace-nowrap rounded-full px-3.5 py-2 text-[13px] font-semibold shadow-[0_2px_8px_rgba(20,30,40,0.12)] focus:outline-none focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--accent)]';

/** Fades a marker in on its first frame, unless the reader asked for less motion. */
function useShown() {
  const [shown, setShown] = useState(false);
  useEffect(() => {
    const frame = requestAnimationFrame(() => setShown(true));
    return () => cancelAnimationFrame(frame);
  }, []);
  return shown;
}

const markerFocus =
  'focus:outline-none focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--ink)] motion-reduce:transition-none';

function Pin({
  theme,
  spot,
  location,
  offset,
  index,
  selected,
  onSelect,
}: {
  theme: LiveTheme;
  spot: Spot;
  location: google.maps.LatLngLiteral;
  /** Pixels from `location`, for a pin fanned out from a shared spot. */
  offset?: { dx: number; dy: number };
  index: number;
  selected: boolean;
  onSelect: (id: string) => void;
}) {
  const { width, height } = ICON_VIEWBOX[theme.marker];
  const shown = useShown();
  return (
    <div
      data-lat={location.lat}
      data-lng={location.lng}
      // A fanned-out pin centers its icon on the ring, not its tip.
      data-dx={offset?.dx}
      data-dy={offset && offset.dy + PIN_HEIGHT / 2}
      className="absolute left-0 top-0"
      style={{ zIndex: selected ? 3 : 1 }}
    >
      <button
        type="button"
        data-place-ids={spot.id}
        aria-label={
          spot.nyuOnly
            ? `${spot.label}, NYU only`
            : spot.community
              ? `${spot.label}, suggested by a visitor`
              : spot.label
        }
        aria-pressed={selected}
        onClick={() => onSelect(spot.id)}
        className={`absolute bottom-0 block -translate-x-1/2 cursor-pointer origin-bottom border-0 bg-transparent p-0 transition-[transform,opacity] duration-300 [transition-timing-function:cubic-bezier(.23,1,.32,1)] hover:scale-110 focus-visible:rounded-lg aria-pressed:scale-[1.3] ${markerFocus}`}
        style={{
          width: (PIN_HEIGHT * width) / height,
          height: PIN_HEIGHT,
          opacity: shown ? 1 : 0,
          transitionDelay: shown ? `${Math.min(index * 35, 400)}ms` : undefined,
        }}
      >
        <ThemeIcon
          name={theme.marker}
          fill={theme.palette.pin}
          detail={theme.palette.pinDetail}
          className="h-full w-full drop-shadow-[0_3px_4px_rgba(20,30,40,0.3)]"
        />
        {spot.nyuOnly && (
          <span
            aria-hidden="true"
            className={`absolute -right-2.5 -top-1.5 rounded-full border-2 border-white px-1 text-[9px] font-bold leading-[13px] ${NYU_BADGE}`}
          >
            NYU
          </span>
        )}
        {spot.community && (
          <span
            aria-hidden="true"
            className="absolute -right-2 -top-1.5 grid h-[18px] w-[18px] place-items-center rounded-full border-2 border-white bg-[var(--ink)] text-white"
          >
            <Users size={9} strokeWidth={3} />
          </span>
        )}
      </button>
    </div>
  );
}

/** Pins that overlap at this zoom, drawn as one count in the theme's colors and font. */
function ClusterBubble({
  theme,
  marker,
  willSpread,
  onOpen,
}: {
  theme: LiveTheme;
  marker: { points: GeoPoint[]; lat: number; lng: number };
  willSpread: boolean;
  onOpen: (points: readonly GeoPoint[], center: google.maps.LatLngLiteral) => void;
}) {
  const shown = useShown();
  const count = marker.points.length;
  return (
    <div
      data-lat={marker.lat}
      data-lng={marker.lng}
      className="absolute left-0 top-0"
      style={{ zIndex: 2 }}
    >
      <button
        type="button"
        data-place-ids={marker.points.map((point) => point.id).join(' ')}
        aria-label={`${count} ${theme.placeNoun}, ${willSpread ? 'show each' : 'zoom in'}`}
        onClick={() => onOpen(marker.points, { lat: marker.lat, lng: marker.lng })}
        className={`absolute grid h-12 min-w-12 -translate-x-1/2 -translate-y-1/2 cursor-pointer place-items-center rounded-full border-[3px] border-white bg-[var(--accent)] px-2.5 text-[var(--accent-ink)] shadow-[0_4px_12px_rgba(20,30,40,0.3)] transition-[scale,opacity] duration-300 [transition-timing-function:cubic-bezier(.23,1,.32,1)] hover:scale-110 ${markerFocus}`}
        style={{ opacity: shown ? 1 : 0, scale: shown ? undefined : '0.6' }}
      >
        <span
          aria-hidden="true"
          className="font-bold leading-none tabular-nums"
          style={{ fontFamily: 'var(--display)', fontSize: 'calc(19px * var(--display-scale))' }}
        >
          {count}
        </span>
        <span
          aria-hidden="true"
          className="absolute -right-2 -top-2.5 grid h-[26px] w-[26px] place-items-center rounded-full bg-white shadow-[0_2px_6px_rgba(20,30,40,0.25)]"
        >
          <ThemeIcon
            name={theme.marker}
            fill={theme.palette.pin}
            detail={theme.palette.pinDetail}
            className="h-[18px] w-[18px]"
          />
        </span>
      </button>
    </div>
  );
}

function boundsOf(
  maps: typeof google.maps,
  points: Iterable<google.maps.LatLngLiteral>
): google.maps.LatLngBounds {
  const bounds = new maps.LatLngBounds();
  for (const point of points) bounds.extend(point);
  return bounds;
}

/** The map's edges that the header, a pin's height and the List button cover. */
function mapPadding(header: HTMLElement | null): Padding {
  return { top: (header?.offsetHeight ?? 0) + PIN_HEIGHT + 8, bottom: 88, left: 32, right: 32 };
}

/** Where tapping a bubble moves the map to show its members apart. */
function clusterCamera(
  map: google.maps.Map,
  points: readonly GeoPoint[],
  header: HTMLElement | null
) {
  const div = map.getDiv();
  return fitCamera(
    points,
    { width: div.clientWidth, height: div.clientHeight },
    mapPadding(header),
    MAX_ZOOM
  );
}
