import { writeFileSync } from "node:fs";
const { openGame, shoot } = await import("/tmp/claude-0/s/999399459739/scratchpad/v-piksele/tools/zdjecia/src/game.ts");
const O = "/tmp/claude-0/s/999399459739/scratchpad/v-piksele-out/"; const [name, params] = process.argv.slice(2);
const g = await openGame(O + "dist", params, 22, [1280, 720]);
try {
  const cams = { zdob: { eye: { x: 327.6, y: 0.9, z: -83.2 }, at: { x: 320.3, y: 1.9, z: -72.6 }, fov: 65, shift: 0.27 }, mega: { eye: { x: 340.2, y: 0.7, z: -92.9 }, at: { x: 420, y: 9.5, z: -95.4 }, fov: 55, shift: 0.2 } };
  for (const [k, c] of Object.entries(cams)) { writeFileSync(`${O}wyr-${name}-${k}.png`, await shoot(g.page, c)); console.log(name, k, g.seconds); }
  console.log(await g.page.evaluate(() => { const c = document.querySelector("canvas"); return c.width + "x" + c.height; }));
} finally { await g.stop(); }
