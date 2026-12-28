// @vitest-environment jsdom
import { act, cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { GameUi, type UiIntents, type UiState, createUiStore } from "../src";
import { moveFocus, nearestInDirection } from "../src/menus/use-screen-nav";

/** The pad in the menus (ADR-0107): arrows move the focus over a screen's buttons, the pad's Enter clicks, the brackets turn tabs. */

afterEach(cleanup);

const mount = (state: Partial<UiState>) => {
  const fns: Record<string, ReturnType<typeof vi.fn>> = {};
  const intents = new Proxy({}, { get: (_, k: string) => (fns[k] ??= vi.fn()) }) as UiIntents;
  const store = createUiStore(state);
  render(<GameUi store={store} intents={intents} />);
  return { store, fns };
};

/** A key as the app sends the pad's (untrusted, like every event a script dispatches). */
const press = (code: string, key = code) => act(() => void window.dispatchEvent(new KeyboardEvent("keydown", { key, code, bubbles: true, cancelable: true })));

describe("the pad over the menus (ADR-0107)", () => {
  it("picks the nearest button ahead, down a column before one beside it", () => {
    const from = { x: 100, y: 100 };
    const below = { x: 100, y: 160 };
    const besideLower = { x: 150, y: 130 };
    const above = { x: 100, y: 40 };
    expect(nearestInDirection(from, [besideLower, below, above], "down")).toBe(1);
    expect(nearestInDirection(from, [besideLower, below, above], "up")).toBe(2);
    expect(nearestInDirection(from, [below, above], "right")).toBe(-1);
  });

  // The places of G-2047 in Chromium at 1280 × 720: the button at the list's left edge, the settings' controls in their column.
  it("stops at a button with a row of its own, whatever side it is on, both ways", () => {
    const textures = [{ x: 642, y: 36 }, { x: 724, y: 36 }];
    const reload = { x: 535, y: 156, row: [445, 835] } as const;
    const slider = { x: 688, y: 205 };
    const tab = { x: 577, y: -87 };
    const all = [tab, ...textures, reload, slider];
    for (const t of textures) expect(all[nearestInDirection(t, all, "down")]).toBe(reload);
    expect(all[nearestInDirection(slider, all, "up")]).toBe(reload);
    expect(all[nearestInDirection(reload, all, "up")]).toBe(textures[0]);
    expect(all[nearestInDirection(reload, all, "down")]).toBe(slider);
    // Beside the row, not on it: as far as its end, in the cone up to there and no further.
    const beside = (x: number) => nearestInDirection({ x, y: 100 }, [reload], "down");
    expect([beside(835 + 55), beside(835 + 57), beside(445 - 55), beside(445 - 57)]).toEqual([0, -1, 0, -1]);
    // Left and right go by the button itself.
    expect(nearestInDirection({ x: 600, y: 156 }, [reload], "right")).toBe(-1);
    expect(nearestInDirection({ x: 600, y: 156 }, [reload], "left")).toBe(0);
  });

  it("enters a list that scrolls at what it shows, and goes on past its edge inside it", () => {
    const region = document.createElement("div");
    // The list shows 100-160, so the keys b and c; a, d and e are scrolled away, over what stands around it.
    region.innerHTML = "<button>head</button><ul data-pad-list><button>a</button><button>b</button><button>c</button><button>d</button><button>e</button></ul><button>reset</button><button>back</button>";
    document.body.append(region);
    const place = (el: Element, top: number, bottom: number) => {
      el.getBoundingClientRect = () => ({ left: 280, right: 320, width: 40, top, bottom, height: bottom - top }) as DOMRect;
    };
    place(region.querySelector("ul")!, 100, 160);
    const Y: Readonly<Record<string, number>> = { head: 60, a: 85, b: 120, c: 150, d: 185, e: 215, reset: 200, back: 240 };
    const buttons = [...region.querySelectorAll("button")];
    for (const el of buttons) place(el, Y[el.textContent]! - 10, Y[el.textContent]! + 10);
    const go = (from: string, dir: "up" | "down") => {
      const el = buttons.find((b) => b.textContent === from)!;
      el.focus();
      moveFocus(region, el, dir);
      return document.activeElement?.textContent;
    };
    expect([go("head", "down"), go("reset", "up"), go("reset", "down"), go("back", "up")]).toEqual(["b", "c", "back", "reset"]);
    expect([go("b", "up"), go("c", "down")]).toEqual(["a", "d"]);
    region.remove();
  });

  it("walks the pause menu with the arrows and confirms with the pad's Enter", () => {
    const { fns } = mount({ screen: "paused" });
    press("ArrowDown");
    expect(document.activeElement?.textContent).toBe("Resume");
    press("ArrowDown");
    press("ArrowDown");
    expect(document.activeElement?.textContent).toBe("Save Game");
    press("ArrowUp");
    press("ArrowUp");
    press("Enter");
    expect(fns.resume).toHaveBeenCalledTimes(1);
  });

  it("steps a focused slider with the pad's left and right", () => {
    const { fns } = mount({ screen: "paused" });
    fireEvent.click(screen.getByRole("button", { name: "Settings" }));
    const slider = document.querySelector<HTMLInputElement>('.screen input[type="range"]');
    expect(slider).not.toBeNull();
    slider?.focus();
    const before = Number(slider?.value);
    press("ArrowLeft");
    // The setting goes to the app; the slider shows what the store gives back.
    // The first slider is the render resolution's: its intent hears the step; the slider shows what the store gives back.
    expect(fns.setRenderResolution).toHaveBeenCalledWith(before - 0.05);
    expect(document.activeElement).toBe(slider);
  });

  it("leaves a screen with keys of its own alone, and turns the character screen's tabs with the brackets", () => {
    mount({ screen: "playing", characterTab: "inventory" });
    press("BracketRight", "]");
    expect(screen.getByTestId("character-screen").className).toContain("cscreen--sheet");
    press("BracketLeft", "[");
    press("BracketLeft", "[");
    expect(screen.getByTestId("character-screen").className).toContain("cscreen--map");
  });
});
