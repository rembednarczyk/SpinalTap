import { join } from 'node:path'; import { writeFileSync } from 'node:fs'; import { createHash } from 'node:crypto';
const { serve, chromium } = await import(process.env.ZDJECIA_LIB); const OUT = process.env.OUT;
const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--disable-gpu-watchdog'] });
const out = [];
for (const [n, d, q] of [['przed', process.env.DIST_PRZED, ''], ['po', process.env.DIST_PO, ''], ['przed-low', process.env.DIST_PRZED, '&quality=low'], ['po-low', process.env.DIST_PO, '&quality=low']]) {
  const s = await serve(d), p = await b.newPage({ viewport: { width: 1280, height: 720 } });
  await p.goto(s.url.replace(/\/?$/, '/') + '?reference=1' + q);
  await p.waitForFunction(() => window.__seki?.ready && window.__seki?.still, null, { timeout: 240000 }); await p.waitForTimeout(1000);
  const png = await p.locator('canvas').first().screenshot(); writeFileSync(join(OUT, `ref-${n}.png`), png);
  out.push(n + ' ' + createHash('sha256').update(png).digest('hex')); console.log(out.at(-1)); await p.close(); await (s.stop ?? s.close)?.();
}
writeFileSync(join(OUT, 'ref.txt'), out.join('\n')); await b.close();
