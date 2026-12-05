'use client';

import { useEffect, useRef, type RefObject } from 'react';
import Link from 'next/link';
import {
  motion,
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
import { SNIFF_SECONDS, type CatPose } from './cat-pose';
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

/** Below this many answers, being the only one says more about the hour than the place. */
const CROWD_ANSWERS = 5;

function picksLine(answer: Extract<DiveAnswer, { status: 'valid' }>, validTotal: number) {
  if (answer.picks === 1) {
    return validTotal < CROWD_ANSWERS
      ? 'You’re one of the first cats here.'
      : 'Only you picked this.';
  }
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
  pose: CatPose,
  count: MotionValue<number>,
  bank: MotionValue<number>
): AnimationSequence {
  const end = spotOf(blocks);
  const stampOnly = trailTo(end).length === 0;
  const walk = blocks === 0 ? 0 : walkSeconds(blocks);
  const land = blocks === 0 ? 0.22 : walk;
  return [
    [pose.x, [START, end], { duration: walk, ease: EASE_WALK, at: 0 }],
    [count, [0, blocks], { duration: walk, ease: EASE_WALK, at: 0 }],
    ...(stampOnly
      ? ([
          [pose.stamp, [0, 1], { duration: 0.32, ease: EASE_BACK, at: Math.max(0, land - 0.1) }],
        ] as AnimationSequence)
      : []),
    [
      pose.lift,
      blocks === 0 ? [0, 0.18, 0, 0] : [0, -0.012, 0.012, 0],
      { duration: blocks === 0 ? 0.48 : 0.36, ease: 'easeOut', at: blocks === 0 ? 0 : land },
    ],
    [
      pose.squash,
      blocks === 0 ? [1, 1.05, 0.88, 1] : [1, 0.86, 1.04, 1],
      { duration: blocks === 0 ? 0.48 : 0.36, ease: 'easeOut', at: blocks === 0 ? 0 : land },
    ],
    [bank, [0, 1], { duration: 0.01, at: land }],
    ...beatsAfter(land),
  ];
}

function missSequence(pose: CatPose, bank: MotionValue<number>): AnimationSequence {
  const land = 1.05;
  return [
    [pose.x, [START, MISS_SPOT], { duration: 0.55, ease: EASE_STOP, at: 0 }],
    [pose.nod, [0, 14, 6, 16, 0], { duration: 0.9, ease: 'easeInOut', at: 0.58 }],
    [pose.dip, [0, 0.06, 0.04, 0.06, 0], { duration: 0.9, ease: 'easeInOut', at: 0.58 }],
    [pose.sniff, [0, 1], { duration: SNIFF_SECONDS, ease: 'linear', at: 0.66 }],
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
  pose,
  count,
  bank,
}: {
  round: DiveRound;
  result: RoundResult;
  last: boolean;
  onNext: () => void;
  scope: RefObject<HTMLElement | null>;
  play: (sequence: AnimationSequence) => AnimationPlaybackControlsWithThen;
  pose: CatPose;
  count: MotionValue<number>;
  bank: MotionValue<number>;
}) {
  const { answer, validTotal, funFact } = result;
  const meetup = meetupHref(answer, round);
  const settled = useChoreography(
    scope,
    play,
    () =>
      answer.status === 'valid'
        ? validSequence(answer.blocks, pose, count, bank)
        : missSequence(pose, bank),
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
  const spokenFact = funFact ? ` Fun fact. ${funFact}` : '';

  return (
    <section aria-label="Your answer">
      <p className="sr-only" aria-live="polite">
        {spoken}
        {spokenFact}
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
        {funFact && (
          <p
            data-beat="picks"
            className="mt-4 rounded-[14px] bg-[#f3ede3] px-3.5 py-3 text-[14px] leading-snug"
            style={HIDDEN}
          >
            <span className="font-semibold">Fun fact. </span>
            {funFact}
          </p>
        )}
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
        {meetup && (
          <Link
            href={meetup}
            className={`inline-flex min-h-11 items-center justify-center gap-1.5 rounded-xl text-[14px] font-semibold text-[#bc3942] hover:underline ${focusRing}`}
          >
            <MapPin size={17} aria-hidden="true" />
            Plan a meetup here
          </Link>
        )}
      </div>
    </section>
  );
}
