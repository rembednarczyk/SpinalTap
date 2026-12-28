import sys; sys.path.insert(0,'/tmp/claude-0/s/999399459739/scratchpad'); rep=__import__('importlib').import_module('okna3-lib').rep
f='packages/ui/src/menus/use-screen-nav.ts'
s=open(f).read()
i=s.index('/** Where the arrow goes from `focused` among the region')
j=s.index('/** Focuses the region\'s stop whose middle')
s=s[:i]+'''/** Where the arrow goes from `focused` among the region's `items`, `text` the one it stands in; undefined when nothing is that way. */
const target = (items: readonly HTMLElement[], focused: HTMLElement, dir: Direction, text: HTMLElement | null): HTMLElement | undefined => {
  const at = centre(focused);
  // A page laid out without boxes (every centre the same): the next or previous in order.
  if (items.every((el) => centre(el).x === at.x && centre(el).y === at.y)) {
    const i = items.indexOf(focused);
    return i < 0 ? undefined : items[i + (dir === "down" || dir === "right" ? 1 : -1)];
  }
  const nearest = (from: HTMLElement, among: readonly HTMLElement[]): HTMLElement | undefined => {
    const others = among.filter((el) => !el.contains(from) && !from.contains(el) && !scrolledAway(el, from));
    return nextOne(from, others, others[nearestInDirection(centre(from), others.map(centre), dir)], dir);
  };
  if (!text) return nearest(focused, items);
  const inside = items.filter((el) => el !== text && text.contains(el));
  if (dir === "up" || dir === "down") {
    // From the text itself to what it shows by now.
    const shown = inside.filter((el) => inSight(el, text));
    const next = focused === text ? (dir === "down" ? shown[0] : shown.at(-1)) : nearest(focused, inside);
    if (next) return next;
  }
  // Out of the text: from the button while it is in view, else from the text, as the button's place is under or over what stands round it.
  return focused !== text && inSight(focused, text) ? nearest(focused, items) : nearest(text, items);
};

'''+s[j:]
open(f,'w').write(s)
rep(f,[
('  const text = focused.closest(SCROLLER);\n  const to = target(items, focused, dir);\n  if (text && region.contains(text) && (dir','  const text = focused.closest<HTMLElement>(SCROLLER);\n  const to = target(items, focused, dir, text);\n  if (text && (dir'),
])
t='packages/ui/test/pad-scroll.test.ts'
rep(t,[
('expect(win(VIEW, {}).go("over", "down")).toEqual(["under", true]);\n    // A pixel of rounding is no more of it either; two are.\n    expect(win(VIEW + 1, {}).go("over", "down")).toEqual(["under", true]);\n    expect(win(VIEW + 2, {}).go("over", "down")).toEqual(["text", true]);',
 'expect(win(VIEW, {}).go("left", "right")).toEqual(["left", true]);\n    // A pixel of rounding is no more of it either; two are.\n    expect(win(VIEW + 1, {}).go("left", "right")).toEqual(["left", true]);\n    expect(win(VIEW + 2, {}).go("left", "right")).toEqual(["text", true]);'),
('const w = win(900, { a: 20, b: 85, c: 400 });\n    expect(w.go("left", "right")).toEqual(["b", true]);','const w = win(900, { a: 20, b: 85, c: 400 });\n    expect(w.go("left", "right")).toEqual(["a", true]);'),
])
w='packages/ui/test/pad-windows.test.tsx'
rep(w,[('attribute-tree-body','attribute-tree-might'),('"Close the menu"','"Close the character menu"')])
