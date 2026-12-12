/**
 * A probe's result as JSON without silent losses: `JSON.stringify` turns NaN and Infinity into null and
 * a Map or a Set into `{}`, so a probe's broken number would read as "no data". Here they stay visible
 * ("NaN", "Infinity"), a Map is an object, a Set an array, a bigint its digits; numbers rounded to
 * `digits` when given (the probes' text files kept 3-4 digits).
 */

/** A value JSON keeps as it is: non-finite numbers as strings, Map and Set as an object and an array. */
export const plain = (v: unknown, digits?: number, seen: Set<object> = new Set()): unknown => {
  if (typeof v === "number") return Number.isFinite(v) ? (digits === undefined ? v : Number(v.toFixed(digits))) : String(v);
  if (typeof v === "bigint") return v.toString();
  if (v === null || typeof v !== "object") return typeof v === "function" || typeof v === "symbol" ? String(v) : v;
  if (seen.has(v)) return "[cykl]";
  seen.add(v);
  try {
    if (v instanceof Map) return Object.fromEntries([...v].map(([k, x]) => [String(k), plain(x, digits, seen)]));
    if (v instanceof Set) return [...v].map((x) => plain(x, digits, seen));
    if (Array.isArray(v) || ArrayBuffer.isView(v)) return Array.from(v as ArrayLike<unknown>, (x) => plain(x, digits, seen));
    const toJSON = (v as { toJSON?: unknown }).toJSON;
    if (typeof toJSON === "function") return plain(toJSON.call(v), digits, seen);
    return Object.fromEntries(Object.entries(v).map(([k, x]) => [k, plain(x, digits, seen)]));
  } finally {
    seen.delete(v);
  }
};

/** The one-line digest of a result's top level: each key with a number or a short text, an array's length, an object's keys. */
export const digest = (result: Readonly<Record<string, unknown>>, max = 400): string => {
  const parts = Object.entries(result).map(([k, v]) => {
    if (Array.isArray(v)) return `${k}[${v.length}]`;
    if (v !== null && typeof v === "object") return `${k}{${Object.keys(v).length}}`;
    const s = String(v);
    return s.length <= 24 ? `${k}=${s}` : `${k}=${s.slice(0, 21)}...`;
  });
  const line = parts.join(", ");
  return line.length <= max ? line : `${line.slice(0, max - 3)}...`;
};
