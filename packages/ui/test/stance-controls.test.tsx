// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen, within } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { DEFAULT_SETTINGS, GameUi, type SettingsVm, type UiIntents, createUiStore } from "../src";

/** Crouch, sprint and "Sprint stands up from crouch" in the control settings (29.11). */
const intents = (): UiIntents & Record<string, ReturnType<typeof vi.fn>> => {
  const spies: Record<string | symbol, ReturnType<typeof vi.fn>> = {};
  return new Proxy(spies, { get: (t, k) => (t[k] ??= vi.fn()) }) as UiIntents & Record<string, ReturnType<typeof vi.fn>>;
};

const openControls = (patch: Partial<SettingsVm> = {}) => {
  const i = intents();
  const pl = patch.locale === "pl";
  render(<GameUi store={createUiStore({ screen: "paused", settings: { ...DEFAULT_SETTINGS, ...patch } })} intents={i} />);
  fireEvent.click(screen.getByText(pl ? "Ustawienia" : "Settings"));
  fireEvent.click(screen.getByRole("tab", { name: pl ? "Mysz i kamera" : "Mouse & Camera" }));
  return i;
};

const radio = (group: string, value: string) => within(screen.getByRole("radiogroup", { name: group })).getByRole("radio", { name: value }) as HTMLButtonElement;
const checked = (group: string, value: string) => radio(group, value).getAttribute("aria-checked");

afterEach(cleanup);

describe("sprint stands up from crouch (29.11)", () => {
  it("is off by default, under crouch and sprint, with a line on what it does", () => {
    openControls();
    expect(DEFAULT_SETTINGS.sprintLiftsCrouch).toBe(false);
    expect(checked("Sprint stands up from crouch", "Off")).toBe("true");
    expect(checked("Crouch", "Toggle")).toBe("true");
    expect(checked("Sprint", "Hold")).toBe("true");
    expect(screen.getByTestId("sprint-lifts-crouch-note").textContent).toMatch(/while crouched the sprint button does nothing/);
  });

  it("hands each change to the settings intent", () => {
    const i = openControls();
    fireEvent.click(radio("Sprint stands up from crouch", "On"));
    expect(i.changeSettings).toHaveBeenCalledWith({ sprintLiftsCrouch: true });
    fireEvent.click(radio("Sprint", "Toggle"));
    expect(i.changeSettings).toHaveBeenCalledWith({ sprintMode: "toggle" });
    fireEvent.click(radio("Crouch", "Hold"));
    expect(i.changeSettings).toHaveBeenCalledWith({ crouchMode: "hold" });
  });

  it("shows the chosen setting, and speaks Polish in Polish", () => {
    const i = openControls({ locale: "pl", sprintLiftsCrouch: true });
    expect(checked("Bieg podnosi z kucania", "Tak")).toBe("true");
    expect(screen.getByTestId("sprint-lifts-crouch-note").textContent).toMatch(/w kucaniu przycisk biegu nic nie robi/);
    fireEvent.click(radio("Bieg podnosi z kucania", "Nie"));
    expect(i.changeSettings).toHaveBeenCalledWith({ sprintLiftsCrouch: false });
  });
});
