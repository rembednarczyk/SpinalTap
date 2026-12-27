import { globSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { MEASUREMENT_FILES, plainNumbers } from "../src/numbers";

/** Numbers shown to the player go through `formatNumber`, `amount` or `money` (G-1962). */

const ROOT = join(__dirname, "..", "..", "..");
const lines = (src: string, file = "packages/ui/src/x.tsx"): number[] => plainNumbers(file, src).map((f) => f.line);

describe("plain numbers in the player's texts (G-1962)", () => {
  it("counts what JSX shows, what a reader hears and what fills a catalog text", () => {
    const src = [
      "const a = <b>{n.toFixed(1)}</b>;",
      "const b = <b>{on ? `${n.toFixed(1)} s` : t(\"ready\")}</b>;",
      "const c = <i aria-label={n.toFixed(1)} />;",
      "const d = <i title={t(\"in\", { s: n.toFixed(1) })} />;",
      "const e = t(\"km\", { n: (m / 1000).toFixed(1) });",
      "const f = <b>{n.toLocaleString(\"pl-PL\")}</b>;",
      "const g = <b>{n.toLocaleString()}</b>;",
      "const h = <b>{on && n.toFixed(1) + \" s\"}</b>;",
      "const i = translate(locale, \"km\", { n: n.toFixed(0) });",
    ].join("\n");
    expect(lines(src)).toEqual([1, 2, 3, 4, 5, 6, 7, 8, 9]);
  });

  it("leaves coordinates, styles, data attributes, code and the language's own format alone", () => {
    const src = [
      "const a = <g transform={`translate(${x.toFixed(1)} 0)`} data-zoom={k.toFixed(2)} />;",
      "const b = <i style={{ width: `${w.toFixed(1)}%` }} />;",
      "const c = <circle r={(size * 0.4).toFixed(2)} />;",
      "const d = Number(n.toFixed(1));",
      "const e = <b>{formatNumber(locale, n, ONE_DECIMAL)}</b>;",
      "const f = <b>{n.toLocaleString(locale)}</b>;",
      "const g = <b>{n.toFixed(1) === \"0.0\" ? t(\"none\") : t(\"some\")}</b>;",
      "const h = <b>{list.map((p) => <i key={p.x.toFixed(1)} />)}</b>;",
    ].join("\n");
    expect(lines(src)).toEqual([]);
  });

  it("skips the measurement panels, and only them", () => {
    const src = "const a = t(\"ms\", { ms: n.toFixed(1) });";
    expect(lines(src, "packages/app/src/city-cost-report.ts")).toEqual([]);
    expect(lines(src, "packages/app/src/crowd-trial-panel.ts")).toEqual([]);
    expect(lines(src, "packages/app/src/crowd-view.ts")).toEqual([1]);
    for (const f of MEASUREMENT_FILES) expect(globSync(`${f}*`, { cwd: ROOT }), f).not.toEqual([]);
  });

  it("finds none in the UI and the app", () => {
    const files = globSync("packages/{ui,app}/src/**/*.{ts,tsx}", { cwd: ROOT });
    expect(files.length).toBeGreaterThan(100);
    expect(files.flatMap((f) => plainNumbers(f, readFileSync(join(ROOT, f), "utf8")).map((n) => `${f}:${n.line} ${n.text}`))).toEqual([]);
  });
});
