import re
M='renderer/mapcity/'
def sub(f,*prs):
    s=open(f).read()
    for a,b in prs:
        assert s.count(a)==1,(f,s.count(a),a)
        s=s.replace(a,b)
    open(f,'w').write(s)
sub(M+'facade-frame.ts',
("export const trimMeta = (seed: number): Uv => [0, seedBin(seed)];\n",
"""/** uv2 of a trim: the frame of a window, a cornice, a plinth, an ornament. The painted look leaves it calm (`wall-paint.ts`). */
export const trimMeta = (seed: number): Uv => [0, seedBin(seed)];
/** What uv2.x has over a trim's on a wall without windows: a bay with no storey, which only the painted look reads. Under the plates' half a bay (`toon-panes.ts`). */
export const PLAIN_WALL = 0.1;
/** uv2 of a wall without windows that is no trim: an attic, a gable, a passage's lining, a tower. */
export const plainMeta = (seed: number): Uv => [PLAIN_WALL, seedBin(seed)];
"""),
("export const frameWallMeta = (f: FacadeFrame, w: Wall): Uv => wallMeta(f.storey, w.bay, f.style.window + (f.style.shopfront ? SHOPFRONT_BIT : 0), f.style.seed, WALL_DETAIL[f.style.wallDetail]);",
"""export const frameWallMeta = (f: FacadeFrame, w: Wall): Uv => {
  const [x, y] = wallMeta(f.storey, w.bay, f.style.window + (f.style.shopfront ? SHOPFRONT_BIT : 0), f.style.seed, WALL_DETAIL[f.style.wallDetail]);
  return [w.bay > 0 ? x : x + PLAIN_WALL, y];
};"""))
sub(M+'facade-plan.ts',
("import { type FacadeFrame, PLINTH_BAND,","import { type FacadeFrame, PLINTH_BAND,"),
("f.eave, f.top, f.b.base, color, trimMeta(f.style.seed));","f.eave, f.top, f.b.base, color, plainMeta(f.style.seed));"),
("from, f.top, f.b.base, colors.wall, meta);","from, f.top, f.b.base, colors.wall, plainMeta(f.style.seed));"),
(", frameRoofMeta, trimBands,",", frameRoofMeta, plainMeta, trimBands,"))
s=open(M+'roof-shapes.ts').read()
a="color: Rgba): void => {\n  const meta = trimMeta(f.style.seed);\n  for (const w of f.walls) {"
assert s.count(a)==1
s=s.replace(a,a.replace('trimMeta','plainMeta')).replace("frameRoofMeta, trimMeta }","frameRoofMeta, plainMeta, trimMeta }")
open(M+'roof-shapes.ts','w').write(s)
s=open(M+'passage-plan.ts').read()
s=s.replace("trimMeta(","plainMeta(").replace("type WorldPassage, trimMeta }","type WorldPassage, plainMeta, trimMeta }")
a="at(f, tga + lift, ga.s, ga.y)], out, c.trim, UNIT, meta);"
assert s.count(a)==1
s=s.replace(a,a.replace("meta)","trimMeta(0.37))"))
open(M+'passage-plan.ts','w').write(s)
L=M+'landmarks/'
sub(L+'castle.ts',
("import { type Wall, trimMeta }","import { type Wall, plainMeta, trimMeta }"),
("const turret = (sink: MeshSink, f: LandmarkFrame, c: P2, face0: Wall, spec: CastleFront[\"turret\"], top: number, near: boolean, color: Rgba): void => {\n  const meta = trimMeta(f.style.seed);\n",
 "const turret = (sink: MeshSink, f: LandmarkFrame, c: P2, face0: Wall, spec: CastleFront[\"turret\"], top: number, near: boolean, color: Rgba): void => {\n  const meta = trimMeta(f.style.seed);\n  const plain = plainMeta(f.style.seed);\n"),
(": [[r, 0], [r, body]], 8, phase, color, meta);",": [[r, 0], [r, body]], 8, phase, color, plain);"),
("{ rotY: Math.atan2(-Math.cos(a), -Math.sin(a)), bottom: false, uv2: meta }","{ rotY: Math.atan2(-Math.cos(a), -Math.sin(a)), bottom: false, uv2: plain }"),
("near: boolean, color: Rgba): void => {\n  const meta = trimMeta(f.style.seed);\n  // Triangulated","near: boolean, color: Rgba): void => {\n  const meta = plainMeta(f.style.seed);\n  // Triangulated"),
("slab(sink, f.b.ring, f.top, solid(SWATCH.stone), meta);","slab(sink, f.b.ring, f.top, solid(SWATCH.stone), trimMeta(f.style.seed));"))
sub(L+'elevation.ts',
("import { type FacadeFrame, type Wall, trimMeta }","import { type FacadeFrame, type Wall, plainMeta, trimMeta }"),
("panel(sink, w, u0, u1, y0, f.top, 0, color, meta);","panel(sink, w, u0, u1, y0, f.top, 0, color, plainMeta(f.style.seed));"),
("width, merlon, 0.44, color, { rotY, bottom: false });","width, merlon, 0.44, color, { rotY, bottom: false, uv2: plainMeta(0) });"))
sub(L+'landmark-plan.ts',
("type Wall, trimMeta }","type Wall, plainMeta, trimMeta }"),
("0.012, solid(SWATCH[t.upper]), meta);","0.012, solid(SWATCH[t.upper]), plainMeta(f.style.seed));"))
sub(L+'spire.ts',
("import { type Wall, trimMeta }","import { type Wall, plainMeta, trimMeta }"),
("8, Math.atan2(sq.d.z, sq.d.x) + Math.PI / 8, copper, meta);","8, Math.atan2(sq.d.z, sq.d.x) + Math.PI / 8, copper, plainMeta(f.style.seed));"),
("near ? 2.2 : 0.6, trim, copper, meta);","near ? 2.2 : 0.6, trim, copper, plainMeta(f.style.seed));"))
sub(L+'church-roof.ts',
("import { trimMeta }","import { plainMeta, trimMeta }"),
("[[r, 0], [r, d.drum]], 8, Math.PI / 8, wall, meta);","[[r, 0], [r, d.drum]], 8, Math.PI / 8, wall, plain);"),
("[r * 0.24, h]], 8, Math.PI / 8, copper, meta);","[r * 0.24, h]], 8, Math.PI / 8, copper, plain);"),
("trim: Rgba, copper: Rgba, meta: Uv): void => {\n  const r = d.r;","trim: Rgba, copper: Rgba, plain: Uv, meta: Uv): void => {\n  const r = d.r;"),
("dome(sink, d, wall, trim, copper, meta);","dome(sink, d, wall, trim, copper, plainMeta(f.style.seed), meta);"),
("[[0.8, 0], [0.8, 1.6]], 8, Math.PI / 8, wall, meta);","[[0.8, 0], [0.8, 1.6]], 8, Math.PI / 8, wall, plainMeta(f.style.seed));"),
("[0.06, t.top - t.y - 2.2]], 8, Math.PI / 8, copper, meta);","[0.06, t.top - t.y - 2.2]], 8, Math.PI / 8, copper, plainMeta(f.style.seed));"))
sub(L+'kit.ts',
("type Wall, hiddenWall, trimMeta }","type Wall, hiddenWall, plainMeta, trimMeta }"),
("p.shell[p.shell.length - 1] as [number, number]], 8, base.phase, color, meta);","p.shell[p.shell.length - 1] as [number, number]], 8, base.phase, color, plainMeta(f.style.seed));"),
("p.onion[5] as [number, number]], 8, base.phase, color, meta);","p.onion[5] as [number, number]], 8, base.phase, color, plainMeta(f.style.seed));"))
sub(M+'superstructure/frame.ts',
("import { type FacadeFrame, type Wall, trimMeta, wallMeta }","import { type FacadeFrame, type Wall, plainMeta, trimMeta, wallMeta }"),
("""const PLATED: ReadonlySet<string> = new Set(["wall", "great tank"]);
""","""const PLATED: ReadonlySet<string> = new Set(["wall", "great tank"]);
/** The other bodies, in the walls' own skin: walls to the painted look as well, where the frames, the steel and the bands are trims. */
const BODIES: ReadonlySet<string> = new Set(["pier", "arch", "side arch", "blind arch", "saw roof", "roof", "capsule", "shaft", "council lantern", "tank", "water main"]);
"""),
("PLATED.has(this.piece) ? platedMeta(seed) : trimMeta(seed);","PLATED.has(this.piece) ? platedMeta(seed) : BODIES.has(this.piece) ? plainMeta(seed) : trimMeta(seed);"))
sub('npr/wall-paint.ts',
("  float trim = 1.0 - step(0.5, code);\n","  // A wall without windows has a mark of its own (`PLAIN_WALL`, or the plates' half a bay).\n  float trim = code < 0.5 && fract(meta.x) < 0.05 ? 1.0 : 0.0;\n"))
