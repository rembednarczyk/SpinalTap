/** The families of `pnpm car:probe` by name, and the names that stand for several. */
import type { Case, Family } from "../family.ts";
import { dipFamily } from "./dips.ts";
import { field64Family, fieldFamily } from "./field.ts";
import { ledgeFamily } from "./ledge.ts";
import { mirrorFamily } from "./mirror.ts";
import { roofFamily } from "./roof.ts";
import { saveFamily } from "./save.ts";

export const FAMILIES: Readonly<Record<string, Family<Case>>> = {
  dip: dipFamily("dip"),
  ditch: dipFamily("ditch"),
  hump: dipFamily("hump"),
  mirror: mirrorFamily,
  save: saveFamily,
  field: fieldFamily,
  ledge: ledgeFamily,
  roof: roofFamily,
  field64: field64Family,
};

/** The families asked for by their names alone (out of `all`): `field64`, seven times `field`'s runs. */
const BY_NAME = new Set(["field64"]);

const GROUPS: Readonly<Record<string, readonly string[]>> = {
  dips: ["dip", "ditch", "hump"],
  all: Object.keys(FAMILIES).filter((n) => !BY_NAME.has(n)),
};

/** `dips,mirror` → the families' names, each once, in the table's order. */
export const familiesOf = (spec: string): string[] => {
  const names = new Set<string>();
  for (const s of spec.split(",").map((x) => x.trim()).filter(Boolean)) {
    const group = GROUPS[s] ?? (FAMILIES[s] ? [s] : null);
    if (!group) throw new Error(`${s}: no such family (${[...Object.keys(FAMILIES), ...Object.keys(GROUPS)].join(", ")})`);
    for (const n of group) names.add(n);
  }
  return Object.keys(FAMILIES).filter((n) => names.has(n));
};
