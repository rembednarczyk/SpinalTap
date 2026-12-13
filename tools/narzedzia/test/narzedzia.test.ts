import { mkdtempSync, rmSync, writeFileSync, mkdirSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterAll, describe, expect, it } from "vitest";
import { callOf, cheatSheet, formatErrors, helpOf, notRunnable, skipReason, sourceOf, toolsOf } from "../src/lista.ts";

// ADR-0122 P11: the list of the tools, the help's format, the guard that never runs a tool without
// `--help`, and the cheat sheet. The real tools' helps: tools/code-health/test/narzedzia.test.ts.
const GOOD = "Robi coś.\nUżycie: pnpm x [--y]\nWejście: plik.\nWyjście: linia.\nKody: 0 gotowe.";

const dir = mkdtempSync(join(tmpdir(), "narzedzia-"));
mkdirSync(join(dir, "tools"));
writeFileSync(join(dir, "tools/z-pomoca.sh"), `case " $* " in *" --help "*) printf '${GOOD.replace(/\n/g, "\\n")}\\n'; exit 0 ;; esac\nexit 9\n`);
writeFileSync(join(dir, "tools/bez-pomocy.sh"), "touch zrobione\n");
mkdirSync(join(dir, "tools/x/src"), { recursive: true });
writeFileSync(join(dir, "tools/x/src/cli.ts"), 'import { HELP } from "./args.ts";\n');
writeFileSync(join(dir, "tools/x/src/args.ts"), 'export const HELP = ""; // --help\n');
afterAll(() => rmSync(dir, { recursive: true, force: true }));

describe("pnpm narzedzia (ADR-0122 P11)", () => {
  it("keeps every script but the game's, the bake and the map's import", () => {
    const scripts = { dev: "vite", "map:bake": "x", "osm:fetch": "x", gates: "node tools/gates/src/gates.ts", adr: "node tools/adr/src/adr.ts" };
    expect(toolsOf(scripts).map((t) => t.name)).toEqual(["gates", "adr", "brief"]);
    expect(callOf("gates")).toBe("pnpm gates");
    expect(callOf("brief")).toBe("python3 -I tools/brief/brief.py");
    expect(skipReason("gugik:nmpt")).toMatch(/import danych mapy/);
    expect(skipReason("gates")).toBeUndefined();
  });

  it("checks the help's format", () => {
    expect(formatErrors(GOOD)).toEqual([]);
    expect(formatErrors(GOOD.replace("Kody: 0 gotowe.", "Wynik 0."))).toEqual(["brak linii „Kody:”"]);
    expect(formatErrors(GOOD.replace("Użycie:", "Składnia:"))).toEqual([]);
    expect(formatErrors(GOOD.replace("Użycie:", "Sposób:"))).toEqual(["brak linii „Użycie:” ani „Składnia:”"]);
    expect(formatErrors(GOOD.replace(/\n/g, "\n\n").replace("Kody:", "  a\n  b\n  c\n  d\n  e\n  f\n  g\n  h\n  i\n  j\nKody:"))).toEqual([]);
    expect(formatErrors(`usage: x\n${GOOD}`)).toEqual(["pierwsza linia ma mówić, co narzędzie robi"]);
    expect(formatErrors("Robi.\nUżycie: x")[0]).toBe("2 linii, ma być 5–15");
    expect(formatErrors(`${GOOD}\n${"  dalej\n".repeat(11)}`)[0]).toBe("16 linii, ma być 5–15");
  });

  it("finds the tool's file in its command and never runs one that does not name --help", async () => {
    expect(sourceOf("NODE_USE_ENV_PROXY=1 node tools/gugik/src/fetch.ts --x")).toBe("tools/gugik/src/fetch.ts");
    expect(sourceOf("python3 -I tools/rejestry/rej.py index")).toBe("tools/rejestry/rej.py");
    expect(sourceOf("vitest run")).toBeUndefined();
    expect(notRunnable(dir, "bash tools/z-pomoca.sh")).toBeUndefined();
    expect(notRunnable(dir, "bash tools/bez-pomocy.sh")).toMatch(/nie obsługuje --help/);
    expect(notRunnable(dir, "node tools/x/src/cli.ts")).toBeUndefined();
    const skipped = await helpOf(dir, { name: "b", command: "bash tools/bez-pomocy.sh" });
    expect(skipped.code).toBeNull();
    expect(skipped.text).toMatch(/nie uruchamiam/);
    const ran = await helpOf(dir, { name: "a", command: "bash tools/z-pomoca.sh" });
    expect(ran).toEqual({ name: "a", code: 0, text: GOOD });
  });

  it("writes the cheat sheet: the skipped scripts, one line a tool, then each help", () => {
    const text = cheatSheet([{ name: "a", code: 0, text: GOOD }], { dev: "vite", a: "bash tools/z-pomoca.sh" });
    expect(text).toContain("Bez pomocy (skrypty gry, bake i import mapy): `dev`.");
    expect(text).toContain("## Lista\n\n- `pnpm a`: Robi coś.\n\n## pnpm a\n\n```text\nRobi coś.\nUżycie:");
    expect(text.endsWith("Kody: 0 gotowe.\n```\n")).toBe(true);
  });
});
