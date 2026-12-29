import re
p='carp-hologram.ts'; s=open(p).read()
def r(a,b):
    global s
    assert s.count(a)==1,(s.count(a),a); s=s.replace(a,b)
r('''  for (const side of [(p: P3) => p, other]) lines(face, side);
  return plan;
};
''','''  for (const side of [(p: P3) => p, other]) lines(face, side);
  snout(face, m, smooth(0, 0)[0]);
  return plan;
};
''')
r('''const f1 = (n''','''/** The rounded end of its snout before the skin's first ring, which is open: metres before it, the share of its radius, and how far the skin looks forward. */
const SNOUT = [[0, 1, 0], [0.09, 0.7, 1.3], [0.16, 0.19, 3]] as const;
const TIP = 0.178;

/** Closes the head with `m` sides as the skin has them, and draws the mouth across it from side to side, as the sculpture's. */
const snout = (face: Face, m: number, first: number): void => {
  const at = (i: number, f: number, e = 0): P3 => {
    const [before, wide] = SNOUT[i]!;
    const [, y, z] = skin(0, f);
    const r = Math.hypot(y, z);
    return [-before - e, y * wide + (y / r) * e, z * wide + (z / r) * e];
  };
  const looks = (i: number, f: number): P3 => {
    const a = (f * Math.PI) / 180;
    return unit([i ? -SNOUT[i]![2] : first, Math.sin(a), Math.cos(a) / 0.7]);
  };
  const tip: P3 = [-TIP, 0, 0];
  for (let k = 0; k < m; k++) {
    const [f, g] = [(k / m) * 360, ((k + 1) / m) * 360];
    for (let i = 0; i + 1 < SNOUT.length; i++) {
      const [a, b] = [looks(i, (f + g) / 2), looks(i + 1, (f + g) / 2)];
      face([at(i, f), at(i, g), at(i + 1, g), at(i + 1, f)], [looks(i, f), looks(i, g), looks(i + 1, g), looks(i + 1, f)], add(a, b), COLOR.ice, 0);
    }
    const last = SNOUT.length - 1;
    face([at(last, f), at(last, g), tip], [looks(last, f), looks(last, g), [-1, 0, 0]], [-1, 0, 0], COLOR.ice, 0);
  }
  const half1: P3[] = [at(1, -28, 0.02), ...Array.from({ length: 4 }, (_, i) => skin(0.012 + i * 0.02, -22 - i * 7, 0.04))];
  const mouth = [...half1.map((p): P3 => [p[0], p[1], -p[2]]).reverse(), [-TIP - 0.02, -0.045, 0] as P3, ...half1];
  ribbon(face, mouth, 0.03, [1.7, 0.75, 0.4], [1, 0, 0]);
};

const f1 = (n''')
r('''/** A flat line of light, seen from both of its sides. */
const ribbon = (face: Face, line: readonly P3[], r: number, c: Rgb): void => {''','''/** A flat line of light, seen from both of its sides; where it goes from side to side of the fish it lies across `over`. */
const ribbon = (face: Face, line: readonly P3[], r: number, c: Rgb, over: P3 = [0, 1, 0]): void => {''')
r('''Math.abs(t[2]) > 0.9 ? [0, 1, 0] : [0, 0, 1]));
    face(''','''Math.abs(t[2]) > 0.9 ? over : [0, 0, 1]));
    face(''')
r('''/** The coral it goes over to far away, where its ice would pass for the lanterns' and the rods' light. */
const FAR = { from: 46, to: 68, coral: [1, 0.56, 0.42], more: 0.9 } as const;
/** How much of what is behind it its light covers: it stands out before a lit wall and is still seen through. */
const COVERS = { near: 0.25, far: 0.5 } as const;
''','''/**
 * The coral it goes over to far away, where its ice would pass for the lanterns' and the rods' light. Its edge is weaker
 * there (`rim`) and no layer of its skin lighter than \\`most\\`: a head turned to us, all edge and one layer over another, was white.
 */
const FAR = { from: 46, to: 68, coral: [1, 0.56, 0.42], more: 0.9, rim: 0.5, most: [1, 0.6, 0.46] } as const;
/**
 * How much of what is behind it its light covers: it stands out before a lit wall and is still seen through. \\`wall\\`: seen
 * from its own height or from above, with fronts behind it and not the sky; \\`edge\\`: more of it on its edge far away.
 */
const COVERS = { near: 0.25, wall: 0.38, far: 0.62, edge: 0.25 } as const;
/** The lines across it: metres from one to the next, and how much darker they are. */
const LINES = { step: 0.17, dark: 0.6 } as const;
''')
s=s.replace('\\`most\\`','`most`').replace('\\`wall\\`','`wall`').replace('\\`edge\\`','`edge`')
r('''/** How strong it is, and how thick the haze. */
uniform vec2 power;''','''/** How strong it is, how thick the haze, and the least it covers. */
uniform vec3 power;''')
r('0.36 + 0.25 * far + 0.95 * rim','0.36 + 0.25 * far + mix(0.95, ${f1(FAR.rim)}, far) * rim')
r('vAlong / 0.13','vAlong / ${f1(LINES.step)}'); r('1.0 - 0.45 * (1.0 - bar)','1.0 - ${f1(LINES.dark)} * (1.0 - bar)')
r('far * (1.0 - 0.5 * rim) * smooth','far * (1.0 - 0.6 * vColor.a) * smooth')
r('''  gl_FragColor = vec4(c * c * a * 1.25 + c * a * 0.12, min(a, 1.0) * mix(${f1(COVERS.near)}, ${f1(COVERS.far)}, far) * (1.0 - 0.6 * vSpark));''','''  vec3 light = c * c * a * 1.25 + c * a * 0.12;
  light = mix(light, min(light, vec3(${FAR.most.map(f1).join(", ")})), far * (1.0 - max(vColor.a, vSpark)));
  float near = max(power.z, mix(${f1(COVERS.near)}, ${f1(COVERS.wall)}, smoothstep(-0.2, 0.0, v.y / dist)));
  float covers = mix(near, ${f1(COVERS.far)} + ${f1(COVERS.edge)} * rim, far);
  gl_FragColor = vec4(light, min(a, 1.0) * covers * (1.0 - 0.6 * vSpark));''')
open(p,'w').write(s)
p='carp-flight.ts'; s=open(p).read()
r('''/** The nodes of the spine the shader''','''/** The least it covers of what is behind it: while it still lies on the sculpture one would see two fish at once. */
export const coversAt = (f: Flight): number => 0.55 * (1 - ease(1.5, 3, f.t));

/** The nodes of the spine the shader''')
open(p,'w').write(s)
p='koi-carp.ts'; s=open(p).read()
r('FLIGHT, flightAt','FLIGHT, coversAt, flightAt')
r('setVector2("power", { x: power * startAt(f), y: this.materials.currentRig.fogDensity })','setVector3("power", new Vector3(power * startAt(f), this.materials.currentRig.fogDensity, coversAt(f)))')
open(p,'w').write(s)
