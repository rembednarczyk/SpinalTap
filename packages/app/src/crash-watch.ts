import { type UiStore, translate } from "@seki/ui";
import { pushToastTimed } from "./controllers/shared";

/** The part of `window` the crash watch reads; tests pass a fake. */
export interface CrashWindow {
  addEventListener(type: "error" | "unhandledrejection", listener: (e: Event) => void): void;
  removeEventListener(type: "error" | "unhandledrejection", listener: (e: Event) => void): void;
}

/** The canvas events of a lost and restored WebGL context. */
export interface CrashCanvas {
  addEventListener(type: "webglcontextlost" | "webglcontextrestored", listener: () => void): void;
  removeEventListener(type: "webglcontextlost" | "webglcontextrestored", listener: () => void): void;
}

export type CrashReport = { readonly kind: "error"; readonly message: string } | { readonly kind: "context-lost" } | { readonly kind: "context-restored" };

/** One error notice per this many milliseconds: a failing frame loop would throw every frame. */
export const CRASH_NOTICE_MS = 10_000;

const messageOf = (e: Event): string => {
  const reason = (e as Event & { reason?: unknown }).reason;
  const error = (e as Event & { error?: unknown; message?: unknown }).error ?? reason;
  if (error instanceof Error) return error.message;
  const message = (e as Event & { message?: unknown }).message;
  if (typeof message === "string" && message !== "") return message;
  return typeof error === "string" ? error : "unknown error";
};

/**
 * Tells the player when the game broke instead of leaving a frozen or black screen (gap audit,
 * Technika): uncaught errors and rejected promises, at most one notice per `CRASH_NOTICE_MS`, and the
 * WebGL context lost and restored on a phone under memory pressure. `now` is the page clock; this
 * lives in the app, outside the simulation. Returns the unbinding.
 */
export const bindCrashWatch = (win: CrashWindow, canvas: CrashCanvas, now: () => number, report: (r: CrashReport) => void): (() => void) => {
  let last = Number.NEGATIVE_INFINITY;
  const onError = (e: Event) => {
    const t = now();
    if (t - last < CRASH_NOTICE_MS) return;
    last = t;
    report({ kind: "error", message: messageOf(e) });
  };
  const lost = () => report({ kind: "context-lost" });
  const restored = () => report({ kind: "context-restored" });
  win.addEventListener("error", onError);
  win.addEventListener("unhandledrejection", onError);
  canvas.addEventListener("webglcontextlost", lost);
  canvas.addEventListener("webglcontextrestored", restored);
  return () => {
    win.removeEventListener("error", onError);
    win.removeEventListener("unhandledrejection", onError);
    canvas.removeEventListener("webglcontextlost", lost);
    canvas.removeEventListener("webglcontextrestored", restored);
  };
};

/** The notices of the crash watch, in the player's language. On a stopped game (`game-stop.ts`) its window has told more. */
export const crashNotice = (ui: UiStore, version: string): ((r: CrashReport) => void) => (r) => {
  const { settings, stopped } = ui.getState();
  const { locale } = settings;
  if (stopped !== null) return;
  if (r.kind === "error") pushToastTimed(ui, "system", translate(locale, "crash.error"), translate(locale, "crash.errorText", { message: r.message, version }), true);
  else if (r.kind === "context-lost") pushToastTimed(ui, "system", translate(locale, "crash.contextLost"), translate(locale, "crash.contextLostText"), true);
  else pushToastTimed(ui, "system", translate(locale, "crash.contextRestored"));
};

/**
 * Hands an error to the page as one nobody caught: the browser writes it to the console with its stack, and the crash
 * watch and the browser tests hear of it the way they hear of every other.
 */
export const throwLater = (error: unknown): void =>
  queueMicrotask(() => {
    throw error;
  });

/**
 * Errors in the UI's drawing (G-2190), for React's root: caught by the part they broke (`Part`), they would go no
 * further than React's own entry in the console. Handed to the page they reach the console with their stack and the
 * player as every other error; one per `CRASH_NOTICE_MS`, a part drawn again and again would say the same.
 */
export const uiErrors = (now: () => number, report: (error: unknown) => void = throwLater): ((error: unknown) => void) => {
  let last = Number.NEGATIVE_INFINITY;
  return (error) => {
    const at = now();
    if (at - last < CRASH_NOTICE_MS) return;
    last = at;
    report(error);
  };
};
