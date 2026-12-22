import type { Page, Side } from "./plan.ts";

/** What a judge says of one page. */
export interface Answer {
  readonly lepszy: Side | "remis";
  readonly wada: Side | "brak";
}
export type Answers = Readonly<Record<string, Answer>>;

export interface JudgeScore {
  readonly hits: number;
  readonly faults: number;
  readonly alarms: number;
  readonly clean: number;
  /** Every control page right: only then do the preferences count. */
  readonly credible: boolean;
  /** Pairs by the version chosen in both orders; anything else is a draw. */
  readonly a: number;
  readonly b: number;
  readonly draws: number;
  /** Among the pages where a side was chosen, how often the left one, %; null when none was. */
  readonly leftPct: number | null;
}

/** ADR-0132's proposal: 27 hits of 30 and one false alarm on 12 clean pages. */
export const HITS_SHARE = 27 / 30;
export const ALARMS_SHARE = 1 / 12;

const SIDES = ["L", "P"];

/** What is missing or misspelt in the answers, page by page; empty when they can be scored. */
export const answerProblems = (pages: readonly (Page & { readonly page: string })[], answers: Answers): string[] =>
  pages.flatMap(({ page }) => {
    const a = answers[page];
    if (!a) return [`${page}: brak odpowiedzi`];
    return [
      ...([...SIDES, "remis"].includes(a.lepszy) ? [] : [`${page}: lepszy ma być L, P albo remis`]),
      ...([...SIDES, "brak"].includes(a.wada) ? [] : [`${page}: wada ma być L, P albo brak`]),
    ];
  });

export const scoreJudge = (pages: readonly (Page & { readonly page: string })[], answers: Answers): JudgeScore => {
  const faulty = pages.filter((p) => p.kind === "wada");
  const clean = pages.filter((p) => p.kind === "czysta");
  const hits = faulty.filter((p) => answers[p.page]!.wada === (p.left === "wada" ? "L" : "P")).length;
  const alarms = clean.filter((p) => answers[p.page]!.wada !== "brak").length;
  const chosen = new Map<string, (string | null)[]>();
  for (const p of pages) {
    if (p.kind !== "para") continue;
    const side = answers[p.page]!.lepszy;
    chosen.set(p.name, [...(chosen.get(p.name) ?? []), side === "remis" ? null : side === "L" ? p.left : p.right]);
  }
  const both = (v: string): number => [...chosen.values()].filter((c) => c.length === 2 && c.every((x) => x === v)).length;
  const [a, b] = [both("a"), both("b")];
  const sided = pages.map((p) => answers[p.page]!.lepszy).filter((s) => s !== "remis");
  return {
    hits,
    faults: faulty.length,
    alarms,
    clean: clean.length,
    credible: hits === faulty.length && alarms === 0,
    a,
    b,
    draws: chosen.size - a - b,
    leftPct: sided.length === 0 ? null : (100 * sided.filter((s) => s === "L").length) / sided.length,
  };
};

/** The set itself is good when the judges together see enough planted faults and few that are not there. */
export const eyesPass = (judges: readonly JudgeScore[]): boolean => {
  const sum = (pick: (j: JudgeScore) => number): number => judges.reduce((n, j) => n + pick(j), 0);
  const [faults, clean] = [sum((j) => j.faults), sum((j) => j.clean)];
  if (faults === 0 || clean === 0) return false;
  return sum((j) => j.hits) / faults >= HITS_SHARE - 1e-9 && sum((j) => j.alarms) / clean <= ALARMS_SHARE + 1e-9;
};
