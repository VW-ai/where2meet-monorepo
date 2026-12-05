'use client';

import { useState } from 'react';
import dynamic from 'next/dynamic';
import Link from 'next/link';
import {
  motion,
  useAnimate,
  useMotionValue,
  useTransform,
  type AnimationSequence,
  type MotionValue,
} from 'motion/react';
import { Check, MapPin, Share2 } from 'lucide-react';
import {
  blocksOf,
  DIVE_PATH,
  isDaily,
  isWorldRound,
  meetupHref,
  PACKS_PATH,
  ROUND_MAX_BLOCKS,
  shareText,
  tierOf,
  totalBlocks,
  type Dive,
  type DiveAnswer,
  type DiveRound,
  type RoundResult,
} from '../model/dive';
import { useChoreography } from './choreography';
import { focusRing } from './dive-page';
import { MISS_INK } from './hud';
import { PawShape } from './paw';
import { primaryButton } from './reveal';
import { useCatPose } from './cat-pose';
import { EASE_BACK, EASE_OUT } from './street';
import { useScene3d } from './use-scene-3d';
import { Pin, WorldBoard } from './world-board';
import { WalkingCat } from './walking-cat';
import {
  AVENUES,
  EDGE,
  laneStart,
  lanesEnd,
  laneY,
  MAP_L,
  MAP_R,
  MAP_W,
  mapHeight,
  mapX,
  PARKS,
  PIN_DELAY,
  PIN_SECONDS,
  ROAD_SECONDS,
  ROW,
  TOP,
  ZONE_FILL,
  ZONE_NAMES,
  zoneFrom,
  zoneTo,
  type Lane,
} from './walk-map';
import { fromHome, laneBearings } from './globe';

const Table3d = dynamic(() => import('./street-3d/table-canvas'), { ssr: false });
const Globe3d = dynamic(() => import('./street-3d/globe-summary-canvas'), { ssr: false });

const HIDDEN = { opacity: 0 };

function shortMiss(answer: Extract<DiveAnswer, { status: 'miss' }>, round: DiveRound): string {
  switch (answer.reason) {
    case 'area':
      return round.answerKind === 'place' && round.area.kind === 'nyc'
        ? 'Outside NYC'
        : 'Wrong part of the world';
    case 'country':
      return 'Not on the list';
    case 'type':
      return 'Wrong kind of place';
    case 'borough':
      return 'Wrong borough';
    case 'reviews':
      return 'Review count missed';
    case 'rating':
      return 'Rating too low';
  }
}

function summarySequence(
  total: number,
  lanes: number,
  count: MotionValue<number>,
  clock: MotionValue<number>
): AnimationSequence {
  const end = lanesEnd(lanes);
  return [
    [clock, [0, end], { duration: end, ease: 'linear', at: 0 }],
    [count, [0, total], { duration: Math.max(0.6, end - 0.15), ease: [0.33, 0, 0.25, 1], at: 0 }],
    ...Array.from(
      { length: lanes },
      (_, index): AnimationSequence => [
        [
          `[data-road="${index}"]`,
          { scaleX: [0, 1] },
          { duration: ROAD_SECONDS, ease: EASE_OUT, at: laneStart(index) },
        ],
        [
          `[data-lane-paw="${index}"]`,
          { opacity: [0, 1], y: [-12, 0], scale: [1.3, 1] },
          { duration: PIN_SECONDS, ease: EASE_BACK, at: laneStart(index) + PIN_DELAY },
        ],
      ]
    ).flat(),
    [
      '[data-summary-cat]',
      { y: [0, -8, 0], scaleY: [1, 1.05, 0.9, 1] },
      { duration: 0.42, ease: 'easeOut', at: end - 0.2 },
    ],
    [
      '[data-beat="share"]',
      { opacity: [0, 1], y: [14, 0] },
      { duration: 0.42, ease: EASE_BACK, at: end },
    ],
    [
      '[data-beat="answers"]',
      { opacity: [0, 1] },
      { duration: 0.3, ease: 'linear', at: end + 0.1 },
    ],
  ];
}

function Districts({ height }: { height: number }) {
  return (
    <g>
      {ZONE_FILL.map((fill, zone) => {
        const from = zoneFrom(zone);
        const to = zoneTo(zone);
        return <rect key={fill} x={from} y={0} width={to - from} height={height} fill={fill} />;
      })}
      {AVENUES.flat().map((x) => (
        <path key={x} d={`M${x} ${TOP - 8}V${height}`} stroke="#fffdfa" strokeWidth={4} />
      ))}
      <path d={`M${EDGE} 0V${height}`} stroke="#cbbfa9" strokeWidth={1.5} strokeDasharray="4 5" />
      <g fill="none" stroke="#ece4d6" strokeWidth={1.2} strokeDasharray="2 4">
        <ellipse cx={290} cy={height / 2} rx={22} ry={height / 3} />
        <ellipse cx={290} cy={height / 2} rx={10} ry={height / 6} />
      </g>
      {PARKS.map(([x, row]) => (
        <circle key={`${x}-${row}`} cx={x} cy={TOP + row * ROW} r={5} fill="#c8d0b2" />
      ))}
      {ZONE_NAMES.map((name, zone) => (
        <text
          key={name}
          x={(zoneFrom(zone) + Math.min(MAP_R, zoneTo(zone))) / 2}
          y={20}
          textAnchor="middle"
          fontSize={15}
          fontWeight={700}
          fill="#6b6457"
          style={{ fontFamily: 'var(--font-nyc-hand)' }}
        >
          {name}
        </text>
      ))}
    </g>
  );
}

function Street({ index, result }: { index: number; result: RoundResult | undefined }) {
  const answer = result?.answer;
  const y = laneY(index);
  const valid = answer?.status === 'valid';
  const end = valid ? mapX(answer.blocks) : MAP_L;
  return (
    <g>
      <path d={`M0 ${y}H${MAP_R + 6}`} stroke="#fffdfa" strokeWidth={7} />
      {valid && answer.blocks > 0 && (
        <path
          data-road={index}
          d={`M${MAP_L} ${y}H${end}`}
          stroke={tierOf(answer.blocks).color}
          strokeWidth={3}
          strokeDasharray="1 6"
          strokeLinecap="round"
          style={{ transformBox: 'fill-box', transformOrigin: '0% 50%' }}
        />
      )}
      {answer && (
        <g
          data-lane-paw={index}
          style={{ opacity: 0, transformBox: 'fill-box', transformOrigin: '50% 100%' }}
        >
          {valid ? (
            <Pin x={end} y={y + 3} color={tierOf(answer.blocks).color} label={index + 1} />
          ) : (
            <g transform={`translate(${MAP_L - 9} ${y - 9}) rotate(90 9 9) scale(0.75)`}>
              <rect width={24} height={24} rx={12} fill="#fffdfa" />
              <PawShape color={MISS_INK} outline />
            </g>
          )}
        </g>
      )}
      <text
        x={MAP_W - 10}
        y={y + 4}
        textAnchor="end"
        fontSize={12}
        fontWeight={600}
        fill="#6b6457"
        className="tabular-nums"
      >
        {!answer ? '' : valid ? answer.blocks : 'lost'}
      </text>
    </g>
  );
}

function laneOf(result: RoundResult | undefined, bearing: number): Lane {
  if (!result) return null;
  const { answer } = result;
  if (answer.status !== 'valid') return { miss: true, bearing };
  const at = answer.location && fromHome(answer.location);
  return { color: tierOf(answer.blocks).color, blocks: answer.blocks, bearing, at };
}

function WalkMap({
  dive,
  results,
  clock,
}: {
  dive: Dive;
  results: readonly RoundResult[];
  clock: MotionValue<number>;
}) {
  const height = mapHeight(dive.rounds.length);
  const world = dive.rounds.some(isWorldRound);
  const [scene3d, fallBack] = useScene3d();
  const [shown3d, setShown3d] = useState(false);
  const answered = dive.rounds.map((round) =>
    results.find((result) => result.roundId === round.id)
  );
  const bearings = laneBearings(answered.map((result) => result?.answer.location ?? null));
  const lanes = answered.map((result, index) => laneOf(result, bearings[index] ?? 0));
  const Board3d = world ? Globe3d : Table3d;
  return (
    <div className="relative mt-4 overflow-hidden rounded-[22px] bg-[#fffdfa] shadow-[0_2px_14px_rgba(23,37,45,0.08)]">
      {scene3d && (
        <Board3d
          lanes={lanes}
          clock={clock}
          onShown={() => setShown3d(true)}
          onLost={() => {
            setShown3d(false);
            fallBack();
          }}
        />
      )}
      {world ? (
        <WorldBoard lanes={lanes} hidden={shown3d} />
      ) : (
        <svg
          viewBox={`0 0 ${MAP_W} ${height}`}
          className={`block w-full ${shown3d ? 'invisible' : ''}`}
          aria-hidden="true"
        >
          <Districts height={height} />
          {dive.rounds.map((round, index) => (
            <Street
              key={round.id}
              index={index}
              result={results.find((result) => result.roundId === round.id)}
            />
          ))}
        </svg>
      )}
    </div>
  );
}

function furthest(results: readonly RoundResult[]): string {
  const best = results.reduce<RoundResult | null>(
    (top, result) => (!top || blocksOf(result.answer) > blocksOf(top.answer) ? result : top),
    null
  );
  if (!best || best.answer.status !== 'valid' || best.answer.blocks === 0) return '';
  return ` Furthest: ${best.answer.name}, ${best.answer.blocks} blocks.`;
}

export function Summary({ dive, results }: { dive: Dive; results: readonly RoundResult[] }) {
  const [scope, play] = useAnimate<HTMLDivElement>();
  const max = dive.rounds.length * ROUND_MAX_BLOCKS;
  const total = totalBlocks(results);
  const count = useMotionValue(0);
  const shown = useTransform(count, (value) => Math.round(value));
  const still = useCatPose();
  const clock = useMotionValue(0);
  useChoreography(
    scope,
    play,
    () => summarySequence(total, dive.rounds.length, count, clock),
    'summary'
  );

  return (
    <div ref={scope} className="grid gap-7">
      <section aria-label="Your walk">
        <div className="flex items-end justify-between gap-3">
          <p
            className="flex items-baseline font-bold leading-[0.95] tracking-[-2px]"
            style={{ fontFamily: 'var(--font-nyc-rounded)' }}
          >
            <span className="sr-only">{total} blocks</span>
            <motion.span aria-hidden="true" className="text-[72px] tabular-nums">
              {shown}
            </motion.span>
            <span aria-hidden="true" className="ml-1.5 text-[26px] tracking-normal">
              blocks
            </span>
          </p>
          <span data-summary-cat className="mb-1 block h-[58px] w-[72px] shrink-0 origin-bottom">
            <WalkingCat pose={still} idleKey="summary" className="h-full w-full" />
          </span>
        </div>
        <p className="mt-2 text-[14px] text-[#5b6169]">
          of {max} possible.{furthest(results)}
        </p>
        <WalkMap dive={dive} results={results} clock={clock} />
        <div data-beat="share" style={HIDDEN} className="mt-5">
          <ShareButton text={shareText(dive, results)} />
          <p className="mt-3 flex flex-wrap justify-center gap-x-5 gap-y-1 text-[14px] font-semibold">
            <Link
              href={dive.kind === 'daily' ? PACKS_PATH : DIVE_PATH}
              className={`rounded-md text-[#bc3942] hover:underline ${focusRing}`}
            >
              {dive.kind === 'daily' ? 'Themed packs' : 'Today’s walk'}
            </Link>
            {isDaily(dive) && (
              <span className="font-medium text-[#5b6169]">A new walk at midnight</span>
            )}
          </p>
        </div>
      </section>

      <section aria-labelledby="walk-answers" data-beat="answers" style={HIDDEN}>
        <h2 id="walk-answers" className="text-[17px] font-bold">
          Your answers
        </h2>
        <ol className="mt-1 grid">
          {dive.rounds.map((round) => {
            const result = results.find((candidate) => candidate.roundId === round.id);
            if (!result) return null;
            const { answer } = result;
            const meetup = meetupHref(answer, round);
            return (
              <li
                key={round.id}
                className="grid grid-cols-[auto_1fr_auto_auto] items-center gap-x-2.5 gap-y-0.5 py-3 [&+&]:shadow-[0_-1px_0_#ece6dc]"
              >
                {answer.status === 'valid' ? (
                  <span
                    aria-hidden="true"
                    className="row-span-2 mt-1 h-3 w-3 self-start rounded-full"
                    style={{ backgroundColor: tierOf(answer.blocks).color }}
                  />
                ) : (
                  <span
                    aria-hidden="true"
                    className="row-span-2 mt-1 h-3 w-3 self-start rounded-full border-2"
                    style={{ borderColor: MISS_INK }}
                  />
                )}
                <p className="min-w-0 truncate text-[15px] font-semibold">{answer.name}</p>
                <p className="text-right text-[14px] tabular-nums text-[#5b6169]">
                  {answer.status === 'valid' ? `${answer.blocks} blocks` : shortMiss(answer, round)}
                </p>
                {meetup ? (
                  <Link
                    href={meetup}
                    aria-label={`Plan a meetup at ${answer.name}`}
                    className={`grid h-9 w-9 place-items-center rounded-full text-[#5b6169] hover:bg-[#f1ece4] ${focusRing}`}
                  >
                    <MapPin size={18} aria-hidden="true" />
                  </Link>
                ) : (
                  <span aria-hidden="true" className="h-9 w-9" />
                )}
                <p className="col-start-2 col-end-5 text-[13px] leading-snug text-[#5b6169]">
                  {round.prompt}
                </p>
              </li>
            );
          })}
        </ol>
      </section>
    </div>
  );
}

function ShareButton({ text }: { text: string }) {
  const [copied, setCopied] = useState(false);

  async function share() {
    if (typeof navigator.share === 'function') {
      try {
        await navigator.share({ text });
        return;
      } catch (error) {
        if (error instanceof DOMException && error.name === 'AbortError') return;
      }
    }
    await navigator.clipboard.writeText(text);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  }

  return (
    <motion.button
      type="button"
      whileTap={{ scale: 0.97 }}
      onClick={() => void share()}
      className={primaryButton}
    >
      {copied ? <Check size={17} aria-hidden="true" /> : <Share2 size={17} aria-hidden="true" />}
      {copied ? 'Copied' : 'Share your walk'}
    </motion.button>
  );
}
