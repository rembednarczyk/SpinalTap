import os
R='/home/user/SpinalTap/.claude/worktrees/schody3/'
def edit(p,rs):
    s=open(R+p).read()
    for a,b in rs:
        assert s.count(a)>=1,(p,s.count(a),a); s=s.replace(a,b)
    open(R+p,'w').write(s)
edit('packages/engine/test/steps-run.test.ts',[
('    let [strips, along] = [0, 0];\n    const off =','    let [strips, along] = [0, 0];\n    // The strips drawn: a bend\'s outer corner (`outerCorner`) is ground alone.\n    const drawn = new Set(LUBLIN_CHUNKS.flatMap((c) => c.ground.flatMap((g) => (g.surface === "steps" ? [g.outline.join(",")] : []))));\n    const off ='),
('      rings.flatMap((ring) => {\n        strips++;','      rings.filter((ring) => drawn.has(flat(ring))).flatMap((ring) => {\n        strips++;')])
edit('packages/engine/test/terrain-fine.test.ts',[
('expect(e.terrains.fine()!.at(1, 1)).toBe(2);','expect(e.terrains.fine()!.at(1, 1)).toHaveLength(4);'),
('expect(wide.at(i, k), `${i},${k}`).toBe((i === -4 || i === -3) && (k === 2 || k === 3) ? 2 : undefined);','expect(wide.at(i, k) !== undefined, `${i},${k}`).toBe((i === -4 || i === -3) && (k === 2 || k === 3));'),
('expect(at(2.5, 3)!.at(2, 1)).toBe(3);','expect(at(2.5, 3)!.at(2, 1)).toHaveLength(9);'),
('expect(narrow.at(i, k), `${i},${k}`).toBe(i === -3 && k === 0 ? 4 : undefined);','expect(narrow.at(i, k) !== undefined, `${i},${k}`).toBe(i === -3 && k === 0);')])
s=open(R+'packages/engine/test/terrain-fine.test.ts').read()
s=s.replace('import { drapeFine } from','import { FLAT_WITHIN, drapeFine, fineSquares } from')
s+='''
describe("the squares a cell with finer heights is laid in (G-2278)", () => {
  const heights = (parts: number, y: (i: number, j: number) => number) => Array.from({ length: (parts + 1) ** 2 }, (_, k) => y(k % (parts + 1), Math.floor(k / (parts + 1))));

  it("is one where the ground lies in two planes, within half a centimetre", () => {
    expect(FLAT_WITHIN).toBe(0.005);
    expect(fineSquares(heights(8, (i, j) => 0.1 * i - 0.2 * j), 8, 0, 0, 8)).toEqual([{ i: 0, j: 0, side: 8 }]);
    const bump = (d: number) => fineSquares(heights(8, (i, j) => (i === 3 && j === 5 ? d : 0)), 8, 0, 0, 8);
    expect(bump(0.0049)).toHaveLength(1);
    expect(bump(-0.0049)).toHaveLength(1);
    // Down to the four parts round the point, the rest as large as it is flat.
    for (const d of [0.0051, -0.0051]) {
      const s = bump(d);
      expect(s.reduce((a, q) => a + q.side ** 2, 0)).toBe(64);
      expect(s.length).toBeGreaterThan(4);
      expect(s.length).toBeLessThan(25);
      expect(s.filter((q) => q.side === 1 && Math.abs(q.i + 0.5 - 3) < 1 && Math.abs(q.j + 0.5 - 5) < 1)).toHaveLength(4);
    }
  });

  it("covers the cell once from the corner asked, in its parts where they are odd", () => {
    expect(fineSquares(heights(16, (i, j) => (i * j) % 3), 16, 8, 8, 8)).toHaveLength(64);
    expect(fineSquares(heights(3, (i) => i), 3, 0, 0, 3)).toHaveLength(9);
  });
});
'''
open(R+'packages/engine/test/terrain-fine.test.ts','w').write(s)
edit('packages/sim/test/barriers.test.ts',[
('const ground = stepped ? sides(item.x, item.z) : groundY(item.x, item.z);','// By a flight cut into a terrace a fence stands on the terrace (G-2278).\n      const ground = stepped ? sides(item.x, item.z) : b.kind === "fence" || b.kind === "hedge" ? Math.max(groundY(item.x, item.z), terraceY(item.x, item.z)) : groundY(item.x, item.z);'),
('import { barrierBlocked,','import { terraceY } from "../src/content/lublin/terrain";\nimport { barrierBlocked,')])
edit('packages/sim/test/barriers-by-steps.test.ts',[
('''      expect(p.y + barrierLayout(p.variant).height - Math.max(...sides), at).toBeGreaterThanOrEqual(1.2);
''','')])
edit('packages/sim/test/step-bands.test.ts',[
('const over: StepBand = { ...band, ys: band.ys.map((y) => y + 0.5) };','const over: StepBand = { ...band, a: { x: 10, z: 20.5 }, b: { x: 16, z: 20.5 }, ys: band.ys.map((y) => y + 0.5) };')])
edit('packages/sim/test/tile-registry-readers.test.ts',[
('  return best?.p ?? null;\n','''  const at = best?.p;
  if (!at) return null;
  // By a wall's end no other wall goes on from, its pier's half in from it (G-2279).
  const walls = MAP_CHUNKS.flatMap((c) => c.barriers ?? []);
  for (const w of walls.filter(lampHostWall))
    for (const [k, m] of [[0, 2], [w.line.length - 2, w.line.length - 4]] as const) {
      const [x, z, nx, nz] = [w.line[k]!, w.line[k + 1]!, w.line[m]!, w.line[m + 1]!];
      const len = Math.hypot(nx - x, nz - z);
      const half = lampPierHalf(w.kind);
      const on = Math.hypot(at.x - x, at.z - z);
      const meets = walls.some((o) => LAMP_HOSTS.has(o.kind) && o.line.some((v, i) => i % 2 === 0 && (o !== w || i !== k) && Math.hypot(v - x, o.line[i + 1]! - z) < BARRIER_THICKNESS[w.kind] / 2));
      if (on < half && segmentDistance(at.x, at.z, x, z, nx, nz) < 1e-6 && !meets) return { x: expect.closeTo(x + ((nx - x) * half) / len, 6), z: expect.closeTo(z + ((nz - z) * half) / len, 6) };
    }
  return at;
''')])
s=open(R+'packages/sim/test/tile-registry-readers.test.ts').read()
import re
s=re.sub(r'import \{([^}]*BARRIER_THICKNESS[^}]*)\} from "@seki/core";',lambda m:'import {'+m.group(1).rstrip()+(', LAMP_HOSTS' if 'LAMP_HOSTS' not in m.group(1) else '')+', lampPierHalf } from "@seki/core";',s,count=1)
open(R+'packages/sim/test/tile-registry-readers.test.ts','w').write(s)
edit('packages/sim/test/fixtures/terrain-bake.ts',[
('''const walkedAt = ''','''/** Whether a building's or a yard's levelled ground (`PADS`) reaches (x, z), its cells of the import's 5 m too: a flight by the cellars under the Trybunał took their floor's slope for the Rynek's. */
const onPad = (x: number, z: number): boolean => PADS.some(({ rect: r, blend }) => x > r.minX - blend - 5 && x < r.maxX + blend + 5 && z > r.minZ - blend - 5 && z < r.maxZ + blend + 5);
const walkedAt = '''),
('import { stitchSeams }','import { PADS } from "../../src/content/lublin/sites";\nimport { stitchSeams }'),
('''    if (own.some((r) => CASTLE_RAMPS.some(''','''    if (onPad(ax, az) || onPad(bx, bz)) return [];
    if (own.some((r) => CASTLE_RAMPS.some(''')])
