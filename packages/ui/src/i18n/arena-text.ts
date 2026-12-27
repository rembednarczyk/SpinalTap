import type { Locale } from "@seki/core";
import { type ArenaKey, enArena } from "./en/arena";
import { plArena } from "./pl/arena";

/** The arena panel's texts in each language (ADR-0144), on their own path (`@seki/ui/arena-text`): the game does not load them. Plain strings. */
export const ARENA_TEXT: Readonly<Record<Locale, Readonly<Record<ArenaKey, string>>>> = { en: enArena, pl: plArena };
