def sub(p, pairs):
  s=open(p).read()
  for a,b in pairs:
    assert s.count(a)==1,(p,s.count(a),a[:80]); s=s.replace(a,b)
  open(p,'w').write(s)
sub('src/npr/wall-spots.ts',[('from its end by the pipe or the corner, in = how far','from its end by the pipe or the corner, in0 = how far')])
sub('src/npr/wall-wear.ts',[('  wearBare = off;\n  wearBrick = brick;','  wearBare = off;\n  wearWall *= 1.0 - off;\n  wearBrick = brick;')])
sub('src/renderer/mapcity/facade2077/spots.ts',[
('import { WORN_SPOTS }','import { EAVES, WORN_SPOTS }'),
('''  const at = (u: number): number => (last ? w.length - u : u);
''','''  const in0 = pipe ? S.pipe : 0;
  const at = (u: number): number => (last ? w.length - u - in0 : u + in0);
'''),
('  if (state < S.aged)','  if (state > S.open) return broadSpots(w, g, [pane[2] * g.storey, pane[3] * g.storey], at);\n  if (state < S.aged)'),
('/** The places `wearSpots`','''/** The broad places of a bare house, as `wearBroad` has them; pane = the window's foot and head over its floor (m), at = metres in from the end they begin at. */
const broadSpots = (w: Wall, g: WallGrid, [sill, head]: readonly [number, number], at: (u: number) => number): Spot[] => {
  const S = WORN_SPOTS;
  const floors = Math.min(3, g.rows);
  const band = (line: number): readonly [number, number] => [
    line === 0 ? S.off.ledge : (line - 1) * g.storey + head + S.off.head,
    line === floors ? floors * g.storey + EAVES - S.off.cornice : line * g.storey + sill - S.off.sill,
  ];
  const spot = (u: number, half: number, [y0, y1]: readonly [number, number]): Spot => ({ u0: Math.max(0, u - half), u1: Math.min(w.length, u + half), y0: g.ground + y0, y1: g.ground + y1 });
  const out = [spot(at(S.side.u), S.side.half[0], [Math.max(S.off.ledge, S.side.y - S.side.half[1]), S.side.y + S.side.half[1]])];
  const line = floors - (floors < 2 ? 0 : 1);
  const bands: readonly (readonly [number, number, readonly [number, number]])[] = [[at(S.run.u), S.run.half, band(0)], [g.bay, S.high, band(line)], [2 * g.bay, S.low, band(line - 1)]];
  for (const [i, [u, half, b]] of bands.entries()) if (b[1] - b[0] > S.least && (i > 0 || floors < 2)) out.push(spot(u, half, b));
  return out;
};

/** The places `wearSpots`'''),
])
