// Strona dla użytkownika: node build.mjs [--z id,id] [--out dist]  (dist/index.html jako sama treść, app.js, wizja-<id>.js, obrazy/)
// zbuduj() niżej pakuje stronę roboczą dla shot.mjs, zbudujStrone() na dole to strona dla użytkownika.
// Bierze tylko warianty, które istnieją w src/variants; brakujące pliki kitu zastępuje pustym modułem,
// żeby jeden agent mógł budować, zanim drugi skończy.
import { build } from 'esbuild';
import { existsSync, readdirSync, readFileSync, mkdirSync, rmSync, writeFileSync, statSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const ROOT = dirname(fileURLToPath(import.meta.url));

const HTML = `<!doctype html>
<html lang="pl"><head><meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover">
<title>Lublin 2077</title>
<style>
html,body{margin:0;height:100%;background:#0d1016;overflow:hidden;touch-action:none}
canvas{position:fixed;inset:0;width:100%;height:100%;display:block}
</style></head><body><script src="app.js"></script></body></html>
`;

export async function zbuduj({ warianty = null, out = join(ROOT, 'dist'), minify = true, log = 'warning' } = {}) {
  const katalog = join(ROOT, 'src/variants');
  const sa = readdirSync(katalog).filter((d) => existsSync(join(katalog, d, 'index.js')));
  // glina jest wariantem roboczym: wchodzi tylko na wyraźne życzenie
  const lista = warianty ? sa.filter((d) => warianty.includes(d)) : sa.filter((d) => d !== 'glina' && !d.startsWith('_'));
  if (!lista.length) throw new Error(`brak wariantów do zbudowania (są: ${sa.join(', ') || 'żadne'})`);
  const wtyczka = {
    name: 'wizja',
    setup(b) {
      b.onResolve({ filter: /^wizja:warianty$/ }, () => ({ path: 'warianty', namespace: 'wizja' }));
      b.onLoad({ filter: /.*/, namespace: 'wizja' }, () => ({
        resolveDir: ROOT,
        contents: lista.map((d, i) => `import v${i} from ${JSON.stringify(join(katalog, d, 'index.js'))};`).join('\n')
          + `\nexport default [${lista.map((_, i) => `v${i}`).join(',')}];`,
      }));
      b.onResolve({ filter: /kit\/(ornament|mega)\.js$/ }, (a) => {
        const p = resolve(a.resolveDir, a.path);
        return existsSync(p) ? { path: p } : { path: p, namespace: 'pusty' };
      });
      b.onLoad({ filter: /.*/, namespace: 'pusty' }, () => ({ contents: 'export {};' }));
    },
  };
  mkdirSync(out, { recursive: true });
  const wynik = await build({
    entryPoints: [join(ROOT, 'src/robocza.js')], outfile: join(out, 'app.js'),
    bundle: true, format: 'iife', target: 'es2022', minify, metafile: true, logLevel: log,
    loader: { '.json': 'json', '.woff2': 'dataurl', '.png': 'dataurl', '.jpg': 'dataurl', '.webp': 'dataurl', '.svg': 'text', '.glsl': 'text', '.vert': 'text', '.frag': 'text' },
    plugins: [wtyczka],
  });
  writeFileSync(join(out, 'index.html'), HTML);
  const bajty = Object.values(wynik.metafile.outputs).reduce((s, o) => s + o.bytes, 0);
  return { lista, bajty, out };
}


// ---------- strona dla użytkownika ----------
const SZUKAJ = 'Trzy wizje graficzne tego samego fragmentu Krakowskiego Przedmieścia w Lublinie w roku 2077, oglądane jako scena 3D na żywo: Polichromia, Plakat i Linoskoczkowie. Można zmieniać wizję i kadr (megabudowla, zdobienia, próg kliniki, dachy) oraz obracać kamerę przeciąganiem. Obraz wypełnia ekran, na dole jest wąski pasek wyboru. Galeria koncepcji do gry, szkic artystyczny, concept art.';
const LICZBY = ['zero', 'jedna wizja', 'dwie wizje', 'trzy wizje', 'cztery wizje'];

/** Wizja wchodzi na stronę, gdy ma kod i komplet gotowych obrazów (4 kadry, poziom i pion). tylko: lista id do prób. */
export async function zbudujStrone({ out = join(ROOT, 'dist'), tylko = null } = {}) {
  const { WIZJE, KADRY } = await import('./src/strona/wizje.js'), src = join(ROOT, 'src');
  const komplet = (w) => KADRY.every(([k]) => ['', '-pion'].every((o) => [`shots/final/${w.id}-${k}${o}.png`, `shots/${w.id}-${k}${o}.png`].some((p) => existsSync(join(ROOT, p)))));
  const lista = WIZJE.filter((w) => (tylko ? tylko.includes(w.id) : komplet(w)) && existsSync(join(src, 'variants', w.id, 'index.js')));
  rmSync(out, { recursive: true, force: true }); mkdirSync(join(out, 'obrazy'), { recursive: true });
  const kit = readdirSync(join(src, 'kit'), { recursive: true }).filter((f) => f.endsWith('.js')).sort();
  const wspolne = { bundle: true, format: 'iife', target: 'es2022', minify: true, legalComments: 'none', charset: 'utf8', logLevel: 'warning', loader: { '.json': 'json', '.woff2': 'dataurl', '.png': 'dataurl', '.jpg': 'dataurl', '.webp': 'dataurl', '.svg': 'text', '.glsl': 'text', '.vert': 'text', '.frag': 'text' } };
  // app.js: three, kit i strona. Wizje dostają te same moduły przez globalThis.WIZJA, więc three jest na stronie raz.
  await build({ ...wspolne, entryPoints: [join(src, 'main.js')], outfile: join(out, 'app.js'), plugins: [{ name: 'strona', setup(b) {
    b.onResolve({ filter: /^wizja:/ }, (a) => ({ path: a.path, namespace: 'wizja' }));
    b.onLoad({ filter: /kit$/, namespace: 'wizja' }, () => ({ resolveDir: src, contents: kit.map((f, i) => `import * as k${i} from ${JSON.stringify('./kit/' + f)};`).join('\n') + `\nexport default {${kit.map((f, i) => `${JSON.stringify(f)}: k${i}`).join(',')}};` }));
    b.onLoad({ filter: /lista$/, namespace: 'wizja' }, () => ({ contents: `export default ${JSON.stringify(lista)};` }));
  } }] });
  for (const w of lista) await build({ ...wspolne, stdin: { resolveDir: src, contents: `import v from ${JSON.stringify(`./variants/${w.id}/index.js`)}; globalThis.WIZJA.wizje[${JSON.stringify(w.id)}] = v;` }, outfile: join(out, `wizja-${w.id}.js`), plugins: [{ name: 'wspolne', setup(b) {
    b.onResolve({ filter: /^three$/ }, () => ({ path: 'three', namespace: 'glob' }));
    b.onResolve({ filter: /kit\/.+\.js$/ }, (a) => { const p = resolve(a.resolveDir, a.path), f = p.slice(join(src, 'kit').length + 1); return p.startsWith(join(src, 'kit')) && kit.includes(f) ? { path: f, namespace: 'glob' } : null; });
    b.onLoad({ filter: /.*/, namespace: 'glob' }, (a) => ({ contents: a.path === 'three' ? 'module.exports = globalThis.WIZJA.THREE;' : `module.exports = globalThis.WIZJA.kit[${JSON.stringify(a.path)}];` }));
  } }] });
  // gotowe obrazy kadrów: najpierw shots/final, potem shots
  const pary = [], brak = [], png = (n) => [`shots/final/${n}.png`, `shots/${n}.png`].map((p) => join(ROOT, p)).find(existsSync);
  for (const w of lista) for (const [k] of KADRY) { for (const o of ['', '-pion']) { const p = png(`${w.id}-${k}${o}`); if (p) pary.push([p, join(out, 'obrazy', `${w.id}-${k}${o}.webp`)]); else brak.push(`${w.id}-${k}${o}`); } if (w.dzis) { const p = join(ROOT, `shots/dzis/${k}.png`); if (existsSync(p)) pary.push([p, join(out, 'obrazy', `dzis-${k}.webp`)]); else brak.push(`dzis-${k}`); } }
  execFileSync('python3', ['-c', 'import sys,json\nfrom PIL import Image\nfor a,b in json.load(sys.stdin): Image.open(a).convert("RGB").save(b,quality=84,method=6)'], { input: JSON.stringify(pary) });
  const f64 = (n) => `data:font/woff2;base64,${readFileSync(join(src, 'strona/fonty', `${n}.woff2`)).toString('base64')}`;
  const css = (await build({ ...wspolne, stdin: { contents: readFileSync(join(src, 'strona/strona.css'), 'utf8'), loader: 'css' }, bundle: false, format: undefined, write: false })).outputFiles[0].text.replace(/@(pn[\w-]+)@/g, (_, n) => f64(n)).trim();
  const ile = LICZBY[lista.length] ?? `wizje: ${lista.length}`, tytul = `Lublin 2077, ${ile}`;
  let szukaj = SZUKAJ; if (lista.some((w) => w.id === 'pelna-moc')) szukaj = szukaj.replace('Trzy wizje graficzne', 'Cztery wizje graficzne').replace('Plakat i Linoskoczkowie', 'Plakat, Linoskoczkowie i Pełna moc').replace(' Obraz wypełnia', ' Przy Pełnej mocy można porównać widok z obecną wersją gry. Obraz wypełnia');
  const pola = { SZUKAJ: szukaj, CSS: css, TYTUL: tytul, PIERWSZA: lista[0].id, IDS: JSON.stringify(lista.map((w) => w.id)) };
  writeFileSync(join(out, 'index.html'), readFileSync(join(src, 'strona/strona.html'), 'utf8').replace('Lublin 2077, trzy wizje', tytul).replace(/@([A-Z]+)@/g, (_, n) => pola[n]));
  writeFileSync(join(out, 'licencje.txt'), ['three.js 0.180.0, licencja MIT\n\n' + readFileSync(join(ROOT, 'node_modules/three/LICENSE'), 'utf8'), ...['strona/fonty', ...lista.map((w) => `variants/${w.id}/fonty`)].flatMap((d) => (existsSync(join(src, d)) ? readdirSync(join(src, d)).filter((f) => /^OFL.*\.txt$/.test(f)).map((f) => `Krój pisma: ${f.slice(4, -4)}\n\n${readFileSync(join(src, d, f), 'utf8')}`) : []))].join('\n\n----------------\n\n'));
  const pliki = readdirSync(out, { recursive: true }).map((f) => [f, statSync(join(out, f))]).filter(([, st]) => st.isFile()).map(([f, st]) => [f, st.size]).sort((a, b) => b[1] - a[1]);
  return { out, lista: lista.map((w) => w.id), pliki, bajty: pliki.reduce((s, [, n]) => s + n, 0), brak };
}

if (import.meta.url === pathToFileURL(process.argv[1]).href) {
  const a = process.argv.slice(2), opt = (n) => { const i = a.indexOf(n); return i < 0 ? null : a[i + 1]; };
  const r = await zbudujStrone({ out: opt('--out') ? resolve(opt('--out')) : undefined, tylko: opt('--z')?.split(',') });
  for (const [f, n] of r.pliki) console.log(`${(n / 1024).toFixed(0).padStart(7)} KB  ${f}`);
  console.log(`${r.out}: ${r.lista.join(', ')}, ${(r.bajty / 1e6).toFixed(2)} MB${r.brak.length ? `; brak obrazów: ${r.brak.join(', ')}` : ''}`);
}
