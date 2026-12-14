// @vitest-environment jsdom
import { act, cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { DEFAULT_SETTINGS, GameUi, type UiIntents, type UiState, createUiStore, patchUi } from "../src";
import { HIT_MS, OPEN_MS, glitch, glitchKeyframes } from "../src/glitch/ui-glitch";

/** Every intent is a spy, including ones added later. */
const intents = (): UiIntents => new Proxy({}, { get: (t: Record<string | symbol, unknown>, k) => (t[k] ??= vi.fn()) }) as unknown as UiIntents;

const mount = (state: Partial<UiState> = {}) => {
  const store = createUiStore(state);
  render(<GameUi store={store} intents={intents()} />);
  return store;
};

/** jsdom has no Web Animations: a spy stands in for `Element.animate`. */
let animate: ReturnType<typeof vi.fn>;
const calls = () => animate.mock.contexts.map((el, i) => ({ el: el as HTMLElement, ms: (animate.mock.calls[i]?.[1] as KeyframeAnimationOptions).duration }));
const reducedMotion = (on: boolean) => {
  window.matchMedia = vi.fn().mockReturnValue({ matches: on }) as unknown as typeof window.matchMedia;
};

beforeEach(() => {
  animate = vi.fn();
  (HTMLElement.prototype as unknown as { animate: unknown }).animate = animate;
  reducedMotion(false);
});

afterEach(() => {
  cleanup();
  delete (HTMLElement.prototype as unknown as { animate?: unknown }).animate;
});

/** Microtasks run: the MutationObserver's records arrive after the render. */
const flush = () => act(async () => await Promise.resolve());

describe("interface glitches (decision 5.12, PodRcr's malfunction in small)", () => {
  it("gives a clicked button a short burst added to its own values", () => {
    mount({ screen: "title" });
    const button = screen.getAllByRole("button")[0]!;
    fireEvent.click(button);
    const hit = calls().find((c) => c.el === button);
    expect(hit?.ms).toBe(HIT_MS);
    expect(animate.mock.calls[0]?.[1]).toMatchObject({ composite: "add" });
  });

  it("gives a window coming up a longer one", async () => {
    const store = mount({ screen: "playing" });
    await flush();
    animate.mockClear();
    act(() => patchUi(store, { screen: "paused" }));
    await flush();
    const open = calls().find((c) => c.el.matches(".screen--pause"));
    expect(open?.ms).toBe(OPEN_MS);
  });

  it("stays still when switched off, and under Reduce flashes", async () => {
    for (const patch of [{ uiGlitch: false }, { reduceFlashes: true }]) {
      const store = mount({ screen: "title", settings: { ...DEFAULT_SETTINGS, ...patch } });
      fireEvent.click(screen.getAllByRole("button")[0]!);
      act(() => patchUi(store, { screen: "paused" }));
      await flush();
      expect(animate).not.toHaveBeenCalled();
      cleanup();
    }
  });

  it("does not glitch a disabled control", () => {
    mount({ screen: "title" });
    const button = screen.getAllByRole("button")[0]! as HTMLButtonElement;
    button.disabled = true;
    fireEvent.click(button);
    expect(calls().some((c) => c.el === button)).toBe(false);
  });

  it("keeps only the colour split under the system's reduced motion", () => {
    reducedMotion(true);
    mount({ screen: "title" });
    fireEvent.click(screen.getAllByRole("button")[0]!);
    const frames = animate.mock.calls[0]?.[0] as Keyframe[];
    expect(frames.some((f) => "translate" in f)).toBe(false);
    expect(frames[0]?.filter).toContain("drop-shadow");
  });

  it("lets a new burst on an element replace the running one instead of adding to it", () => {
    // Bursts add to the element's values (`composite: "add"`): eight skips within one frame stacked sixteen
    // drop-shadows on the conversation's layer, and under SwiftShader the next two frames took 133 s each.
    const running = Array.from({ length: 8 }, () => ({ cancel: vi.fn() }));
    running.forEach((a) => animate.mockReturnValueOnce(a));
    const el = document.createElement("div");
    const other = document.createElement("div");
    for (let i = 0; i < 7; i++) glitch(el, HIT_MS, true);
    glitch(other, HIT_MS, true);
    expect(running.slice(0, 6).every((a) => a.cancel.mock.calls.length === 1)).toBe(true);
    expect(running[6]!.cancel).not.toHaveBeenCalled();
    expect(running[7]!.cancel).not.toHaveBeenCalled();
  });

  it("moves at most 4 px and ends where it started", () => {
    const frames = glitchKeyframes(true);
    const px = frames.flatMap((f) => String(f.translate).match(/-?\d+/g)?.map(Number) ?? []);
    expect(Math.max(...px.map(Math.abs))).toBeLessThanOrEqual(4);
    expect(frames.at(-1)).toMatchObject({ translate: "0px 0px", filter: "none" });
  });
});
