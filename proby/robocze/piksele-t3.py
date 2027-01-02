p='packages/engine/test/fewer-pixels.test.ts'
s=open(p).read()
s=s.replace('''    g.post.update({ ...shown, scan: 0 }, true);''','''    g.post.update(shown, false);''')
i=s.index('describe("the program that draws the picture up"')
s=s[:i]+'''/** What the browser would draw there: the mean of the four pixels around, by their distance. */
const stretched = (picture: Paint, [w, h]: Size, [u, v]: Size): number[] => {
  const [x, y] = [u * w - 0.5, v * h - 0.5];
  const [i, j] = [Math.floor(x), Math.floor(y)];
  const of = (dx: number, dy: number) => picture(Math.min(Math.max(i + dx, 0), w - 1), Math.min(Math.max(j + dy, 0), h - 1));
  return [0, 1, 2].map((c) => (of(0, 0)[c]! * (i + 1 - x) + of(1, 0)[c]! * (x - i)) * (j + 1 - y) + (of(0, 1)[c]! * (i + 1 - x) + of(1, 1)[c]! * (x - i)) * (y - j));
};
const everywhere = ([w, h]: Size): Size[] => Array.from({ length: w * h }, (_, n) => [n % w, Math.floor(n / w)] as const);

describe("the program that draws the picture up", () => {
  const noisy: Paint = (x, y) => [0.2 + ((x * 7 + y * 13) % 11) / 30, 0.3 + ((x * 5 + y * 3) % 7) / 20, 0.4 + ((x * 3 + y * 11) % 13) / 40];

  it("draws what was accepted on the pictures, number by number", () => {
    const drawn = [[4, 5], [9, 3], [0, 0], [19, 12], [12, 7], [7, 9]].map(([x, y]) => upscale(noisy, SMALL, mid(WHOLE, x!, y!)).slice(0, 3).map((v) => Number(v.toFixed(4))));
    expect(drawn).toEqual([]);
  });

  it("draws a picture lying on its side or seen in a mirror the same way round", () => {
    for (const [x, y] of everywhere(WHOLE)) {
      const [u, v] = mid(WHOLE, x, y);
      const own = upscale(noisy, SMALL, [u, v]);
      const [w, h] = SMALL;
      for (const other of [upscale((i, j) => noisy(w - 1 - i, j), SMALL, [1 - u, v]), upscale((i, j) => noisy(i, h - 1 - j), SMALL, [u, 1 - v]), upscale((i, j) => noisy(j, i), [h, w], [v, u])])
        own.forEach((c, k) => expect(other[k], `${x}, ${y}`).toBeCloseTo(c, 9));
    }
  });

  it("reads four pixels and no more where the four around are all but one, twelve from an edge on, never past the picture", () => {
    for (const c of [0, 1, 2]) {
      const step = (by: number): Paint => (x, y) => [0, 1, 2].map((k) => 0.5 + (k === c && (x + y) % 2 === 1 ? by / 255 : 0)) as unknown as Rgb;
      for (const by of [4.9, -4.9]) {
        const at = mid(WHOLE, 7, 4);
        const drawn = upscale(step(by), SMALL, at);
        expect(reads).toHaveLength(4);
        stretched(step(by), SMALL, at).forEach((v, k) => expect(drawn[k]).toBeCloseTo(v, 9));
      }
      for (const by of [5.1, -5.1]) {
        upscale(step(by), SMALL, mid(WHOLE, 7, 4));
        expect(reads).toHaveLength(12);
        expect(new Set(reads).size).toBe(12);
      }
    }
    const seen = new Set<string>();
    for (const [x, y] of everywhere(WHOLE)) {
      upscale(noisy, SMALL, mid(WHOLE, x, y));
      for (const at of reads) seen.add(at);
    }
    expect([...seen].sort()).toEqual(everywhere(SMALL).map((at) => at.join()).sort());
  });

  it("leaves a picture of the canvas's own size as it is, but for the sharpening", () => {
    for (const [x, y] of everywhere(SMALL)) upscale(noisy, SMALL, mid(SMALL, x, y), { amount: 0 }).slice(0, 3).forEach((v, k) => expect(v).toBeCloseTo(noisy(x, y)[k]!, 6));
  });

  it("goes past the pixels around by a quarter of their contrast into the dark and 8% into the light, no further however hard it sharpens", () => {
    const edge: Paint = (x) => grey(x < 8 ? 0.4 : 0.6);
    const line: Paint = (x) => grey(x === 8 ? 0.3 : 0.5);
    for (const [picture, low, high] of [[edge, 0.4, 0.6], [line, 0.3, 0.5]] as const) {
      const [dark, light] = [low - 0.25 * (high - low), high + 0.08 * (high - low)];
      const row = (amount: number) => Array.from({ length: 200 }, (_, x) => upscale(picture, SMALL, [(x + 0.5) / 200, 0.5], { amount })[0]!);
      const hard = row(50);
      expect([Math.min(...hard), Math.max(...hard)].map((v) => Number(v.toFixed(6)))).toEqual([dark, light].map((v) => Number(v.toFixed(6))));
      // As it is set, the sharpening shows on both sides and stays within them.
      const set = row(2);
      expect(Math.min(...set)).toBeLessThan(low);
      expect(Math.max(...set)).toBeGreaterThan(high);
      expect(Math.min(...set)).toBeGreaterThanOrEqual(dark - 1e-9);
      expect(Math.max(...set)).toBeLessThanOrEqual(light + 1e-9);
    }
    // Black stays black.
    for (const x of [7, 8, 9]) expect(upscale((i) => grey(i < 8 ? 0 : 1), SMALL, mid(WHOLE, x, 5), { amount: 50 })[0]).toBeGreaterThanOrEqual(0);
  });

  it("draws a slanted edge closer to the whole picture's than the browser does", () => {
    const [small, whole]: Size[] = [[34, 34], [40, 40]];
    for (const slope of [0.2, 0.5, -0.35, 3]) {
      /** How much of a pixel `side` wide lies under the edge. */
      const covered = (side: number, x: number, y: number) => everywhere([8, 8]).filter(([i, j]) => (y + (j + 0.5) / 8) / side - 0.5 > slope * ((x + (i + 0.5) / 8) / side - 0.5)).length / 64;
      const picture: Paint = (x, y) => grey(0.2 + 0.6 * covered(small![0], x, y));
      let [own, browser] = [0, 0];
      for (const [x, y] of everywhere(whole!)) {
        const want = 0.2 + 0.6 * covered(whole![0], x, y);
        own += (upscale(picture, small!, mid(whole!, x, y), { amount: 0 })[0]! - want) ** 2;
        browser += (stretched(picture, small!, mid(whole!, x, y))[0]! - want) ** 2;
      }
      expect(own / browser, `slope ${slope}`).toBeLessThan(0.9);
    }
  });

  it("lays the film's grain on the canvas: most in the middle tones, none on black and white, as much as it is told", () => {
    const spread = (v: number, grain: number) => {
      const row = Array.from({ length: 60 }, (_, x) => upscale(() => grey(v), SMALL, [(x + 0.5) / 60, 0.3], { grain, seed: 1.5 })[0]! - v);
      return [Math.min(...row), Math.max(...row)] as const;
    };
    expect(spread(0.5, 0)).toEqual([0, 0]);
    const [least, most] = spread(0.5, 12);
    for (const [v, to] of [[-least, 12 / 255], [most, 12 / 255]] as const) {
      expect(v).toBeLessThanOrEqual(to + 1e-9);
      expect(v).toBeGreaterThan(to * 0.9);
    }
    const [darker] = spread(0.2, 12);
    expect(darker / least).toBeCloseTo((1 - Math.cos(0.4 * Math.PI)) / 2, 2);
    expect(Math.max(...spread(0, 12).map(Math.abs), ...spread(1, 12).map(Math.abs))).toBeLessThan(1e-9);
    // Another frame, other dust.
    const at = mid(WHOLE, 7, 4);
    expect(upscale(() => grey(0.5), SMALL, at, { grain: 12, seed: 1.2 })[0]).not.toBeCloseTo(upscale(() => grey(0.5), SMALL, at, { grain: 12, seed: 1.7 })[0]!, 4);
  });
});
'''
open(p,'w').write(s)
