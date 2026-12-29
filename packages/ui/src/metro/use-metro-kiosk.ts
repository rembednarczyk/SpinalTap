import { useEffect } from "react";
import type { MetroStationId } from "@seki/core";
import type { MetroMapVm } from "../store/metro-vm";
import { scrollStep, scrollsOn } from "../menus/pad-scroll";
import { toNotice } from "../menus/use-screen-nav";
import { useMetroIntents } from "../use-ui";

/** The next destination along the list from `selected` (skipping the platform the player is on), or null at the end. */
export const stepStop = (map: MetroMapVm, dir: 1 | -1): MetroStationId | null => {
  const open = map.stops.filter((s) => !s.here);
  if (open.length === 0) return null;
  const at = map.selected === null ? -1 : open.findIndex((s) => s.id === map.selected);
  if (at < 0) return (dir === 1 ? open[0] : open[open.length - 1])?.id ?? null;
  return open[at + dir]?.id ?? null;
};

/**
 * Enter at the kiosk (ADR-0107 stage 3, the pad's A): a focused button is pressed (the keyboard's
 * Enter does that itself, the pad's has no default action); with nothing pressed yet and a
 * destination chosen, the focus goes to the ticket, so the second press buys it and a single one
 * never does (ADR-0071).
 */
const onEnter = (e: KeyboardEvent, map: MetroMapVm): void => {
  const kiosk = document.querySelector<HTMLElement>(".metro--map");
  const focused = document.activeElement;
  if (focused instanceof HTMLButtonElement && kiosk?.contains(focused)) {
    if (!e.isTrusted) {
      e.preventDefault();
      focused.click();
    }
    return;
  }
  const ticket = kiosk?.querySelector<HTMLButtonElement>(".metro__buy");
  if (map.selected && ticket && !ticket.disabled) {
    e.preventDefault();
    ticket.focus();
  }
};

/** Past an end of the list: on through what scrolls round it, and up from its top out to a notice. */
const pastEnd = (dir: "up" | "down"): void => {
  const el = document.querySelector(".metro--map .metro__scroll");
  if (dir === "up" && (!el || !scrollsOn(el, "up")) && toNotice()) return;
  if (el) scrollStep(el, dir);
};

/**
 * The kiosk's keys (ADR-0071): the arrows choose the destination (the first step), Esc and E
 * leave as before. The ticket is the button's: Enter brings the focus to it and a second Enter
 * presses it, so a key never buys one by accident. Past either end of the list they scroll what is over or under it
 * (on a phone the possible stations do not fit, G-2170), and up from the top of both comes to a notice over the window (G-2191).
 */
export const useMetroKioskKeys = (map: MetroMapVm | null): void => {
  const intents = useMetroIntents();
  useEffect(() => {
    if (!map) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.code === "Escape" || e.code === "KeyE") {
        intents.closeMetro();
        return;
      }
      if (e.code === "Enter") {
        onEnter(e, map);
        return;
      }
      const dir = e.code === "ArrowDown" || e.code === "ArrowRight" ? 1 : e.code === "ArrowUp" || e.code === "ArrowLeft" ? -1 : 0;
      if (dir === 0) return;
      e.preventDefault();
      const next = stepStop(map, dir);
      if (next) intents.selectMetroStop(next);
      else pastEnd(dir === 1 ? "down" : "up");
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [map, intents]);
};
