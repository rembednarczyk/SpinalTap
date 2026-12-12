/**
 * The short report of `pnpm tiles:measure`: one row a point, each column the tree's value or `ref→HEAD`, and the
 * notes worth a look (ghost reads, a game held while its tiles come, a tree measured over the whole city). The full
 * data goes to the JSON file.
 */
import type { PointRun, TilesRun } from "./tiles-probe.ts";

const kb = (b: number): string => String(Math.round(b / 1000));
/** The columns: header and value of a point's run. */
const COLUMNS: readonly (readonly [string, (p: PointRun, steps: number) => string])[] = [
  ["treść", (p) => String(p.boot.content.length)],
  ["ruch", (p) => String(p.boot.traffic.length)],
  ["treść kB", (p) => kb(p.boot.contentBytes)],
  ["ruch kB", (p) => kb(p.boot.trafficBytes)],
  ["otwarcie ms", (p) => String(p.boot.ms)],
  ["sesja ms", (p) => String(p.session.ms)],
  ["kroki ms", (p) => String(p.session.stepsMs)],
  ["duchy", (p) => String(p.ghosts.count)],
  ["dociągnięte", (p) => String(p.fetched.content.length)],
  ["po krokach", (p) => `${p.after.content.length}/${p.after.traffic.length}`],
];

/** `a→b`, or `a` when equal or there is no ref. */
const pair = (head: string, ref: string | undefined): string => (ref === undefined || ref === head ? head : `${ref}→${head}`);

/** The notes of a tree's run at a point: what is not as expected. */
const notes = (tree: string, p: PointRun, steps: number): string[] => {
  const out: string[] = [];
  if (p.session.error) out.push(`${tree} ${p.name}: sesja padła: ${p.session.error}`);
  if (p.ghosts.count > 0) out.push(`${tree} ${p.name}: ${p.ghosts.count} odczytów kafli spoza pamięci, np. ${p.ghosts.first.slice(0, 3).join(", ")}`);
  if (!p.session.error && p.session.ticks < steps) out.push(`${tree} ${p.name}: gra stała ${steps - p.session.ticks} z ${steps} kroków (kafle w drodze)`);
  if (p.fetched.content.length > 0) out.push(`${tree} ${p.name}: dociągnięte po rozruchu [${p.fetched.content.join(" ")}]`);
  return out;
};

/** The report: a header line, the table, and the notes. */
export const tilesReport = (head: TilesRun, headName: string, ref?: { readonly run: TilesRun; readonly name: string }, seconds?: number): string => {
  const steps = head.meta.steps;
  const whole = [...(ref ? [[ref.name, ref.run] as const] : []), [headName, head] as const].filter(([, r]) => r.points.some((p) => p.mode === "miasto")).map(([n]) => n);
  const lines = [
    `tiles:measure: ${ref ? `${ref.name} → ${headName}` : headName}; ${head.points.length} punktów, ${steps} kroków; ${head.meta.tiles} kafli, warstwa map ${kb(head.meta.mapBytes)} kB zawsze cała` +
      `${whole.length ? `; całe miasto przy rozruchu (bez MapTileStream): ${whole.join(", ")}` : ""}${seconds === undefined ? "" : `; ${seconds} s`}`,
  ];
  const rows = [["punkt", ...COLUMNS.map(([h]) => h)]];
  for (const p of head.points) {
    const r = ref?.run.points.find((q) => q.name === p.name);
    if (ref && !r) throw new Error(`tiles:measure: ${p.name} is not in ${ref.name}'s run`);
    rows.push([`${p.name}${p.start === "nowa gra" ? "" : "*"}`, ...COLUMNS.map(([, f]) => pair(f(p, steps), r && f(r, steps)))]);
  }
  const widths = rows[0]!.map((_, i) => Math.max(...rows.map((row) => row[i]!.length)));
  for (const row of rows) lines.push(row.map((c, i) => c.padEnd(widths[i]!)).join("  ").trimEnd());
  lines.push(`(* wczytanie zapisu z gry nad całym miastem; po krokach: kafle treści/ruchu w pamięci; dociągnięte: kafle treści pobrane po rozruchu)`);
  const all = [...(ref ? ref.run.points.flatMap((p) => notes(ref.name, p, steps)) : []), ...head.points.flatMap((p) => notes(headName, p, steps))];
  lines.push(...(all.length ? all.map((n) => `- ${n}`) : ["uwagi: brak (0 odczytów spoza pamięci, gra nie stała)"]));
  return lines.join("\n");
};
