import { type MouseEvent, useEffect, useState } from "react";
import { useT } from "../i18n/use-t";
import type { WaitIntents } from "../intents";
import { TrapWindow } from "../menus/focus-trap";
import { toNotice } from "../menus/use-screen-nav";
import type { WaitVm } from "../store/wait-vm";
import { useUi, useWaitIntents } from "../use-ui";
import { Forecast } from "./forecast";
import { WAIT_DEFAULT_HOURS, WAIT_MAX_HOURS, WAIT_MIN_HOURS, clampWaitHours, clockAt, waitEnd } from "./wait-end";
import "./wait.css";

const NO_CODES: readonly string[] = [];

/** The wait key from the bindings (settings, "Wait"): it opens the window and closes it again. */
const useWaitKey = (open: boolean, intents: WaitIntents) => {
  const codes = useUi((s) => s.controls.find((c) => c.action === "wait")?.codes ?? NO_CODES);
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.repeat || !codes.includes(e.code)) return;
      if (open) intents.closeWait();
      else intents.openWait();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [codes, open, intents]);
};

/**
 * Enter in the window: the focused button is pressed (Cancel cancels, G-1956), else it waits. The press is
 * made here: the pad's Enter has no default action, and the browser's own would come on top of it.
 */
const onEnter = (e: KeyboardEvent, wait: () => void): void => {
  e.preventDefault();
  const focused = document.querySelector<HTMLButtonElement>(".screen--wait button:focus");
  if (focused) focused.click();
  else wait();
};

/** The open window's keys: arrows change the hours, Enter presses the focused button or waits, Esc closes. */
const useWindowKeys = (open: boolean, hours: number, setHours: (h: number) => void, intents: WaitIntents) => {
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      // Left and right pick the hours too, and are the ones the window names.
      if (e.code === "ArrowUp" && toNotice()) {
        e.preventDefault();
        return;
      }
      const step = e.code === "ArrowRight" || e.code === "ArrowUp" ? 1 : e.code === "ArrowLeft" || e.code === "ArrowDown" ? -1 : 0;
      if (step !== 0) {
        // The slider under focus would move by itself as well: one step per press.
        e.preventDefault();
        setHours(clampWaitHours(hours + step));
      } else if (e.code === "Enter" || e.code === "NumpadEnter") {
        onEnter(e, () => intents.waitHours(hours));
      } else if (e.code === "Escape") {
        e.preventDefault();
        intents.closeWait();
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open, hours, setHours, intents]);
};

/**
 * A click or a tap presses its button and leaves the focus where it was: with "+" focused by the mouse,
 * Enter would add an hour instead of waiting (G-1956). Only the keyboard and the pad choose what Enter presses.
 */
const keepFocus = (e: MouseEvent<HTMLElement>): void => {
  if ((e.target as Element).closest("button")) e.preventDefault();
};

const WaitWindow = ({ wait, hours, setHours, intents }: { wait: WaitVm; hours: number; setHours: (h: number) => void; intents: WaitIntents }) => {
  const t = useT();
  const now = clockAt(wait.clockSeconds);
  const end = waitEnd(wait.clockSeconds, hours);
  return (
    <TrapWindow className="screen screen--wait" data-own-keys data-testid="wait-window" role="dialog" aria-modal="true" aria-labelledby="wait-heading" onMouseDown={keepFocus}>
      <div className="wait">
        <div className="wait__head">
          <h2 id="wait-heading" className="wait__heading">
            {t("wait.heading")}
          </h2>
          <p className="wait__now">{t("wait.now", { time: now.time, day: now.day })}</p>
        </div>
        <div className="wait__pick">
          <button type="button" className="wait__step" aria-label={t("wait.less")} disabled={hours <= WAIT_MIN_HOURS} onClick={() => setHours(clampWaitHours(hours - 1))}>
            −
          </button>
          <div className="wait__chosen">
            <p className="wait__hours" data-testid="wait-hours">
              {t("wait.hours", { count: hours })}
            </p>
            <p className="wait__until" data-testid="wait-until" aria-live="polite">
              {t("wait.until", { time: end.time, day: end.day })}
            </p>
          </div>
          <button type="button" className="wait__step" aria-label={t("wait.more")} disabled={hours >= WAIT_MAX_HOURS} onClick={() => setHours(clampWaitHours(hours + 1))}>
            +
          </button>
        </div>
        <Forecast wait={wait} hours={hours} setHours={setHours} />
        <div className="wait__actions">
          <button type="button" className="menu__item" onClick={() => intents.waitHours(hours)}>
            {t("wait.confirm")}
          </button>
          <button type="button" className="menu__item menu__item--ghost" onClick={() => intents.closeWait()}>
            {t("wait.cancel")}
          </button>
        </div>
        <p className="wait__keys">{t("wait.keys")}</p>
      </div>
    </TrapWindow>
  );
};

/**
 * Waiting: whole hours (1 to 24) picked on the forecast's strip or by the buttons, and the time it ends, "HH:MM, day N", past midnight
 * onto the next day. Opened from the pause menu or by the wait key; the clock stands while it is up.
 */
export const WaitPanel = () => {
  const wait = useUi((s) => s.wait);
  const intents = useWaitIntents();
  const [hours, setHours] = useState(WAIT_DEFAULT_HOURS);
  const open = wait !== null;
  useWaitKey(open, intents);
  useWindowKeys(open, hours, setHours, intents);
  // Every opening starts from the default.
  useEffect(() => {
    if (open) setHours(WAIT_DEFAULT_HOURS);
  }, [open]);
  if (!wait) return null;
  return <WaitWindow wait={wait} hours={hours} setHours={setHours} intents={intents} />;
};
