import { useEffect } from "react";
import { useUi } from "../use-ui";
import "./ui-glitch.css";

/**
 * Interface glitches (decision of the user 5.12): PodRcr's malfunction effect (`src/ui/hud/hudEvents.css`
 * there: the HUD tears sideways in steps, its colour channels split red and cyan, thin bands jump down the
 * screen) in small, as feedback on the interface. A click or a tap on a control gives it a short burst
 * (HIT_MS); a window coming up (a screen, a dialog, the job's card, a conversation) gets a longer one with a
 * band over it (OPEN_MS). Only the overlay's DOM moves, nothing of the 3D scene.
 *
 * Pattern: UI feedback in the spirit of "juice" (Jonasson and Purho, "Juice it or lose it", 2012) with one
 * delegated listener at the document (event delegation) and a MutationObserver for the windows, so no panel
 * has to know about it. Unlike PodRcr's class on the HUD, the burst is a Web Animations API animation with
 * `composite: "add"`: it adds to whatever transform, translate and filter the element already has (centred
 * windows, entry animations) and leaves no class behind. Off in the settings or under "Reduce flashes"; the
 * system's reduced motion keeps only the colour split, as PodRcr does.
 */

/** What a click glitches: the overlay's controls. */
export const GLITCH_TARGETS = 'button, [role="button"], [role="tab"], [role="menuitem"], [role="option"], [role="switch"], a[href]';

/** What glitches as it comes up: the menu screens, the settings (a view of the title and pause screens), the dialogs and sheets over the game, the job's card, a conversation. */
export const GLITCH_WINDOWS = '.screen, .settings, [role="dialog"], [role="alertdialog"], .debrief, .dialogue';

/** A click's burst, ms (decision 5.12: a short flash of about 150-250 ms). */
export const HIT_MS = 180;

/** A window's burst, ms. */
export const OPEN_MS = 240;

const RED = "rgba(255, 40, 70, 0.8)";
const CYAN = "rgba(40, 220, 255, 0.8)";

/** The colour channels pulled `px` apart, red to the left and cyan to the right (PodRcr's `malf-split`). */
const split = (px: number): string => `drop-shadow(${-px}px 0 ${RED}) drop-shadow(${px}px 0 ${CYAN})`;

/** Each step holds till the next one: the jumps of PodRcr's `steps(1)`, no sliding between them. */
const STEP = "steps(1, end)";

/**
 * The burst's frames, added to the element's own values. With motion: jumps of up to 4 px (PodRcr's tear goes
 * to 11 px over seconds; a click's flash stays small) under a split of 1-3 px. Without it: the split alone.
 */
export const glitchKeyframes = (motion: boolean): Keyframe[] =>
  motion
    ? [
        { offset: 0, translate: "0px 0px", filter: split(2), easing: STEP },
        { offset: 0.2, translate: "-4px 0px", filter: split(3), easing: STEP },
        { offset: 0.45, translate: "3px 1px", filter: split(1), easing: STEP },
        { offset: 0.7, translate: "-2px 0px", filter: split(2), easing: STEP },
        { offset: 1, translate: "0px 0px", filter: "none" },
      ]
    : [
        { offset: 0, filter: split(2), easing: STEP },
        { offset: 1, filter: "none" },
      ];

const animatable = (el: Element): el is HTMLElement => typeof (el as HTMLElement).animate === "function";

/** The burst running on each element. */
const running = new WeakMap<Element, Animation>();

/**
 * One burst on `el`; nothing where the browser has no Web Animations (old engines, jsdom). A new burst replaces
 * the one still running: added to each other, a few skips within one frame (taps on a slow phone, a test) stacked
 * their drop-shadows, and a frame under that many filters took minutes under SwiftShader.
 */
export const glitch = (el: Element, ms: number, motion: boolean): void => {
  if (!animatable(el)) return;
  running.get(el)?.cancel();
  running.set(el, el.animate(glitchKeyframes(motion), { duration: ms, composite: "add" }));
};

/** A band of interference across a window coming up (PodRcr's `malf-band`), gone when its run ends. */
const band = (doc: Document, el: Element): void => {
  const box = el.getBoundingClientRect();
  if (box.width === 0 || box.height === 0) return;
  const b = doc.createElement("div");
  b.className = "ui-glitch-band";
  b.setAttribute("aria-hidden", "true");
  Object.assign(b.style, { left: `${box.left}px`, top: `${box.top}px`, width: `${box.width}px`, height: `${box.height}px` });
  b.addEventListener("animationend", () => b.remove(), { once: true });
  doc.body.append(b);
  doc.defaultView?.setTimeout(() => b.remove(), OPEN_MS + 100);
};

/**
 * A burst asked for by a control (ADR-0124 §4, a skipped line of a conversation): the jump and the split
 * on `el` with a band of interference over it, a window's length for a `long` one (skipped to the end).
 * The caller checks the setting; reduced motion keeps only the split.
 */
export const glitchBurst = (doc: Document, el: Element, long: boolean): void => {
  const motion = prefersMotion(doc);
  glitch(el, long ? OPEN_MS : HIT_MS, motion);
  if (motion) band(doc, el);
};

/** The window a node brings up: the node itself or the outermost window inside it. */
const windowIn = (node: Node): Element | null => {
  if (!(node instanceof Element)) return null;
  return node.matches(GLITCH_WINDOWS) ? node : node.querySelector(GLITCH_WINDOWS);
};

const prefersMotion = (doc: Document): boolean => !(doc.defaultView?.matchMedia?.("(prefers-reduced-motion: reduce)").matches ?? false);

/**
 * Listens on `doc` till the returned function is called: clicks on controls (in the capture phase, before a
 * click hides the control) and windows added to the page. A disabled control does not glitch.
 */
export const startUiGlitch = (doc: Document): (() => void) => {
  const onClick = (e: Event) => {
    const target = e.target instanceof Element ? e.target.closest(GLITCH_TARGETS) : null;
    if (!target || target.matches(":disabled, [aria-disabled='true']")) return;
    glitch(target, HIT_MS, prefersMotion(doc));
  };
  const observer = new MutationObserver((records) => {
    for (const r of records) {
      for (const node of r.addedNodes) {
        const win = windowIn(node);
        if (!win) continue;
        const motion = prefersMotion(doc);
        glitch(win, OPEN_MS, motion);
        if (motion) band(doc, win);
      }
    }
  });
  doc.addEventListener("click", onClick, true);
  observer.observe(doc.body, { childList: true, subtree: true });
  return () => {
    doc.removeEventListener("click", onClick, true);
    observer.disconnect();
  };
};

/** The glitches while the setting is on and "Reduce flashes" is off. */
export const UiGlitch = () => {
  const on = useUi((s) => s.settings.uiGlitch && !s.settings.reduceFlashes);
  useEffect(() => (on ? startUiGlitch(document) : undefined), [on]);
  return null;
};
