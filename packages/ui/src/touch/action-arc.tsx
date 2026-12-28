import { useEffect, useState } from "react";
import { useT } from "../i18n/use-t";
import type { WeaponStripVm } from "../store/ui-store";
import { useHackIntents, useUi } from "../use-ui";
import { PadButtonView, swallowGhostClick, touchGuards } from "./pad-button";
import type { TouchPadSink } from "./touch-pad-sink";

/** The slot after the active one that holds a weapon, or null when there is no other (ADR-0035). */
export const nextWeaponKey = (weapons: WeaponStripVm | null): 1 | 2 | 3 | null => {
  if (!weapons) return null;
  const i = weapons.slots.findIndex((s) => s.slot === weapons.active);
  for (let n = 1; n < weapons.slots.length; n++) {
    const s = weapons.slots[(i + n) % weapons.slots.length];
    if (s?.name) return s.key;
  }
  return null;
};

/**
 * Secondary actions in an arc around the fire button (ADR-0035): reload, the scanner, the dash
 * and "more", which unfolds the rest. Each target is at least 44 CSS px. The dash is a button of
 * the virtual pad (ADR-0036); the scanner goes through the hack intents.
 */
export const ActionArc = ({ pad, more, onMore }: { pad: TouchPadSink; more: boolean; onMore: () => void }) => {
  const t = useT();
  const hack = useHackIntents();
  const scanning = useUi((s) => s.scanning);
  const dashReady = useUi((s) => (s.dash ? s.dash.cooldown <= 0 : true));
  return (
    <div className="touch__arc" data-testid="touch-arc">
      <PadButtonView pad={pad} button="reload" label="R" hint={t("touch.reload")} className="touch__btn--arc touch__btn--arc-1" testId="touch-reload" />
      {/* A toggle on touch; a tap on a hack in the scanner list uploads it. */}
      <button
        type="button"
        aria-label={t("touch.scanner")}
        aria-pressed={scanning}
        data-testid="touch-scan"
        className={`touch__btn touch__btn--arc touch__btn--arc-2 touch__btn--scan${scanning ? " touch__btn--on" : ""}`}
        onPointerDown={(e) => {
          swallowGhostClick(e);
          hack.setScan(!scanning);
        }}
        {...touchGuards}
      >
        ◈
      </button>
      <PadButtonView pad={pad} button="dash" label="»" hint={t("touch.dash")} className={`touch__btn--arc touch__btn--arc-3${dashReady ? "" : " touch__btn--cooling"}`} testId="touch-dash" />
      <button
        type="button"
        aria-label={more ? t("touch.less") : t("touch.more")}
        aria-expanded={more}
        data-testid="touch-more"
        className={`touch__btn touch__btn--arc touch__btn--arc-4${more ? " touch__btn--on" : ""}`}
        onPointerDown={(e) => {
          swallowGhostClick(e);
          onMore();
        }}
        {...touchGuards}
      >
        ⋯
      </button>
    </div>
  );
};

/** Crouch is a toggle on touch: one tap holds the pad button down, the next lets it go. */
const CrouchToggle = ({ pad, on, setOn }: { pad: TouchPadSink; on: boolean; setOn: (on: boolean) => void }) => {
  const t = useT();
  const crouched = useUi((s) => s.crouched);
  return (
    <button
      type="button"
      aria-label={t("touch.crouch")}
      aria-pressed={on}
      data-testid="touch-crouch"
      className={`touch__btn touch__btn--more${on || crouched ? " touch__btn--on" : ""}`}
      onPointerDown={(e) => {
        e.currentTarget.setPointerCapture?.(e.pointerId);
        if (on) pad.release("crouch");
        else pad.press("crouch");
        setOn(!on);
      }}
      {...touchGuards}
    >
      C
    </button>
  );
};

/**
 * What the "more" button unfolds (ADR-0035): the medkit with its count, the next weapon, crouch,
 * the camera and the holster, in one row left of the cluster. Crouch state lives with the
 * controls, so folding the row does not lose it.
 */
export const MoreActions = ({ pad, crouchOn, setCrouchOn }: { pad: TouchPadSink; crouchOn: boolean; setCrouchOn: (on: boolean) => void }) => {
  const t = useT();
  const weapons = useUi((s) => s.weapons);
  const medkits = useUi((s) => s.medkits);
  const next = nextWeaponKey(weapons);
  return (
    <div className="touch__more" data-testid="touch-more-actions">
      <PadButtonView
        pad={pad}
        button="useItem"
        label={
          <>
            +<span className="touch__badge">{medkits}</span>
          </>
        }
        hint={t("touch.medkit", { count: medkits })}
        className="touch__btn--more touch__btn--h"
      />
      <button
        type="button"
        aria-label={t("touch.nextWeapon")}
        data-testid="touch-weapon"
        disabled={next === null}
        className="touch__btn touch__btn--more"
        onPointerDown={() => next !== null && pad.selectWeaponSlot(next)}
        {...touchGuards}
      >
        ⇄
      </button>
      <CrouchToggle pad={pad} on={crouchOn} setOn={setCrouchOn} />
      <PadButtonView pad={pad} button="toggleCamera" label="V" hint={t("touch.camera")} className="touch__btn--more" />
      <PadButtonView pad={pad} button="toggleWeapon" label="X" hint={t("touch.holster")} className="touch__btn--more" />
    </div>
  );
};

/** How long "Use" stays after the prompt goes, so a target at the edge of reach does not make it blink. */
export const USE_LINGER_MS = 600;

/** The prompt, held for `USE_LINGER_MS` after it goes away; a new prompt shows at once. None at once for a refusal: the HUD says it (G-2171). */
const useLingeringPrompt = (): string | null => {
  const prompt = useUi((s) => (s.promptRefused ? null : s.prompt));
  const refusal = useUi((s) => s.promptRefused && s.prompt !== null);
  const [held, setHeld] = useState<string | null>(prompt);
  useEffect(() => {
    if (prompt) {
      setHeld(prompt);
      return;
    }
    if (refusal) {
      setHeld(null);
      return;
    }
    const t = setTimeout(() => setHeld(null), USE_LINGER_MS);
    return () => clearTimeout(t);
  }, [prompt, refusal]);
  return refusal ? null : (prompt ?? held);
};

/**
 * The contextual "Use" button (ADR-0035): there only while something can be used, and it
 * names what (the prompt) instead of showing a key.
 */
export const UseButton = ({ pad }: { pad: TouchPadSink }) => {
  const t = useT();
  const prompt = useLingeringPrompt();
  // What a hold does (ADR-0119 E3), on its own line: the prompt's line is cut at the pill's width.
  const long = useUi((s) => (s.prompt ? s.promptLong : null));
  if (!prompt) return null;
  return (
    <PadButtonView
      pad={pad}
      button="interact"
      label={
        <>
          <span className="touch__use-verb">{t("touch.use")}</span>
          <span className="touch__use-what">{prompt}</span>
          {long && <span className="touch__use-what touch__use-long" data-testid="touch-use-long">{long}</span>}
        </>
      }
      hint={t("touch.interact", { what: prompt })}
      className="touch__btn--use touch__btn--hot"
      testId="touch-use"
    />
  );
};

/**
 * The fire button (ADR-0035). While the prompt has a second action for it (the grab's kill,
 * ADR-0075) it names that action under the dot, as "Use" names the prompt: no new button.
 */
export const FireButton = ({ pad }: { pad: TouchPadSink }) => {
  const t = useT();
  const action = useUi((s) => (s.prompt ? s.promptHold : null));
  const label = action ? (
    <>
      <span>●</span>
      <span className="touch__use-what touch__fire-what">{action}</span>
    </>
  ) : (
    "●"
  );
  const hint = action ? t("touch.fireAction", { what: action }) : t("touch.fire");
  return <PadButtonView pad={pad} button="fire" label={label} hint={hint} className={`touch__btn--fire${action ? " touch__btn--fire-act" : ""}`} lookToo testId="touch-fire" />;
};
