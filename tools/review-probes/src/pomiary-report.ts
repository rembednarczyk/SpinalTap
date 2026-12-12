/**
 * The results of `pnpm lublin:pomiary` (ADR-0122 P1) read from each measure's output, and the one table HEAD against
 * the ref: equal or different, the misses, MB, and the times with a warning of their noise. Pure, so the tests feed it
 * outputs and runs of a fixture; the measures themselves run in `lublin-pomiary.ts`.
 */
import type { Difference } from "./reach-diff.ts";
import type { HeapRun } from "./heap-probe.ts";
import type { PointRun, TilesRun } from "./tiles-probe.ts";

/** A measure that failed to run: the first line of its error. */
export interface Failed {
  readonly error: string;
}
export type Result<T> = T | Failed;
export const failed = <T extends object>(r: Result<T> | undefined): r is Failed => r !== undefined && "error" in r;

export interface ReachResult {
  readonly differences: number;
  /** The first differences, `<what>: <key>: <first>`. */
  readonly first: readonly string[];
  readonly seconds: number;
}
export interface RingResult {
  readonly headMisses: number;
  readonly refMisses: number;
  /** The grid's points whose set of tiles held changes against the ref's rows. */
  readonly ringChanged: number;
  readonly seconds: number;
}
export interface TilesPoint {
  readonly name: string;
  readonly head: TilesSide;
  readonly ref: TilesSide;
}
/** What a start at a point held (exact) and what it took (times, noise). */
export interface TilesSide {
  readonly held: string;
  readonly ghosts: number;
  readonly error: string | null;
  readonly sessionMs: number;
  readonly stepsMs: number;
}
export interface TilesResult {
  readonly points: readonly TilesPoint[];
  readonly seconds: number;
}
export interface HeapSide {
  readonly plain: readonly number[];
  readonly release: readonly number[];
  readonly tilesAfter: { readonly plain: number; readonly release: number };
  readonly noRelease: boolean;
}
export interface HeapResult {
  readonly head: HeapSide;
  readonly ref: HeapSide;
  readonly seconds: number;
}
export interface ScanResult {
  readonly before: number;
  readonly after: number;
  readonly added: number;
  readonly gone: number;
  readonly seconds: number;
}

export interface Pomiary {
  readonly head: string;
  readonly ref: string;
  readonly load: { readonly start: number; readonly end: number };
  readonly seconds: number;
  readonly reach?: Result<ReachResult>;
  readonly ring?: Result<RingResult>;
  readonly tiles?: Result<TilesResult>;
  readonly heap?: Result<HeapResult>;
  readonly scan?: Result<ScanResult>;
}

/** The median (the mean of the middle two for an even count). */
export const median = (xs: readonly number[]): number => {
  if (xs.length === 0) throw new Error("median of nothing");
  const s = [...xs].sort((a, b) => a - b);
  const m = s.length >> 1;
  return s.length % 2 ? s[m]! : (s[m - 1]! + s[m]!) / 2;
};

/** `reach:equal --out`'s JSON. */
export const reachOf = (json: { readonly differences: readonly Difference[] }, seconds: number): ReachResult => ({
  differences: json.differences.length,
  first: json.differences.slice(0, 5).map((d) => `${d.what}: ${d.key}: ${d.first}`),
  seconds,
});

/** `ring:edge <ref>`'s output: the misses of the tree's and the ref's rows, and where the ring changes. */
export const ringOf = (text: string, seconds: number): RingResult => {
  const lines = text.split("\n");
  const misses = (what: string, is: (l: string) => boolean): number => {
    const m = lines.filter(is).map((l) => /\): (\d+) braków|^HEAD: (\d+) braków/.exec(l)).find(Boolean);
    if (!m) throw new Error(`ring:edge: no line of the misses of ${what} in its output`);
    return Number(m[1] ?? m[2]);
  };
  const ring = lines.find((l) => l.startsWith("pierścień wobec "));
  if (!ring) throw new Error('ring:edge: no line "pierścień wobec" in its output (run without a ref?)');
  const changed = /: (\d+) punktów siatki z innym zestawem kafli/.exec(ring);
  return {
    headMisses: misses("HEAD", (l) => l.startsWith("HEAD: ")),
    refMisses: misses("the ref's rows", (l) => l.includes(" (wiersze CONTENT_REACH refu")),
    ringChanged: changed ? Number(changed[1]) : 0,
    seconds,
  };
};

/** The summary line of `scan:diff <ref> report`. */
export const scanOf = (text: string, seconds: number): ScanResult => {
  const m = /: sum (\d+) -> (\d+), (\d+) new or grown key\(s\), (\d+) gone or fewer\s*$/m.exec(text);
  if (!m) throw new Error(`scan:diff: no summary line (a ref without the scan's keys?): ${text.trim().split("\n").slice(-1)[0] ?? ""}`);
  return { before: Number(m[1]), after: Number(m[2]), added: Number(m[3]), gone: Number(m[4]), seconds };
};

const sideOf = (p: PointRun): TilesSide => ({
  held: `treść ${p.boot.content.length} (${Math.round(p.boot.contentBytes / 1000)} kB), ruch ${p.boot.traffic.length} (${Math.round(p.boot.trafficBytes / 1000)} kB), dociągnięte ${p.fetched.content.length}, po krokach ${p.after.content.length}/${p.after.traffic.length}`,
  ghosts: p.ghosts.count,
  error: p.session.error,
  sessionMs: p.session.ms,
  stepsMs: p.session.stepsMs,
});

/** `tiles:measure --ref --out`'s JSON: each point of the tree against the ref's. */
export const tilesOf = (json: { readonly head: string; readonly ref: string | null; readonly runs: Record<string, TilesRun> }, seconds: number): TilesResult => {
  const head = json.runs[json.head];
  const ref = json.ref === null ? undefined : json.runs[json.ref];
  if (!head || !ref) throw new Error(`tiles:measure: the runs of ${json.head} and ${json.ref} are not both in its JSON`);
  return {
    points: head.points.map((p) => {
      const r = ref.points.find((q) => q.name === p.name);
      if (!r) throw new Error(`tiles:measure: ${p.name} is not in ${json.ref}'s run`);
      return { name: p.name, head: sideOf(p), ref: sideOf(r) };
    }),
    seconds,
  };
};

/** The heap runs of one tree (each its own process). */
export const heapSideOf = (runs: readonly HeapRun[]): HeapSide => {
  const plain = runs.filter((r) => !r.release);
  const release = runs.filter((r) => r.release);
  if (plain.length === 0 || release.length === 0) throw new Error("heap: runs with and without release both needed");
  return {
    plain: plain.map((r) => r.heapMb),
    release: release.map((r) => r.heapMb),
    tilesAfter: { plain: plain[0]!.tilesAfter, release: release[0]!.tilesAfter },
    noRelease: runs.some((r) => r.noRelease),
  };
};

const num = (n: number, digits = 1): string => n.toFixed(digits).replace(".", ",");
const signed = (n: number): string => `${n > 0 ? "+" : n < 0 ? "−" : "±"}${num(Math.abs(n))}`;
const err = (r: Failed): string => `BŁĄD: ${r.error}`;

/** What is wrong with the tree: each a reason for exit 1 (the misses, ghosts, new keys, a game not equal). */
export const flagsOf = (p: Pomiary): string[] => {
  const out: string[] = [];
  if (p.reach && !failed(p.reach) && p.reach.differences > 0) out.push(`reach:equal: ${p.reach.differences} różnic (zamierzone? patrz reach-equal.json)`);
  if (p.ring && !failed(p.ring) && p.ring.headMisses > 0) out.push(`ring:edge: ${p.ring.headMisses} braków pierścienia w HEAD`);
  if (p.tiles && !failed(p.tiles))
    for (const t of p.tiles.points) {
      if (t.head.ghosts > 0) out.push(`tiles:measure ${t.name}: ${t.head.ghosts} odczytów duchów w HEAD`);
      if (t.head.error) out.push(`tiles:measure ${t.name}: sesja HEAD padła: ${t.head.error}`);
    }
  if (p.scan && !failed(p.scan) && p.scan.added > 0) out.push(`skan: ${p.scan.added} nowych albo większych kluczy`);
  return out;
};

/** The measures that failed to run, `<name>: <error>` (exit 2). */
export const errorsOf = (p: Pomiary): string[] =>
  (["reach", "ring", "tiles", "heap", "scan"] as const).flatMap((k) => {
    const r = p[k];
    return failed(r) ? [`${k}: ${r.error}`] : [];
  });

/** The table: a row a measure (ref, HEAD, verdict), then the times under their warning, then the flags. */
export const pomiaryTable = (p: Pomiary): string => {
  const rows: string[][] = [["miara", p.ref, "HEAD", "wynik"]];
  const times: string[][] = [];
  const same = (a: string, b: string) => (a === b ? "równe" : "różne");
  if (p.reach) rows.push(failed(p.reach) ? ["reach:equal", "", "", err(p.reach)] : ["reach:equal", "", "", p.reach.differences === 0 ? "równe co do bitu" : `RÓŻNE: ${p.reach.differences} różnic, np. ${p.reach.first[0]}`]);
  if (p.ring)
    rows.push(
      failed(p.ring)
        ? ["ring:edge braki", "", "", err(p.ring)]
        : ["ring:edge braki", String(p.ring.refMisses), String(p.ring.headMisses), `${p.ring.headMisses === 0 ? "0 braków" : "BRAKI"}; pierścień ${p.ring.ringChanged === 0 ? "ten sam" : `inny w ${p.ring.ringChanged} punktach siatki`}`],
    );
  if (p.tiles) {
    if (failed(p.tiles)) rows.push(["tiles:measure", "", "", err(p.tiles)]);
    else
      for (const t of p.tiles.points) {
        // Equal held tiles once, in the ref's column: the row stays readable.
        rows.push([`kafle ${t.name}`, t.ref.held, t.head.held === t.ref.held ? "=" : t.head.held, same(t.ref.held, t.head.held)]);
        rows.push([`duchy ${t.name}`, String(t.ref.ghosts), String(t.head.ghosts), t.head.error ? `sesja padła: ${t.head.error}` : same(String(t.ref.ghosts), String(t.head.ghosts))]);
        times.push([`sesja/kroki ${t.name} ms`, `${t.ref.sessionMs}/${t.ref.stepsMs}`, `${t.head.sessionMs}/${t.head.stepsMs}`]);
      }
  }
  if (p.heap) {
    if (failed(p.heap)) rows.push(["sterta", "", "", err(p.heap)]);
    else {
      const h = p.heap;
      for (const [label, key] of [["sterta bez release MB", "plain"], ["sterta z release MB", "release"]] as const) {
        const [r, c] = [median(h.ref[key]), median(h.head[key])];
        const spread = (xs: readonly number[]) => (xs.length > 1 ? ` (${xs.map((x) => num(x)).join("/")})` : "");
        rows.push([label, `${num(r)}${spread(h.ref[key])}`, `${num(c)}${spread(h.head[key])}`, `${signed(c - r)} MB, kafle po drodze ${h.ref.tilesAfter[key]}→${h.head.tilesAfter[key]}`]);
      }
      if (h.ref.noRelease || h.head.noRelease) rows.push(["sterta z release", "", "", `strumień bez release w ${[h.ref.noRelease && p.ref, h.head.noRelease && "HEAD"].filter(Boolean).join(", ")}: przebieg z release to przebieg bez`]);
      times.push(["sterta (cały pomiar) s", "", String(h.seconds)]);
    }
  }
  if (p.scan) rows.push(failed(p.scan) ? ["skan", "", "", err(p.scan)] : ["skan (suma kluczy)", String(p.scan.before), String(p.scan.after), `${p.scan.added} nowych, ${p.scan.gone} ubyłych`]);
  for (const [k, label] of [["reach", "reach:equal"], ["ring", "ring:edge"], ["tiles", "tiles:measure"], ["scan", "skan"]] as const) {
    const r = p[k];
    if (r && !failed(r)) times.push([`${label} s`, "", String(r.seconds)]);
  }
  const table = (t: string[][]) => {
    const widths = t[0]!.map((_, i) => Math.max(...t.map((row) => (row[i] ?? "").length)));
    return t.map((row) => row.map((c, i) => c.padEnd(widths[i]!)).join("  ").trimEnd());
  };
  const flags = flagsOf(p);
  return [
    `lublin:pomiary: HEAD ${p.head} wobec ${p.ref}; load ${num(p.load.start, 2)} → ${num(p.load.end, 2)}; ${p.seconds} s`,
    ...table(rows),
    `czasy (jeden przebieg na dzielonej maszynie przy load ${num(p.load.start, 2)}–${num(p.load.end, 2)}: szum, nie wynik; do porównania czasu pnpm bench:ab):`,
    ...table([["czas", p.ref, "HEAD"], ...times]).map((l) => `  ${l}`),
    ...(flags.length ? ["flagi:", ...flags.map((f) => `- ${f}`)] : ["flagi: brak"]),
  ].join("\n");
};
