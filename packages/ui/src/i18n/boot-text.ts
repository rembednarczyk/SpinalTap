import type { Locale } from "@seki/core";
import { type BootKey, enBoot } from "./en/boot";
import { plBoot } from "./pl/boot";

/**
 * The boot's texts in each language (G-1277), on their own path (`@seki/ui/boot-text`): the page asks for the map's
 * tiles before the game's code and the rest of the catalog load, and says so when they do not come. Plain strings.
 */
export const BOOT_TEXT: Readonly<Record<Locale, Readonly<Record<BootKey, string>>>> = { en: enBoot, pl: plBoot };
