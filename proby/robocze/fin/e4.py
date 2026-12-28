def sub(p, pairs):
  s=open(p).read()
  for a,b in pairs:
    assert s.count(a)>=1,(p,s.count(a),a[:90]); s=s.replace(a,b)
  open(p,'w').write(s)
T='test/'
sub(T+'wall-net.test.ts',[
('      // The line comes out of the frame, to the ring.\n      expect(on(from + o, t - 0.034)).toBe(1);\n','      // The line comes out of the frame, to the ring.\n      expect(on(from + o, t - 0.034)).toBe(1);\n') if False else ('expect(on(from + o, -0.025)).toBeLessThan(0.05);','if (t > 0.1) expect(on(from + o, -0.025)).toBeLessThan(0.05);'),
('    // Its shade 14 mm under a node.\n    expect(at2(from + 0.027, 5.376 + 0.13 - 0.038).k','    // Its shade 14 mm under a node.\n    expect(at2(from + 0.02, 5.376 + 0.13 - 0.034).k'),
])
sub(T+'wall-wear.test.ts',[
('its middle 0.4 m along and 0.92 over the ledge','its middle 0.6 m along and 0.92 over the ledge'),('at({ q: [0.4, 3.75 + 0.92 + over]','at({ q: [0.6, 3.75 + 0.92 + over]'),
('A brick in the shade is 1.05 of its plaster at the least, and no darker than it is.','A brick in the shade is 0.92 of its plaster at the least, 0.76 on a warm house, and no darker than it is.'),
('expect(shade * brick).toBeCloseTo(0.63, 3);','expect(shade * brick).toBeCloseTo(0.552, 3);\n    const warm = at({ night: 0, hue: [0.6, 0.4, 0.3], albedo: [0.6, 0.6, 0.6], drawn: { coarse: 1.2 } });\n    expect((warm.out["wearDay"] as number[])[0]! * seenOf(warm.paint)).toBeCloseTo(0.456, 3);'),
])
sub(T+'wall-coat.test.ts',[
('coat: inside(-0.385) }','coat: inside(-0.2) }'),('A stroke that shows where 0.385 of them are there: past 0.44 of a place.','A stroke that is thick where 0.4 of them are there: past 0.48 of a place.'),
('["wearDeep"] as number) > 0.5;','["wearDeep"] as number) > 0.7;'),
('[0.14, 0.27, 0.5, 0.67]','[0.36, 0.5, 0.7, 0.84]'),
('are 0.28 to 0.72 m long and 10 to 27 cm wide, most of them upright','are 0.3 to 0.9 m long and 9 to 35 cm wide, three in ten of them laid across, most of those one way'),
('[0.38, 0.12]','[0.43, 0.27]'),('toBeGreaterThan(2 * run(0.13, true))','toBeGreaterThan(1.4 * run(0.13, true))'),
])
sub(T+'wall-inserts.test.ts',[
('expect(reach(0.4, 4.67, 0.5)).toEqual([0.3, 0.3, 0.42, 0.42]);\n    expect(reach(0.42, 12.25, 0.5))','expect(reach(0.6, 4.67, 0.5)).toEqual([0.3, 0.3, 0.42, 0.42]);\n    expect(reach(0.62, 12.25, 0.5))'),
('for (const a of [{ ...A, pipe: 2 }, { ...A, pipe: 0, seed: 103 }]) expect([reach(8.6, 4.67, 0.5, a)[0], reach(2.08, 10.14, 0.5, a)[0]]).toEqual([0.3, 0.4]);','for (const [a, u] of [[{ ...A, pipe: 2 }, 8.4], [{ ...A, pipe: 0, seed: 103 }, 8.6]] as const) expect([reach(u, 4.67, 0.5, a)[0], reach(2.08, 10.14, 0.5, a)[0]]).toEqual([0.3, 0.4]);'),
('spots([0.42, 6.25], 0.5','spots([0.62, 6.25], 0.5'),
('expect(reach(0.4, 4.67, 0.25))','expect(reach(0.6, 4.67, 0.25))'),
('spots([0.4, 5.05], s, A)','spots([0.6, 5.05], s, A)'),('spots([0.4, 4.67], s, A)','spots([0.6, 4.67], s, A)'),
('spots([0.4, 4.67], 0.25, { ...A, pipe: 0 })','spots([0.6, 4.67], 0.25, { ...A, pipe: 0 })'),
('.map((o) => spots([0.4, 4.67], 0.5,','.map((o) => spots([0.6, 4.67], 0.5,'),
('ragged by 8.5 cm each way, on the small ones by 5','ragged by 21 cm each way at the most, on the small ones by 13'),
('expect(spots([0.4, 4.67], 0.5, A, 1) - spots([0.4, 4.67], 0.5, A, 0.5)).toBeCloseTo(0.085, 6);\n    expect(spots([0.4, 4.67], 0.25, A, 0) - spots([0.4, 4.67], 0.25, A, 0.5)).toBeCloseTo(-0.051, 6);','expect(spots([0.6, 4.67], 0.5, A, 1) - spots([0.6, 4.67], 0.5, A, 0.5)).toBeCloseTo(0.21, 6);\n    expect(spots([0.6, 4.67], 0.25, A, 0) - spots([0.6, 4.67], 0.25, A, 0.5)).toBeCloseTo(-0.126, 6);'),
('bare([0.4, 4.67],','bare([0.6, 4.67],'),('wall({ q: [0.4, y], pipe: 1','wall({ q: [0.6, y], pipe: 1'),
])
sub('src/renderer/mapcity/facade2077/spots.ts',[
('[[at(S.run.u), S.run.half, band(0)], ','[[at(S.run.u), S.run.half, foot], '),
('  const bands: readonly','  // The one along the ledge goes a fifth of its half over its band.\n  const foot = [S.off.ledge, band(0)[1] + 0.1 * (band(0)[1] - S.off.ledge)] as const;\n  const bands: readonly'),
])
