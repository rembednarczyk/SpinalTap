// @vitest-environment jsdom
import { translator } from "@seki/ui";
import { afterEach, describe, expect, it, vi } from "vitest";
import { CrowdTrialPanel, type PanelState } from "../src/crowd-trial-panel";

/** The crowd trial's panel (T0): copying the result, also where the page may not write to the clipboard. */

const panelWith = (writeText: (line: string) => Promise<void>) => {
  Object.defineProperty(navigator, "clipboard", { value: { writeText }, configurable: true });
  let count = 0;
  const state = (): PanelState => ({
    variant: "tlum=panel",
    quality: "high",
    render: "1280x720",
    screen: "1280x720 @1",
    times: { mean: 20, percentile: () => 20, longest: 20, count },
    cpu: { mean: 0, percentile: () => 0 },
    cost: null,
    today: { drawCalls: 0, triangles: 0 },
    scene: { drawCalls: 1, triangles: 1 },
    castBytes: 0,
    allTextureBytes: 0,
    limitMiB: 300,
  });
  const panel = new CrowdTrialPanel(document.body, state, translator("pl"));
  const root = document.querySelector<HTMLElement>('[data-testid="crowd-trial"]')!;
  const button = root.querySelector("button")!;
  /** The page's timer: more frames measured, the panel written again. */
  const tick = () => {
    count += 30;
    panel.show();
  };
  return { text: root.querySelector("pre")!, button, tick, selected: () => window.getSelection()!.toString() };
};

describe("the crowd trial's panel", () => {
  afterEach(() => {
    document.body.replaceChildren();
    vi.useRealTimers();
  });

  it("keeps the line selected while the measurement goes on, when the clipboard refuses, until the next tap", async () => {
    const { text, button, tick, selected } = panelWith(() => Promise.reject(new Error("not allowed")));
    tick();
    button.click();
    await vi.waitFor(() => expect(button.textContent).toMatch(/^zaznaczone/));
    const line = selected();
    expect(line).toMatch(/^wariant: tlum=panel \| .*klatek 30/);
    for (let i = 0; i < 5; i++) tick();
    expect([selected(), text.textContent, text.style.pointerEvents]).toEqual([line, line, "auto"]);

    button.click();
    expect([selected(), button.textContent, text.style.pointerEvents]).toEqual(["", "kopiuj wynik", "none"]);
    expect(text.textContent).toContain("klatek 180");
    tick();
    expect(text.textContent).toContain("klatek 210");
  });

  it("copies one line and goes on measuring; a refusal right after keeps its own words", async () => {
    vi.useFakeTimers();
    const copied: string[] = [];
    const { text, button, tick } = panelWith((line) => (copied.length > 0 ? Promise.reject(new Error("not allowed")) : (copied.push(line), Promise.resolve())));
    tick();
    button.click();
    await vi.advanceTimersByTimeAsync(0);
    expect([copied.length, copied[0]?.includes("\n"), button.textContent]).toEqual([1, false, "skopiowano"]);
    tick();
    expect(text.textContent).toContain("klatek 60");
    button.click();
    await vi.advanceTimersByTimeAsync(2500);
    expect(button.textContent).toMatch(/^zaznaczone/);
  });
});
