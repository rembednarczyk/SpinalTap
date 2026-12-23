import type { Stage } from "@seki/engine";

/** The period is the shortest of the gaps between the page's turns but for this share: a stray one is no period. */
const STRAY = 0.05;
/** Gaps measured at rest: a second of a 60 Hz screen. */
export const REST_GAPS = 60;

/** The screen's period (ms) from the times of the page's turns, which the browser starts on the screen's beat; null before the second. */
export const periodOf = (turns: readonly number[]): number | null => {
  const gaps = turns.slice(1).map((at, i) => at - turns[i]!).sort((a, b) => a - b);
  return gaps[Math.floor(gaps.length * STRAY)] ?? null;
};

/** The screen's period (ms) with the drawing held for a second: a graphics card behind its frames holds the page's turns back too. */
export const restPeriod = async (engine: Pick<Stage["engine"], "activeRenderLoops" | "runRenderLoop" | "stopRenderLoop">, next: (run: (at: number) => void) => unknown = requestAnimationFrame): Promise<number> => {
  const loops = [...engine.activeRenderLoops];
  engine.stopRenderLoop();
  const turns: number[] = [];
  await new Promise<void>((done) => {
    const turn = (at: number) => {
      turns.push(at);
      if (turns.length > REST_GAPS) done();
      else next(turn);
    };
    next(turn);
  });
  loops.forEach((loop) => engine.runRenderLoop(loop));
  return periodOf(turns)!;
};
