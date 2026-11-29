// @vitest-environment jsdom
import { cleanup, render } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { GameUi, type UiIntents, createUiStore, pushToast } from "../src";

/**
 * A side quest just taken has its own toast (ADR-0108, stage 1): an open diamond and its own
 * border, apart from the main thread's steps, and it holds its place in a burst as they do.
 */

const intents = (): UiIntents => new Proxy({}, { get: () => vi.fn() }) as UiIntents;

afterEach(cleanup);

describe("the side quest toast", () => {
  it("is drawn as its own variant, apart from a quest step", () => {
    const store = createUiStore({ screen: "playing" });
    pushToast(store, { kind: "quest", title: "Quest updated", text: "Talk to Kaito" });
    pushToast(store, { kind: "side-quest", title: "New side job: A favour for a neighbour", text: "Ask her what she needs" });
    const { container } = render(<GameUi store={store} intents={intents()} />);
    const side = container.querySelector(".toast--side-quest");
    expect(side?.querySelector(".toast__icon")?.textContent).toBe("◇");
    expect(side?.querySelector(".toast__title")?.textContent).toBe("New side job: A favour for a neighbour");
    expect(side?.querySelector(".toast__text")?.textContent).toBe("Ask her what she needs");
    expect(container.querySelector(".toast--quest .toast__icon")?.textContent).toBe("◆");
  });

  it("outlives ordinary toasts in a burst, as a quest step does", () => {
    const store = createUiStore({ screen: "playing" });
    pushToast(store, { kind: "side-quest", title: "New side job: A favour for a neighbour", text: "Ask her what she needs" });
    for (const n of [1, 2, 3, 4, 5]) pushToast(store, { kind: "reputation", title: `Civilians +${n}`, text: "Reputation" });
    expect(store.getState().toasts.map((t) => t.kind)).toEqual(["side-quest", "reputation", "reputation", "reputation"]);
  });
});
