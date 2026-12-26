// node porownaj.mjs <katalog> <wzorzec>: piksele różne od wzorca: jakiekolwiek i ponad próg 0,2 (pixelmatch, jak w e2e).
import { readdirSync, readFileSync, writeFileSync } from 'node:fs'; import { createRequire } from 'node:module';
const r = createRequire(process.env.PNPM + '/x.js'), { PNG } = r('pngjs'); const pm = (await import(process.env.PM)).default;
const [dir, wz = 'dzis'] = process.argv.slice(2), P = (f) => PNG.sync.read(readFileSync(`${dir}/${f}`));
for (const f of readdirSync(dir).filter((f) => f.endsWith(`-${wz}.png`)).sort()) { const k = f.slice(0, -wz.length - 4), a = P(f), l = [];
  for (const g of readdirSync(dir).filter((g) => g.startsWith(k) && g !== f && !g.includes('ROZ')).sort()) { const b = P(g), d = new PNG({ width: a.width, height: a.height }); let any = 0, mx = 0; for (let i = 0; i < a.data.length; i += 4) { const e = Math.max(Math.abs(a.data[i] - b.data[i]), Math.abs(a.data[i + 1] - b.data[i + 1]), Math.abs(a.data[i + 2] - b.data[i + 2])); if (e) any++; if (e > mx) mx = e; }
    const n = pm(a.data, b.data, d.data, a.width, a.height, { threshold: 0.2, includeAA: true }); if (n && process.env.ROZ) writeFileSync(`${dir}/ROZ-${g}`, PNG.sync.write(d)); l.push(`${g.slice(k.length, -4)} ${n}/${any}${any ? ` (maks ${mx})` : ''}`); }
  console.log(k, '|', l.join(' | ')); }
