def sub(path, pairs):
    s=open(path).read()
    for a,b in pairs:
        assert s.count(a)==1,(path,a,s.count(a))
        s=s.replace(a,b)
    open(path,'w').write(s)
sub('packages/app/test/city-cost-start.test.ts',[
('''    const told: (string | undefined)[] = [];
    let first''','''    const told: (string | undefined)[] = [];
    const shares: unknown[] = [];
    let first'''),
('const { cost, look } = bootParams','const { cost, look, pixels } = bootParams'),
('''      const { host, draw } = game(p, works);
''','''      const { host, draw } = game(p, works);
      if (pixels) Object.assign(host.stage.options, { pixels });
'''),
('''      pages.push(`${cost!.step} ${new''','''      shares.push(pixels);
      pages.push(`${cost!.step} ${new'''),
('return { pages, shown, line, took, told, first };','return { pages, shown, line, took, told, first, shares };'),
('''  it("measures the ink without a loading,''','''  it("keeps to the share of pixels of its address on every page, and names it with the way in the line to copy (ADR-0079 K2)", async () => {
    for (const [search, told] of [["&piksele=0.85", "0.85,skala"], ["&piksele=0.7,zwykle", "0.7,zwykle"]] as const) {
      const { line, shares } = await runPages(`?koszt=moc${search}`);
      expect(shares).toHaveLength(9);
      expect(new Set(shares.map((s) => JSON.stringify(s))).size).toBe(1);
      expect(line.find((entry) => entry.includes(" @"))).toMatch(new RegExp(`\\\\d+x\\\\d+ @\\\\d+, piksele=${told}$`));
    }
    const { line } = await runPages("?koszt=moc");
    expect(line.find((entry) => entry.includes(" @"))).toMatch(/\\d+x\\d+ @\\d+$/);
  });

  it("measures the ink without a loading,'''),
])
sub('packages/app/test/game-stop.test.tsx',[
('import { drawPicture, gameLoop }','import { drawMenu, drawPicture, gameLoop }'),
('''describe("an error in every frame", () => {''','''describe("the character menu in place of the game", () => {
  it("is drawn on the whole canvas by the frame's time, once the card has room for it (ADR-0079 K2)", () => {
    const told: string[] = [];
    const pacer = { canDraw: true, drawn: () => void told.push("fence") };
    const wholeCanvas = (draw: () => void): void => {
      told.push("whole");
      draw();
      told.push("as it was");
    };
    const stage = { engine: { getDeltaTime: () => 20 }, pacer, wholeCanvas };
    const preview = { render: (dt: number) => void told.push(`menu ${dt}`) };
    drawMenu(stage, preview);
    expect(told.splice(0)).toEqual(["whole", "menu 0.02", "as it was", "fence"]);
    pacer.canDraw = false;
    drawMenu(stage, preview);
    expect(told).toEqual([]);
  });
});

describe("an error in every frame", () => {'''),
])
