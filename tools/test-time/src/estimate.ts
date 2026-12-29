/**
 * The time of a test file nobody has timed yet (decision of the user 28.12): its size at the pace
 * (ms a byte) of its neighbours, the files of the same package whose names begin with the same words
 * (`arm-clip` beside `arm-room` and `arm-rest`), the longest beginning that at least `NEAR_MIN` share;
 * without one, the whole package. Until now it counted as the median of all files, 1 s, whatever it was.
 *
 * On the committed times of 28.12, each file taken as unknown in turn: mean error 5.2 s against 6.4 s
 * of the median, and of the 95 files of 30 s and more it calls 39 heavy (15 s and more), the median none.
 */

/** Fewer neighbours are chance: one alone gives a mean error of 5.9 s. */
export const NEAR_MIN = 3;

export interface Known {
  readonly path: string;
  readonly ms: number;
  readonly bytes: number;
}

const packageOf = (path: string): string => path.split("/test/")[0]!;
const wordsOf = (path: string): string[] => path.split("/").at(-1)!.replace(/\.test\.tsx?$/, "").split("-");

const median = (v: number[]): number => {
  v.sort((a, b) => a - b);
  return v[Math.floor(v.length / 2)] ?? 0;
};

/** The timed files the estimate leans on: never the file itself. */
export const neighbours = (path: string, known: readonly Known[]): Known[] => {
  const home = known.filter((k) => k.path !== path && packageOf(k.path) === packageOf(path));
  const words = wordsOf(path);
  for (let n = words.length; n >= 1; n--) {
    const near = home.filter((k) => wordsOf(k.path).slice(0, n).join("-") === words.slice(0, n).join("-"));
    if (near.length >= NEAR_MIN) return near;
  }
  return home;
};

/** Estimated ms of a file of `bytes`; 0 when its package has no timed file. */
export const estimateFile = (path: string, bytes: number, known: readonly Known[]): number =>
  Math.round(median(neighbours(path, known).map((k) => k.ms / Math.max(1, k.bytes))) * bytes);
