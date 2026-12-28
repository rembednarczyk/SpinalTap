import { join } from "node:path";
import { type Page, expect, test } from "@playwright/test";

/**
 * The arrows and the pad reach the options' "Reload now" (G-2047), on every tab, from the row above it and from the
 * one below, and leave it for them. They go by where things stand on the screen (`use-screen-nav.ts`), so it takes a
 * real layout: jsdom has none. `SHOTS` keeps the first tab for review. And from every tab down they stop at the row
 * right under it, and reach every button of the screen (G-2048).
 */

/**
 * Every tab in both languages, in one call (under SwiftShader a click of Playwright's own took over 10 s): each move
 * onto the button, off it, and where it should have gone.
 */
const walkTabs = (page: Page) =>
  page.evaluate(async () => {
    const RELOAD = "[data-testid=settings-reload] button";
    const name = (el: Element | null | undefined) =>
      el?.matches(RELOAD) ? "RELOAD" : el?.id || `${el?.closest("[role=radiogroup]")?.getAttribute("aria-label") ?? ""}/${el?.textContent}`;
    const press = (from: HTMLElement, key: string) => {
      from.focus();
      window.dispatchEvent(new KeyboardEvent("keydown", { key, code: key, bubbles: true, cancelable: true }));
      return name(document.activeElement);
    };
    const drawn = () => new Promise((r) => setTimeout(r, 50));
    /** Where the arrows get to from `start`, a slider's left and right being its own; and the buttons they do not. */
    const unreached = (start: HTMLElement, all: readonly HTMLElement[]) => {
      const seen = new Set<Element>([start]);
      for (const el of seen) {
        for (const key of ["ArrowDown", "ArrowUp", ...(el.matches("input") ? [] : ["ArrowLeft", "ArrowRight"])]) {
          press(el as HTMLElement, key);
          if (document.activeElement) seen.add(document.activeElement);
        }
      }
      return all.filter((el) => !seen.has(el)).map(name);
    };
    /** The rows down from a tab went past: whole under it and whole over where it went, those the key list hides aside. */
    const passed = (from: HTMLElement, all: readonly HTMLElement[]) => {
      press(from, "ArrowDown");
      const [a, b] = [from.getBoundingClientRect(), document.activeElement!.getBoundingClientRect()];
      return all.filter((el) => !el.closest("[data-pad-list]") && el.getBoundingClientRect().top >= a.bottom && el.getBoundingClientRect().bottom <= b.top).map(name);
    };
    const out: { at: string; unreached: string[]; passed: string[]; onto: string[]; missed: string[]; up: string; above: string[]; down: string; below: string }[] = [];
    for (const locale of ["en", "pl"] as const) {
      window.__seki!.session.intents.changeSettings({ locale, quality: "low" });
      await drawn();
      for (const tab of document.querySelectorAll<HTMLElement>("[role=tab]")) {
        tab.click();
        await drawn();
        const all = [...tab.closest(".screen")!.querySelectorAll<HTMLElement>("button:not([disabled]), input:not([disabled])")];
        const at = all.findIndex((el) => el.matches(RELOAD));
        const [last, button, below] = [all[at - 1]!, all[at]!, all[at + 1]!];
        // Options that do not fit in one line go on in the next: the last line is the row above.
        const above = all.slice(0, at).filter((el) => el.parentElement === last.parentElement && Math.abs(el.getBoundingClientRect().top - last.getBoundingClientRect().top) < 4);
        const onto = [...above.map((el) => [el, "ArrowDown"] as const), [below, "ArrowUp"] as const];
        out.push({
          at: `${locale}/${tab.textContent}`,
          unreached: unreached(tab, all),
          passed: [...document.querySelectorAll<HTMLElement>("[role=tab]")].flatMap((t) => passed(t, all)),
          onto: onto.map(([el, key]) => `${name(el)} ${key}`),
          missed: onto.map(([el, key]) => [`${name(el)} ${key}`, press(el, key)] as const).filter(([, to]) => to !== "RELOAD").map((m) => m.join(" -> ")),
          up: press(button, "ArrowUp"),
          above: above.map(name),
          down: press(button, "ArrowDown"),
          below: name(below),
        });
      }
    }
    return out;
  });

/**
 * The options from the title, opened in the page as soon as it has them, and no frame drawn after that: only the
 * layout counts here, and the city behind the title costs seconds a frame under SwiftShader (G-1166).
 */
const openSettings = (page: Page) =>
  page.evaluate(async () => {
    const end = performance.now() + 60_000;
    while (performance.now() < end) {
      const button = [...document.querySelectorAll<HTMLButtonElement>("[data-testid=title-screen] button")].find((b) => b.textContent === "Settings");
      if (button && window.__seki?.session) {
        window.requestAnimationFrame = () => 0;
        return button.click();
      }
      await new Promise((r) => setTimeout(r, 50));
    }
    throw new Error("no Settings on the title screen");
  });

/** For the picture: the button with the focus, come to with the arrow from the row above it. */
const focusReload = (page: Page) =>
  page.evaluate(async () => {
    document.querySelector<HTMLElement>("[role=tab]")!.click();
    await new Promise((r) => setTimeout(r, 50));
    document.querySelector<HTMLElement>("[role=radiogroup][aria-label='Tekstury postaci'] button:last-child")!.focus();
    window.dispatchEvent(new KeyboardEvent("keydown", { key: "ArrowDown", code: "ArrowDown", cancelable: true }));
  });

test("the arrows reach \"Reload now\" from the rows around it on every tab, on a phone and on a desktop", async ({ page }) => {
  await page.setViewportSize({ width: 667, height: 375 });
  await page.goto("/?seed=3&models=off&city=off");
  await openSettings(page);
  await expect(page.getByTestId("settings")).toBeVisible();
  for (const [name, width, height] of [
    ["phone", 667, 375],
    ["desktop", 1280, 720],
  ] as const) {
    await page.setViewportSize({ width, height });
    const tabs = await walkTabs(page);
    expect(tabs).toHaveLength(10);
    for (const t of tabs) {
      const at = `${name}, ${t.at}`;
      expect.soft(t.onto.length, at).toBeGreaterThan(1);
      expect.soft(t.missed, at).toEqual([]);
      expect.soft(t.unreached, `${at}: not reached`).toEqual([]);
      expect.soft(t.passed, `${at}: passed by, down from the tabs`).toEqual([]);
      expect.soft(t.above, `${at}: up from it`).toContain(t.up);
      expect.soft(t.down, `${at}: down from it`).toBe(t.below);
    }
    if (process.env.SHOTS) {
      await focusReload(page);
      await page.screenshot({ path: join(process.env.SHOTS, `settings-nav-${name}.png`) });
    }
  }
});
