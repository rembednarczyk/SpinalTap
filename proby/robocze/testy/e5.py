exec(open('/tmp/claude-0/s/999399459739/scratchpad/testy/e1.py').read().split("# one minute")[0])
G='tools/glitch-scan/test/'
f=G+'sign-cornice.ts'
sub(f,'''  const out: PlateInTrim[] = [];
  for (const p of plates) {
    let building: string | null = null;''','''  const out: PlateInTrim[] = [];
  for (const p of plates) {
    // A plate no band near it reaches in height has no sample in one: most of the city's signs, not sampled.
    const corners = [p.a, p.b, p.d, [p.b[0] + p.d[0] - p.a[0], p.b[1] + p.d[1] - p.a[1], p.b[2] + p.d[2] - p.a[2]]] as const;
    const ys = corners.map((c) => c[1]);
    const [bottom, top] = [Math.min(...ys), Math.max(...ys)];
    const reached = [...index.within(boundsOf(corners.map(([x, , z]) => ({ x, z }))))].some((i) => outer[i]!.some(({ band, ring }) => ring !== null && top > band.bottom && bottom < band.top));
    if (!reached) continue;
    let building: string | null = null;''')
f=G+'facade-solids.ts'
sub(f,'''  readonly bounds: Box2;
  readonly inside: (x: number, y: number, z: number) => boolean;
}
''','''  readonly bounds: Box2;
  /** Its lowest and highest point: a piece all under or over it has no point in it. */
  readonly y: readonly [number, number];
  readonly inside: (x: number, y: number, z: number) => boolean;
}
''')
sub(f,'bounds: footprint(b), inside:','bounds: footprint(b), y: [b.c.y - b.h / 2, b.c.y + b.h / 2], inside:')
sub(f,'bounds: boundsOf(ring), inside:','bounds: boundsOf(ring), y: [band.bottom, band.top], inside:')
sub(f,'''  const out: PlateInSolid[] = [];
  for (const p of pieces) {
    let hit''','''  const out: PlateInSolid[] = [];
  for (const p of pieces) {
    // Its points looked up one by one only where a solid's bounds meet the piece's: most of the city's pieces have none.
    const b = boxOf(p.points);
    if (![...index.within(b)].some((i) => solids[i]!.y[1] >= b.minY && solids[i]!.y[0] <= b.maxY)) continue;
    let hit''')
sub(f,'''/** Each piece with a point in a solid, out of every outline in `rings`. */''','''/** The bounds of flat points (`Piece`). */
const boxOf = (points: Float64Array): Box2 & { readonly minY: number; readonly maxY: number } => {
  const [lo, hi] = [[Infinity, Infinity, Infinity], [-Infinity, -Infinity, -Infinity]];
  for (let i = 0; i < points.length; i++) {
    const v = points[i]!;
    const k = i % 3;
    if (v < lo[k]!) lo[k] = v;
    if (v > hi[k]!) hi[k] = v;
  }
  return { minX: lo[0]!, minY: lo[1]!, minZ: lo[2]!, maxX: hi[0]!, maxY: hi[1]!, maxZ: hi[2]! };
};

/** Each piece with a point in a solid, out of every outline in `rings`. */''')
f=G+'cable-spans.ts'
sub(f,'''  const p = sink.positions;
  let best = { x: 0, z: 0, clearance: Infinity };
  const edge = (i: number, j: number) => {
''','''  const p = sink.positions;
  let best = { x: 0, z: 0, clearance: Infinity };
  // The quads of a ribbon share their sides, each with corners of its own: a side is walked once, by its corners' places.
  const places = new Map<string, number>();
  const place = Array.from({ length: p.length / 3 }, (_, i) => {
    const key = `${p[i * 3]},${p[i * 3 + 1]},${p[i * 3 + 2]}`;
    return places.get(key) ?? places.set(key, i).get(key)!;
  });
  const walked = new Set<number>();
  const edge = (from: number, to: number) => {
    const [i, j] = [Math.min(place[from]!, place[to]!), Math.max(place[from]!, place[to]!)];
    const side = i * place.length + j;
    if (walked.has(side)) return;
    walked.add(side);
''')
f=G+'vehicle-pieces.ts'
sub(f,'''  const skins = new Map<string, ReturnType<typeof decodePng>>();
  /** A close-up's''','''  /** A close-up's''')
sub(f,'const closeUpChecks = (kit: ReturnType<typeof parseCityKit>, look: VehicleProps):','const closeUpChecks = (kit: ReturnType<typeof parseCityKit>, look: VehicleProps, skins: Skins):')
sub(f,'  const closeUps = closeUpChecks(kit, look);','  const skins: Skins = new Map();\n  const closeUps = closeUpChecks(kit, look, skins);')
sub(f,'() => skinRemnants(kit, look)','() => skinRemnants(kit, look, skins)')
sub(f,'''const skinRemnants = (kit: ReturnType<typeof parseCityKit>, look: VehicleProps): Finding[] => {''','''const skinRemnants = (kit: ReturnType<typeof parseCityKit>, look: VehicleProps, decoded: Skins): Finding[] => {''')
sub(f,'sourceRemnants(decodePng(data.skins!.get(skin)!.color, inflateSync), OWN_DECALS)','sourceRemnants(decoded.get(skin) ?? decodePng(data.skins!.get(skin)!.color, inflateSync), OWN_DECALS)')
sub(f,'''/** The colours of the bakes' own decals''','''/** The skins' texels decoded so far, by the skin's name: the close-ups' doors read them first, the remnants' check again. */
type Skins = Map<string, ReturnType<typeof decodePng>>;

/** The colours of the bakes' own decals''')
