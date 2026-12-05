const REST_MS = 1600;
const IDLE_GAP_MS = 3400;
const IDLE_ROUNDS = 2;
const BLINK_MS = 220;
const FLICK_AT_MS = 1100;
const FLICK_MS = 600;
const FLICK = [0, 22, -8, 0];

function flickAt(ms: number): number {
  const t = (ms - FLICK_AT_MS) / FLICK_MS;
  if (t <= 0 || t >= 1) return 0;
  const eased = 0.5 - Math.cos(Math.PI * t) / 2;
  const at = eased * (FLICK.length - 1);
  const index = Math.floor(at);
  const from = FLICK[index] ?? 0;
  const to = FLICK[index + 1] ?? 0;
  return from + (to - from) * (at - index);
}

/** A blink and a tail flick after the cat rests, twice per scene, then stillness. */
export function createIdle(wake: (ms: number) => void) {
  let rounds = 0;
  let start: number | null = null;
  let timer: ReturnType<typeof setTimeout> | undefined;

  function schedule(delay: number) {
    clearTimeout(timer);
    if (rounds >= IDLE_ROUNDS) return;
    timer = setTimeout(() => {
      rounds += 1;
      start = performance.now();
      wake(FLICK_AT_MS + FLICK_MS + 50);
      schedule(IDLE_GAP_MS);
    }, delay);
  }

  return {
    restart() {
      rounds = 0;
      start = null;
      schedule(REST_MS);
    },
    moved() {
      start = null;
      schedule(REST_MS);
    },
    at(now: number) {
      if (start === null) return { blink: 0, flick: 0 };
      const ms = now - start;
      const blink = ms < BLINK_MS ? 1 - Math.abs((ms / BLINK_MS) * 2 - 1) : 0;
      return { blink, flick: flickAt(ms) };
    },
    dispose() {
      clearTimeout(timer);
    },
  };
}
