/**
 * The steps of recomputing the map after a change of the importer or of the map's data (`.claude/agents/glitch-fixer.md`,
 * the step "gdy zmieniasz importer albo dane mapy"; `tools/merge-main.sh` does the same after a merge and
 * `pnpm map:refresh` after a fetch), in this order, and the arguments of `pnpm map:przelicz` (ADR-0122 P18).
 */
export interface Step {
  readonly name: string;
  readonly command: readonly string[];
}

/** The steps that write the tables (`BAKED_TABLES`), also `pnpm map:refresh`'s build (G-1906). */
export const BAKE_STEPS: readonly Step[] = [
  { name: "osm:build", command: ["pnpm", "-s", "osm:build"] },
  { name: "map:bake:terrain", command: ["pnpm", "-s", "map:bake:terrain"] },
  { name: "osm:props", command: ["pnpm", "-s", "osm:props"] },
  { name: "map:bake", command: ["pnpm", "-s", "map:bake"] },
  // osm:props and map:bake again until neither changes the tables (two rounds at most): after the two steps above
  // one round with no change, so a second round tells the tables do not settle (Z8 of curator k1617).
  { name: "bake-fixpoint", command: ["bash", "tools/bake-fixpoint.sh"] },
];

export const STEPS: readonly Step[] = [
  ...BAKE_STEPS,
  { name: "test-tablic", command: ["pnpm", "exec", "vitest", "run", "packages/sim/test/baked-terrain.test.ts"] },
];

export const HELP = `Przelicza mapę po zmianie importera albo danych mapy: ${STEPS.map((s) => s.name).join(", ")} po kolei, każdy przez seki-heavy (ADR-0122 P18).

Składnia: pnpm map:przelicz [--od <krok|numer>] [--out <katalog>] [--tail <n>]
Wejście: katalog główny repo (bieżący); --od wznawia od kroku (nazwa albo numer 1–${STEPS.length}, kroki przed nim pominięte);
  --out katalog logów (domyślnie reports/map-przelicz); --tail linie ogona logu przy błędzie (domyślnie 30).
  Ciężkie polecenie: SEKI_HEAVY albo /home/user/bin/seki-heavy, gdy brak: bash tools/heavy.sh.
Wyjście: linia na krok w trakcie, na końcu tabela krok/kod/czas (także <out>/map-przelicz.txt i .json); pełny log
  kroku w <out>/<nr>-<krok>.log; przy błędzie ogon jego logu i polecenie wznowienia. Wygenerowane pliki commitujesz razem ze zmianą.
Kody: 0 wszystkie kroki przeszły; 1 krok padł (dalsze pominięte); 2 złe argumenty.`;

export interface Options {
  readonly from: number;
  readonly out: string | null;
  readonly tail: number;
}

/** The index of a step by its name or its number from 1, or null. */
export const stepIndex = (key: string): number | null => {
  const byName = STEPS.findIndex((s) => s.name === key);
  if (byName >= 0) return byName;
  const n = /^\d+$/.test(key) ? Number(key) : NaN;
  return n >= 1 && n <= STEPS.length ? n - 1 : null;
};

export const parseArgs = (argv: readonly string[]): Options => {
  let from = 0;
  let out: string | null = null;
  let tail = 30;
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i];
    const value = (): string => {
      const v = argv[++i];
      if (v === undefined || v.startsWith("--")) throw new Error(`${a} bez wartości`);
      return v;
    };
    if (a === "--od") {
      const key = value();
      const at = stepIndex(key);
      if (at === null) throw new Error(`nieznany krok ${key} (${STEPS.map((s, k) => `${k + 1} ${s.name}`).join(", ")})`);
      from = at;
    } else if (a === "--out") out = value();
    else if (a === "--tail") {
      tail = Number(value());
      if (!Number.isInteger(tail) || tail < 0) throw new Error("--tail to liczba linii");
    } else throw new Error(`nieznany argument ${a}`);
  }
  return { from, out, tail };
};
