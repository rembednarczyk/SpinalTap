p='packages/sim/test/flight-bends-walk.test.ts'
s=open(p).read()
s=s.replace('${i ? "from the bend" : "to the bend"}','${i ? "up" : "down"}')
open(p,'w').write(s)
p='packages/sim/test/step-landings.test.ts'
s=open(p).read()
old='''    expect(crossFall({ a: p.a, b: p.b, rings: [[{ x: 1, z: -1.4 }'''
assert s.count(old)==1
end='''}, at)).toBeLessThan(0.03);
  });
});
'''
assert s.count(end)==1
new='''}, at)).toBeLessThan(0.03);
  });

  it("goes on from one flight to the next by the inner side of a bend where the next is too short for a landing, whichever way they turn", () => {
    for (const s of [1, -1]) {
      // The next one climbs 1.3 m in 2.5: no landing leaves it a grade a walker climbs.
      const [p, q] = way([0, 0], [8, 0], [8, 2.5 * s]) as [StepRun, StepRun];
      const slope = (x: number, z: number) => 0.2 * x + 0.52 * z * s;
      const ground = bendGround([p, q], [0, 1.6, 2.9]);
      expect(ground[1]!.level[0]).toBeLessThan(0.2);
      const rings = [[[0, -1.5], [9.5, -1.5], [6.5, 1.5], [0, 1.5]], [[9.5, -1.5], [9.5, 2.5], [6.5, 2.5], [6.5, 1.5]]].map((r) => [r.map(([x, z]) => ({ x: x!, z: z! * s }))]);
      const bands = [p, q].map((r, i) => ({ a: r.a, b: r.b, ys: stationsOf(r.a, r.b, slope, ground[i]), rings: rings[i]! }));
      for (const order of [bands, [...bands].reverse()]) {
        const at = (x: number, z: number) => bandHeight(x, z * s, slope(x, z * s), order);
        // Across the seam of the two, over its whole width, and at the bend the bend's own height.
        for (let k = -1.2; k < 1.25; k += 0.2) expect(Math.abs(at(8 - k - 0.1, k - 0.1) - at(8 - k + 0.1, k + 0.1)), `${s} ${k.toFixed(1)}`).toBeLessThan(0.12);
        expect(at(8, 0)).toBeCloseTo(1.6, 1);
        for (const v of [-1.2, 0, 1.2]) for (let t = 5; t < 7.9; t += 0.1) expect(Math.abs(at(t + 0.1, v) - at(t, v)), `${s} ${t.toFixed(1)} ${v}`).toBeLessThan(0.07);
      }
    }
  });
});

describe("a run's ground over a terrace's edge (G-2278)", () => {
  const [a, b] = [{ x: 0, z: 0 }, { x: 10, z: 0 }];
  /** Two levels `rise` apart, the bank between them from x 4 to 6. */
  const terrace = (rise: number) => (x: number) => rise * Math.max(0, Math.min(1, (x - 4) / 2));
  const ys = (h: (x: number) => number) => stationsOf(a, b, h);
  const climb = (h: (x: number) => number) => { const y = ys(h); return Math.max(...y.slice(1).map((v, i) => Math.abs(v - y[i]!))) / (13 / (y.length - 1)); };

  it("climbs no steeper than STEEPEST there, up and down alike, its ends as they are", () => {
    for (const h of [terrace(1.6), (x: number) => 5 - terrace(1.6)(x)]) {
      expect(climb(h)).toBeGreaterThan(STEEPEST - 0.02);
      expect(climb(h)).toBeLessThan(STEEPEST + 0.005);
      expect(ys(h)[0]).toBeCloseTo(h(0), 3);
      expect(ys(h).at(-1)).toBeCloseTo(h(10), 3);
    }
  });

  it("is the map's where that climbs more gently, and an even climb where the run is steeper from end to end", () => {
    const gentle = terrace(1);
    ys(gentle).forEach((y, i, all) => expect(y).toBeCloseTo(gentle(-1.5 + (i * 13) / (all.length - 1)), 3));
    const steep = terrace(7);
    ys(steep).forEach((y, i, all) => { const t = -1.5 + (i * 13) / (all.length - 1); if (t > 0 && t < 10) expect(y, `${t}`).toBeCloseTo(0.7 * t, 2); });
  });
});
'''
s=s.replace(end,new)
open(p,'w').write(s)
