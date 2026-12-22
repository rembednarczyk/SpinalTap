import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { fieldWrites, writesUnder } from "../src/writes";

/**
 * Who may write the focus and the conversation of a session in the simulation (refactor H9, ADR-0031): the four
 * functions of `packages/sim/src/world/focus.ts`, called by everybody else, and the first state. A new place that
 * writes a field itself is red: call `setFocus`, `clearFocus`, `openTalk` or `closeTalk`.
 */

const ROOT = join(__dirname, "..", "..", "..");
const FIELDS = new Set(["focusId", "focusPrompt", "dialogueActive", "talkingTo"]);
const FOCUS = "packages/sim/src/world/focus.ts#";

/** The writes outside `focus.ts`, each one named; the list only gets shorter. */
const ALLOWED = [
  // ADR-0136 stage 3 takes the end of the talk out of `threaten` (`endTalk`); this line goes with it.
  { where: "packages/sim/src/systems/combat-system.ts#threaten", field: "dialogueActive" },
  // The first state of a session.
  ...["dialogueActive", "focusId", "focusPrompt"].map((field) => ({ where: "packages/sim/src/world/context.ts#freshSession", field })),
];

const writes = (body: string) => fieldWrites("a.ts", `const f = (s, v) => { ${body} };`, FIELDS).map((w) => `${w.where} ${w.field}`);

describe("writers of the focus and the conversation (H9)", () => {
  it("sees every way of writing a field", () => {
    for (const body of [
      "s.focusId = v;",
      "s.a.focusId ??= v;",
      's["focusId"] = v;',
      "s!.focusId = v;",
      "s.focusId++;",
      "delete s.focusId;",
      "({ a: s.focusId } = v);",
      "[s.focusId = 1] = v;",
      "Object.assign(s, { focusId: v });",
      "const focusId = v; Object.assign(s, { focusId });",
      "s = { ...s, 'focusId': v };",
    ]) {
      expect(writes(body), body).toEqual([expect.stringMatching(/^a\.ts#(f|focusId) focusId$/)]);
    }
  });

  it("lets a reading be", () => {
    expect(writes("const { focusId } = s; if (s.focusId === v && !s.dialogueActive) g(s.focusPrompt, focusId); v.id = s.talkingTo;")).toEqual([]);
  });

  it("in the simulation only focus.ts writes them", () => {
    const found = writesUnder(ROOT, "packages/sim/src", FIELDS);
    expect(found.filter((w) => w.where.startsWith(FOCUS)).map((w) => w.field)).toEqual(["focusId", "focusPrompt", "dialogueActive", "talkingTo", "dialogueActive", "talkingTo"]);
    expect(found.filter((w) => !w.where.startsWith(FOCUS))).toEqual(ALLOWED);
  });
});
