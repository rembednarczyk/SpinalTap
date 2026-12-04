/**
 * The areas the report counts, first match wins: the city's generated tables apart from the rest
 * of `content/lublin` (ADR-0114 E1 moves the tables out of the bundle), then each package, then
 * the libraries.
 */
export const GROUPS: readonly { readonly name: string; readonly test: RegExp }[] = [
  { name: "sim/lublin tables", test: /^packages\/sim\/src\/content\/lublin\/[^/]+\.generated\.ts$/ },
  { name: "sim/lublin code", test: /^packages\/sim\/src\/content\/lublin\// },
  { name: "sim/content other", test: /^packages\/sim\/src\/content\// },
  { name: "sim/rest", test: /^packages\/sim\// },
  { name: "core", test: /^packages\/core\// },
  { name: "engine", test: /^packages\/engine\// },
  { name: "narrative", test: /^packages\/narrative\// },
  { name: "persistence", test: /^packages\/persistence\// },
  { name: "ui", test: /^packages\/ui\// },
  { name: "app", test: /^packages\/app\// },
  { name: "babylon", test: /node_modules\/(\.pnpm\/[^/]+\/node_modules\/)?@babylonjs\// },
  { name: "react", test: /node_modules\/(\.pnpm\/[^/]+\/node_modules\/)?(react|react-dom|scheduler)\// },
  { name: "other libraries", test: /node_modules\// },
];

/** The group of a source path relative to the repository root (`(unmapped)` and the like fall to "other"). */
export const groupOfPath = (path: string): string => GROUPS.find((g) => g.test.test(path))?.name ?? "other";

/** `sim` in total: the sum of the groups whose name starts with it. */
export const isSim = (group: string): boolean => group.startsWith("sim/");
