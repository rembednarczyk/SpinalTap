import { type AudioPort, type DomainEvents, EventBus, type Locale, type LootLine, type RenderPort } from "@seki/core";
import { createUiStore, patchUi, textTranslator, translator } from "@seki/ui";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { lootSummary } from "../src/loot-view";
import { type PresenterHooks, presenterContext } from "../src/presenters/context";
import { presentTrade } from "../src/presenters/trade";

/** Prices and money in the toasts the app writes, in the format of the language in the settings (G-1962). */

beforeEach(() => void vi.useFakeTimers());
afterEach(() => void vi.useRealTimers());

const toasts = (locale: Locale, emit: (bus: EventBus<DomainEvents>) => void): unknown[] => {
  const bus = new EventBus<DomainEvents>();
  const ui = createUiStore({ screen: "playing" });
  patchUi(ui, { settings: { ...ui.getState().settings, locale } });
  const audio: AudioPort = { play() {}, stopAll() {} };
  presentTrade(presenterContext(bus, {} as RenderPort, audio, ui, {} as PresenterHooks));
  emit(bus);
  return ui.getState().toasts.map((t) => (t.kind === "money" ? t.title : t.text));
};

describe("money in the app's toasts (G-1962)", () => {
  it("writes a transfer and a price with the thousands of the player's language", () => {
    const emit = (bus: EventBus<DomainEvents>) => {
      bus.emit("EddiesChanged", { balance: 2000, delta: 1240 });
      bus.emit("ItemBought", { itemId: "medkit", price: 1500 });
    };
    expect(toasts("en", emit)).toEqual(["+1,240\u00a0zł", "−1,500\u00a0zł"]);
    expect(toasts("pl", emit)).toEqual(["+1\u00a0240\u00a0zł", "−1\u00a0500\u00a0zł"]);
  });

  it("writes the money found in a bag the same way", () => {
    const lines: readonly LootLine[] = [{ kind: "eddies", qty: 1240 }];
    const summary = (locale: Locale) => lootSummary(locale, translator(locale), textTranslator(locale), lines);
    expect([summary("en"), summary("pl")]).toEqual(["1,240\u00a0zł", "1\u00a0240\u00a0zł"]);
  });
});
