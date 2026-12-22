import { createUiStore } from "@seki/ui";
import { describe, expect, it, vi } from "vitest";
import { bindBackdrop, startReference } from "../src/reference-mode";

/** The still of the NPR snapshot and the title's camera, out of `main.tsx` (god object hunt 22.12, H8). */

const backdrop = (reference: boolean) => {
  const ui = createUiStore();
  const setReferenceView = vi.fn();
  ui.setState({ screen: "title" });
  bindBackdrop(ui, { setReferenceView }, reference);
  return { ui, setReferenceView };
};

describe("bindBackdrop", () => {
  it("holds the camera on the title and lets it go in play", () => {
    const { ui, setReferenceView } = backdrop(false);
    expect(setReferenceView).toHaveBeenCalledTimes(1);
    const title = setReferenceView.mock.calls[0];
    expect(title).toHaveLength(2);
    ui.setState({ screen: "playing" });
    expect(setReferenceView.mock.calls[1]).toEqual([null]);
    ui.setState({ screen: "title" });
    expect(setReferenceView.mock.calls[2]).toEqual(title);
  });

  it("reacts to a change of screen only", () => {
    const { ui, setReferenceView } = backdrop(false);
    ui.setState({ hp: 12 });
    expect(setReferenceView).toHaveBeenCalledTimes(1);
  });

  it("holds the reference frame's own view on every screen", () => {
    const { ui, setReferenceView } = backdrop(true);
    ui.setState({ screen: "playing" });
    const [first, second] = setReferenceView.mock.calls;
    expect(second).toEqual(first);
    expect(first).not.toEqual(backdrop(false).setReferenceView.mock.calls[0]);
  });
});

describe("startReference", () => {
  it("freezes a new game with Seki in her spot before it is posed, and shows no HUD", () => {
    const order: string[] = [];
    const ui = createUiStore();
    ui.setState({ toasts: [{ id: 1 }] as never });
    const uiRoot = { style: { display: "" } };
    const input = { enabled: true };
    const loop = { paused: false };
    startReference({
      ui, uiRoot, input, loop,
      session: { newGame: () => void order.push("newGame"), render: (alpha) => void order.push(`render ${alpha}`) },
      debug: { teleport: (x, z, yaw) => void order.push(`teleport ${Number.isFinite(x + z)} ${yaw?.toFixed(2)}`) },
    });
    expect(order).toEqual(["newGame", "teleport true 2.84", "render 0"]);
    expect([uiRoot.style.display, input.enabled, loop.paused]).toEqual(["none", false, true]);
    expect(ui.getState().toasts).toEqual([]);
  });
});
