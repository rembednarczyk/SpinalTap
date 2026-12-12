import { readFileSync } from "node:fs";
import { join } from "node:path";
import { beforeAll, describe, expect, it } from "vitest";
import { CHEAT_SHEET, cheatSheet, formatErrors, helpsOf, toolsOf, type Help } from "../../narzedzia/src/lista.ts";

/**
 * ADR-0122 P11: every tool of the root `package.json` (all but the game's scripts and the map's bake
 * and import, `tools/narzedzia/src/lista.ts`) answers `--help` with exit 0 and a help of the one
 * format, and `docs/agenci-kroki/narzedzia.md` is what `pnpm narzedzia --zapisz` writes from them.
 */

const ROOT = join(__dirname, "..", "..", "..");
const scripts = (JSON.parse(readFileSync(join(ROOT, "package.json"), "utf8")) as { scripts: Record<string, string> }).scripts;

describe("the tools' --help (ADR-0122 P11)", () => {
  let helps: Help[] = [];
  beforeAll(async () => {
    helps = await helpsOf(ROOT, toolsOf(scripts));
  }, 120_000);

  it("every tool answers --help with exit 0 and the format", () => {
    expect(helps.length).toBeGreaterThan(30);
    const bad = helps
      .map((h) => ({ name: h.name, why: h.code !== 0 ? `kod ${h.code}: ${h.text.split("\n").slice(0, 3).join(" | ")}` : formatErrors(h.text).join("; ") }))
      .filter((b) => b.why !== "");
    expect(bad, "dopisz pomoc (format: docs/agenci-kroki/narzedzia.md) albo powód w tools/narzedzia/src/lista.ts").toEqual([]);
  });

  it("keeps the cheat sheet current", () => {
    const current = readFileSync(join(ROOT, CHEAT_SHEET), "utf8");
    expect(current === cheatSheet(helps, scripts), `${CHEAT_SHEET} nieaktualny: pnpm narzedzia --zapisz`).toBe(true);
  });
});
