// @vitest-environment jsdom
import { act, cleanup, fireEvent, render, screen } from "@testing-library/react";
import { type InventoryState, addInstance, addStack } from "@seki/core";
import { useState } from "react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { GameUi, type UiIntents, createUiStore, patchUi } from "../src";
import { useBackKey } from "../src/menus/use-back-key";
import { armedKit } from "../../core/test/armed-kit";

/**
 * A sheet over a panel hands the focus back when it closes (G-1834): to what opened it, or with
 * that gone to the panel's first button, never to the body, so the pad's A works at once. A sheet
 * that draws nothing leaves the pad's B to the screen under it (G-1835).
 */

const intents = (): UiIntents & Record<string, ReturnType<typeof vi.fn>> => {
  const spies: Record<string | symbol, ReturnType<typeof vi.fn>> = {};
  return new Proxy(spies, { get: (t, k) => (t[k] ??= vi.fn()) }) as UiIntents & Record<string, ReturnType<typeof vi.fn>>;
};

/** A key as the app sends the pad's: on the window, untrusted. Returns whether something took it. */
const press = (code: string): boolean => {
  const e = new KeyboardEvent("keydown", { key: code, code, bubbles: true, cancelable: true });
  act(() => void window.dispatchEvent(e));
  return e.defaultPrevented;
};

const walkTo = (code: string, found: (el: Element | null) => boolean, limit = 40): void => {
  for (let n = 0; n < limit && !found(document.activeElement); n++) press(code);
  expect(found(document.activeElement)).toBe(true);
};

afterEach(cleanup);

/** Kaito's kit with an SMG (it takes mods) and five scrap. */
const bag = () => {
  const { inventory, equipment, ammo } = armedKit();
  const r = addInstance(inventory, equipment, "hebi_smg", "uncommon");
  if (!r.ok) throw new Error("full");
  const inv: InventoryState = addStack(r.inventory, equipment, "scrap", 5).inventory;
  return { inventory: inv, equipment, ammo };
};

const mountInventory = () => {
  const kit = bag();
  const store = createUiStore({ screen: "playing", characterTab: "inventory", ...kit });
  const i = intents();
  render(<GameUi store={store} intents={i} />);
  return { store, i, kit };
};

const isAction = (id: string) => (el: Element | null) => el?.classList.contains(`inv__action--${id}`) === true;

describe("closing an inventory sheet with the pad's B", () => {
  it("gives the focus back to the drop button, and A opens the sheet again at once", () => {
    mountInventory();
    walkTo("ArrowRight", (el) => el?.getAttribute("data-def") === "scrap");
    walkTo("ArrowRight", isAction("drop"));
    const opener = document.activeElement;
    press("Enter");
    expect(screen.getByTestId("quantity-picker")).toBeTruthy();
    expect(press("Escape")).toBe(true);
    expect(screen.queryByTestId("quantity-picker")).toBeNull();
    expect(document.activeElement).toBe(opener);
    press("Enter");
    expect(screen.getByTestId("quantity-picker")).toBeTruthy();
  });

  it("gives the focus back to the mods button of the weapon", () => {
    mountInventory();
    fireEvent.click(screen.getAllByTestId("item-cell").find((c) => c.getAttribute("data-def") === "hebi_smg") as HTMLElement);
    const opener = document.querySelector<HTMLElement>(".inv__action--mods");
    if (!opener) throw new Error("no mods button");
    act(() => opener.focus());
    press("Enter");
    // The arrows walk the sheet on top, so the focus is in it when B closes it.
    walkTo("ArrowDown", (el) => screen.getByTestId("mod-overlay").contains(el));
    press("Escape");
    expect(screen.queryByTestId("mod-overlay")).toBeNull();
    expect(document.activeElement).toBe(opener);
    press("Enter");
    expect(screen.getByTestId("mod-overlay")).toBeTruthy();
  });

  it("does not take the focus from where the player already put it", () => {
    mountInventory();
    walkTo("ArrowRight", (el) => el?.getAttribute("data-def") === "scrap");
    walkTo("ArrowRight", isAction("drop"));
    press("Enter");
    const cell = screen.getAllByTestId("item-cell")[0] as HTMLElement;
    // A tap on a cell under the sheet takes the focus and the sheet closes after it.
    act(() => cell.focus());
    press("Escape");
    expect(document.activeElement).toBe(cell);
  });
});

/** A panel with two buttons and a third that opens a sheet, which can take its opener away. */
const Harness = () => {
  const [open, setOpen] = useState(false);
  const [opener, setOpener] = useState(true);
  return (
    <div data-pad-nav>
      <button type="button">first</button>
      <button type="button">second</button>
      {opener && (
        <button type="button" onClick={() => setOpen(true)}>
          open
        </button>
      )}
      {open && <Sheet onClose={() => setOpen(false)} dropOpener={() => setOpener(false)} />}
    </div>
  );
};

const Sheet = ({ onClose, dropOpener }: { onClose: () => void; dropOpener: () => void }) => {
  useBackKey(onClose);
  return (
    <div data-pad-nav data-testid="sheet">
      <button type="button" onClick={dropOpener}>
        drop opener
      </button>
    </div>
  );
};

describe("a sheet whose opener went away", () => {
  it("hands the focus to the first button of the panel under it, not the body", () => {
    render(<Harness />);
    const open = screen.getByText("open");
    act(() => open.focus());
    fireEvent.click(open);
    act(() => screen.getByText("drop opener").focus());
    fireEvent.click(screen.getByText("drop opener"));
    expect(screen.queryByText("open")).toBeNull();
    press("Escape");
    expect(screen.queryByTestId("sheet")).toBeNull();
    expect(document.activeElement).toBe(screen.getByText("first"));
  });

  it("hands it to the first button when nothing had the focus as it opened (a hotkey)", () => {
    render(<Harness />);
    act(() => (document.activeElement as HTMLElement | null)?.blur());
    fireEvent.click(screen.getByText("open"));
    act(() => screen.getByText("drop opener").focus());
    press("Escape");
    expect(document.activeElement).toBe(screen.getByText("first"));
  });

  it("hands it back to the opener when the opener stayed", () => {
    render(<Harness />);
    const open = screen.getByText("open");
    act(() => open.focus());
    fireEvent.click(open);
    act(() => screen.getByText("drop opener").focus());
    press("Escape");
    expect(document.activeElement).toBe(open);
  });
});

describe("the mods sheet of a weapon that is gone", () => {
  /** Opens the SMG's mods, then the SMG leaves the bag (sold, dropped) while the sheet is up. */
  const modsOfGoneWeapon = (gone: boolean) => {
    const { store, i, kit } = mountInventory();
    fireEvent.click(screen.getAllByTestId("item-cell").find((c) => c.getAttribute("data-def") === "hebi_smg") as HTMLElement);
    fireEvent.click(document.querySelector(".inv__action--mods") as HTMLElement);
    expect(screen.getByTestId("mod-overlay")).toBeTruthy();
    if (gone) {
      const { inventory } = armedKit();
      act(() => patchUi(store, { inventory: addStack(inventory, kit.equipment, "scrap", 5).inventory }));
    }
    return i;
  };

  it("draws nothing and leaves B to the screen", () => {
    const i = modsOfGoneWeapon(true);
    expect(screen.queryByTestId("mod-overlay")).toBeNull();
    press("Escape");
    expect(screen.queryByTestId("character-screen")).toBeNull();
    expect(i.closeCharacterScreen).toHaveBeenCalledTimes(1);
  });

  it("takes B while it is drawn, and the screen stays", () => {
    const i = modsOfGoneWeapon(false);
    press("Escape");
    expect(screen.queryByTestId("mod-overlay")).toBeNull();
    expect(screen.getByTestId("character-screen")).toBeTruthy();
    expect(i.closeCharacterScreen).not.toHaveBeenCalled();
  });
});
