// @vitest-environment jsdom
import type { FrameRecord } from "@seki/engine";
import { translator } from "@seki/ui";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { type LongFrame, LONG_KEPT } from "../src/city-cost-meter";
import { type CostWindow, LONG_SHOWN, manualText } from "../src/city-cost-report";
import { MeasurePanel } from "../src/measure-panel";
import { CITY_WORK } from "./fixtures/frame-work";

/** The measurement's panel on a phone on its side: Chrome's address bar leaves 271 px of the 327 that `100vh` is. */

const t = translator("pl");
const screenOf = (height: number) => {
  vi.stubGlobal("innerHeight", height);
  window.dispatchEvent(new Event("resize"));
};
const panelOf = (scrolls?: boolean) => {
  const panel = new MeasurePanel(document.body, "city-cost", () => ({ text: "baza 30.0", line: "cały wiersz" }), t, scrolls);
  panel.show();
  const root = document.querySelector<HTMLElement>('[data-testid="city-cost"]')!;
  return { root, text: root.querySelector("pre")!, button: root.querySelector("button")! };
};

beforeEach(() => screenOf(271));
afterEach(() => {
  document.body.replaceChildren();
  vi.unstubAllGlobals();
});

describe("the measurement's panel", () => {
  it("is no higher than what the phone shows, with the address bar and without it", () => {
    const { root, text, button } = panelOf();
    expect(root.style.maxHeight).toBe("255px");
    screenOf(327);
    expect(root.style.maxHeight).toBe("311px");
    // The text gives way, not the button: the layout itself is measured in `e2e/city-cost.spec.ts`.
    expect([root.style.display, root.style.flexDirection, text.style.minHeight, text.style.overflow, button.style.flex]).toEqual(["flex", "column", "0px", "auto", "0 0 auto"]);
    expect(`${root.style.cssText}${text.style.cssText}`).not.toContain("vh");
  });

  it("lets a finger scroll a run's result, and touches through to the game in the panel", () => {
    expect(panelOf(true).text.style.pointerEvents).toBe("auto");
    document.body.replaceChildren();
    expect(panelOf().text.style.pointerEvents).toBe("none");
  });

  it("without a clipboard selects the whole line, and goes back to a text that scrolls", async () => {
    vi.stubGlobal("navigator", { clipboard: undefined });
    const { text, button } = panelOf(true);
    button.click();
    await vi.waitFor(() => expect(button.textContent).toMatch(/^zaznaczone/));
    expect([window.getSelection()!.toString(), text.style.pointerEvents]).toEqual(["cały wiersz", "auto"]);
    button.click();
    expect([window.getSelection()!.toString(), text.textContent, text.style.pointerEvents]).toEqual(["", "baza 30.0", "auto"]);
  });
});

describe("the text of `?koszt=panel`", () => {
  const frame: Omit<FrameRecord, "at"> = { ms: 468, cpu: 21, turn: 21, step: 2, draw: 5, work: CITY_WORK, idle: 0, refused: 0, gap: 468, programs: 2, names: ["facade"], buffers: 12, bufferBytes: 3.5 * 1024 * 1024, textures: 1 };
  const long: LongFrame[] = Array.from({ length: LONG_KEPT }, (_, i) => ({ tag: "baza", second: 40 + i, frame }));
  const window: CostWindow = { variant: "base", mean: 16.8, cpu: 9, step: 2, draw: 5, work: CITY_WORK, pace: null, p95: 40, count: 500, gpu: null, period: 16.67, limit: 16.67, floor: 16.67, beats: null, refused: 0, idle: 0, calls: 479, triangles: 5_343_000, image: "1833x616" };

  it("has the newest hitches first, only as many as leave the game to be seen", () => {
    const rows = manualText(window, { count: 11, long }, t).split("\n");
    expect(rows.slice(0, 5)).toEqual([
      "baza 16.8, przy granicy 16.7, p95 40.0, procesor 9.0 (krok 2.0, rysowanie 5.0), wywołania 479, trójkąty 5343k, klatek 500",
      "rysowanie 12.0: cień 3.50, bufor 2.10, obraz 5.00, efekty 1.40",
      "reszta 9.9: pozy 2.10, sprężyny 2.50, drony 0.80, auta 0.90, kafle 0.90, HUD 0.60, pytanie do karty 0.30, inne 1.80",
      "klatki ponad 100 ms: 11",
      "47 s: 468 ms, procesor 21, programy 2, bufory 3.5 MiB, tekstury 1",
    ]);
    expect([LONG_SHOWN, rows.length, rows.at(-1)!.slice(0, 4)]).toEqual([3, 7, "45 s"]);
  });
});
