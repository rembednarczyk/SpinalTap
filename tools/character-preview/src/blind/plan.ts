/**
 * The pages of a blind judgement (ADR-0132 E2b): every pair twice with its sides swapped, control pages with a
 * planted fault and clean ones, shuffled. What stands where goes to the key alone.
 */

export type Side = "L" | "P";
/** "a" and "b" are the two versions compared; "czysty" and "wada" the sheets of a control page. */
export type Version = "a" | "b" | "czysty" | "wada";

export interface Page {
  readonly kind: "para" | "wada" | "czysta";
  /** The sheet's name, the same in both folders. */
  readonly name: string;
  readonly left: Version;
  readonly right: Version;
}

/** Mulberry32: the same seed gives the same set. */
export const drawFrom = (seed: number): (() => number) => {
  let s = seed >>> 0;
  return () => {
    s = (s + 0x6d2b79f5) >>> 0;
    let t = Math.imul(s ^ (s >>> 15), 1 | s);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
};

/** Shuffles tried for one where a pair's two pages are apart; with one pair and no controls there is none. */
const TRIES = 200;

export const planPages = (pairs: readonly string[], faults: readonly string[], clean: readonly string[], seed: number): Page[] => {
  const draw = drawFrom(seed);
  const swapped = (page: Page): Page => (draw() < 0.5 ? page : { ...page, left: page.right, right: page.left });
  const pages: Page[] = [
    ...pairs.flatMap((name): Page[] => [
      { kind: "para", name, left: "a", right: "b" },
      { kind: "para", name, left: "b", right: "a" },
    ]),
    ...faults.map((name) => swapped({ kind: "wada", name, left: "czysty", right: "wada" })),
    ...clean.map((name): Page => ({ kind: "czysta", name, left: "czysty", right: "czysty" })),
  ];
  const touching = (): boolean => pages.some((p, i) => p.kind === "para" && pages[i + 1]?.kind === "para" && pages[i + 1]!.name === p.name);
  for (let t = 0; t < TRIES; t++) {
    for (let i = pages.length - 1; i > 0; i--) {
      const j = Math.floor(draw() * (i + 1));
      [pages[i], pages[j]] = [pages[j]!, pages[i]!];
    }
    if (!touching()) break;
  }
  return pages;
};

export const pageName = (index: number): string => `${String(index + 1).padStart(2, "0")}.png`;
