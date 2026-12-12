/**
 * `pnpm map:refresh [--offline] [--sources=osm,gugik,orto] [--from-cache] [--skip=<step|group>,…] [--twice]`:
 * the city refreshed from its data by one deterministic command, without an agent (README.md):
 * fetch (network, unless `--offline`), extract the caches into `data/`, build the tables, run the
 * glitch scan and the golden hashes, and write the report of the differences with its verdict to
 * `reports/map-refresh.{md,json}`. Exit 0: a whole report, no review; 2: a whole report whose verdict
 * asks the curator (a stale source too); 3: an HTTP 429 (stopped, never asked again in the same
 * run); 1 or another: the tool failed (a step other than a fetch, or an error).
 */
import { writeFileSync } from "node:fs";
import { join } from "node:path";
import { parseArgs } from "node:util";
import { WORK_DIR } from "./config.ts";
import { EXIT, refresh } from "./pipeline.ts";
import { RateLimited } from "./run.ts";
import { SOURCES, type Source } from "./steps.ts";

// ADR-0122 P11: --help before any work.
const HELP = `Miasto odświeżone z danych jednym deterministycznym poleceniem: pobranie, wyciągi, tablice, skan, hashe.
Użycie: pnpm map:refresh [--offline] [--sources=osm,gugik,orto] [--from-cache] [--skip=<krok|grupa>,…] [--twice]
Wejście: źródła z sieci (bez --offline) albo pamięć podręczna; ciężkie, przez seki-heavy.
Wyjście: reports/map-refresh.md i .json: różnice i werdykt.
Kody: 0 raport bez przeglądu, 2 raport do kuratora (także stare źródło), 3 HTTP 429, 1 albo inny błąd narzędzia.`;
if (process.argv.includes("--help")) {
  console.log(HELP);
  process.exit(0);
}

const { values: opt } = parseArgs({
  options: {
    offline: { type: "boolean", default: false },
    sources: { type: "string", default: SOURCES.join(",") },
    "from-cache": { type: "boolean", default: false },
    skip: { type: "string", default: "" },
    twice: { type: "boolean", default: false },
    root: { type: "string", default: process.cwd() },
  },
});

const sources = opt.sources.split(",").filter(Boolean);
const unknown = sources.filter((s) => !(SOURCES as readonly string[]).includes(s));
if (unknown.length) {
  console.error(`--sources: unknown ${unknown.join(", ")} (known: ${SOURCES.join(", ")})`);
  process.exit(EXIT.tool);
}

try {
  const t0 = process.hrtime.bigint();
  const { report, seconds, code } = await refresh({
    root: opt.root,
    offline: opt.offline,
    sources: sources as Source[],
    fromCache: opt["from-cache"],
    skip: new Set(opt.skip.split(",").filter(Boolean)),
    twice: opt.twice,
  });
  const total = Number(process.hrtime.bigint() - t0) / 1e9;
  writeFileSync(join(opt.root, WORK_DIR, "times.json"), `${JSON.stringify({ total, steps: seconds }, null, 2)}\n`);
  const v = report.verdict;
  console.log(`\nmap:refresh: ${report.files.length} changed file(s), verdict: ${v.review ? "przegląd kuratora" : "bez przeglądu"}${v.reasons.length ? `\n  ${v.reasons.join("\n  ")}` : ""}`);
  console.log(`time: ${total.toFixed(0)} s (${Object.entries(seconds).map(([k, s]) => `${k} ${s.toFixed(0)} s`).join(", ")}); report: reports/map-refresh.md`);
  process.exitCode = code;
} catch (e) {
  if (e instanceof RateLimited) {
    console.error(`\nmap:refresh: ${e.message}`);
    process.exitCode = EXIT.rateLimited;
  } else throw e;
}
