B='/home/user/SpinalTap/.claude/worktrees/lampiony/packages/engine/src/renderer/mapcity/'
def sub(f,prs):
    s=open(B+f).read()
    for a,b in prs:
        assert s.count(a)==1,(f,a,s.count(a)); s=s.replace(a,b)
    open(B+f,'w').write(s)
sub('lantern-lines.ts',[
(""" * look: from a stretch of the northern fronts three cables spread to the southern ones, four by the clinic's crossing,
 * strung with lanterns of one colour each at even steps. They hang there instead of what chance hung (`quietSpans`).
""",""" * look: from a stretch of the northern fronts three cables spread to the southern ones, four by the clinic's crossing,
 * strung with lanterns of one colour each at even steps. They hang there instead of what chance hung (`quietSpans`). None is
 * tied to the church of the Holy Spirit: the last fan hangs from a mast of 2077 that stands before it (`LANTERN_MAST`).
"""),
("""/** A cable: its northern end and its southern one (world x, y, z), and the colour of its lanterns (null: a bare one). */
type Line = readonly [ax: number, ay: number, az: number, bx: number, by: number, bz: number, color: number | null];
""","""/** A cable: its northern hook and its southern one on their walls (world x, y, z), the colour of its lanterns (null: a bare one), and which way either wall looks (degrees from +x to +z). */
type Line = readonly [ax: number, ay: number, az: number, bx: number, by: number, bz: number, color: number | null, aFaces: number, bFaces: number];

/** The mast before the church the last fan is tied to: its place, its foot and its top (world y), its thickness (m). */
export const LANTERN_MAST = { x: 394.82, z: -90.03, foot: -0.1, top: 9.45, wide: 0.18 } as const;
/** A hook: its plate on the wall, square, and its ear, whose end the cable is tied to, over the wall (m). */
export const HOOK = { plate: 0.12, thick: 0.03, reach: 0.1, ear: 0.045 } as const;
"""),
("""/** A cable of a fan, as every other over the streets (`SpanCable`). */
export const lineCable = ([ax, ay, az, bx, by, bz, color]: Line): SpanCable => ({
  a: { x: ax, y: ay, z: az }, b: { x: bx, y: by, z: bz },
  sag: LINE_SAG.least + LINE_SAG.share * Math.hypot(bx - ax, by - ay, bz - az),
  lanterns: color === null ? null : LANTERN_COLORS[color]!,
});
""","""/** A cable's hook: where its plate lies on the wall, and which way that looks. */
export interface LineHook {
  readonly at: Vec;
  readonly n: Vec;
}
const hookAt = (x: number, y: number, z: number, faces: number): LineHook => ({ at: { x, y, z }, n: { x: Math.cos((faces * Math.PI) / 180), y: 0, z: Math.sin((faces * Math.PI) / 180) } });
const tip = ({ at, n }: LineHook): Vec => ({ x: at.x + n.x * HOOK.reach, y: at.y, z: at.z + n.z * HOOK.reach });

/** A cable of a fan, as every other over the streets (`SpanCable`), from its one hook's ear to the other's. */
export interface LineCable extends SpanCable {
  readonly hooks: readonly [LineHook, LineHook];
}
export const lineCable = ([ax, ay, az, bx, by, bz, color, aFaces, bFaces]: Line): LineCable => {
  const hooks = [hookAt(ax, ay, az, aFaces), hookAt(bx, by, bz, bFaces)] as const;
  const [a, b] = [tip(hooks[0]), tip(hooks[1])];
  return { a, b, sag: LINE_SAG.least + LINE_SAG.share * Math.hypot(b.x - a.x, b.y - a.y, b.z - a.z), lanterns: color === null ? null : LANTERN_COLORS[color]!, hooks };
};
"""),
("export const STREET_CABLES: readonly SpanCable[]","export const STREET_CABLES: readonly LineCable[]"),
("export const cablesIn = (b: Box2): SpanCable[]","export const cablesIn = (b: Box2): LineCable[]"),
])
sub('street-lanterns.ts',[
("""import { LANTERN, cablesIn, lanternSpots } from "./lantern-lines";
""","""import { HOOK, LANTERN, LANTERN_MAST, type LineHook, cablesIn, lanternSpots } from "./lantern-lines";
"""),
("""/** The fans' cables and the lanterns' bodies, into the near mesh. */
export const planLanternBodies = (sink: MeshSink, spans: readonly Span[], b: Box2, lite: boolean, ground: CanyonGround): void => {
  for (const c of cablesIn(b)) cable(sink, c.a, c.b, c.sag, DARK, THICK, lite ? PIECES.lite : PIECES.full);
  if (lite) return;
""","""/** What a cable is tied to: a plate flat on the wall and an ear standing out of it, in the cable's colour. */
const drawHook = (sink: MeshSink, { at, n }: LineHook): void => {
  const rotY = -Math.atan2(n.z, n.x);
  const out = (d: number): Vec => ({ x: at.x + n.x * d, y: at.y, z: at.z + n.z * d });
  sink.box(out(HOOK.thick / 2), HOOK.thick, HOOK.plate, HOOK.plate, DARK, { rotY });
  sink.box(out((HOOK.thick + HOOK.reach) / 2), HOOK.reach - HOOK.thick, HOOK.ear * 1.6, HOOK.ear, DARK, { rotY });
};

/** The mast's shoe and its collar over it: how much wider than the mast and how high (m). */
const SHOE = [[2.6, 0.14], [1.6, 1.1]] as const;
/** The mast before the church, square to it (the way the hooks on it look). */
const drawMast = (sink: MeshSink): void => {
  const { x, z, foot, top, wide } = LANTERN_MAST;
  sink.box({ x, y: (foot + top) / 2, z }, wide, top - foot, wide, DARK);
  for (const [times, high] of SHOE) sink.box({ x, y: foot + high / 2, z }, wide * times, high, wide * times, DARK);
};

/** The fans' cables with their hooks and the lanterns' bodies, into the near mesh; a phone draws no hooks. */
export const planLanternBodies = (sink: MeshSink, spans: readonly Span[], b: Box2, lite: boolean, ground: CanyonGround): void => {
  for (const c of cablesIn(b)) cable(sink, c.a, c.b, c.sag, DARK, THICK, lite ? PIECES.lite : PIECES.full);
  const { x, z } = LANTERN_MAST;
  if (x >= b.minX && x < b.maxX && z >= b.minZ && z < b.maxZ) drawMast(sink);
  if (lite) return;
  for (const c of cablesIn(b)) for (const h of c.hooks) drawHook(sink, h);
"""),
(" * its near mesh, the glass into its sign mesh: no draw call more."," * its near mesh, the glass into its sign mesh: no draw call more, as go the hooks and the mast before the church."),
])
