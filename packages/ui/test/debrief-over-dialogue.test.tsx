// @vitest-environment jsdom
import { act, cleanup, fireEvent, render, screen, within } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { type ContractDebriefVm, type DialogueVm, GameUi, type UiIntents, createUiStore, patchUi } from "../src";
import { PAD_AIM_EVENT } from "../src/dialogue/use-dialogue-wheel";

/**
 * G-1116: the job's card comes up the moment the giver pays, over the conversation, as the top
 * layer of a modal stack: the wheel under it takes no key, click, tap or pad until the card is
 * closed, and the card waits for the player there instead of closing itself.
 */

afterEach(() => {
  cleanup();
  vi.useRealTimers();
});

const talk: DialogueVm = {
  lines: [{ speaker: "Kaito", text: "Czysta robota." }],
  choices: [
    { index: 0, text: "Biorę następną.", tone: "main" },
    { index: 1, text: "Nie dziś.", tone: "leave" },
  ],
  ended: false,
};

const card: ContractDebriefVm = { contractId: "c2", title: "Eliminacja", fixer: "Kaito", badges: [], rank: "B", reward: 600, bonus: 0, styleBonus: 0, seconds: 95 };

/** The UI over a store whose `dismissDebrief` closes the card, as the app's does. */
const mount = (dialogue: DialogueVm | null = talk) => {
  const store = createUiStore({ screen: "playing", dialogue, debrief: card });
  const choose = vi.fn();
  const closeDialogue = vi.fn();
  const dismissDebrief = vi.fn(() => patchUi(store, { debrief: null }));
  const spies: Record<string | symbol, unknown> = { choose, closeDialogue, dismissDebrief };
  const intents = new Proxy({} as UiIntents, { get: (_t, k) => (spies[k] ??= vi.fn()) });
  render(<GameUi store={store} intents={intents} />);
  const options = () => within(screen.getByRole("group", { name: "Reply" })).getAllByRole("button");
  return { store, choose, closeDialogue, dismissDebrief, options };
};

describe("the job's card over the conversation (G-1116)", () => {
  it("shows the card the moment it is paid, over the wheel, which takes no key, click or pad till it closes", () => {
    const { choose, closeDialogue, dismissDebrief, options } = mount();
    expect(screen.getByTestId("dialogue")).toBeTruthy();
    expect(screen.getByTestId("debrief").textContent).toContain("Eliminacja");
    expect(screen.getByTestId("debrief-modal")).toBeTruthy();
    fireEvent.keyDown(window, { key: "1", code: "Digit1" });
    fireEvent.keyDown(window, { key: "2", code: "Digit2" });
    fireEvent.keyDown(window, { key: "ArrowDown", code: "ArrowDown" });
    fireEvent.keyDown(window, { key: "e", code: "KeyE" });
    fireEvent.click(options()[0]!);
    act(() => void window.dispatchEvent(new CustomEvent(PAD_AIM_EVENT, { detail: 20 })));
    expect(choose).not.toHaveBeenCalled();
    expect(closeDialogue).not.toHaveBeenCalled();
    expect(dismissDebrief).not.toHaveBeenCalled();
    // Enter (a pad's confirm) closes the card and only the card: the same press picks nothing.
    fireEvent.keyDown(window, { key: "Enter", code: "Enter" });
    expect(dismissDebrief).toHaveBeenCalledTimes(1);
    expect(screen.queryByTestId("debrief")).toBeNull();
    expect(choose).not.toHaveBeenCalled();
    // The wheel has the keys back, its highlight where it was.
    fireEvent.keyDown(window, { key: "Enter", code: "Enter" });
    expect(choose).toHaveBeenCalledWith(0);
  });

  it.each([
    ["Space", { key: " ", code: "Space" }],
    ["Escape (a pad's back)", { key: "Escape", code: "Escape" }],
    ["NumpadEnter", { key: "Enter", code: "NumpadEnter" }],
  ])("closes on %s without the press reaching the wheel or the pause", (_name, press) => {
    const { choose, closeDialogue, dismissDebrief } = mount();
    const below = vi.fn();
    window.addEventListener("keydown", below);
    fireEvent.keyDown(window, press);
    window.removeEventListener("keydown", below);
    expect(dismissDebrief).toHaveBeenCalledTimes(1);
    expect(below).not.toHaveBeenCalled();
    expect(choose).not.toHaveBeenCalled();
    expect(closeDialogue).not.toHaveBeenCalled();
  });

  it("closes on its button (a click or a tap), and the tap picks no choice", () => {
    const { choose, dismissDebrief, options } = mount();
    fireEvent.click(screen.getByRole("button", { name: /Continue/ }));
    expect(dismissDebrief).toHaveBeenCalledTimes(1);
    expect(choose).not.toHaveBeenCalled();
    fireEvent.click(options()[0]!);
    expect(choose).toHaveBeenCalledWith(0);
  });

  it("keeps a talk that has ended open till the card is closed", () => {
    const { closeDialogue } = mount({ lines: [{ speaker: "Kaito", text: "Przelew poszedł." }], choices: [], ended: true });
    fireEvent.keyDown(window, { key: "e", code: "KeyE" });
    fireEvent.click(within(screen.getByRole("group", { name: "Reply" })).getByRole("button"));
    expect(closeDialogue).not.toHaveBeenCalled();
    fireEvent.keyDown(window, { key: "Enter", code: "Enter" });
    fireEvent.keyDown(window, { key: "e", code: "KeyE" });
    expect(closeDialogue).toHaveBeenCalledTimes(1);
  });

  it("does not close itself in a conversation; out of it, after 15 s as before", () => {
    vi.useFakeTimers();
    const { store, dismissDebrief } = mount();
    act(() => vi.advanceTimersByTime(60_000));
    expect(dismissDebrief).not.toHaveBeenCalled();
    expect(screen.getByTestId("debrief")).toBeTruthy();
    act(() => patchUi(store, { dialogue: null }));
    expect(screen.queryByTestId("debrief-modal")).toBeNull();
    act(() => vi.advanceTimersByTime(16_000));
    expect(dismissDebrief).toHaveBeenCalledTimes(1);
  });

  it("out of a conversation leaves the keys to the game: only Enter closes it", () => {
    const { dismissDebrief } = mount(null);
    expect(screen.queryByTestId("debrief-modal")).toBeNull();
    const below = vi.fn();
    window.addEventListener("keydown", below);
    fireEvent.keyDown(window, { key: " ", code: "Space" });
    fireEvent.keyDown(window, { key: "Escape", code: "Escape" });
    window.removeEventListener("keydown", below);
    expect(below).toHaveBeenCalledTimes(2);
    expect(dismissDebrief).not.toHaveBeenCalled();
    fireEvent.keyDown(window, { key: "Enter", code: "Enter" });
    expect(dismissDebrief).toHaveBeenCalledTimes(1);
  });
});

describe("the card's text longer than the card (G-2182)", () => {
  /** jsdom has no layout: the text's height and what of it is in view. */
  const long = (body: HTMLElement) => {
    Object.defineProperties(body, { scrollHeight: { value: 300 }, clientHeight: { value: 100 } });
    return body;
  };

  it("takes the focus and is read by the arrows, a pad's too", () => {
    const { store } = mount();
    act(() => patchUi(store, { controlBlocked: true }));
    const body = long(screen.getByTestId("debrief").querySelector<HTMLElement>(".debrief__body")!);
    fireEvent.keyDown(window, { key: "ArrowDown", code: "ArrowDown" });
    expect(document.activeElement).toBe(body);
    expect(body.scrollTop).toBeGreaterThan(0);
    const { scrollTop } = body;
    fireEvent.keyDown(body, { key: "ArrowDown", code: "ArrowDown" });
    expect(body.scrollTop).toBeGreaterThan(scrollTop);
  });
});
