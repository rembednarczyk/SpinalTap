// @vitest-environment jsdom
import { act, cleanup, fireEvent, render, screen, within } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { DEFAULT_SETTINGS, GameUi, type SettingsVm, type UiIntents, createUiStore } from "../src";

/** The characters' textures in the options, as they are or lighter (ADR-0076), beside the graphics quality. */

const openSettings = (patch: Partial<SettingsVm> = {}, reloadNeeded = false) => {
  const fns: Record<string, ReturnType<typeof vi.fn>> = {};
  const intents = new Proxy({}, { get: (_, k: string) => (fns[k] ??= vi.fn()) }) as UiIntents;
  render(<GameUi store={createUiStore({ screen: "paused", settings: { ...DEFAULT_SETTINGS, ...patch }, reloadNeeded })} intents={intents} />);
  fireEvent.click(screen.getByText(patch.locale === "pl" ? "Ustawienia" : "Settings"));
  return fns;
};

const radio = (group: string, name: string) => within(screen.getByRole("radiogroup", { name: group })).getByRole("radio", { name });
/** A key as the app sends the pad's (ADR-0107). */
const press = (code: string) => act(() => void window.dispatchEvent(new KeyboardEvent("keydown", { key: code, code, bubbles: true, cancelable: true })));

afterEach(cleanup);

describe("the characters' textures in the options", () => {
  it("shows the textures as they are by default, right after the quality, and hands over each choice", () => {
    const fns = openSettings();
    const groups = screen.getAllByRole("radiogroup").map((g) => g.getAttribute("aria-label"));
    expect(groups[groups.indexOf("Graphics quality") + 1]).toBe("Character textures");
    expect(radio("Character textures", "Standard").getAttribute("aria-checked")).toBe("true");
    fireEvent.click(radio("Character textures", "Lighter"));
    expect(fns.changeSettings).toHaveBeenLastCalledWith({ characterTextures: "light" });
    cleanup();
    const back = openSettings({ characterTextures: "light" });
    expect(radio("Character textures", "Lighter").getAttribute("aria-checked")).toBe("true");
    fireEvent.click(radio("Character textures", "Standard"));
    expect(back.changeSettings).toHaveBeenLastCalledWith({ characterTextures: "standard" });
  });

  it("is picked with the pad's Enter, and with the keyboard as any button", () => {
    const fns = openSettings();
    const lighter = radio("Character textures", "Lighter") as HTMLButtonElement;
    lighter.focus();
    expect(document.activeElement).toBe(lighter);
    press("Enter");
    expect(fns.changeSettings).toHaveBeenCalledWith({ characterTextures: "light" });
    expect([lighter.tagName, lighter.tabIndex, lighter.disabled]).toEqual(["BUTTON", 0, false]);
  });

  it("says in both languages what it is for, and that both settings wait for a reload", () => {
    openSettings({}, true);
    expect(screen.getByText("Lighter textures look the same and take less memory.")).toBeTruthy();
    expect(screen.getByTestId("settings-reload").textContent).toMatch(/Graphics quality and character textures change after a reload/);
    cleanup();
    openSettings({ locale: "pl", characterTextures: "light" }, true);
    expect(radio("Tekstury postaci", "Lżejsze").getAttribute("aria-checked")).toBe("true");
    expect(radio("Tekstury postaci", "Zwykłe")).toBeTruthy();
    expect(screen.getByText("Lżejsze tekstury wyglądają tak samo, a zajmują mniej pamięci.")).toBeTruthy();
    expect(screen.getByTestId("settings-reload").textContent).toMatch(/Jakość grafiki i tekstury postaci zmieniają się po przeładowaniu/);
  });
});
