import { describe, expect, it } from "vitest";
import { type Contract, type DomainState, type Locale, createDomainState } from "@seki/core";
import { STORY_SOURCES } from "@seki/narrative";
import { MemorySaveStore, SavePersistence } from "@seki/persistence";
import { createUiStore, patchUi } from "@seki/ui";
import { GameSession } from "../src/game-session";
import { createKnotLines } from "../src/phone";
import { FakeRender } from "./story-helpers";

/*
 * An amount in a line is written the way the screen beside it writes it (G-2023): the contract card says
 * "1,240 zł", so Hana and Genzō say 1,240 too, with a no-break space between thousands in Polish.
 */

const paid = (giver: "hana" | "genzo", reward: number): DomainState => {
  const d = createDomainState();
  const job = giver === "hana" ? ({ kind: "retrieve", siteId: "hebi_stash" } as const) : ({ kind: "hack", siteId: "quay_terminal" } as const);
  const active: Contract = { id: "c9", ...job, targets: 5, reward, status: "cleared" };
  return { ...d, flags: ["met_hana", "met_genzo"], contracts: { ...d.contracts, active } };
};

const SAID: Readonly<Record<Locale, readonly [below: string, above: string]>> = {
  pl: ["999\u00a0zł", "1\u00a0240\u00a0zł"],
  en: ["999 zlotys", "1,240 zlotys"],
};
/** The line that says the pay, the amount up to its unit. */
const amountIn = (lines: readonly { readonly text: string }[]): string[] => lines.flatMap((l) => l.text.match(/\d[\d,\u00a0]*[ \u00a0](?:zł|zlotys)/) ?? []);

describe.each(["hana", "genzo"] as const)("the pay %s counts out", (giver) => {
  it("is grouped as the player's language groups it, on a call or a ride", () => {
    for (const locale of ["pl", "en"] as const) {
      const lines = createKnotLines(STORY_SOURCES, () => locale);
      expect([999, 1240].flatMap((n) => amountIn(lines(giver, paid(giver, n)) ?? []))).toEqual(SAID[locale]);
    }
  });

  it("is grouped the same in a talk, and follows a change of language", () => {
    const ui = createUiStore();
    const session = new GameSession({ render: new FakeRender(), audio: { play() {}, stopAll() {} }, persistence: new SavePersistence(new MemorySaveStore()), ui, story: STORY_SOURCES, seed: () => 77, now: () => new Date(2026, 10, 23) });
    for (const locale of ["en", "pl"] as const) {
      patchUi(ui, { settings: { ...ui.getState().settings, locale } });
      session.narrative.setLanguage(locale);
      expect([999, 1240].flatMap((n) => amountIn(session.narrative.start(giver, paid(giver, n)).lines))).toEqual(SAID[locale]);
      session.narrative.interrupt();
    }
  });
});
