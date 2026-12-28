import sys,json; sys.path.insert(0,'/tmp/claude-0/s/999399459739/scratchpad'); rep=__import__('importlib').import_module('okna3-lib').rep
rep('packages/ui/src/touch/action-arc.tsx',[('  return refusal ? null : (prompt ?? held);','  return prompt ?? held;')])
rep('packages/ui/test/pad-windows.test.tsx',[
('i < 2 * all.length; i++) (press(dir), seen.add(focused()));','i < 2 * all.length; i++) {\n      press(dir);\n      seen.add(focused());\n    }'),
('''  it("is not taken from where the player put it, nor''','''  it("is left where the player put it as her button went", async () => {
    const { store } = mount({ characterTab: "map", map: MAP, mapWaypoint: { x: 1, z: 1 } });
    act(() => screen.getByTestId("citymap-clear-waypoint").focus());
    const close = screen.getByRole("button", { name: "Close the character menu" });
    act(() => {
      close.focus();
      patchUi(store, { mapWaypoint: null });
    });
    await settle();
    expect(focused()).toBe(close);
  });

  it("is not taken from where the player put it, nor'''),
])
rep('packages/app/test/prompt-refusal-ui.test.tsx',[
('''    // An action's button still stays a moment past its target.
    focus(EXIT_CAR_PROMPT);
    focus(null);
    expect(screen.getByTestId("touch-use").textContent).toContain(contentText(locale, EXIT_CAR_PROMPT));
''','''    // An action's button still stays 0.6 s past its target.
    focus(EXIT_CAR_PROMPT);
    focus(null);
    act(() => vi.advanceTimersByTime(599));
    expect(screen.getByTestId("touch-use").textContent).toContain(contentText(locale, EXIT_CAR_PROMPT));
    act(() => vi.advanceTimersByTime(1));
    expect(screen.queryByTestId("touch-use")).toBeNull();
'''),
])
rep('packages/sim/test/push-thin-wall.test.ts',[
('import { wedged } from','import { fitsAlong, wedged } from'),
('''  it("takes her on by a post''','''  it("nor does a push that only goes straight, however far past it there is room", () => {
    const wall = (q: { x: number; z: number }) => Math.max(0, 0.5 - q.z, q.z - 0.51);
    expect(wedged([wall], from, from, { out: { x: 0, z: 1 }, depth: 3 }, () => -1).z).toBeCloseTo(0.5 - R, 4);
  });

  it("a way that ends against something is free up to a micrometre of rounding, no more", () => {
    const upTo = (short: number) => fitsAlong([(q) => 1 - q.z], from, { x: 0, z: 1 - R + short });
    expect([upTo(0), upTo(0.8e-6), upTo(1.5e-6)]).toEqual([true, true, false]);
  });

  it("takes her on by a post'''),
])
p='docs/mutacje/okna-strzalki.json'; d=json.load(open(p)); d['mutacje']=[m for m in d['mutacje'] if 'gaśnie z opóźnieniem' not in m['nazwa']]
open(p,'w').write(json.dumps(d,ensure_ascii=False,indent=2)+'\n')
