/**
 * `pnpm czekaj <pid|plik> [--na <wzorzec>] [--limit 240] [--tail 30]` (ADR-0122 P15): one wait in
 * one call, the file's tail and one line; exit 0 on the end or the pattern, 4 on the limit, 2 on a
 * wrong argument. The help is `HELP` in `wait.ts`.
 */
import { EXIT_ARGS, EXIT_LIMIT, EXIT_OK, HELP, parseArgs, readEnd, shownFile, stdoutFileOf, tailOf, verdictLine, waitFor, type Options } from "./wait.ts";

const main = async (argv: readonly string[]): Promise<number> => {
  let o: Options | null;
  try {
    o = parseArgs(argv);
  } catch (e) {
    console.error(`czekaj: ${(e as Error).message}\n${HELP}`);
    return EXIT_ARGS;
  }
  if (o === null) {
    console.log(HELP);
    return EXIT_OK;
  }
  const log = o.target.kind === "file" ? o.target.path : (o.log ?? stdoutFileOf(o.target.pid));
  const outcome = await waitFor(o, log);
  const lines = log ? tailOf(readEnd(shownFile(log)), o.tail) : [];
  for (const l of lines) console.log(l);
  if (o.target.kind === "pid" && !log && o.tail > 0) console.log(`(proces ${o.target.pid} nie pisze do pliku; podaj --log <plik>, żeby zobaczyć ogon)`);
  console.log(verdictLine(outcome, o.target));
  return outcome.kind === "limit" ? EXIT_LIMIT : EXIT_OK;
};

process.exitCode = await main(process.argv.slice(2));
