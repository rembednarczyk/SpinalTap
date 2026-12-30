/** The table of `porownaj.run.ts`'s file: per movement and bone, the median and the 90th percentile of degrees off the original, today | new. */
import { readFileSync } from "node:fs";
const d = JSON.parse(readFileSync(process.argv[2], "utf8"));
const takes = [...new Set(Object.keys(d).map((k) => k.split("|")[0]))];
const bones = Object.keys(d[`${takes[0]}|dzis`].kosci);
console.log("| kość | " + takes.join(" | ") + " |\n|---|" + takes.map(() => "---|").join(""));
for (const b of bones) console.log(`| ${b} | ` + takes.map((t) => ["dzis", "nowe"].map((w) => { const [m, p] = d[`${t}|${w}`].kosci[b]; return `${Math.round(m)}/${Math.round(p)}`; }).join(" > ")).join(" | ") + " |");
const line = (name, of) => console.log(`| ${name} | ` + takes.map((t) => ["dzis", "nowe"].map((w) => of(d[`${t}|${w}`])).join(" > ")).join(" | ") + " |");
line("skok °/kl.", (x) => x.skok);
line("skok oryginału", (x) => x.skokOryginalu);
line("skok gdzie", (x) => x.skokGdzie);
line("ślizg cm/kl. p50/p90/max", (x) => x.slizg?.join("/"));
line("stopa od wysokości w klipie cm (p90, najw.)", (x) => { const l = x.rows.flatMap((r) => (r.low ? r.feet.map((f, i) => (r.low[i] < 12 ? Math.abs(f[1] - r.low[i]) : 0)) : [])).sort((a, b) => a - b); return l.length ? `${l[Math.floor(l.length * 0.9)]}/${l.at(-1)}`.replace(/(\.\d)\d+/g, "$1") : "-"; });
line("µs", (x) => x.us);
line("dłoń w ubraniu mm", (x) => x.deep.hand.toFixed(0));
line("przedramię w ubraniu mm", (x) => x.deep.fore.toFixed(0));
line("stopa najniżej cm (od..do)", (x) => { const l = x.rows.map((r) => Math.min(...r.feet.map((f) => f[1]))); return `${Math.min(...l)}..${Math.max(...l)}`; });
line("dłoń najniżej cm", (x) => Math.min(...x.rows.flatMap((r) => r.hands.map((f) => f[1]))));
