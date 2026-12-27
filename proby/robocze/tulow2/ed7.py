R='packages/engine/'
sub(R+'src/npr/cloth-dent.ts',[
("""const BESIDE = 0.3;
const SLOPE = 0.1;""","""const BESIDE = 0.16;
const SLOPE = 0.2;
/** Under it cloth hangs: down from the arm it goes along so much further than round the body. */
const HANGS = 0.5;"""),
("  float l = length(w - u * inward);\n","  vec3 aside = w - u * inward;\n  float l = length(aside);\n  float off = max(length(aside * vec3(1.0, ${f(HANGS)}, 1.0)) - r, 0.0);\n"),
("(r - l) * ${f(SLOPE)}) - u;","-off * ${f(SLOPE)}) - u;"),
("smoothstep(0.0, ${f(HEM[1])}, l - r));","smoothstep(0.0, ${f(HEM[1])}, off));"),
("smoothstep(0.0, ${f(BESIDE)}, l - r))","smoothstep(0.0, ${f(BESIDE)}, off))"),
])
sub(R+'src/renderer/cloth-room.ts',[
("/** How far the skin is from (x, y, z) level towards (dx, dz); nothing within `most`: `most`. */\n  from(x: number, y: number, z: number, dx: number, dz: number, most: number): number {",
 "/** How far the skin is from (x, y, z) level towards (dx, dz); nothing within `most`: `most`. `over`: skin on the other side of the point too is in the way. */\n  from(x: number, y: number, z: number, dx: number, dz: number, most: number, over = false): number {"),
("      if (along > -OFF_SKIN) near = Math.min(near, along);","      if (over || along > -OFF_SKIN) near = Math.min(near, along);"),
("  /** How far the cloth at (x, y, z) may give way level in to the middle of the body (m). */\n  roomAt(x: number, y: number, z: number, [mx, mz]: readonly [number, number]): number {","  /** How far the cloth at (x, y, z) may give way level in to the middle of the body (m); `over`: none where the skin is out through it. */\n  roomAt(x: number, y: number, z: number, [mx, mz]: readonly [number, number], over = false): number {"),
("Math.min(long, MOST_ROOM + OFF_SKIN)) - OFF_SKIN;","Math.min(long, MOST_ROOM + OFF_SKIN), over) - OFF_SKIN;"),
])
sub(R+'src/renderer/skirt-cloth.ts',[("p.z + s * under, over.middle)","p.z + s * under, over.middle, true)")])
