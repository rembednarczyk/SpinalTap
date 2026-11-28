// @vitest-environment jsdom
import { act, cleanup, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { type DialogueVm, GameUi, PAD_AIM_EVENT, type UiIntents, createUiStore } from "../src";

/** The dialogue wheel from a pad's stick (ADR-0039, ADR-0107 stage 2): the stick's angle points at a slot, A picks it. */

afterEach(cleanup);

const dialogue: DialogueVm = {
  speaker: "Kaito",
  lines: [{ speaker: "Kaito", text: "Well?" }],
  choices: [{ index: 0, text: "Who are you?", tone: "main" }, { index: 1, text: "Tell me about the job.", tone: "optional" }, { index: 2, text: "Not now.", tone: "leave" }],
} as unknown as DialogueVm;

const aim = (angle: number | null) => act(() => void window.dispatchEvent(new CustomEvent(PAD_AIM_EVENT, { detail: angle })));
const hot = () => document.querySelector(".wheel__opt--hot")?.textContent ?? "";

describe("the dialogue wheel from the pad's stick (ADR-0107 stage 2)", () => {
  it("points at the slot the stick points to, keeps it when the stick rests, and ignores a push away from the wheel", () => {
    const choose = vi.fn();
    const intents = new Proxy({ choose }, { get: (t, k) => (k in t ? t[k as keyof typeof t] : vi.fn()) }) as unknown as UiIntents;
    render(<GameUi store={createUiStore({ screen: "playing", dialogue })} intents={intents} />);
    expect(screen.getByTestId("dialogue")).toBeTruthy();
    expect(hot()).toContain("Who are you?");
    // Down and to the right: the bottom of the arc, the way out.
    aim(60);
    expect(hot()).toContain("Not now.");
    aim(0);
    expect(hot()).toContain("Tell me about the job.");
    aim(null);
    expect(hot()).toContain("Tell me about the job.");
    // To the left, away from the arc: the highlight stays.
    aim(180);
    expect(hot()).toContain("Tell me about the job.");
    act(() => void window.dispatchEvent(new KeyboardEvent("keydown", { key: "Enter", code: "Enter" })));
    expect(choose).toHaveBeenCalledWith(1);
  });
});
