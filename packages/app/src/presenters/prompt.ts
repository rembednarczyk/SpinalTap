import type { Locale } from "@seki/core";
import { DOOR_LOCKED_PROMPT, EXIT_SHUT_PROMPT, GRAB_PROMPT, NO_ROOM_PROMPT, SEARCH_PROMPT } from "@seki/sim";
import { type UiStore, patchUi } from "@seki/ui";
import { contentText } from "../content-text";
import type { Presenter } from "./context";

/** What the attack button does with the prompt's target, per prompt key: the grab's kill (ADR-0075). */
const HOLD_TEXT: Readonly<Record<string, string>> = { [GRAB_PROMPT]: "prompt.grab.kill" };
/** What holding the interact key does, per prompt key: a body with loot in it picked up (ADR-0119 E3). */
const LONG_TEXT: Readonly<Record<string, string>> = { [SEARCH_PROMPT]: "prompt.body.hold-carry" };
/** The prompts that say why the key does nothing: the HUD names no key for them (G-2171). */
const REFUSALS: ReadonlySet<string> = new Set([EXIT_SHUT_PROMPT, NO_ROOM_PROMPT, DOOR_LOCKED_PROMPT]);

/** The prompt and its attack-button action in `locale`, for the UI store. */
const promptState = (locale: Locale, key: string | null) => {
  const hold = key === null ? undefined : HOLD_TEXT[key];
  const long = key === null ? undefined : LONG_TEXT[key];
  return {
    prompt: key === null ? null : contentText(locale, key),
    promptRefused: key !== null && REFUSALS.has(key),
    promptHold: hold ? contentText(locale, hold) : null,
    promptLong: long ? contentText(locale, long) : null,
  };
};

/** Puts the prompt of `key` (none: `null`) on the HUD in the player's language of the moment. */
export const showPrompt = (ui: UiStore, key: string | null): void => patchUi(ui, promptState(ui.getState().settings.locale, key));

/**
 * The interaction prompt (ADR-0056): the simulation names it by key, the HUD gets it in the
 * player's language, and a language change rewrites the prompt on screen at once. A grab's
 * prompt (ADR-0075) comes with its second action: the interact key knocks out, the attack button kills;
 * a body with loot in it (ADR-0119 E3) with what a hold of the key does: a press searches, a hold picks up.
 */
export const presentPrompt: Presenter = ({ bus, ui }) => {
  let key: string | null = null;
  let shownIn: Locale = ui.getState().settings.locale;
  return [
    bus.on("InteractionFocusChanged", (e) => {
      key = e.prompt;
      shownIn = ui.getState().settings.locale;
      patchUi(ui, promptState(shownIn, key));
    }),
    ui.subscribe((s) => {
      if (s.settings.locale === shownIn) return;
      shownIn = s.settings.locale;
      // A panel hid the prompt (prompt: null): it stays hidden until the panel closes (`Focus.settle`).
      if (key !== null && s.prompt !== null) patchUi(ui, promptState(shownIn, key));
    }),
  ];
};
