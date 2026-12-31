/**
 * What the leaves of the trees by the clinic hold of the street's light at night (ADR-0143, `LEAFY_STYLE`): in the dark look a crown
 * seen from under it was one black plate. Every leaf has a share of its own, told by its vertex alpha, the more the further out in the
 * crown; and where the crown turns from the eye its edge catches the lamps. By day the sun comes through the leaves turned from it:
 * without that a crown over one's head was as black under a clear sky.
 */
export const LEAF_LIGHT = {
  /** The alphas of a leaf with no share and with all of it: paint to every other rule (over glass's 0.75, under a door's 0.85). */
  alpha: [0.78, 0.84],
  /** How much of its own colour a leaf gives by night, with no share and with all of it. */
  own: [0.035, 0.15],
  /** From which brightness of the leaf on it takes less of all this, and from which none (luma): a leaf in some lamp's light stays as it was, and the street keeps its shade. */
  held: [0.04, 0.115],
  /** The lamps' light on the crown's edge, and from which turn from the eye to which (0 facing it, 1 edge on). */
  edge: { color: [0.05, 0.037, 0.02], from: 0.6, to: 0.95 },
  /** How much of the sun a leaf lets through to the side turned from it. */
  through: 0.5,
} as const;

const L = LEAF_LIGHT;
const [A, B] = L.alpha;

/** The vertex alpha of a leaf with this share (0..1) of the light. */
export const leafAlpha = (share: number): number => A + (B - A) * Math.min(Math.max(share, 0), 1);

const f = (n: number): string => (Number.isInteger(n) ? n.toFixed(1) : String(Number(n.toFixed(5))));

/** On the painted things of the street, before the haze. */
export const LEAF_LIGHT_GLSL = /* glsl */ `#if defined(DUSK) && defined(DRESS_FLAGS) && defined(VERTEXCOLOR) && !defined(FACADE) && !defined(CITYKIT)
  if (vColor.a > ${f(A - 0.005)} && vColor.a < ${f(B + 0.005)}) {
    float edgeOn = smoothstep(${f(L.edge.from)}, ${f(L.edge.to)}, 1.0 - abs(dot(n, v)));
    color += (vColor.rgb * mix(${f(L.own[0])}, ${f(L.own[1])}, (vColor.a - ${f(A)}) / ${f(B - A)}) + vec3(${L.edge.color.map(f).join(", ")}) * edgeOn) * duskNow.x * (1.0 - smoothstep(${f(L.held[0])}, ${f(L.held[1])}, dot(color, vec3(0.2126, 0.7152, 0.0722))));
    color += vColor.rgb * sunColor * ${f(L.through)} * max(-dot(n, normalize(sunDir)), 0.0) * moonCast * (1.0 - duskNow.x);
  }
#endif
`;
