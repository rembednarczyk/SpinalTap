/**
 * v57 -> v58 (G-978, ADR-0115 "Wykonanie (v58)"): a parked car she took is named by its place in
 * every flag. From 21.11 (#882) to 26.11 (#1058) the flag named it by its index in the city's list
 * of parked cars (`parked-taken:<n>`), and that list changed six times in those days (#976, #1037,
 * #1044, #1048, #1051, #1054), all under v53, so a save does not tell which list its index meant.
 * The first 26 cars, the car park on Plac Zamkowy (ADR-0050), stood at the same index in all seven
 * lists: those indices name one car whichever list the save was made under, and only they are
 * known. Any other index named different cars in different lists, so its flag is dropped rather
 * than guessed: the car comes back to its bay, and she keeps the one she drove away. A flag with a
 * place stays as it is, also one where no car stands any more (G-978 keeps such a flag): it names
 * no car, so it does nothing.
 *
 * The table is frozen data of the schema's history, here and not in the simulation: the game
 * knows places only (Schema Migration / upcasting: the old shape is rewritten on reading).
 */
type Json = Record<string, unknown>;

const isObject = (v: unknown): v is Json => typeof v === "object" && v !== null && !Array.isArray(v);

const PREFIX = "parked-taken:";

/** An index flag's key as the old writer wrote it (`${index}`); a minus sign too, so a negative one is dropped. */
const INDEX = /^-?\d+$/;

/**
 * The place (`x.toFixed(1),z.toFixed(1)`) of the car at each index known to every list of 21.11-26.11:
 * the car park on Plac Zamkowy, in its rows. Measured on the lists of #882, #976, #1037, #1044, #1048,
 * #1051 and #1054 (ADR-0115 "Wykonanie (v58)"); index 26 is the first to differ.
 */
export const V57_PARKED_PLACES: readonly string[] = [
  "733.0,217.0",
  "733.0,222.4",
  "733.0,225.1",
  "733.0,227.8",
  "733.0,233.2",
  "733.0,238.6",
  "733.0,241.3",
  "733.0,244.0",
  "733.0,252.1",
  "733.0,254.8",
  "733.0,262.9",
  "733.0,265.6",
  "733.0,276.4",
  "739.0,233.2",
  "739.0,241.3",
  "739.0,246.7",
  "739.0,249.4",
  "739.0,254.8",
  "739.0,257.5",
  "751.0,225.1",
  "751.0,227.8",
  "751.0,233.2",
  "751.0,244.0",
  "751.0,246.7",
  "751.0,252.1",
  "751.0,265.6",
];

/** A flag with its index named by place, dropped when the table does not know the index; any other flag as it is. */
const placed = (flag: unknown): unknown[] => {
  if (typeof flag !== "string" || !flag.startsWith(PREFIX)) return [flag];
  const key = flag.slice(PREFIX.length);
  if (!INDEX.test(key)) return [flag];
  const place = V57_PARKED_PLACES[Number(key)];
  return place === undefined ? [] : [`${PREFIX}${place}`];
};

const isIndexFlag = (flag: unknown): boolean => typeof flag === "string" && flag.startsWith(PREFIX) && INDEX.test(flag.slice(PREFIX.length));

export const placeParkedFlags = (old: Json): Json => {
  const domain = old.domain;
  if (!isObject(domain) || !Array.isArray(domain.flags) || !domain.flags.some(isIndexFlag)) return { ...old, version: 58 };
  // Flags are a sorted list without duplicates (`setFlag`): an index may name a place already flagged.
  const flags = [...new Set(domain.flags.flatMap(placed))].sort();
  return { ...old, version: 58, domain: { ...domain, flags } };
};
