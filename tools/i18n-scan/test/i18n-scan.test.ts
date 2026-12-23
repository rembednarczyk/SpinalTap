import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { beforeAll, describe, expect, it } from "vitest";
import { EXCEPTIONS, type Finding, SHOWN_WORDS, isPolish, needsCatalog, scanPackages, scanSource } from "../src/scan";

/**
 * The language ratchet (ADR-0056): Polish text written into `packages/<name>/src` outside the
 * catalogs, counted per package against `i18n-baseline.json`. A count over its baseline fails;
 * a count under it is progress, and the baseline comes down with it (`I18N_BASELINE=update
 * pnpm vitest run tools/i18n-scan`), so it only ever falls, to 0 at the end of the migration.
 * Each finding's place goes to `reports/i18n-scan.json`.
 */

const ROOT = join(__dirname, "..", "..", "..");
const BASELINE = join(__dirname, "i18n-baseline.json");
/** The menus and options moved to the catalogs in stage 1: they stay at 0. */
const STAGE_1_MENUS = ["title-screen", "pause-menu", "save-slots", "settings-panel", "controls-help", "key-label"].map((m) => `packages/ui/src/menus/${m}`);
/**
 * Inventory, shops, bags and the character sheet, moved in stage 2a: they stay at 0. The short
 * cell names in `inventory/item-text.ts` are item names and wait for stage 3 with the catalog.
 */
const STAGE_2A_PANELS = [
  "packages/ui/src/shop/",
  "packages/ui/src/loot/",
  "packages/ui/src/menus/character-",
  "packages/app/src/presenters/trade.ts",
  "packages/app/src/presenters/loot.ts",
  "packages/app/src/controllers/shop-controller.ts",
  "packages/app/src/loot-view.ts",
];

describe("what counts as Polish", () => {
  it("takes diacritics and frequent Polish words, not English or code", () => {
    for (const t of ["Wróć do gry", "Nowa gra", "Kontrakt dla Kaito", "nie", "Zapisz", "ruch", "Ostatnia znana pozycja", "HITOMI · SKAN", "Za mało zł", "pięć złotych"]) expect(isPolish(t), t).toBe(true);
    for (const t of ["New Game", "Back", "settings__option", "slot-1", "Mouse0", "../i18n/t", "pending", "dialog", "ladder", "tokens", "zł", "+24\u00a0zł", "1,240 zł"]) expect(isPolish(t), t).toBe(false);
  });

  it("counts literals, template text and JSX text, never comments", () => {
    const src = [
      "// Wróć: a comment",
      "/* Zapisz",
      "   grę */",
      'const a = "Pełny ekran";',
      "const b = `Slot ${n} gdzie`;",
      "const c = `${x ? `zagnieżdżony` : y}`;",
      "const r = /[ąę]/g; const d = 'ok';",
      "const e = (",
      "  <p className=\"x\">",
      "    Wróć",
      "  </p>",
      ");",
      "const f = <b>Łup</b>;",
      "const g = a / b / 'dzień';",
      "const h = <p>Wróć do gry {tab}</p>;",
      "const i = <b>{n} sztuk, wróć</b>;",
      "const j = <i title=\"Zapisz\" />;",
    ].join("\n");
    expect(scanSource("x.tsx", src).map((f) => f.line)).toEqual([4, 5, 6, 10, 13, 14, 15, 16, 17]);
    // A .ts file has no JSX: bare words on a line are code there.
    expect(scanSource("x.ts", "const x = 1;\n  Wróć\n").map((f) => f.line)).toEqual([]);
  });

  it("counts text JSX shows outside the catalogs whatever its letters (G-243)", () => {
    const src = [
      'const a = <div className="touch__stick-hint">move</div>;',
      "const b = <div>pchnij</div>;",
      'const c = <button aria-label="Pause" />;',
      "const d = <g><title>Last seen</title></g>;",
      'const e = <input placeholder="Search" />;',
      'const f = <img alt="Map" />;',
      'const g = <i title={"Open"} />;',
      'const h = <p>{"Paused"}</p>;',
      'const i = <p>{on ? "On" : t("off")}</p>;',
      "const j = <p>{`Slot ${n}`}</p>;",
      'const k = <p>{busy && "Wait"}</p>;',
      'const l = <p>{"Unknown" || name}</p>;',
      'const m = <p>{"None" ?? name}</p>;',
    ].join("\n");
    expect(scanSource("x.tsx", src).map((f) => f.line)).toEqual([1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13]);
    const code = [
      'const a = <div className="touch__stick-hint" data-testid="stick-hint" id="hint" role="note">{t("touch.move")}</div>;',
      'const b = <i title={t("map.witness")} aria-label={label} className={on ? "x--on" : "x--off"} />;',
      "const c = <kbd>E</kbd>;",
      "const d = <span>Tab · I · J</span>;",
      "const e = <b>zł {n} ✕ · [{k}] → 3/4 +</b>;",
      "const f = <span>{n} m · {s} s</span>;",
      "const g = <h1>SEKI SENSHI 関 戦士</h1>;",
      'const h = <p>{cond && t("hud.e")}</p>;',
      'const i = <p key="row" type="text">{t(on ? "a.on" : "a.off")}</p>;',
      'const j = label("Move");',
    ].join("\n");
    expect(scanSource("x.tsx", code)).toEqual([]);
    // Outside JSX a bare English word is code (a key, a CSS class); a Polish word still counts.
    expect(scanSource("x.ts", 'const a = "Move";\nconst b = "ruch";\n').map((f) => f.line)).toEqual([2]);
  });

  it("lets JSX show only keys, units, signs and the game's names as they are", () => {
    for (const t of ["E", "Tab", "Enter", "II", "zł", "✕", "· [", "s", "m", "HP", "RAM", "FLATLINE", "Breach Protocol", "SEKI SENSHI", "関 戦士"]) expect(needsCatalog(t), t).toBe(false);
    for (const t of ["ruch", "move", "HITOMI · SKAN", "Press E", "Tab to switch", "ok"]) expect(needsCatalog(t), t).toBe(true);
    for (const [word, why] of SHOWN_WORDS) expect(why.length, word).toBeGreaterThan(20);
  });

  it("explains every exception", () => {
    for (const [path, why] of EXCEPTIONS) {
      expect(existsSync(join(ROOT, path)), path).toBe(true);
      expect(why.length, path).toBeGreaterThan(20);
    }
  });
});

describe("i18n scan (ADR-0056)", () => {
  // One scan of every package's sources for the four checks below: each scanned the whole tree
  // again (about 15 s on a slow CI shard, three quarters of the test limit, ADR-0083), and the
  // tree does not change between them.
  let found: Record<string, Finding[]> = {};
  beforeAll(() => {
    found = scanPackages(ROOT);
  }, 60_000);

  it("counts Polish text in code per package, never above its baseline", () => {
    const counts = Object.fromEntries(Object.entries(found).map(([pkg, f]) => [pkg, f.length]));
    mkdirSync(join(ROOT, "reports"), { recursive: true });
    writeFileSync(join(ROOT, "reports/i18n-scan.json"), JSON.stringify({ counts, found }, null, 2));
    if (process.env.I18N_BASELINE === "update" || !existsSync(BASELINE)) writeFileSync(BASELINE, `${JSON.stringify(counts, null, 2)}\n`);
    const baseline = JSON.parse(readFileSync(BASELINE, "utf8")) as Record<string, number>;
    for (const [pkg, n] of Object.entries(counts)) expect(n, `${pkg}: ${n} Polish lines, baseline ${baseline[pkg] ?? 0} (see reports/i18n-scan.json)`).toBeLessThanOrEqual(baseline[pkg] ?? 0);
  });

  it("finds no Polish in the menus and options translated in stage 1", () => {
    const ui = found.ui ?? [];
    expect(ui.filter((f) => STAGE_1_MENUS.some((m) => f.file.startsWith(m)))).toEqual([]);
  });

  it("finds no Polish in the panels translated in stage 2a", () => {
    const panels = [...(found.ui ?? []), ...(found.app ?? [])].filter((f) => STAGE_2A_PANELS.some((m) => f.file.startsWith(m)));
    const inventory = (found.ui ?? []).filter((f) => f.file.startsWith("packages/ui/src/inventory/") && f.file !== "packages/ui/src/inventory/item-text.ts");
    expect([...panels, ...inventory]).toEqual([]);
  });

  it("finds no Polish in the simulation, the narrative's code and the app after stage 4", () => {
    expect([...(found.sim ?? []), ...(found.narrative ?? []), ...(found.app ?? [])]).toEqual([]);
  });

  it("would turn red on Polish JSX text next to an expression in a stage 1 menu", () => {
    const file = "packages/ui/src/menus/pause-menu.tsx";
    const src = readFileSync(join(ROOT, file), "utf8");
    expect(scanSource(file, src)).toEqual([]);
    const planted = src.replace(/(<h2 className="screen__heading">.*<\/h2>)/, "$1\n      <p>Wróć do gry {tab}</p>");
    expect(planted).not.toBe(src);
    expect(scanSource(file, planted).map((f) => f.text)).toEqual(["Wróć do gry"]);
  });

  it("would turn red on the touch pad's stick hint written in, in any language (G-243)", () => {
    const file = "packages/ui/src/touch/touch-controls.tsx";
    const src = readFileSync(join(ROOT, file), "utf8");
    const hint = /(<div className="touch__stick-hint">).*?(<\/div>)/;
    expect(src).toMatch(hint);
    const line = src.slice(0, src.search(hint)).split("\n").length;
    for (const word of ["ruch", "move"]) expect(scanSource(file, src.replace(hint, `$1${word}$2`))).toContainEqual({ file, line, text: word });
  });
});
