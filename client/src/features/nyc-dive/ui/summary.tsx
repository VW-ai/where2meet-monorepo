'use client';

import { useState } from 'react';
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
  meetupHref,
  PACKS_PATH,
  ROUND_MAX_BLOCKS,
  shareText,
  tierOf,
  totalBlocks,
  type Dive,
  type DiveAnswer,
  type RoundResult,
} from '../model/dive';
import { useChoreography } from './choreography';
import { focusRing } from './dive-page';
import { MISS_INK } from './hud';
import { PawShape } from './paw';
import { primaryButton } from './reveal';
import { EASE_BACK, EASE_OUT, START } from './street';
import { WalkingCat } from './walking-cat';

const HIDDEN = { opacity: 0 };
const LANE_STEP = 0.11;

function shortMiss(answer: Extract<DiveAnswer, { status: 'miss' }>): string {
  switch (answer.reason) {
    case 'area':
      return 'Outside NYC';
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
  count: MotionValue<number>
): AnimationSequence {
  const lanesEnd = 0.1 + (lanes - 1) * LANE_STEP + 0.56;
  return [
    [
      count,
      [0, total],
      { duration: Math.max(0.6, lanesEnd - 0.15), ease: [0.33, 0, 0.25, 1], at: 0 },
    ],
    ...Array.from(
      { length: lanes },
      (_, index): AnimationSequence => [
        [
          `[data-road="${index}"]`,
          { scaleX: [0, 1] },
          { duration: 0.34, ease: EASE_OUT, at: 0.1 + index * LANE_STEP },
        ],
        [
          `[data-lane-paw="${index}"]`,
          { opacity: [0, 1], y: [-12, 0], scale: [1.3, 1] },
          { duration: 0.3, ease: EASE_BACK, at: 0.1 + index * LANE_STEP + 0.26 },
        ],
      ]
    ).flat(),
    [
      '[data-summary-cat]',
      { y: [0, -8, 0], scaleY: [1, 1.05, 0.9, 1] },
      { duration: 0.42, ease: 'easeOut', at: lanesEnd - 0.2 },
    ],
    [
      '[data-beat="share"]',
      { opacity: [0, 1], y: [14, 0] },
      { duration: 0.42, ease: EASE_BACK, at: lanesEnd },
    ],
    [
      '[data-beat="answers"]',
      { opacity: [0, 1] },
      { duration: 0.3, ease: 'linear', at: lanesEnd + 0.1 },
    ],
  ];
}

const MAP_W = 360;
const MAP_L = 22;
const MAP_R = 318;
const TOP = 34;
const ROW = 32;
const ZONE_NAMES = ['Main drag', 'Side street', 'Back alley', 'Off the map'];
const ZONE_FILL = ['#ebe3d5', '#efe8dc', '#e9dfd1', '#fffdfa'];
const AVENUES = [[40, 58, 76, 94], [118, 150], [212], []];

const mapX = (blocks: number) => MAP_L + ((MAP_R - MAP_L) * blocks) / ROUND_MAX_BLOCKS;

function Districts({ height }: { height: number }) {
  return (
    <g>
      {ZONE_FILL.map((fill, zone) => {
        const from = zone === 0 ? 0 : mapX(zone * 25);
        const to = zone === 3 ? MAP_R + 6 : mapX((zone + 1) * 25);
        return <rect key={fill} x={from} y={0} width={to - from} height={height} fill={fill} />;
      })}
      {AVENUES.flat().map((x) => (
        <path key={x} d={`M${x} ${TOP - 8}V${height}`} stroke="#fffdfa" strokeWidth={4} />
      ))}
      <path
        d={`M${mapX(75) + 4} 0V${height}`}
        stroke="#cbbfa9"
        strokeWidth={1.5}
        strokeDasharray="4 5"
      />
      <g fill="none" stroke="#ece4d6" strokeWidth={1.2} strokeDasharray="2 4">
        <ellipse cx={290} cy={height / 2} rx={22} ry={height / 3} />
        <ellipse cx={290} cy={height / 2} rx={10} ry={height / 6} />
      </g>
      {[
        [130, 1],
        [166, 3],
        [142, 5],
        [176, 6],
      ].map(([x, row]) => (
        <circle key={`${x}-${row}`} cx={x} cy={TOP + (row ?? 0) * ROW} r={5} fill="#c8d0b2" />
      ))}
      {ZONE_NAMES.map((name, zone) => (
        <text
          key={name}
          x={
            (Math.max(0, zone === 0 ? 0 : mapX(zone * 25)) +
              (zone === 3 ? MAP_R : mapX((zone + 1) * 25))) /
            2
          }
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

function Pin({ x, y, color, label }: { x: number; y: number; color: string; label: number }) {
  return (
    <g transform={`translate(${x} ${y})`}>
      <path d="M0 0C-2-4-8-8-8-14A8 8 0 1 1 8-14C8-8 2-4 0 0Z" fill={color} />
      <text
        y={-10.5}
        textAnchor="middle"
        fontSize={10}
        fontWeight={700}
        fill="#fffdfa"
        style={{ fontFamily: 'var(--font-nyc-rounded)' }}
      >
        {label}
      </text>
    </g>
  );
}

function Street({ index, result }: { index: number; result: RoundResult | undefined }) {
  const answer = result?.answer;
  const y = TOP + index * ROW + ROW / 2;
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

function WalkMap({ dive, results }: { dive: Dive; results: readonly RoundResult[] }) {
  const height = TOP + dive.rounds.length * ROW + 10;
  return (
    <div className="mt-4 overflow-hidden rounded-[22px] bg-[#fffdfa] shadow-[0_2px_14px_rgba(23,37,45,0.08)]">
      <svg viewBox={`0 0 ${MAP_W} ${height}`} className="block w-full" aria-hidden="true">
        <Districts height={height} />
        {dive.rounds.map((round, index) => (
          <Street
            key={round.id}
            index={index}
            result={results.find((result) => result.roundId === round.id)}
          />
        ))}
      </svg>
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
  const still = useMotionValue(START);
  useChoreography(scope, play, () => summarySequence(total, dive.rounds.length, count), 'summary');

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
            <WalkingCat x={still} idleKey="summary" className="h-full w-full" />
          </span>
        </div>
        <p className="mt-2 text-[14px] text-[#5b6169]">
          of {max} possible.{furthest(results)}
        </p>
        <WalkMap dive={dive} results={results} />
        <div data-beat="share" style={HIDDEN} className="mt-5">
          <ShareButton text={shareText(dive, results)} />
          <p className="mt-3 flex flex-wrap justify-center gap-x-5 gap-y-1 text-[14px] font-semibold">
            <Link
              href={dive.kind === 'daily' ? PACKS_PATH : DIVE_PATH}
              className={`rounded-md text-[#bc3942] hover:underline ${focusRing}`}
            >
              {dive.kind === 'daily' ? 'Themed packs' : 'Today’s walk'}
            </Link>
            {dive.kind === 'daily' && (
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
                  {answer.status === 'valid' ? `${answer.blocks} blocks` : shortMiss(answer)}
                </p>
                <Link
                  href={meetupHref(answer)}
                  aria-label={`Plan a meetup at ${answer.name}`}
                  className={`grid h-9 w-9 place-items-center rounded-full text-[#5b6169] hover:bg-[#f1ece4] ${focusRing}`}
                >
                  <MapPin size={18} aria-hidden="true" />
                </Link>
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
