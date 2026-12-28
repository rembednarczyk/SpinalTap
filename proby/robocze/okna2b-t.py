f='packages/ui/test/pad-rows.test.tsx'
s=open(f).read()
def r(a,b):
    global s
    assert s.count(a)==1,(s.count(a),a); s=s.replace(a,b)
r('''/** A window of `html`, each named element (its text, else its id) at its place; where''','''/** A window of `html`, each named element (its text, else its id) at its place, what holds them round them; where''')
r('''  for (const [n, el] of all) put(el, places[n]!);
''','''  for (const [n, el] of all) put(el, places[n]!);
  for (const part of [region, ...region.querySelectorAll("div, ul, li, p")]) {
    const held = [...all].filter(([, el]) => part.contains(el)).map(([n]) => places[n]!);
    const ends = (side: number) => held.map((p) => p[side]!);
    if (held.length > 0) put(part, [Math.min(...ends(0)), Math.min(...ends(1)), Math.max(...ends(2)), Math.max(...ends(3))]);
  }
''')
a=s.index('describe("left and right", () => {')
s=s[:a]+'''describe("cards side by side, their quantities on uneven lines (G-2048)", () => {
  /** Each card a list item of what it holds, down it; `$` marks a quantity. */
  const cards = (held: readonly (readonly string[])[], places: Readonly<Record<string, Place>>, tabs: readonly string[] = [], foot: readonly string[] = []) =>
    layOut(
      `<div>${buttons(...tabs)}</div><ul>${held.map((c) => `<li>${c.map((n) => (n.startsWith("$") ? `<input id="${n}" type="range"/>` : buttons(n))).join("")}</li>`).join("")}</ul><div>${buttons(...foot)}</div>`,
      places,
    );

  // The Mori clinic at 1920 × 1080 in English: a description a line longer puts the quantity some 10 px lower.
  const clinic = () =>
    cards(
      [["650"], ["900"], ["1100"], ["500"], ["950"], ["1150"], ["800"], ["$90", "90"], ["$30", "30"], ["$70", "70"], ["$450", "450"]],
      {
        buy: [496, 34, 556, 74], implants: [566, 34, 670, 74], sell: [676, 34, 743, 74],
        650: [515, 294, 706, 331], 900: [748, 294, 939, 331], 1100: [981, 294, 1172, 331], 500: [1214, 294, 1405, 331],
        950: [515, 614, 706, 651], 1150: [748, 614, 939, 651], 800: [981, 614, 1172, 651], $90: [1216, 530, 1363, 546], 90: [1214, 614, 1405, 651],
        $30: [517, 860, 664, 876], 30: [515, 954, 706, 991], $70: [750, 870, 897, 886], 70: [748, 954, 939, 991], $450: [983, 880, 1130, 896], 450: [981, 954, 1172, 991],
        talk: [500, 1020, 611, 1057], leave: [621, 1020, 773, 1057],
      },
      ["buy", "implants", "sell"],
      ["talk", "leave"],
    );

  it("down stays in its column, and with none under it goes to the nearest one", () => {
    const { go } = clinic();
    expect(["950", "1150", "800", "500", "90"].map((n) => go(n, "down"))).toEqual(["$30", "$70", "$450", "$90", "$450"]);
  });
  it("up stays in it too, from a quantity lower than the one beside it", () => {
    const { go } = clinic();
    expect(["$30", "$70", "$450", "$90", "90"].map((n) => go(n, "up"))).toEqual(["950", "1150", "800", "500", "$90"]);
  });
  it("everything is reached", () => {
    const window = clinic();
    expect(window.reached("buy")).toEqual(window.names);
  });

  it("down from a tab goes to the card under it (the yatai, 854 × 480)", () => {
    const { go } = cards(
      [["$35", "35"], ["$10", "10"], ["$40", "40"]],
      { buy: [12, 37, 72, 77], $35: [33, 280, 225, 296], 35: [31, 354, 267, 391], $10: [311, 270, 503, 286], 10: [309, 354, 545, 391], $40: [589, 280, 781, 296], 40: [587, 354, 823, 391] },
      ["buy"],
    );
    expect([go("buy", "down"), go("$35", "up"), go("$40", "up"), go("$35", "down")]).toEqual(["$35", "buy", "buy", "35"]);
  });

  it("holds for a quantity whole lines lower or higher than its neighbour's, one over the other in each card", () => {
    const { go } = cards(
      [["a", "$a", "a2"], ["b", "$b", "b2"]],
      { a: [0, 0, 100, 40], $a: [0, 60, 100, 76], a2: [0, 100, 100, 140], b: [120, 0, 220, 40], $b: [120, 160, 220, 176], b2: [120, 200, 220, 240], end: [120, 260, 220, 300] },
      [],
      ["end"],
    );
    expect(["b", "$b", "b2"].map((n) => go(n, "down"))).toEqual(["$b", "b2", "end"]);
    expect(["end", "b2", "$b"].map((n) => go(n, "up"))).toEqual(["b2", "$b", "b"]);
    expect(["a", "$a", "a2"].map((n) => go(n, "down"))).toEqual(["$a", "a2", "$b"]);
  });
});

describe("a list scrolled behind the button under it (the credits)", () => {
  it("goes on down the list, not to the button that lies over its next line", () => {
    const { go } = layOut(`<div><div>${buttons("line", "next")}</div>${buttons("back")}</div>`, { line: [124, 271, 189, 287], next: [124, 319, 514, 353], back: [160, 296, 480, 312] });
    expect([go("line", "down"), go("next", "up")]).toEqual(["next", "line"]);
  });
});

describe("a sheet over the end of a list (the inventory, 667 × 375)", () => {
  it("its button over the list's column is reached from the list, though the two stand side by side", () => {
    const { go } = layOut(`<div>${buttons("filter", "cell", "sort")}</div><div>${buttons("close", "drop")}</div>`, {
      filter: [604, 10, 659, 50], cell: [491, 107, 543, 159], sort: [569, 337, 659, 369], close: [611, 61, 655, 105], drop: [326, 314, 606, 362],
    });
    expect([go("sort", "up"), go("close", "down")]).toEqual(["close", "sort"]);
  });
});

'''+s[a:]
r('''describe("left and right", () => {
''','''describe("left and right", () => {
  it("take the nearest in the row, whatever comes first in the window", () => {
    const { go } = layOut(buttons("a", "b", "c", "d"), { a: [0, 0, 40, 40], b: [50, 0, 90, 40], c: [100, 0, 140, 40], d: [150, 0, 190, 40] });
    expect([go("c", "left"), go("d", "left"), go("a", "right"), go("b", "right")]).toEqual(["b", "c", "b", "c"]);
    const back = layOut(buttons("d", "c", "b", "a"), { a: [0, 0, 40, 40], b: [50, 0, 90, 40], c: [100, 0, 140, 40], d: [150, 0, 190, 40] });
    expect([back.go("a", "right"), back.go("d", "left")]).toEqual(["b", "c"]);
  });
  it("with none in the row, go to the nearest that way", () => {
    const { go } = layOut(buttons("a", "b"), { a: [0, 0, 100, 40], b: [300, 60, 400, 100] });
    expect([go("a", "right"), go("b", "left")]).toEqual(["b", "a"]);
  });
''')
r('''describe("a tall box beside a low one", () => {''','''describe("a wide button over a row", () => {
  it("goes to the one under its middle, not the first one under it", () => {
    const { go } = layOut(buttons("wide", "left", "mid", "right"), { wide: [0, 0, 300, 40], left: [0, 60, 90, 100], mid: [100, 60, 190, 100], right: [200, 60, 300, 100] });
    expect(go("wide", "down")).toBe("mid");
  });
});

describe("a tall box beside a low one", () => {''')
open(f,'w').write(s)
f='packages/sim/test/vehicle-exit-prompt.test.ts'
s=open(f).read()
r('for (const [v, prompt] of [[2.8, SHUT], [3.4, null]] as const)','for (const [v, prompt] of [[2.8, SHUT], [3.4, null], [-2.8, SHUT], [-3.4, null]] as const)')
r('''says nothing of the room at a speed she cannot get out at"''','''says nothing of the room at a speed she cannot get out at, backwards too"''')
r('''    // The full search looks 83 times each.
    expect(asked / 2000).toBeLessThan(7);
  });
''','''    // The full search looks 83 times each.
    expect(asked / 2000).toBeLessThan(7);
  });
  it("touches it with either end alone: straight off a side, or up to it", () => {
    const { g } = box({ x: 0, z: 0 }, 0.5, 1);
    const [side, off] = [{ x: 0.5, z: 0 }, { x: 3.5, z: 0 }];
    expect([leastAlong(g, side, off), leastAlong(g, off, side)]).toEqual([0, 0]);
    expect([goesThrough(g, side, off), goesThrough(g, off, side)]).toEqual([true, true]);
    expect(goesThrough(g, { x: 0.51, z: 0 }, off)).toBe(false);
  });
''')
open(f,'w').write(s)
