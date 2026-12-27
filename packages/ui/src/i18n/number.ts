import type { Locale } from "@seki/core";
import { useUi } from "../use-ui";

/**
 * Numbers in the player's language (ADR-0056): `pl-PL` as the panels always wrote them (a comma
 * for decimals, a space between thousands from 10 000), `en-US` in English.
 */
const TAG: Readonly<Record<Locale, string>> = { en: "en-US", pl: "pl-PL" };

/** Building a format takes about 20 µs and using one under 1 µs, and a clock on the HUD asks every frame: one is kept for each language and options. */
const FORMATS = new Map<string, Intl.NumberFormat>();

export const formatNumber = (locale: Locale, n: number, options?: Intl.NumberFormatOptions): string => {
  const key = `${locale}${options ? JSON.stringify(options) : ""}`;
  let format = FORMATS.get(key);
  if (!format) FORMATS.set(key, (format = new Intl.NumberFormat(TAG[locale], options)));
  return format.format(n);
};

/** Exactly one decimal, for `formatNumber`: the seconds of a clock, the kilometres of a route ("1,0", "1.0"). */
export const ONE_DECIMAL: Intl.NumberFormatOptions = { minimumFractionDigits: 1, maximumFractionDigits: 1 };

/** The sign of the city's money, zloty, the same in both languages (G-2023); after the number, as Poles write it. */
export const CURRENCY = "zł";

/** A whole amount with its thousands always grouped: "1 240" in Polish, "1,240" in English. */
export const amount = (locale: Locale, n: number): string => formatNumber(locale, n, { useGrouping: true });

/**
 * An amount of money: "1 240 zł" in Polish, "1,240 zł" in English, "−300 zł" with a real minus.
 * Thousands are always grouped, and a no-break space keeps the sign on the number's line.
 */
export const money = (locale: Locale, n: number): string => `${n < 0 ? "−" : ""}${amount(locale, Math.abs(n))}\u00a0${CURRENCY}`;

/** A change of the money: "+24 zł" for what came in, "−300 zł" for what went out. */
export const moneyDelta = (locale: Locale, n: number): string => `${n > 0 ? "+" : ""}${money(locale, n)}`;

/** Sorts names as the language does. */
export const compareText = (locale: Locale, a: string, b: string): number => a.localeCompare(b, locale);

/** The language in the settings, for numbers and sorting. */
export const useLocale = (): Locale => useUi((s) => s.settings.locale);
