p='packages/sim/test/step-landings.test.ts'
s=open(p).read()
a='''  it("goes on from one flight to the next by the inner side'''
assert s.count(a)==1
s=s.replace(a,'''  it("is a flight's own beside the next that comes back along it round a sharp bend, and its rise where that lies on it", () => {
    // The next flight turns back by 135 degrees and climbs 0.3 a metre.
    const [bend, top] = [{ x: 8, z: 0 }, { x: 2, z: 6 }];
    const d = Math.SQRT1_2;
    const side = (t: number, v: number) => ({ x: 8 - d * t - d * v, z: d * t - d * v });
    const back = { a: bend, b: top, ys: Array.from({ length: 19 }, (_, i) => 1.6 + 0.3 * Math.max(0, -1.5 + (i * (Math.hypot(6, 6) + 3)) / 18)), rings: [[side(0, -1.5), side(8, -1.5), side(8, 1.5), side(0, 1.5)]] };
    const flat = { a: { x: 0, z: 0 }, b: bend, ys: Array.from({ length: 19 }, () => 1.6), rings: [[{ x: 0, z: -1.5 }, { x: 8, z: -1.5 }, { x: 8, z: 1.5 }, { x: 0, z: 1.5 }]] };
    // 2.8 m along the next flight's line but 3.5 m off it.
    expect(bandHeight(4, -1, 0, [flat, back])).toBeCloseTo(1.6, 6);
    expect(bandHeight(7, 1, 0, [flat, back])).toBeCloseTo(1.6 + 0.3 * Math.SQRT2, 1);
  });

'''+a)
open(p,'w').write(s)
