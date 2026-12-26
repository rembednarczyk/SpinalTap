import type { Locale } from "@seki/core";
import { SIM_HZ } from "@seki/sim";
import { ARENA_TEXT } from "@seki/ui/arena-text";
import { ARENA_VIEWS } from "./arena-camera";
import { type ArenaPlay, type ArenaState, TEMPOS, type Tempo } from "./arena-play";
import { SITUATION_IDS, isSituation } from "./situations";

/** A finger's width: no button or list is lower or narrower (CSS px). */
const TOUCH = 44;
const BAR = "position:fixed;left:0;right:0;display:flex;flex-wrap:wrap;justify-content:center;align-items:center;gap:8px;pointer-events:none;padding:8px max(8px,env(safe-area-inset-right)) 8px max(8px,env(safe-area-inset-left));";
const PART = `pointer-events:auto;touch-action:manipulation;box-sizing:border-box;min-height:${TOUCH}px;min-width:${TOUCH}px;padding:0 12px;font:16px system-ui,sans-serif;color:#d8e4ea;background:#13202ae6;border:1px solid #3a5566;border-radius:6px`;

/**
 * The arena's panel (ADR-0144): the situation, the hour and the camera over the picture, the clock's buttons under it, for a
 * thumb on a phone held sideways (800 × 360) as for a mouse. Plain elements, as the boot's own screen (`boot-start.ts`).
 */
export const arenaPanel = (doc: Document, locale: Locale, play: ArenaPlay): void => {
  const text = ARENA_TEXT[locale];
  const make = <K extends "button" | "select" | "output" | "div">(tag: K, id: string, style: string): HTMLElementTagNameMap[K] => {
    const e = doc.createElement(tag);
    e.dataset.arena = id;
    e.style.cssText = style;
    return e;
  };
  const button = (id: string, label: string, press: () => void): HTMLButtonElement => {
    const b = make("button", id, PART);
    b.type = "button";
    b.textContent = label;
    b.addEventListener("click", press);
    return b;
  };
  const list = (id: "situation" | "hour" | "tempo", options: readonly (readonly [value: string, label: string])[], chosen: (value: string) => void): HTMLSelectElement => {
    const s = make("select", id, PART);
    s.setAttribute("aria-label", text[`arena.${id}`]);
    for (const [value, label] of options) {
      const o = doc.createElement("option");
      o.value = value;
      o.textContent = label;
      s.append(o);
    }
    s.addEventListener("change", () => chosen(s.value));
    return s;
  };

  const situation = list("situation", SITUATION_IDS.map((id) => [id, text[`arena.${id}`]] as const), (id) => isSituation(id) && void play.open({ situation: id }));
  const hour = list("hour", Array.from({ length: 24 }, (_, h) => [String(h), `${h}:00`] as const), (h) => void play.open({ hour: Number(h) }));
  const view = button("view", "", () => play.setView(ARENA_VIEWS[(ARENA_VIEWS.indexOf(play.state.view) + 1) % ARENA_VIEWS.length]!));
  const toggle = button("play", "", () => void play.toggle());
  const step = button("step", text["arena.step"], () => play.next());
  const again = button("again", text["arena.again"], () => void play.open());
  const tempo = list("tempo", TEMPOS.map((t) => [String(t), `×${t.toLocaleString(locale)}`] as const), (t) => play.setTempo(Number(t) as Tempo));
  const time = make("output", "time", `${PART};display:flex;align-items:center;justify-content:center;min-width:120px;font-variant-numeric:tabular-nums`);

  const top = make("div", "top", `${BAR}top:0`);
  top.append(situation, hour, view);
  const bottom = make("div", "bottom", `${BAR}bottom:0`);
  bottom.append(toggle, step, again, tempo, time);
  doc.body.append(top, bottom);

  const seconds = (steps: number): string => (steps / SIM_HZ).toLocaleString(locale, { minimumFractionDigits: 2, maximumFractionDigits: 2 });
  const show = (s: ArenaState): void => {
    situation.value = s.situation;
    hour.value = String(Math.floor(s.hour));
    tempo.value = String(s.tempo);
    view.textContent = text[`arena.${s.view}`];
    toggle.textContent = text[s.playing ? "arena.pause" : "arena.play"];
    for (const b of [toggle, step, again]) b.disabled = s.loading;
    time.textContent = s.loading ? text["arena.loading"] : `${seconds(s.step)} / ${seconds(s.steps)} s`;
  };
  play.onChange = show;
  show(play.state);
};
