import { SECONDS_PER_HOUR, type WeatherId } from "@seki/core";
import { type PointerEvent, useRef } from "react";
import { useT } from "../i18n/use-t";
import { type ForecastStretch, type WaitVm, isDull } from "../store/wait-vm";
import { WAIT_MAX_HOURS, WAIT_MIN_HOURS, clampWaitHours, clockAt, hoursAlong, ticksFrom } from "./wait-end";
import "./forecast.css";

const CLOUD = "M4 10.5h8a2.6 2.6 0 0 0 .3-5.2A4 4 0 0 0 4.7 5 2.8 2.8 0 0 0 4 10.5Z";
/** Each weather's mark, a stroke on a 16 x 16 field. */
const MARKS: Readonly<Record<WeatherId, string>> = {
  clear: "M8 4.8a3.2 3.2 0 1 0 0 6.4 3.2 3.2 0 0 0 0-6.4ZM8 1v1.6M8 13.4V15M1 8h1.6M13.4 8H15M3 3l1.2 1.2M11.8 11.8 13 13M13 3l-1.2 1.2M4.2 11.8 3 13",
  overcast: CLOUD,
  drizzle: `${CLOUD}M6 12.5v1M10 12.5v1`,
  rain: `${CLOUD}M5.5 12 4.5 15M8.5 12l-1 3M11.5 12l-1 3`,
  storm: `${CLOUD}M9 9l-2.2 3h2.6L7.4 15`,
  fog: "M2 5h9M4 8h10M2 11h9",
  smog: "M2 6c2-2 4 2 6 0s4 2 6 0M2 11c2-2 4 2 6 0s4 2 6 0",
};

/** A game time's place along the strip, in percent of its width. */
const along = (seconds: number): number => (seconds / (WAIT_MAX_HOURS * SECONDS_PER_HOUR)) * 100;

/** A press or a drag anywhere on the strip picks the nearest whole hour, until the finger is up. */
const useStripPick = (setHours: (hours: number) => void) => {
  const held = useRef<number | null>(null);
  const pick = (e: PointerEvent<HTMLElement>) => {
    const { left, width } = e.currentTarget.getBoundingClientRect();
    setHours(hoursAlong(e.clientX, left, width));
  };
  const release = (e: PointerEvent<HTMLElement>) => {
    if (held.current === e.pointerId) held.current = null;
  };
  return {
    onPointerDown: (e: PointerEvent<HTMLElement>) => {
      if (e.button !== 0 || held.current !== null) return;
      held.current = e.pointerId;
      e.currentTarget.setPointerCapture?.(e.pointerId);
      pick(e);
    },
    onPointerMove: (e: PointerEvent<HTMLElement>) => {
      if (held.current === e.pointerId) pick(e);
    },
    onPointerUp: release,
    onPointerCancel: release,
  };
};

/**
 * The hours to wait, picked on the forecast (ADR-0137): the next 24 hours as a strip of weathers,
 * marked every six hours of the clock, with a handle at the hour chosen, a line under the stretches
 * where the guards see or hear badly, and that hour in words: the weather, when it ends and the
 * guards' senses. The words carry all the strip shows by colour. The strip is the slider: the
 * range input over it, unseen, is for the keyboard and the screen reader.
 */
export const Forecast = ({ wait, hours, setHours }: { readonly wait: WaitVm; readonly hours: number; readonly setHours: (hours: number) => void }) => {
  const t = useT();
  const strip = useStripPick(setHours);
  const { spells, cover, hours: ahead } = wait.forecast;
  const chosen = ahead[hours - 1];
  if (!chosen) return null;
  const ticks = ticksFrom(wait.clockSeconds);
  const at = wait.clockSeconds + hours * SECONDS_PER_HOUR;
  const time = clockAt(at).time;
  const end = clockAt(chosen.until).time;
  // The longest wait ends with the forecast: how long its weather goes on is not known.
  const sky = chosen.until <= at ? "wait.sky" : chosen.open ? "wait.skyOpen" : "wait.skyUntil";
  const left = (seconds: number) => ({ left: `${along(seconds - wait.clockSeconds)}%` });
  const place = (s: ForecastStretch) => ({ ...left(s.from), width: `${along(s.to - s.from)}%` });
  const list = spells.map((s) => t("wait.stripItem", { time: clockAt(s.from).time, weather: t(`wait.weather.${s.weather}`) })).join(", ");
  const dull = (percent: number) => (isDull(percent) ? "forecast__sense forecast__sense--dull" : "forecast__sense");
  return (
    <div className="forecast" data-testid="wait-forecast">
      <div className="forecast__head">
        <h3 className="forecast__heading">{t("wait.forecast")}</h3>
        <p className="forecast__legend">{t("wait.cover")}</p>
      </div>
      <div className="forecast__pick" data-testid="wait-strip" {...strip}>
        <input
          className="forecast__slider"
          type="range"
          min={WAIT_MIN_HOURS}
          max={WAIT_MAX_HOURS}
          step={1}
          value={hours}
          aria-label={t("wait.slider")}
          aria-valuetext={t("wait.hours", { count: hours })}
          onChange={(e) => setHours(clampWaitHours(Number(e.currentTarget.value)))}
        />
        <div className="forecast__strip" role="img" aria-label={t("wait.strip", { list })}>
          {spells.map((s) => (
            <span key={s.from} className={`forecast__spell forecast__spell--${s.weather}`} style={place(s)}>
              <svg className="forecast__icon" viewBox="0 0 16 16" aria-hidden="true">
                <path d={MARKS[s.weather]} />
              </svg>
            </span>
          ))}
          {cover.map((c) => (
            <span key={c.from} className="forecast__cover" style={place(c)} />
          ))}
          {ticks.map((at) => (
            <span key={at} className="forecast__tick" style={left(at)} />
          ))}
          <span className="forecast__mark" data-testid="wait-mark" style={{ left: `${along(hours * SECONDS_PER_HOUR)}%` }} />
        </div>
        <div className="forecast__scale" aria-hidden="true">
          {ticks.map((at) => (
            <span key={at} className="forecast__time" style={left(at)}>
              {clockAt(at).time}
            </span>
          ))}
        </div>
      </div>
      <p className="forecast__row" data-testid="wait-weather" aria-live="polite">
        <span>{t(sky, { time, weather: t(`wait.weather.${chosen.weather}`), end })}</span>
        <span>
          <span className={dull(chosen.sight)}>{t("wait.sight", { percent: chosen.sight })}</span>
          {" · "}
          <span className={dull(chosen.hearing)}>{t("wait.hearing", { percent: chosen.hearing })}</span>
        </span>
      </p>
    </div>
  );
};
