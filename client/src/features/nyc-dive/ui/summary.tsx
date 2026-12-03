'use client';

import { useState } from 'react';
import Image from 'next/image';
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
import catLogo from '@/components/cat/logo.svg';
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
import { Paw } from './paw';
import { primaryButton } from './reveal';
import { EASE_BACK, EASE_OUT } from './street';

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
          { opacity: [0, 1], scale: [1.9, 1], rotate: [-25, 0] },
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

function Lane({ index, result }: { index: number; result: RoundResult | undefined }) {
  const answer = result?.answer;
  const valid = answer?.status === 'valid';
  const share = valid ? answer.blocks / ROUND_MAX_BLOCKS : 0;
  const paw = `calc(30px + (100% - 76px) * ${share})`;
  return (
    <li className="relative h-[34px] overflow-hidden rounded-[12px] bg-[#efe9df]">
      <span className="absolute left-2.5 top-1/2 -translate-y-1/2 text-[12px] font-bold text-[#6b6457]">
        {index + 1}
      </span>
      {valid && (
        <span
          data-road={index}
          className="absolute left-[24px] top-1/2 -mt-[3px] h-1.5 origin-left rounded-r-full bg-white"
          style={{ width: `calc((100% - 76px) * ${share} + 6px)` }}
        />
      )}
      {answer && (
        <span
          data-lane-paw={index}
          className="absolute top-1/2 -ml-[11px] -mt-[11px] h-[22px] w-[22px]"
          style={{ left: paw, opacity: 0 }}
        >
          {valid ? (
            <Paw color={tierOf(answer.blocks).color} className="h-full w-full rotate-90" />
          ) : (
            <Paw color={MISS_INK} outline className="h-full w-full rotate-90" />
          )}
        </span>
      )}
      <span className="absolute right-3 top-1/2 -translate-y-1/2 text-[12px] font-semibold tabular-nums text-[#6b6457]">
        {!answer ? '' : valid ? answer.blocks : 'lost'}
      </span>
    </li>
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
          <span
            data-summary-cat
            className="mb-1 grid h-14 w-14 shrink-0 origin-bottom place-items-center rounded-full bg-white shadow-[0_3px_10px_rgba(23,37,45,0.22)]"
          >
            <Image src={catLogo} alt="" width={40} height={40} className="h-10 w-10" />
          </span>
        </div>
        <p className="mt-2 text-[14px] text-[#5b6169]">
          of {max} possible.{furthest(results)}
        </p>
        <ol aria-label="How far each answer went" className="mt-4 grid gap-2">
          {dive.rounds.map((round, index) => (
            <Lane
              key={round.id}
              index={index}
              result={results.find((result) => result.roundId === round.id)}
            />
          ))}
        </ol>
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
