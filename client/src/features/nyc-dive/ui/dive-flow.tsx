'use client';

import { useEffect, useState, type ReactNode } from 'react';
import {
  AnimatePresence,
  motion,
  MotionConfig,
  useAnimate,
  useMotionValue,
  useMotionValueEvent,
  useReducedMotion,
} from 'motion/react';
import { apiErrorFromResponse } from '@/lib/api/client';
import {
  isWorldRound,
  parseProgress,
  parseRoundResult,
  playerId,
  tierOf,
  totalBlocks,
  type Dive,
  type DiveRound,
  type RoundResult,
} from '../model/dive';
import { AnswerDock } from './answer-dock';
import { fromHome, laneBearings, type GlobePin } from './globe';
import { restPose, useCatPose } from './cat-pose';
import { Hud } from './hud';
import { Reveal } from './reveal';
import { STAMP_SPOT, spotOf, trailTo, EASE_OUT } from './street';
import { StreetStrip, type Mark, type Trail } from './street-strip';
import { Summary } from './summary';

const FAILED = 'That answer did not count. Try again.';
const CLOSED = 'This walk has closed. Today’s walk is a new one.';
const ENTER = { duration: 0.24, ease: EASE_OUT };
const LEAVE = { duration: 0.13, ease: [0.4, 0, 1, 1] as const };
const INSTANT = { duration: 0 };

interface Sending {
  roundId: string;
  error: string | null;
  busy: boolean;
}

function trailOf(result: RoundResult): Trail | null {
  if (result.answer.status !== 'valid') return null;
  const prints = trailTo(spotOf(result.answer.blocks));
  return {
    color: tierOf(result.answer.blocks).color,
    prints,
    stamp: prints.length === 0 ? STAMP_SPOT : null,
  };
}

function markOf(result: RoundResult, lane: number): Mark[] {
  if (result.answer.status !== 'valid') return [];
  const { blocks } = result.answer;
  return [
    {
      key: result.roundId,
      lane,
      spot: blocks === 0 ? STAMP_SPOT : spotOf(blocks),
      color: tierOf(blocks).color,
    },
  ];
}

function pinOf(result: RoundResult): GlobePin[] {
  const { answer } = result;
  if (answer.status !== 'valid' || !answer.location) return [];
  return [
    { key: result.roundId, color: tierOf(answer.blocks).color, ...fromHome(answer.location) },
  ];
}

export function DiveFlow({ dive, heading }: { dive: Dive; heading: ReactNode }) {
  const [results, setResults] = useState<RoundResult[] | null>(null);
  const [revealing, setRevealing] = useState<RoundResult | null>(null);
  const [banked, setBanked] = useState(true);
  const [sending, setSending] = useState<Sending | null>(null);
  const [scope, play] = useAnimate<HTMLDivElement>();
  const reduce = useReducedMotion() ?? false;
  const pose = useCatPose();
  const count = useMotionValue(0);
  const bank = useMotionValue(1);
  useMotionValueEvent(bank, 'change', (value) => {
    if (value >= 1) setBanked(true);
  });

  useEffect(() => {
    let active = true;
    const rounds = dive.rounds.map((round) => round.id).join(',');
    fetch(`/api/dive/progress?player=${playerId()}&rounds=${encodeURIComponent(rounds)}`, {
      cache: 'no-store',
    })
      .then(async (response) => {
        const body: unknown = await response.json();
        if (!response.ok) throw apiErrorFromResponse(response.status, body);
        return parseProgress(body);
      })
      .catch((error: unknown) => {
        console.error('[nyc-dive] Progress did not load:', error);
        return [];
      })
      .then((loaded) => {
        if (active) setResults(loaded);
      });
    return () => {
      active = false;
    };
  }, [dive.rounds]);

  async function answer(round: DiveRound, id: string) {
    const picked = round.answerKind === 'country' ? { countryCode: id } : { placeId: id };
    setSending({ roundId: round.id, error: null, busy: true });
    try {
      const response = await fetch('/api/dive/answers', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ roundId: round.id, playerId: playerId(), ...picked }),
      });
      const body: unknown = await response.json().catch(() => ({}));
      if (response.status === 409) throw new Error(CLOSED);
      if (!response.ok) throw apiErrorFromResponse(response.status, body);
      const result = parseRoundResult(body);
      if (!result) throw new Error(FAILED);
      bank.jump(0);
      count.jump(0);
      restPose(pose);
      setBanked(false);
      setResults((previous) => [...(previous ?? []), result]);
      setRevealing(result);
      setSending(null);
    } catch (error) {
      setSending({
        roundId: round.id,
        error: error instanceof Error ? error.message : FAILED,
        busy: false,
      });
    }
  }

  const resultOf = (round: DiveRound) => results?.find((result) => result.roundId === round.id);
  const current = dive.rounds.findIndex((round) => !resultOf(round));
  const revealedIndex = revealing
    ? dive.rounds.findIndex((round) => round.id === revealing.roundId)
    : -1;
  const shownIndex = revealing ? revealedIndex : current;
  const counted = (results ?? []).filter((result) => banked || result !== revealing);
  const currentRound = dive.rounds[current];
  const revealedRound = dive.rounds[revealedIndex];
  const done = results !== null && !revealing && current === -1;

  const marks = (results ?? [])
    .filter((result) => result !== revealing)
    .flatMap((result) =>
      markOf(
        result,
        dive.rounds.findIndex((round) => round.id === result.roundId)
      )
    );
  const shownRound = dive.rounds[shownIndex];
  const bearings = laneBearings(
    dive.rounds.map((round) => resultOf(round)?.answer.location ?? null)
  );
  const pins = (results ?? []).flatMap(pinOf);

  return (
    <MotionConfig reducedMotion="user" transition={reduce ? INSTANT : undefined}>
      <Hud
        rounds={dive.rounds}
        results={counted}
        now={done ? -1 : shownIndex}
        total={totalBlocks(counted)}
      />
      {heading}
      <div className="mt-5">
        {!results ? (
          <div
            aria-hidden="true"
            className="h-[min(300px,34svh)] min-h-[220px] bg-[#f3ede3] sm:h-[360px] min-[1441px]:rounded-[28px]"
            style={{ width: 'min(100vw, 1440px)', marginLeft: 'calc(50% - min(50vw, 720px))' }}
          />
        ) : (
          <AnimatePresence mode="wait" initial={false}>
            {done ? (
              <motion.div
                key="summary"
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                transition={reduce ? INSTANT : { duration: 0.25 }}
              >
                <Summary dive={dive} results={results} />
              </motion.div>
            ) : (
              <motion.div
                key="play"
                ref={scope}
                exit={{ opacity: 0, transition: reduce ? INSTANT : LEAVE }}
                className="pb-[200px] md:pb-0"
              >
                <StreetStrip
                  world={shownRound ? isWorldRound(shownRound) : false}
                  home={shownIndex}
                  bearings={bearings}
                  pins={pins}
                  pose={pose}
                  trail={revealing && trailOf(revealing)}
                  marks={marks}
                  sniffing={revealing?.answer.status === 'miss'}
                  idleKey={revealing ? `reveal-${revealing.roundId}` : `question-${current}`}
                />
                <div className="relative mt-5 overflow-x-clip">
                  <AnimatePresence mode="wait" initial={false}>
                    <motion.div
                      key={revealing ? `reveal-${revealing.roundId}` : `question-${current}`}
                      initial={{ opacity: 0, x: 28 }}
                      animate={{ opacity: 1, x: 0 }}
                      exit={{ opacity: 0, x: -24, transition: reduce ? INSTANT : LEAVE }}
                      transition={reduce ? INSTANT : ENTER}
                    >
                      {revealing && revealedRound ? (
                        <Reveal
                          round={revealedRound}
                          result={revealing}
                          last={current === -1}
                          onNext={() => setRevealing(null)}
                          scope={scope}
                          play={play}
                          pose={pose}
                          count={count}
                          bank={bank}
                        />
                      ) : currentRound ? (
                        <section aria-labelledby={`q-${currentRound.id}`}>
                          <p className="text-[13px] font-semibold text-[#5b6169]">
                            Question {current + 1} of {dive.rounds.length}
                          </p>
                          <h2
                            id={`q-${currentRound.id}`}
                            className="mt-1.5 text-[26px] font-bold leading-[1.15] tracking-[-0.4px] sm:text-[32px]"
                          >
                            {currentRound.prompt}
                          </h2>
                        </section>
                      ) : null}
                    </motion.div>
                  </AnimatePresence>
                </div>
                <AnimatePresence>
                  {!revealing && currentRound && (
                    <AnswerDock
                      key={currentRound.id}
                      round={currentRound}
                      sending={sending?.roundId === currentRound.id && sending.busy}
                      error={sending?.roundId === currentRound.id ? sending.error : null}
                      onAnswer={(id) => void answer(currentRound, id)}
                    />
                  )}
                </AnimatePresence>
              </motion.div>
            )}
          </AnimatePresence>
        )}
      </div>
    </MotionConfig>
  );
}
