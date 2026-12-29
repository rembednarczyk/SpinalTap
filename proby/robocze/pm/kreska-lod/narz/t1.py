import re
R='packages/engine/test/'
def ed(f,subs):
    s=open(R+f).read()
    for a,b in subs:
        assert s.count(a)==1,(f,s.count(a),a[:90]); s=s.replace(a,b)
    open(R+f,'w').write(s)
ed('ink-reach.test.ts',[
("/** Pass 2 over them, and what a pixel of the picture is told: how far it is clear, and whether no floor is near. */",
"""/** What a pixel of the picture is told: how far it is clear to the right, to the left, up and down, and whether no floor is near. */
interface Told {
  readonly clear: readonly number[];
  readonly bare: number;
}
/** Pass 2 over them. */"""),
("  return (x: number, y: number): readonly [number, number] => {","  return (x: number, y: number): Told => {"),
("""    return asked.call("reachHere", [[1 / p.w, 1 / p.h]], { ...NAMES, tiles: [tw, th], vUV: [(x + 0.5) / p.w, (y + 0.5) / p.h] }).value as unknown as readonly [number, number];
""","""    const tile = asked.call("reachHere", [[1 / p.w, 1 / p.h]], { ...NAMES, tiles: [tw, th], vUV: [(x + 0.5) / p.w, (y + 0.5) / p.h] }).value as number[];
    return { clear: asked.call("inkClear", [tile]).value as number[], bare: tile[2]! };
"""),
("/** The line and the crowd the ink finds at a pixel with the heaviest hand, all five rings. */\nconst lineAt = (p: Picture, x: number, y: number, step = 1): number[] => {",
 "/** The line and the crowd the ink finds at a pixel with the heaviest hand, all five rings, told how far it is clear. */\nconst lineAt = (p: Picture, x: number, y: number, clear: readonly number[] = [0, 0, 0, 0], step = 1): number[] => {"),
("[[...n], d, facing, 5.3, step], {","[[...n], d, facing, 5.3, step, [...clear]], {"),
("[[...n], d, facing, 1, 1], {","[[...n], d, facing, 1, 1, [0, 0, 0, 0]], {"),
("clears only pixels whose rings, looked at after all, have no line and no crowd, and leaves the lines alone: %s","leaves every line and crowd as it is when each ring is looked at after all, and clears whole pixels and single directions: %s"),
("""    let [clear, inked] = [0, 0];
""","""    let [clear, some, inked] = [0, 0, 0];
"""),
("""      const far = told(x, y)[0];
      if (p.at(x, y).d <= 0) continue;
      const [line, crowd] = lineAt(p, x, y);
      if (line! > 0) inked++;
      if (far === 0) continue;
      expect(far).toBe(INK_CLEAR[0]);
      clear++;
      expect([line, crowd], `${name} ${x}, ${y}`).toEqual([0, 0]);
    }
""","""      const far = told(x, y).clear;
      if (p.at(x, y).d <= 0) continue;
      const whole = lineAt(p, x, y);
      if (whole[0]! > 0) inked++;
      if (Math.max(...far) === 0) continue;
      for (const one of far) expect([0, INK_CLEAR[0]]).toContain(one);
      expect(lineAt(p, x, y, far), `${name} ${x}, ${y}, ${far.join()}`).toEqual(whole);
      if (Math.min(...far) === 0) some++;
      else {
        clear++;
        expect(whole, `${name} ${x}, ${y}`).toEqual([0, 0]);
      }
    }
    expect(some, name).toBeGreaterThan(50);
"""),
("""        const inside = x >= 8 && x < 40 && y >= 8 && y < 32;
        expect(told(x, y)[0], `${n.join()} ${x}, ${y}`).toBe(inside ? INK_CLEAR[0] : 0);
""","""        const inside = x >= 8 && x < 40 && y >= 8 && y < 32;
        expect(told(x, y).clear, `${n.join()} ${x}, ${y}`).toEqual(Array(4).fill(inside ? INK_CLEAR[0] : 0));
"""),
("""    expect([7, 8, 11, 12, 35, 36, 39, 40].map((x) => told(x, 20)[0])).toEqual([0, 5, 5, 9, 9, 5, 5, 0]);
    expect([7, 8, 11, 12, 27, 28, 31, 32].map((y) => told(20, y)[0])).toEqual([0, 5, 5, 9, 9, 5, 5, 0]);
""","""    expect([7, 8, 11, 12, 35, 36, 39, 40].map((x) => told(x, 20).clear)).toEqual([0, 5, 5, 9, 9, 5, 5, 0].map((far) => Array(4).fill(far)));
    expect([7, 8, 11, 12, 27, 28, 31, 32].map((y) => told(20, y).clear)).toEqual([0, 5, 5, 9, 9, 5, 5, 0].map((far) => Array(4).fill(far)));
"""),
("""    for (let x = 0; x < p.w; x++) if (wide(x, 20)[0] === 9) for (let by = 1; by <= 8; by++) expect([p.at(x + by, 20).n, Math.abs(p.at(x + by, 20).d - p.at(x, 20).d) < 0.1, Math.abs(p.at(x - by, 20).d - p.at(x, 20).d) < 0.1]).toEqual([p.at(x, 20).n, true, true]);
  });
""","""    let seen = 0;
    for (let x = 0; x < p.w; x++) for (const [i, way] of [1, -1].entries()) if (wide(x, 20).clear[i] === 9) for (let by = 1; by <= 8; by++) {
      seen++;
      expect(Math.abs(p.at(x + way * by, 20).d - p.at(x, 20).d), `${x} by ${way * by}`).toBeLessThan(0.1);
    }
    expect(seen).toBeGreaterThan(50);
  });

  it("tells each direction by itself: the tile's own neighbours there and nobody else's", () => {
    // One tile of a wall broken, the 5, 5: who asks it, and over how many tiles.
    const broken = (wide: boolean) => reachOf({ ...SIZE, at: (x, y) => ({ ...wall().at(x, y), ...(x === 22 && y === 22 ? { d: 5 } : {}) }) }, { wide });
    const by = (told: ReturnType<typeof reachOf>, i: number, j: number) => told(4 * i + 1, 4 * j + 2).clear;
    const near = broken(false);
    expect([by(near, 5, 5), by(near, 4, 5), by(near, 6, 5), by(near, 5, 4), by(near, 5, 6), by(near, 4, 4), by(near, 6, 4), by(near, 3, 5)])
      .toEqual([[0, 0, 0, 0], [0, 5, 5, 5], [5, 0, 5, 5], [5, 5, 0, 5], [5, 5, 5, 0], [5, 5, 5, 5], [5, 5, 5, 5], [5, 5, 5, 5]]);
    const far = broken(true);
    expect([by(far, 5, 5), by(far, 4, 5), by(far, 3, 5), by(far, 6, 5), by(far, 7, 5), by(far, 5, 4), by(far, 5, 3), by(far, 5, 6), by(far, 4, 4), by(far, 8, 5)])
      .toEqual([[0, 0, 0, 0], [0, 9, 9, 9], [5, 9, 9, 9], [9, 0, 9, 9], [9, 5, 9, 9], [9, 9, 0, 9], [9, 9, 5, 9], [9, 9, 9, 0], [9, 9, 9, 9], [9, 9, 9, 9]]);
  });

  it("reads the four directions back from two bytes, whatever each says, and nothing from an empty tile", () => {
    const byte = (v: number) => Math.round(v * 255) / 255;
    for (const right of [0, 1, 2]) for (const left of [0, 1, 2]) for (const up of [0, 1, 2]) for (const down of [0, 1, 2]) {
      const told = asked.call("inkClear", [[byte((3 * right + left) / 8), byte((3 * up + down) / 8), 1, 1]]).value;
      expect(told).toEqual([right, left, up, down].map((n) => [0, ...INK_CLEAR][n]));
    }
    expect(asked.call("inkClear", [[0, 0, 0, 0]]).value).toEqual([0, 0, 0, 0]);
  });
"""),
("n: tilt(up) }) })(20, 20)[1];","n: tilt(up) }) })(20, 20).bare;"),
])
s=open(R+'ink-reach.test.ts').read(); assert s.count('expect(told(x, y)[1],')==2; s=s.replace('expect(told(x, y)[1],','expect(told(x, y).bare,'); open(R+'ink-reach.test.ts','w').write(s)
s=open(R+'painted-ink.test.ts').read()
s=s.replace('s.d, 1, weight, 1], globals','s.d, 1, weight, 1, NOT_CLEAR], globals').replace('100 / 800, 3.6, 1], globals','100 / 800, 3.6, 1, NOT_CLEAR], globals')
s=s.replace('air = 0, clear = 0): number','air = 0, clear = 0): number').replace('[...s.n], s.d, clear], globals','[...s.n], s.d, Array(4).fill(clear)], globals').replace('[...EYEWARD], d, clear], {','[...EYEWARD], d, Array(4).fill(clear)], {')
s=s.replace('[...EYEWARD], d], globals','[...EYEWARD], d, NOT_CLEAR], globals').replace('[...n], 12], {','[...n], 12, NOT_CLEAR], {').replace('[...EYEWARD], 60], globals','[...EYEWARD], 60, NOT_CLEAR], globals')
s=s.replace('const INK_COLOR = [0.02','/** No direction of the pixel is known to be one plane (`ink-reach.ts`). */\nconst NOT_CLEAR = [0, 0, 0, 0];\nconst INK_COLOR = [0.02')
open(R+'painted-ink.test.ts','w').write(s)
