'use client';

import { useEffect, useRef, type RefObject } from 'react';
import Link from 'next/link';
import {
  motion,
  stagger,
  useTransform,
  type AnimationPlaybackControlsWithThen,
  type AnimationSequence,
  type MotionValue,
} from 'motion/react';
import { ArrowRight, MapPin } from 'lucide-react';
import {
  meetupHref,
  missLine,
  tierOf,
  type DiveAnswer,
  type DiveRound,
  type RoundResult,
} from '../model/dive';
import { useChoreography } from './choreography';
import { focusRing } from './dive-page';
import {
  EASE_BACK,
  EASE_OUT,
  EASE_STOP,
  EASE_WALK,
  MISS_SPOT,
  spotOf,
  START,
  trailTo,
  walkSeconds,
} from './street';

const HIDDEN = { opacity: 0 };

export const primaryButton = `inline-flex min-h-[52px] w-full cursor-pointer items-center justify-center gap-2 rounded-[16px] bg-[#bc3942] px-4 text-[16px] font-semibold text-white hover:brightness-110 ${focusRing}`;

function picksLine(answer: Extract<DiveAnswer, { status: 'valid' }>, validTotal: number) {
  if (answer.picks === 1) return 'Only you picked this.';
  const others = answer.picks - 1;
  return `${others} other ${others === 1 ? 'cat' : 'cats'} picked this too, out of ${validTotal}.`;
}

function beatsAfter(land: number): AnimationSequence {
  return [
    [
      '[data-beat="tier"]',
      { opacity: [0, 1], scale: [1.6, 1], rotate: [-9, -3] },
      { duration: 0.42, ease: EASE_BACK, at: land },
    ],
    [
      '[data-beat="picks"]',
      { opacity: [0, 1], y: [8, 0] },
      { duration: 0.3, ease: EASE_OUT, at: land + 0.22 },
    ],
    [
      '[data-beat="next"]',
      { opacity: [0, 1], y: [18, 0] },
      { duration: 0.38, ease: EASE_BACK, at: land + 0.38 },
    ],
  ];
}

function validSequence(
  blocks: number,
  catX: MotionValue<number>,
  count: MotionValue<number>,
  bank: MotionValue<number>
): AnimationSequence {
  const end = spotOf(blocks);
  const stampOnly = trailTo(end).length === 0;
  const walk = blocks === 0 ? 0 : walkSeconds(blocks);
  const land = blocks === 0 ? 0.22 : walk;
  return [
    [catX, [START, end], { duration: walk, ease: EASE_WALK, at: 0 }],
    [count, [0, blocks], { duration: walk, ease: EASE_WALK, at: 0 }],
    ...(stampOnly
      ? ([
          [
            '[data-stamp]',
            { opacity: [0, 0.9], scale: [1.9, 1] },
            { duration: 0.32, ease: EASE_BACK, at: Math.max(0, land - 0.1) },
          ],
        ] as AnimationSequence)
      : []),
    [
      '[data-cat-head]',
      blocks === 0
        ? { y: [0, -12, 0, 0], scaleY: [1, 1.05, 0.88, 1] }
        : { y: [0, 2, -1, 0], scaleY: [1, 0.86, 1.04, 1] },
      { duration: blocks === 0 ? 0.48 : 0.36, ease: 'easeOut', at: blocks === 0 ? 0 : land },
    ],
    [bank, [0, 1], { duration: 0.01, at: land }],
    ...beatsAfter(land),
  ];
}

function missSequence(catX: MotionValue<number>, bank: MotionValue<number>): AnimationSequence {
  const land = 1.05;
  return [
    [catX, [START, MISS_SPOT], { duration: 0.55, ease: EASE_STOP, at: 0 }],
    [
      '[data-cat-head]',
      { rotate: [0, -16, 7, -12, 0], y: [0, 1, 0, 1, 0] },
      { duration: 0.72, ease: 'easeInOut', at: 0.58 },
    ],
    [
      '[data-puff]',
      { opacity: [0, 0.7, 0], scale: [0.4, 1.6], x: [0, 8], y: [0, -10] },
      { duration: 0.8, ease: 'easeOut', delay: stagger(0.12), at: 0.66 },
    ],
    [
      '[data-strip]',
      { x: [0, -5, 5, -3, 2, 0] },
      { duration: 0.34, ease: 'easeOut', at: land - 0.1 },
    ],
    [bank, [0, 1], { duration: 0.01, at: land }],
    ...beatsAfter(land),
  ];
}

export function Reveal({
  round,
  result,
  last,
  onNext,
  scope,
  play,
  catX,
  count,
  bank,
}: {
  round: DiveRound;
  result: RoundResult;
  last: boolean;
  onNext: () => void;
  scope: RefObject<HTMLElement | null>;
  play: (sequence: AnimationSequence) => AnimationPlaybackControlsWithThen;
  catX: MotionValue<number>;
  count: MotionValue<number>;
  bank: MotionValue<number>;
}) {
  const { answer, validTotal } = result;
  const settled = useChoreography(
    scope,
    play,
    () =>
      answer.status === 'valid'
        ? validSequence(answer.blocks, catX, count, bank)
        : missSequence(catX, bank),
    round.id
  );
  const shownCount = useTransform(count, (value) => Math.round(value));
  const next = useRef<HTMLButtonElement>(null);
  useEffect(() => {
    if (settled) next.current?.focus({ preventScroll: true });
  }, [settled]);

  const tier = answer.status === 'valid' ? tierOf(answer.blocks) : null;
  const spoken =
    answer.status === 'valid' && tier
      ? `${answer.name}: ${answer.blocks} blocks. ${tier.name}. ${picksLine(answer, validTotal)}`
      : answer.status === 'miss'
        ? `${answer.name}: lost the scent. ${missLine(answer, round)}`
        : '';

  return (
    <section aria-label="Your answer">
      <p className="sr-only" aria-live="polite">
        {spoken}
      </p>
      <div aria-hidden="true">
        <p className="text-[13px] leading-snug text-[#5b6169]">{round.prompt}</p>
        <p className="mt-1.5 truncate text-[17px] font-bold">{answer.name}</p>
        {answer.status === 'valid' && tier ? (
          <>
            <p
              className="mt-3 flex items-baseline font-bold leading-[0.95] tracking-[-2px]"
              style={{ fontFamily: 'var(--font-nyc-rounded)' }}
            >
              <motion.span className="text-[72px] tabular-nums">{shownCount}</motion.span>
              <span className="ml-1.5 text-[26px] tracking-normal">blocks</span>
            </p>
            <p
              data-beat="tier"
              className="mt-2 w-fit origin-left text-[40px] font-bold leading-none text-[#bc3942]"
              style={{ ...HIDDEN, fontFamily: 'var(--font-nyc-hand)' }}
            >
              {tier.name}
            </p>
            <p data-beat="picks" className="mt-3 text-[17px] font-semibold" style={HIDDEN}>
              {picksLine(answer, validTotal)}
            </p>
          </>
        ) : answer.status === 'miss' ? (
          <>
            <p
              data-beat="tier"
              className="mt-4 w-fit origin-left text-[46px] font-bold leading-none tracking-[-1px] text-[#21252b]"
              style={{ ...HIDDEN, fontFamily: 'var(--font-nyc-rounded)' }}
            >
              Lost the scent
            </p>
            <p data-beat="picks" className="mt-3 text-[17px] leading-snug" style={HIDDEN}>
              {missLine(answer, round)}
            </p>
          </>
        ) : null}
      </div>
      <div data-beat="next" className="mt-7 grid gap-1" style={HIDDEN}>
        <button
          ref={next}
          type="button"
          onClick={onNext}
          disabled={!settled}
          className={primaryButton}
        >
          {last ? 'See your walk' : 'Next question'}
          <ArrowRight size={17} aria-hidden="true" />
        </button>
        <Link
          href={meetupHref(answer)}
          className={`inline-flex min-h-11 items-center justify-center gap-1.5 rounded-xl text-[14px] font-semibold text-[#bc3942] hover:underline ${focusRing}`}
        >
          <MapPin size={17} aria-hidden="true" />
          Plan a meetup here
        </Link>
      </div>
    </section>
  );
}
