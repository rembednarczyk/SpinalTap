import { describe, expect, it } from "vitest";
import { type DialogueInterruptReason, type DomainEvents, EventBus, type Locale, type RenderPort } from "@seki/core";
import { createUiStore, patchUi } from "@seki/ui";
import { bindEventPresenter } from "../src/event-presenter";

/** What cut a conversation short has its own line (ADR-0016, ADR-0136 contracts): being shot at, shots close by, a car. */
const LINES: Record<Locale, Record<DialogueInterruptReason, string>> = {
  en: { damage: "Someone is shooting at you!", gunfire: "Shots right next to you. No time for talk.", struck: "A car hit you!" },
  pl: { damage: "Ktoś do ciebie strzela!", gunfire: "Strzały tuż obok. Nie czas na gadanie.", struck: "Auto cię potrąciło!" },
};

const cut = (locale: Locale, reason: DialogueInterruptReason) => {
  const bus = new EventBus<DomainEvents>();
  const ui = createUiStore();
  const told: string[] = [];
  patchUi(ui, { settings: { ...ui.getState().settings, locale } });
  bindEventPresenter(bus, {} as RenderPort, { play() {}, stopAll() {} }, ui, {
    playerId: () => 1,
    onDialogue() {},
    onLoot() {},
    onPlayerDied() {},
    onDialogueInterrupted: (r) => told.push(r),
  });
  bus.emit("DialogueInterrupted", { reason, sourceId: 7 });
  return { told, texts: ui.getState().toasts.map((t) => t.text) };
};

describe("a conversation cut short", () => {
  for (const locale of ["en", "pl"] as const) {
    it(`says why, in ${locale}`, () => {
      for (const reason of ["damage", "gunfire", "struck"] as const) {
        expect(cut(locale, reason), reason).toEqual({ told: [reason], texts: [LINES[locale][reason]] });
      }
    });
  }
});
