/** Rounds of the fixed loop: about 2 ms of a phone's processor. The same on every machine, so the times compare. */
export const PACE_ROUNDS = 1_200_000;
/** Rounds in one call: a browser compiles a function called often, and leaves one long loop five times slower for minutes. */
export const CALL_ROUNDS = 1_000;
/** The loop goes this many times, about 30 ms: a browser's clock is only as fine as 0.1 ms. */
export const PACE_RUNS = 15;
/** The slowest runs left out: the first ones, not compiled yet, and those the system broke into. */
export const PACE_SLOW = 5;

/** What every round of the loop goes on from: its result is used, or the browser would drop the loop. */
let kept = 1;

/** A chain of multiplications, each waiting for the one before, so it goes at the processor's clock: nothing the game holds in memory makes it faster or slower. */
const some = (from: number): number => {
  let x = from;
  for (let i = 0; i < CALL_ROUNDS; i++) x = (Math.imul(x, 1664525) + i) | 0;
  return x;
};
const work = (): void => {
  for (let i = 0; i < PACE_ROUNDS; i += CALL_ROUNDS) kept = some(kept);
};

/** How long the fixed loop takes now (ms): how fast the phone lets the processor run. One before the first that counts, some seconds earlier, has it compiled. */
export const paceNow = (clock: () => number, run: () => void = work): number => {
  const times: number[] = [];
  let from = clock();
  for (let i = 0; i < PACE_RUNS; i++) {
    run();
    const now = clock();
    times.push(now - from);
    from = now;
  }
  const counted = times.sort((a, b) => a - b).slice(0, PACE_RUNS - PACE_SLOW);
  return counted.reduce((a, b) => a + b, 0) / counted.length;
};
