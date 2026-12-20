import { EMPTY_INPUT, type InputFrame, type InputPort } from "@seki/core";
import { type ButtonMode, type ButtonModes, DEFAULT_KEYMAP, DEFAULT_PAD_TUNING, DoubleTap, InputLatches, type KeyMap, type PadTuning, mapGamepad, mapKeyboardMouse, mergeFrames, signalPressed } from "./keymap";
import { PAD_LEFT_STICK, ShoulderSwitch } from "./shoulder-switch";
import { SignalStalk } from "./signal-stalk";
import { VirtualPad } from "./virtual-pad";
import { AimAssist } from "./aim-assist";
import { type MenuKey, PadMenuReader } from "./pad-menu";

/**
 * Look sensitivity per device (ADR-0072): mouse, touch and the pad each turn the view at their
 * own setting, so the app no longer scales the merged frame by one of them.
 */
export interface LookTuning {
  readonly mouse: number;
  readonly touch: number;
  readonly pad: PadTuning;
}

export const DEFAULT_LOOK_TUNING: LookTuning = { mouse: 1, touch: 1, pad: DEFAULT_PAD_TUNING };

const scaleLook = (frame: InputFrame, k: number): InputFrame => (k === 1 ? frame : { ...frame, lookYaw: frame.lookYaw * k, lookPitch: frame.lookPitch * k });

const MOUSE_SENSITIVITY = 0.0022;
/** Wheel travel (pixels) per weapon change: one notch of a regular mouse wheel. */
const WHEEL_NOTCH = 50;
/** Browsers emulate mouse events after a touch; ignore them for this long. */
const TOUCH_MOUSE_GUARD_MS = 800;

/**
 * InputPort for the browser: keyboard, mouse (pointer lock) and the first standard gamepad.
 * Mouse deltas and button edges accumulate between polls and are consumed by poll().
 */
export class BrowserInput implements InputPort {
  keymap: KeyMap = DEFAULT_KEYMAP;
  /** On-screen touch gamepad; merged with keyboard, mouse and physical pads. */
  readonly virtualPad = new VirtualPad();
  /** The TPP shoulder (G-275): the settings set its side and hear about a swap. */
  readonly shoulder = new ShoulderSwitch();
  /** Her car's indicator presses (ADR-0134 stage 4), outside the frame: the app hands them to the renderer. */
  readonly stalk = new SignalStalk();
  /** Aim assist for touch look (ADR-0072); the app feeds it the targets and applies its pull. */
  readonly aimAssist = new AimAssist();
  private lastTouchAt = -Infinity;
  private active = false;
  /** Set when pointer lock is refused (some embedded frames): mouse look then works on plain movement. */
  private lockUnavailable = false;
  /**
   * The browser answers a lock request with a promise, so the outcome comes from it and not from
   * pointerlockerror: Chromium also sends that for the refused raw-input option, before the plain
   * retry takes the lock (G-139).
   */
  private lockByPromise = false;
  /**
   * The game wants the lock: a release asked for while a request is still in flight (I pressed
   * just after the loading screen) is carried out when the browser grants it late (G-306).
   */
  private wantsLock = false;
  private readonly held = new Set<string>();
  private readonly pressed = new Set<string>();
  private yaw = 0;
  private pitch = 0;
  /** Whether the pointer was locked at the last mouse move. */
  private movedLocked = false;
  private padPrev: boolean[] = [];
  /** The pad read as menu keys (ADR-0107), gathered between `takeMenuKeys` calls. */
  private readonly padMenu = new PadMenuReader();
  private menuKeys: MenuKey[] = [];
  /** The pad's left stick went down in the last poll. */
  private padStick = false;
  /** B tapped twice dashes (ADR-0036). */
  private readonly padDash = new DoubleTap();
  private lastPoll: number | null = null;
  private readonly disposers: (() => void)[] = [];
  private readonly latches = new InputLatches();
  private modes: ButtonModes = { aim: "hold", crouch: "hold", sprint: "hold" };
  /** Wheel travel not yet turned into a notch (trackpads send many small deltas). */
  private wheel = 0;
  private lookTuning: LookTuning = DEFAULT_LOOK_TUNING;

  constructor(private readonly target: HTMLElement) {
    const on = <K extends keyof WindowEventMap>(type: K, fn: (e: WindowEventMap[K]) => void) => {
      window.addEventListener(type, fn);
      this.disposers.push(() => window.removeEventListener(type, fn));
    };
    on("keydown", (e) => {
      // Space jumps and Alt dashes in play: neither may scroll the page, press a focused button
      // or open the browser's menu bar.
      if (this.active && (e.code === "Space" || e.code === "AltLeft")) e.preventDefault();
      if (e.repeat) return;
      this.held.add(e.code);
      this.pressed.add(e.code);
    });
    on("keyup", (e) => this.held.delete(e.code));
    on("blur", () => this.held.clear());
    const onLockError = () => {
      if (!this.lockByPromise) this.lockUnavailable = true;
    };
    document.addEventListener("pointerlockerror", onLockError);
    this.disposers.push(() => document.removeEventListener("pointerlockerror", onLockError));
    const onLockChange = () => {
      if (this.locked && !this.wantsLock) document.exitPointerLock();
    };
    document.addEventListener("pointerlockchange", onLockChange);
    this.disposers.push(() => document.removeEventListener("pointerlockchange", onLockChange));
    on("touchstart", () => {
      this.lastTouchAt = performance.now();
    });
    on("mousedown", (e) => {
      if (!this.mouseActive || this.touchEmulated()) return;
      this.held.add(`Mouse${e.button}`);
      this.pressed.add(`Mouse${e.button}`);
    });
    on("mouseup", (e) => this.held.delete(`Mouse${e.button}`));
    // The right button aims; keep the browser's context menu away from the game canvas.
    const noMenu = (e: Event) => e.preventDefault();
    target.addEventListener("contextmenu", noMenu);
    this.disposers.push(() => target.removeEventListener("contextmenu", noMenu));
    // The wheel changes weapons; one notch per WHEEL_NOTCH of travel, and no page scroll in play.
    const onWheel = (e: WheelEvent) => {
      if (!this.active || !this.mouseActive) return;
      e.preventDefault();
      this.wheel += e.deltaMode === 1 ? e.deltaY * 40 : e.deltaY;
      if (Math.abs(this.wheel) < WHEEL_NOTCH) return;
      this.pressed.add(this.wheel > 0 ? "WheelDown" : "WheelUp");
      this.wheel = 0;
    };
    window.addEventListener("wheel", onWheel, { passive: false });
    this.disposers.push(() => window.removeEventListener("wheel", onWheel));
    on("mousemove", (e) => {
      // Chromium reports the move into pointer lock as one jump by minus the cursor's position
      // (half the screen from a centred button): not a turn of the view (G-046). It can come before pointerlockchange, so the lock is compared move to move.
      const locked = this.locked;
      const lockChanged = locked !== this.movedLocked;
      this.movedLocked = locked;
      if (lockChanged || !this.mouseActive || this.touchEmulated()) return;
      this.yaw += e.movementX * MOUSE_SENSITIVITY;
      this.pitch += e.movementY * MOUSE_SENSITIVITY;
    });
  }

  /** "hold" (default) or "toggle" for the aim button, from the settings (ADR-0019). */
  get aimMode(): ButtonMode {
    return this.modes.aim;
  }

  set aimMode(mode: ButtonMode) {
    this.setButtonModes({ ...this.modes, aim: mode });
  }

  /** Hold or toggle for aim, crouch and sprint, and whether a sprint stands her up from a crouch, from the control settings. */
  setButtonModes(modes: ButtonModes): void {
    this.modes = modes;
    this.latches.setModes(modes);
  }

  /** Each device's own look sensitivity (ADR-0072), applied before the frames merge. */
  setLookTuning(tuning: LookTuning): void {
    this.lookTuning = tuning;
  }

  /** When false (menus, dialogue) poll() returns an empty frame. */
  get enabled(): boolean {
    return this.active;
  }

  /**
   * Toggling drops buffered edges and mouse deltas, so the key that closed a menu or a
   * dialogue (e.g. E) does not leak into the first gameplay frame and reopen it.
   */
  set enabled(value: boolean) {
    if (value !== this.active) {
      this.clearBuffered();
      this.latches.reset();
      this.aimAssist.reset();
    }
    this.active = value;
  }

  get locked(): boolean {
    return document.pointerLockElement === this.target;
  }

  /** Mouse drives look and fire when locked, or always when the frame refuses pointer lock. */
  get mouseActive(): boolean {
    return this.locked || this.lockUnavailable;
  }

  requestPointerLock(): void {
    this.wantsLock = true;
    if (this.locked) return;
    try {
      // Some browsers return a promise that rejects when the request is refused.
      // Raw mouse input (no OS acceleration) where the browser offers it, like PC games read it.
      const r = (this.target.requestPointerLock as (o?: { unadjustedMovement?: boolean }) => unknown).call(this.target, { unadjustedMovement: true });
      if (r instanceof Promise) {
        this.lockByPromise = true;
        r.catch(() => {
          // Refused with the option (older Chromium, Linux without raw input): try without it,
          // unless a menu let go of the lock in the meantime.
          if (!this.wantsLock) return;
          try {
            const plain = this.target.requestPointerLock() as unknown;
            // Refused for want of a user gesture (a panel closed with Esc before the first click,
            // G-135): the next click asks again, so the lock stays available.
            if (plain instanceof Promise) plain.catch((e: unknown) => (this.lockUnavailable = !isNoGesture(e)));
          } catch {
            this.lockUnavailable = true;
          }
        });
      }
    } catch {
      this.lockUnavailable = true;
    }
  }

  releasePointerLock(): void {
    this.wantsLock = false;
    if (this.locked) document.exitPointerLock();
  }

  poll(): InputFrame {
    const now = performance.now();
    const dt = this.lastPoll === null ? 0 : Math.min(0.1, (now - this.lastPoll) / 1000);
    this.lastPoll = now;
    if (!this.active) {
      this.clearBuffered();
      this.readMenuPad(dt);
      // Menus and dialogue keep the side: a deflected shot still starts over the shoulder shown.
      return this.shoulder.left ? { ...EMPTY_INPUT, leftShoulder: true } : EMPTY_INPUT;
    }
    const mouse = this.lookTuning.mouse;
    const km = mapKeyboardMouse({ held: this.held, pressed: this.pressed }, { yaw: this.yaw * mouse, pitch: this.pitch * mouse }, this.keymap);
    const swapKey = this.keymap.swapShoulder.some((c) => this.pressed.has(c));
    this.stalk.feed(signalPressed(this.pressed, this.keymap));
    this.clearDeviceBuffers();
    // The touch pad consumes its own edges and look deltas while polling. Touch and pad look
    // stay apart up to here, each at its own sensitivity: the aim assist of ADR-0072 (stage 3)
    // slows these two frames, never the mouse, before they merge.
    const touch = scaleLook(this.virtualPad.poll(), this.lookTuning.touch);
    const pad = this.pollPad(dt);
    const withTouch = mergeFrames(km, this.aimAssist.slow(touch));
    const padLook = pad && this.aimAssist.slow(pad);
    // The touch fire button aims after the latches, so it never flips a toggled aim (ADR-0072).
    const latched = this.virtualPad.withFireAim(this.latches.apply(padLook ? mergeFrames(withTouch, padLook) : withTouch));
    // Sights raised from touch or the pad's LT pull to a target; from the mouse never (ADR-0072).
    this.aimAssist.observe(latched.aim, touch.aim || this.virtualPad.fireAims || pad?.aim === true);
    return this.shoulder.apply(latched, swapKey, pad !== null && this.padStick);
  }

  dispose(): void {
    for (const d of this.disposers) d();
  }

  private touchEmulated(): boolean {
    return performance.now() - this.lastTouchAt < TOUCH_MOUSE_GUARD_MS;
  }

  private clearBuffered(): void {
    this.virtualPad.flush();
    this.padDash.reset();
    this.wheel = 0;
    this.clearDeviceBuffers();
  }

  /** Keyboard edges and mouse deltas only. */
  private clearDeviceBuffers(): void {
    this.pressed.clear();
    this.yaw = 0;
    this.pitch = 0;
  }

  /**
   * The left stick for the dialogue wheel (ADR-0107 stage 2): `asKeys` false while a conversation
   * is up, so the stick points at a slot (`menuAim`) instead of stepping the highlight.
   */
  stickAsMenuKeys(asKeys: boolean): void {
    this.padMenu.stickAsKeys = asKeys;
  }

  /** Where the left stick points at the last poll, degrees, or null at rest (`stickAim`). */
  get menuAim(): number | null {
    return this.padMenu.aim;
  }

  /** The menu keys the pad pressed since the last call (ADR-0107): the app hands them to the UI. */
  takeMenuKeys(): MenuKey[] {
    const keys = this.menuKeys;
    this.menuKeys = [];
    return keys;
  }

  /**
   * The first standard pad, read as menu keys (ADR-0107). In menus it also keeps the buttons
   * held as the last ones seen, so the A that chose in a conversation is no jump once play resumes.
   */
  private readMenuPad(dt: number): Gamepad | null {
    const pad = typeof navigator.getGamepads === "function" ? (navigator.getGamepads().find((p) => p?.mapping === "standard") ?? null) : null;
    this.menuKeys.push(...this.padMenu.update(pad ? { buttons: pad.buttons.map((b) => b.pressed), axes: pad.axes } : null, dt));
    if (pad && !this.active) this.padPrev = pad.buttons.map((b) => b.pressed);
    return pad;
  }

  private pollPad(dt: number): InputFrame | null {
    const pad = this.readMenuPad(dt);
    if (!pad) return null;
    const buttons = pad.buttons.map((b) => b.pressed);
    const pressed = buttons.map((b, i) => b && !this.padPrev[i]);
    this.padPrev = buttons;
    this.padStick = pressed[PAD_LEFT_STICK] ?? false;
    const dash = this.padDash.update(pressed[1] ?? false, dt);
    const triggers = [pad.buttons[6]?.value ?? 0, pad.buttons[7]?.value ?? 0] as const;
    return mapGamepad({ axes: pad.axes, buttons, pressed, dash, triggers }, dt, this.lookTuning.pad);
  }
}

/** A pointer lock refused only because no user gesture was under way: worth asking again. */
const isNoGesture = (e: unknown): boolean => typeof e === "object" && e !== null && (e as { name?: unknown }).name === "NotAllowedError";
