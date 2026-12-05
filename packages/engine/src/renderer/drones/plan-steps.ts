/**
 * A plan's work in steps (ADR-0115 C1): each `yield` is a point it may stop at till the next frame, so planning the
 * lanes of the chunks that came in costs a slice of a frame, not a stalled one. Pattern: Update Method with time
 * slicing (Nystrom, "Game Programming Patterns"), as `MapCity.flush` and `StreetProps` bake in a frame's slice.
 */
export type Steps<T> = Generator<void, T, void>;

/** Runs steps to the end at once (the glitch scan, the tests, the loading screen). */
export const drain = <T>(steps: Steps<T>): T => {
  for (;;) {
    const r = steps.next();
    if (r.done) return r.value;
  }
};
