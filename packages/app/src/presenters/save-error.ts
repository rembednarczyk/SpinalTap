import { CorruptSaveError, type Locale } from "@seki/core";
import { translate } from "@seki/ui";

/** An error in its own words; a database that did not answer (G-2003) has none, the toast's title says enough. */
export const errorWords = (error: unknown): string => {
  if (!(error instanceof DOMException && error.name === "TimeoutError")) return String(error);
  console.error(error);
  return "";
};

/**
 * Why a save failed, under the toast's title: one the persistence refused (it would not load, G-1874) in the language of
 * the moment, its reason in the console; any other error (a full or blocked storage) in its own words.
 */
export const saveErrorText = (locale: Locale, error: unknown): string => {
  if (!(error instanceof CorruptSaveError)) return errorWords(error);
  console.error(error);
  return translate(locale, "save.refused");
};
