/** `pnpm ocena:slepa` (ADR-0132 E2b): a set of sheets for judges who must not know which version is which, and its score. */
import { randomInt } from "node:crypto";
import { readFileSync } from "node:fs";
import { type Answers, type JudgeScore, answerProblems, eyesPass, scoreJudge } from "./score.ts";
import { type Key, makeSet } from "./zestaw.ts";

const HELP = `Zestaw do ślepej oceny arkuszy (pary w obu kolejnościach, strony kontrolne, klucz osobno) i jego wynik (ADR-0132 E2b).
Użycie: pnpm ocena:slepa zestaw --a <kat> --b <kat> --czyste <kat> --wady <kat> --out <kat> --klucz <plik> [--ziarno N]
        pnpm ocena:slepa wynik --klucz <plik> <odpowiedzi.json>…   (jeden plik na sędziego)
Wejście: katalogi z PNG o tych samych nazwach, z pnpm podglad:postac --bez-podpisow; w --wady te same arkusze co w --czyste, ale z wsadzoną wadą.
Wyjście: zestaw: <out>/NN.png, instrukcja.md i odpowiedzi.json do wypełnienia; klucz musi leżeć poza <out> i sędzia go nie dostaje.
  wynik: trafienia wad, fałszywe alarmy, wygrane a i b (tylko te same w obu kolejnościach) i udział wyborów lewej strony.
Kody: 0 w porządku, 1 sędziowie nie przeszli stron kontrolnych (próg 27 z 30 trafień, 1 alarm na 12 czystych), 2 zły argument.`;

const fail = (why: string): number => {
  console.error(`ocena:slepa: ${why}\n${HELP.split("\n").slice(1, 3).join("\n")}`);
  return 2;
};

const parse = (argv: readonly string[]): { values: Map<string, string>; free: string[] } | string => {
  const values = new Map<string, string>();
  const free: string[] = [];
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i]!;
    if (!a.startsWith("--")) free.push(a);
    else if (!["a", "b", "czyste", "wady", "out", "klucz", "ziarno"].includes(a.slice(2))) return `nieznana opcja ${a}`;
    else if (argv[i + 1] === undefined) return `${a} bez wartości`;
    else values.set(a.slice(2), argv[++i]!);
  }
  return { values, free };
};

const newSet = (values: ReadonlyMap<string, string>): number => {
  const missing = ["a", "b", "czyste", "wady", "out", "klucz"].filter((k) => !values.has(k));
  if (missing.length > 0) return fail(`brak ${missing.map((m) => `--${m}`).join(", ")}`);
  const seed = values.has("ziarno") ? Number(values.get("ziarno")) : randomInt(2 ** 31);
  if (!Number.isInteger(seed)) return fail("--ziarno ma być liczbą całkowitą");
  const [out, key] = [values.get("out")!, values.get("klucz")!];
  const made = makeSet({ a: values.get("a")!, b: values.get("b")!, clean: values.get("czyste")!, faulty: values.get("wady")!, out, key, seed });
  if (typeof made === "string") return fail(made);
  console.log(`${made.length} stron w ${out}; klucz ${key} (nie dawaj go sędziom)`);
  return 0;
};

const score = (key: string | undefined, files: readonly string[]): number => {
  if (key === undefined || files.length === 0) return fail("wynik potrzebuje --klucz i co najmniej jednego pliku odpowiedzi");
  const { pages } = JSON.parse(readFileSync(key, "utf8")) as Key;
  const judges: JudgeScore[] = [];
  for (const f of files) {
    const answers = JSON.parse(readFileSync(f, "utf8")) as Answers;
    const problems = answerProblems(pages, answers);
    if (problems.length > 0) return fail(`${f}: ${problems.slice(0, 5).join("; ")}`);
    const s = scoreJudge(pages, answers);
    judges.push(s);
    console.log(
      `${f}: wady ${s.hits}/${s.faults}, fałszywe alarmy ${s.alarms}/${s.clean}, lewa strona ${s.leftPct?.toFixed(0) ?? "–"}%; ` +
        (s.credible ? `a ${s.a}, b ${s.b}, remis ${s.draws}` : "pary nie liczą się: pomyłka na stronach kontrolnych"),
    );
  }
  const counted = judges.filter((j) => j.credible);
  const sum = (pick: (j: (typeof judges)[number]) => number): number => counted.reduce((n, j) => n + pick(j), 0);
  console.log(`razem z ${counted.length} z ${judges.length} sędziów: a ${sum((j) => j.a)}, b ${sum((j) => j.b)}, remis ${sum((j) => j.draws)}`);
  const pass = eyesPass(judges);
  console.log(pass ? "strony kontrolne: próg spełniony" : "strony kontrolne: poniżej progu, wynik par nie jest dowodem");
  return pass ? 0 : 1;
};

const main = (argv: readonly string[]): number => {
  if (argv.includes("--help") || argv.includes("-h")) {
    console.log(HELP);
    return 0;
  }
  const parsed = parse(argv);
  if (typeof parsed === "string") return fail(parsed);
  const [what, ...files] = parsed.free;
  if (what === "zestaw" && files.length === 0) return newSet(parsed.values);
  if (what === "wynik") return score(parsed.values.get("klucz"), files);
  return fail("pierwszy argument to zestaw albo wynik");
};

process.exitCode = main(process.argv.slice(2));
