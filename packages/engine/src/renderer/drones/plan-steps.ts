/**
 * A plan's work in steps (ADR-0115 C1): each `yield` is a point it may stop at till the next frame, so planning the
 * lanes of the chunks that came in costs a slice of a frame, not a stalled one. Pattern: Update Method with time
 * slicing (Nystrom, "Game Programming Patterns"), as `MapCity.flush` and `StreetProps` bake in a frame's slice.
 */
export type Steps<T> = Generator<void, T, void>;

/**
 * Calls `f` on each item, a step every `per` items: a long loop of a plan cut into steps (ADR-0115 C2: the steps of C1
 * over the frame's 8 ms were such loops, the patrols' grounds, the air's bins, the queries' bins, an axis's samples).
 */
export function* eachSteps<T>(items: readonly T[], per: number, f: (item: T, i: number) => void): Steps<void> {
  for (let i = 0; i < items.length; i++) {
    if (i > 0 && i % per === 0) yield;
    f(items[i] as T, i);
  }
}

/** Runs steps to the end at once (the glitch scan, the tests, the loading screen). */
export const drain = <T>(steps: Steps<T>): T => {
  for (;;) {
    const r = steps.next();
    if (r.done) return r.value;
  }
};
