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

/**
 * Why a load failed, under the toast's title: a damaged file, or one read whole that no game comes of (`read`: ink that
 * will not load, a simulation that cannot be built) in the language of the moment, the latter's reason in the console
 * (G-2008); a storage that could not be read in its own words.
 */
export const loadErrorText = (locale: Locale, error: unknown, read: boolean): string => {
  if (error instanceof CorruptSaveError) return translate(locale, "save.corruptFile");
  if (!read) return errorWords(error);
  console.error(error);
  return translate(locale, "save.notRestored");
};
