'use client';

import { AnimatePresence, motion } from 'motion/react';
import { tierOf, type DiveRound, type RoundResult } from '../model/dive';
import { CatLink } from './dive-page';
import { Paw } from './paw';
import { EASE_OUT } from './street';

export const MISS_INK = '#b3aa9a';
const NUMS = ['0', '1', '2', '3', '4', '5', '6', '7', '8', '9'];
const MASK = 'linear-gradient(transparent 0%, #000 22%, #000 78%, transparent 100%)';
const ROLL = { type: 'spring', stiffness: 170, damping: 19 } as const;
const STAMP = { type: 'spring', stiffness: 560, damping: 18 } as const;

function Digit({ digit }: { digit: number }) {
  return (
    <span
      className="relative block h-[1.2em] overflow-hidden"
      style={{ maskImage: MASK, WebkitMaskImage: MASK }}
    >
      <span className="invisible block leading-[1.2em]">0</span>
      <motion.span
        className="absolute inset-x-0 top-0 block"
        initial={false}
        animate={{ y: `${-digit * 10}%` }}
        transition={ROLL}
      >
        {NUMS.map((number) => (
          <span key={number} className="block leading-[1.2em]">
            {number}
          </span>
        ))}
      </motion.span>
    </span>
  );
}

export function Odometer({ value }: { value: number }) {
  const digits = String(value).split('');
  return (
    <p
      className="flex items-baseline justify-end text-[#21252b]"
      style={{ fontFamily: 'var(--font-nyc-rounded)' }}
    >
      <span className="sr-only">{value} blocks so far</span>
      <span aria-hidden="true" className="flex text-[22px] font-bold tabular-nums">
        <AnimatePresence initial={false} mode="popLayout">
          {digits.map((digit, index) => (
            <motion.span
              key={digits.length - index}
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
            >
              <Digit digit={Number(digit)} />
            </motion.span>
          ))}
        </AnimatePresence>
      </span>
      <span aria-hidden="true" className="ml-1 text-[13px] font-semibold">
        blocks
      </span>
    </p>
  );
}

function Pip({ result, now }: { result: RoundResult | undefined; now: boolean }) {
  const kind = !result ? 'todo' : result.answer.status;
  return (
    <li className="relative grid h-[18px] w-[18px] place-items-center">
      {now && (
        <motion.span
          layoutId="pip-now"
          transition={{ duration: 0.4, ease: EASE_OUT }}
          className="absolute -inset-[3px] rounded-full border-2 border-[#21252b]"
        />
      )}
      <AnimatePresence initial={false} mode="popLayout">
        <motion.span
          key={kind}
          className="grid h-full w-full place-items-center"
          initial={{ opacity: 0, scale: 1.9, rotate: -24 }}
          animate={{ opacity: 1, scale: 1, rotate: 0 }}
          exit={{ opacity: 0, scale: 0.6 }}
          transition={STAMP}
        >
          {!result ? (
            <span className="h-[7px] w-[7px] rounded-full bg-[#d9d2c5]" />
          ) : result.answer.status === 'miss' ? (
            <Paw color={MISS_INK} outline className="h-[17px] w-[17px]" />
          ) : (
            <Paw color={tierOf(result.answer.blocks).color} className="h-[17px] w-[17px]" />
          )}
        </motion.span>
      </AnimatePresence>
    </li>
  );
}

export function Hud({
  rounds,
  results,
  now,
  total,
}: {
  rounds: readonly DiveRound[];
  results: readonly RoundResult[];
  now: number;
  total: number;
}) {
  return (
    <header className="sticky top-0 z-20 -mx-4 grid grid-cols-[44px_1fr_auto] items-center gap-3 bg-[#fbf8f3] px-4 py-3 sm:-mx-6 sm:px-6">
      <CatLink />
      <ol aria-hidden="true" className="flex justify-center gap-1.5 sm:gap-2.5">
        {rounds.map((round, index) => (
          <Pip
            key={round.id}
            result={results.find((result) => result.roundId === round.id)}
            now={index === now}
          />
        ))}
      </ol>
      <Odometer value={total} />
    </header>
  );
}
