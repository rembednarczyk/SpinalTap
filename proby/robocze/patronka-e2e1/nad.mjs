import { writeFileSync } from 'node:fs';
import { gra } from '/tmp/claude-0/s/999399459739/scratchpad/pm/lib.mjs';
const [dist, out] = process.argv.slice(2);
const g = await gra(dist, 'models=off&look=elewacje&weather=clear', { godzina: 22 });
try {
  const png = await g.page.evaluate(async () => {
    const s = window.__seki, frame = () => new Promise((r) => requestAnimationFrame(() => r()));
    s.simClock(true); s.teleport(331.5, -72, 0); s.jump({ clock: { seconds: 22 * 3600 } }); s.step(1);
    s.view({ x: 330, y: 0.9, z: -74 }, { x: 312, y: 17.8, z: -97 });
    const from = s.frames(); while (!(s.frames() > from && s.citySettled())) await frame();
    return s.capture();
  });
  writeFileSync(out, Buffer.from(png.slice(png.indexOf(',') + 1), 'base64'));
} finally { await g.stop(); }
