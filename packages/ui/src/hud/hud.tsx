import { type CSSProperties, useEffect, useState } from "react";
import { keyLabel } from "../menus/key-label";
import { type ControlBindingVm, DEFAULT_HORIZONTAL_FOV, hipVerticalFov } from "../store/ui-store";
import { MoneyText } from "../i18n/money-text";
import { type Translate } from "../i18n/t";
import { useT } from "../i18n/use-t";
import { useUi, useWaitIntents } from "../use-ui";
import { AbilityWidget } from "./ability-widget";
import { Minimap } from "./minimap";
import { WeaponStrip } from "./weapon-strip";
import type { TouchPadSink } from "../touch/touch-pad-sink";
import { DamageNumbers } from "./damage-numbers";
import { ScannerHud } from "./scanner";
import { DetectionRing, HeatStars } from "./stealth";
import { PhoneNotice } from "../phone/phone";
import { BuffIcons, DashIcon, DisguiseBadge, OverPoolBadge } from "./body-hud";
import { useViewportAspect } from "./use-viewport-aspect";
import { useRecentChange } from "./use-recent-change";
import { XpHud } from "./xp-hud";
import { ObjectiveCard } from "./objective-card";
import { VehicleDash } from "./vehicle-dash";

/** Default vertical field of view of the game camera at 16:9 in radians (engine CameraRig, ADR-0049; the settings and the screen change it). */
export const HUD_CAMERA_FOV = hipVerticalFov(DEFAULT_HORIZONTAL_FOV, 16 / 9);

/**
 * Aim cone half-angle -> tick offset as a share of half the viewport height. `zoom` is the
 * current field of view as a share of the hip one (aiming down sights narrows it).
 */
export const spreadToScreen = (spread: number, zoom = 1, fov = HUD_CAMERA_FOV): number => Math.tan(Math.max(0, spread)) / Math.tan((fov * zoom) / 2);

/**
 * Four ticks that sit where the aim cone meets the screen: they spread apart while moving
 * and after shots, and pull in while crouched or aiming down sights. A melee guard turns them
 * into a bracket. A confirmed hit flashes them, a head hit red. A critical hit adds an amber
 * cross, a kill a larger white one with a ring (shape as well as colour). On touch with a fire
 * button that only fires (ADR-0072), a ring round the ticks says the sights stay up after the tap.
 */
const Crosshair = ({ touch }: { touch: boolean }) => {
  const hit = useUi((s) => s.hitMarker);
  const zone = useUi((s) => s.hitZone);
  const kind = useUi((s) => s.hitKind);
  const spread = useUi((s) => s.aimSpread);
  const crouched = useUi((s) => s.crouched);
  const aiming = useUi((s) => s.aiming);
  const zoom = useUi((s) => s.aimZoom);
  const blocking = useUi((s) => s.blocking);
  const adsRing = useUi((s) => touch && s.aiming && s.settings.touchFire === "separate");
  // The camera's hip field of view follows the settings and the screen's proportions (ADR-0049).
  const fov = hipVerticalFov(
    useUi((s) => s.settings.horizontalFov),
    useViewportAspect(),
  );
  const [flash, setFlash] = useState<"hit" | "head" | null>(null);
  const [mark, setMark] = useState<"crit" | "kill" | null>(null);
  useEffect(() => {
    if (hit === 0) return;
    const head = zone === "head";
    setFlash(head ? "head" : "hit");
    setMark(kind === "hit" ? null : kind);
    const t = setTimeout(
      () => {
        setFlash(null);
        setMark(null);
      },
      kind === "kill" ? 360 : head || kind === "crit" ? 220 : 120,
    );
    return () => clearTimeout(t);
  }, [hit, zone, kind]);
  const cls = [
    "crosshair",
    crouched && "crosshair--crouched",
    aiming && "crosshair--aiming",
    blocking && "crosshair--guard",
    flash && "crosshair--hit",
    flash === "head" && "crosshair--head",
    mark && `crosshair--${mark}`,
  ]
    .filter(Boolean)
    .join(" ");
  const style = { "--spread": spreadToScreen(spread, zoom, fov).toFixed(4) } as CSSProperties;
  return (
    <div className={cls} style={style} data-testid="crosshair" data-spread={spread.toFixed(3)}>
      <span className="crosshair__tick crosshair__tick--top" />
      <span className="crosshair__tick crosshair__tick--bottom" />
      <span className="crosshair__tick crosshair__tick--left" />
      <span className="crosshair__tick crosshair__tick--right" />
      {(flash === "head" || mark) && <span className="crosshair__x" data-testid={`hit-${mark ?? "head"}`} />}
      {mark === "kill" && <span className="crosshair__ring" />}
      {adsRing && <span className="crosshair__ads" data-testid="ads-ring" />}
    </div>
  );
};

const HurtVignette = () => {
  const hurt = useUi((s) => s.hurtFlash);
  return hurt > 0 ? <div key={hurt} className="hurt-vignette" /> : null;
};

/** Game time of day, e.g. "Day 2 · night 01:40". */
const Clock = () => {
  const clock = useUi((s) => s.clock);
  const day = useUi((s) => s.day);
  const phase = useUi((s) => s.dayPhase);
  const t = useT();
  const { openWait } = useWaitIntents();
  if (!clock) return null;
  // A tap or a click on the clock opens the wait window (the user's idea, 13.11): on the phone there is no key for it.
  return (
    <button
      type="button"
      className={`hud__clock hud__clock--${phase}`}
      data-testid="clock"
      aria-label={`${t("clock.label")}: ${t("clock.openWait")}`}
      onClick={openWait}
    >
      <span className="hud__clock-day">{t("clock.day", { day })}</span>
      <span className="hud__clock-phase">{t(`clock.phase.${phase}`)}</span>
      <span className="hud__clock-time">{clock}</span>
    </button>
  );
};

/** The first key bound to a control, as a label, or `fallback` before the bindings arrive. */
const keyOf = (controls: readonly ControlBindingVm[], action: string, fallback: string, t: Translate): string => {
  const code = controls.find((c) => c.action === action)?.codes[0];
  return code ? keyLabel(code, t) : fallback;
};

/** A first-run hint: the keys to press and what they do, low in the middle of the screen. */
const Hint = () => {
  const t = useT();
  const hint = useUi((s) => s.hint);
  if (!hint) return null;
  return (
    <div className="hud__hint" data-testid="hint" key={hint.id}>
      {hint.keys.map((k) => (
        <kbd key={k}>{keyLabel(k, t)}</kbd>
      ))}
      <span className="hud__hint-text">{hint.text}</span>
    </div>
  );
};

export { withoutKeyHints } from "./objective-card";

export const Hud = ({ touch }: { touch?: TouchPadSink | undefined } = {}) => {
  const t = useT();
  const hp = useUi((s) => s.hp);
  const maxHp = useUi((s) => s.maxHp);
  const eddies = useUi((s) => s.eddies);
  const alias = useUi((s) => s.alias);
  const cameraMode = useUi((s) => s.cameraMode);
  const prompt = useUi((s) => s.prompt);
  const refused = useUi((s) => s.promptRefused);
  const promptHold = useUi((s) => s.promptHold);
  const promptLong = useUi((s) => s.promptLong);
  const vehicle = useUi((s) => s.vehicle);
  const controls = useUi((s) => s.controls);
  const combat = useUi((s) => s.combat);
  const always = useUi((s) => s.settings.hudAlwaysShow);
  const hpPct = Math.max(0, Math.min(100, (hp / Math.max(1, maxHp)) * 100));
  // Contextual HUD (Cyberpunk 2.1): out of combat and at full health the bar steps aside.
  // A disguise keeps the bar up: the role badge sits next to it (ADR-0035).
  const disguised = useUi((s) => s.disguise !== null);
  // So does cyberware over the pool (ADR-0059, stage 3c): the mark says implants are off.
  const overPool = useUi((s) => s.capacity !== null && s.capacity.used > s.capacity.max);
  // XP that just came in shows its bar a moment (ADR-0059, stage 7); a level up flashes it.
  const gained = useRecentChange(useUi((s) => s.xpGains), 4000);
  const levelUp = useRecentChange(useUi((s) => s.levelUps), 2500);
  const calm = !always && !combat && hp >= maxHp && !disguised && !overPool && !gained;

  return (
    <div className="hud ui-layer" data-testid="hud">
      <HurtVignette />
      <Crosshair touch={!!touch} />
      <DetectionRing />
      <DamageNumbers />
      <div className={`hud__identity${calm ? " hud__identity--calm" : ""}`} data-testid="identity">
        <div className="hud__name">{alias ?? "???"}</div>
        <div className="hud__hp" aria-label={t("hud.health")}>
          <div className={`hud__hp-fill${hpPct < 30 ? " hud__hp-fill--low" : ""}`} style={{ width: `${hpPct}%` }} />
        </div>
        <div className="hud__stats">
          <div className="hud__hp-label">
            {Math.ceil(hp)} / {maxHp}
          </div>
          <XpHud up={levelUp} />
        </div>
        <DisguiseBadge />
        <OverPoolBadge />
      </div>
      <BuffIcons />
      <div className="hud__wallet" data-testid="eddies">
        <MoneyText amount={eddies} />
      </div>
      <Clock />
      <ObjectiveCard touch={!!touch} />
      <HeatStars />
      <AbilityWidget />
      <DashIcon />
      <WeaponStrip pad={touch} />
      <Minimap />
      <div className="hud__camera">
        {cameraMode} · [{keyOf(controls, "toggleCamera", "V", t)}]
      </div>
      {/* At the wheel (ADR-0097 §3): the speed, the gear, the revs and the assists. */}
      {vehicle && <VehicleDash vehicle={vehicle} />}
      {prompt && (
        <div className={`hud__prompt${refused ? " hud__prompt--refused" : ""}`} data-testid="prompt">
          <span className="hud__prompt-action" data-testid="prompt-main">
            {!touch && !refused && <kbd>{keyOf(controls, "interact", "E", t)}</kbd>} {prompt}
          </span>
          {promptHold && (
            // A second action on the same target (ADR-0075), the attack button's: as loud as the first.
            <>
              <span className="hud__prompt-sep">{" · "}</span>
              <span className="hud__prompt-action" data-testid="prompt-hold">
                {!touch && <kbd>{keyOf(controls, "fire", "LMB", t)}</kbd>} {promptHold}
              </span>
            </>
          )}
          {promptLong && (
            // What a hold of the same key does (ADR-0119 E3): a body with loot in it picked up.
            <>
              <span className="hud__prompt-sep">{" · "}</span>
              <span className="hud__prompt-action" data-testid="prompt-long">
                {!touch && <kbd>{keyOf(controls, "interact", "E", t)}</kbd>} {promptLong}
              </span>
            </>
          )}
        </div>
      )}
      <Hint />
      <ScannerHud touch={!!touch} />
      <PhoneNotice touch={!!touch} />
    </div>
  );
};
