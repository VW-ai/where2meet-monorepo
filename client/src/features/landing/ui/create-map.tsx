'use client';

import { useCallback, useEffect, useRef, useState, type RefObject } from 'react';
import type { CatPoster } from '@/features/poster/model/posters';
import { CAT_PROPS } from '@/features/poster/ui/cat-art';

/* Everything here is in the units of /home/map-usq.svg, which is 1640 by 1260. */

interface Friend {
  name: string;
  color: string;
  minutes: number;
  /** The label is left of the face. */
  flip?: boolean;
  /** For the strip of map above the card on a phone, the only part that shows there. */
  phone?: boolean;
  /** Follows the map's streets and ends under the card. */
  route: string;
}

const FRIENDS: readonly Friend[] = [
  {
    name: 'Sam',
    color: '#ff6b6b',
    minutes: 8,
    route:
      'M192 321L205 298L208 293L214 296L216 297L358 378L366 382L372 386L518 467L521 468L526 471L532 475L568 495L672 552L699 567L706 571L713 575L770 606L810 628',
  },
  {
    name: 'Mia',
    color: '#a86fd8',
    minutes: 12,
    route:
      'M231 690L240 731L241 734L292 724L314 720L321 719L328 719L351 714L362 712L377 709L379 709L382 709L383 709L384 709L387 710L389 711L392 713L399 716L564 808L567 809L572 812L579 816L658 860L662 862L667 865L670 861L693 826L695 823L698 819L722 780L725 777L729 779L813 826',
  },
  {
    name: 'Leo',
    color: '#4d96ff',
    minutes: 17,
    route:
      'M339 994L342 990L345 986L367 951L370 947L372 943L395 907L397 903L400 899L416 874L428 855L430 853L432 849L436 851L492 882L515 895L519 898L524 900L529 903L563 922L567 924L588 936L604 945L608 947L612 949L617 952L633 961L651 971L654 972L658 975L696 996L699 998L702 1000L720 1009L738 1019L740 1020L746 1023L748 1020L751 1016L771 984L774 980L776 976L777 974L778 972L797 943L798 941L799 940L799 939L800 938L801 936L801 934L802 930L806 907',
  },
  {
    name: 'Jay',
    color: '#6bcb77',
    minutes: 13,
    flip: true,
    route:
      'M1573 333L1571 337L1550 376L1548 378L1546 383L1509 362L1503 359L1482 347L1479 345L1471 341L1464 336L1460 335L1446 327L1381 290L1376 288L1353 275L1345 270L1342 275L1341 278L1322 313L1320 316L1317 321L1316 324L1297 358L1294 363L1292 367L1290 370L1273 401L1271 405L1267 412L1263 420L1261 423L1244 454L1242 458L1240 461L1237 466L1236 468L1218 500L1217 503L1214 507L1212 511L1210 515L1194 544L1193 546L1190 551L1188 555L1186 558L1170 587L1169 590L1166 594L1164 599L1162 602L1147 630L1145 633L1142 638L1140 642L1138 645L1122 674L1121 677L1118 681L1111 677L1062 649L1036 635L1035 634L1028 631L1024 628',
  },
  {
    name: 'Kai',
    color: '#ef6aa6',
    minutes: 11,
    flip: true,
    route:
      'M1603 705L1601 704L1600 703L1599 703L1597 702L1595 700L1594 698L1592 695L1586 686L1576 670L1572 664L1554 635L1551 632L1546 628L1542 626L1538 624L1530 622L1527 621L1524 620L1520 618L1515 615L1513 614L1509 612L1500 606L1492 602L1372 536L1366 532L1359 528L1355 526L1248 466L1240 461L1237 466L1236 468L1218 500L1217 503L1214 507L1212 511L1210 515L1194 544L1193 546L1190 551L1188 555L1186 558L1170 587L1169 590L1166 594L1164 599L1162 602L1147 630L1145 633L1142 638L1140 642L1138 645L1122 674L1121 677L1118 681L1116 685L1114 688L1098 717L1097 720L1094 725L1092 729L1090 732L1072 765L1071 768L1068 772L1060 768L1046 760',
  },
  {
    name: 'Ana',
    color: '#f4a31d',
    minutes: 9,
    flip: true,
    route:
      'M1448 889L1444 894L1443 895L1436 901L1430 903L1424 905L1421 905L1418 905L1411 904L1402 900L1396 895L1367 879L1363 876L1354 870L1352 874L1340 895L1331 912L1328 917L1326 921L1323 927L1321 931L1303 962L1300 968L1296 974L1286 994L1274 1015L1272 1019L1265 1016L1264 1015L1180 968L1147 950L1145 949L1138 944L1131 940L1036 887L1023 880L1020 878L1012 874L1005 869L1003 868',
  },
  {
    name: 'Ben',
    color: '#ff8a3d',
    minutes: 6,
    flip: true,
    phone: true,
    route:
      'M804 220L871 256L877 260L875 264L856 298L854 301L852 305L850 310L840 327L832 342L831 345L828 350L826 354L806 389L804 393L802 396L782 433L780 436L787 440L869 486L874 489L880 492',
  },
  {
    name: 'Priya',
    color: '#2fb5a5',
    minutes: 7,
    flip: true,
    phone: true,
    route:
      'M1028 214L1105 258L1110 261L1108 265L1089 300L1087 303L1084 310L1080 317L1060 352L1058 355L1056 360L1054 363L1035 398L1033 401L1031 405L1029 409L1011 441L1009 445L1007 449L1005 453L987 485L985 488L983 492L981 496L963 528L961 532L959 536L954 533L951 531L927 518L880 492',
  },
];

const PINS: readonly { x: number; y: number; phone?: boolean }[] = [
  { x: 432, y: 424 },
  { x: 512, y: 708 },
  { x: 1293, y: 364 },
  { x: 1432, y: 566 },
  { x: 1209, y: 525 },
  { x: 432, y: 850 },
  { x: 935, y: 238, phone: true },
];

/** Who is already on the way when the page opens, and how far along. */
const FIRST_ON_A_PHONE: readonly [number, number][] = [[6, 0.12]];
const FIRST: readonly [number, number][] = [
  [0, 0.12],
  [3, 0.25],
  [2, 0.05],
];

const MS_PER_UNIT = 26;

interface Trip {
  id: number;
  friend: number;
  from: number;
}

function Traveler({
  trip,
  onStart,
  onArrive,
}: {
  trip: Trip;
  onStart: (face: SVGGElement) => void;
  onArrive: (trip: Trip) => void;
}) {
  const { name, color, minutes, flip, route } = FRIENDS[trip.friend];
  const faceRef = useRef<SVGGElement>(null);
  const trailRef = useRef<SVGPathElement>(null);
  const labelRef = useRef<SVGTextElement>(null);

  useEffect(() => {
    const face = faceRef.current!;
    const trail = trailRef.current!;
    const label = labelRef.current!;
    const length = trail.getTotalLength();
    const place = (along: number) => {
      const { x, y } = trail.getPointAtLength(length * along);
      face.setAttribute('transform', `translate(${x} ${y})`);
      trail.style.strokeDasharray = `${length * along} ${length}`;
      label.textContent = `${name} · ${Math.max(1, Math.ceil(minutes * (1 - along)))} min`;
    };
    place(trip.from);
    onStart(face);
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;

    const duration = length * MS_PER_UNIT;
    const startedAt = performance.now() - trip.from * duration;
    let frame = 0;
    const step = (now: number) => {
      const along = Math.min(1, Math.max(0, (now - startedAt) / duration));
      place(along);
      if (along < 1) frame = requestAnimationFrame(step);
      else onArrive(trip);
    };
    frame = requestAnimationFrame(step);
    return () => cancelAnimationFrame(frame);
  }, [trip, name, minutes, onStart, onArrive]);

  const width = 34 + name.length * 8 + 32;
  return (
    <g className="create-friend">
      <path ref={trailRef} d={route} stroke={color} strokeDasharray="0 9999" />
      <g ref={faceRef}>
        <g transform={`translate(${flip ? -width - 21 : 21} -12)`}>
          <rect width={width} height="24" rx="12" fill="#fff" />
          <text ref={labelRef} x={width / 2} y="16.5" />
        </g>
        <circle r="15.5" fill="#fff" />
        <circle r="12.5" fill={color} />
        <text y="4" className="create-initial">
          {name[0]}
        </text>
      </g>
    </g>
  );
}

/**
 * The home page's map behind the form. Friends travel along its streets to the card, and the
 * places on it take the plan's look. All of it is made up, so it is hidden from assistive tech.
 */
export function CreateMap({
  poster,
  walkerRef,
}: {
  poster: CatPoster;
  /** The friend who set off last, for the cat to watch. */
  walkerRef: RefObject<SVGGElement | null>;
}) {
  const [trips, setTrips] = useState<Trip[]>([]);
  const timers = useRef(new Set<number>());

  useEffect(() => {
    const pending = timers.current;
    const first = window.matchMedia('(max-width: 767px)').matches ? FIRST_ON_A_PHONE : FIRST;
    setTrips(first.map(([friend, from], id) => ({ id, friend, from })));
    return () => pending.forEach((timer) => window.clearTimeout(timer));
  }, []);

  const onStart = useCallback(
    (face: SVGGElement) => {
      walkerRef.current = face;
    },
    [walkerRef]
  );

  const onArrive = useCallback((done: Trip) => {
    setTrips((current) => current.filter((trip) => trip !== done));
    const timer = window.setTimeout(
      () => {
        timers.current.delete(timer);
        const onPhone = window.matchMedia('(max-width: 767px)').matches;
        setTrips((current) => {
          const free = FRIENDS.flatMap(({ phone = false }, friend) =>
            phone === onPhone &&
            friend !== done.friend &&
            !current.some((trip) => trip.friend === friend)
              ? [friend]
              : []
          );
          if (free.length === 0) return current;
          const friend = free[done.id % free.length];
          return [...current, { id: done.id + FRIENDS.length, friend, from: 0 }];
        });
      },
      1200 + Math.random() * 2500
    );
    timers.current.add(timer);
  }, []);

  return (
    <div className="create-map" data-leave="0" aria-hidden="true">
      <svg viewBox="0 0 1640 1260" fill="none" strokeLinecap="round" strokeLinejoin="round">
        {poster.prop !== 'party' && poster.prop !== 'santa' && (
          <g key={poster.id}>
            {PINS.map(({ x, y, phone }, index) => (
              <g key={x + y} transform={`translate(${x} ${y})`} data-phone={phone}>
                <g className="create-pin" style={{ animationDelay: `${index * 70}ms` }}>
                  <path
                    d="M0 0C-5-9-23-18-23-38A23 23 0 0 1 23-38C23-18 5-9 0 0Z"
                    fill={poster.background}
                    stroke="#fff"
                    strokeWidth="3"
                  />
                  <svg x="-15" y="-54" width="30" height="30" viewBox="322 -80 380 380">
                    {CAT_PROPS[poster.prop]}
                  </svg>
                </g>
              </g>
            ))}
          </g>
        )}
        {trips.map((trip) => (
          <Traveler key={trip.id} trip={trip} onStart={onStart} onArrive={onArrive} />
        ))}
      </svg>
    </div>
  );
}
