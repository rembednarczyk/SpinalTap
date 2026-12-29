import type { UiState } from "../store/ui-store";

/** No window: drawn as long as there is something to draw, with no way out to close it by. */
const never = (): boolean => false;

/** The parts of the page, and whether each is a window up now: one with a way out, which closes it when it fails. */
export const UP = {
  hud: never,
  touch: never,
  toasts: never,
  notice: never,
  ride: never,
  radio: never,
  title: never,
  loading: never,
  dead: never,
  look: never,
  keys: never,
  dialogue: (s) => s.dialogue !== null,
  shop: (s) => s.shopOpen,
  loot: (s) => s.loot !== null,
  character: (s) => s.characterTab !== null,
  debrief: (s) => s.debrief !== null,
  phone: (s) => s.phoneOpen,
  breach: (s) => s.breach !== null,
  metro: (s) => s.metroMap !== null,
  wait: (s) => s.wait !== null,
  endScreen: (s) => s.endScreen !== null,
  pause: (s) => s.screen === "paused",
} as const satisfies Record<string, (s: UiState) => boolean>;

export type UiPartId = keyof typeof UP;
