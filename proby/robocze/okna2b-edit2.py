f='packages/ui/src/menus/use-screen-nav.ts'
s=open(f).read()
a=s.index("/**\n * Do `a` and `b` stand in parts"); 
s=s[:a]+'''/**
 * Do `a` and `b` stand in parts side by side (two cards of a shop, the slots and the bag)? What is in one is then no
 * row over or under what is in the other, however their lines lie. A part without a box of its own is its element.
 */
'''+s[s.index("const sideBySide"):]
a=s.index("/**\n * Up and down stop at every row: of"); b=s.index("/** Neighbours in a row may overlap")
s=s[:a]+'''/**
 * Up and down stop at every row: of the elements that way with no row before them, the one that stands least aside.
 * What stands beside has rows of its own (a card's quantity may lie a line lower than the next card's), so the way
 * goes down its own column first and over to another only where that has no more.
 */
const nextRow = (focused: HTMLElement, others: readonly HTMLElement[], dir: "up" | "down"): HTMLElement | undefined => {
  const from = focused.getBoundingClientRect();
  const ahead = (a: DOMRect, b: DOMRect) => (dir === "down" ? under(a, b) : under(b, a));
  const all = boxed(others).filter(({ box }) => ahead(from, box));
  const own = all.filter(({ el }) => !sideBySide(focused, el));
  const rows = own.length > 0 ? own : all;
  const least = (a: DOMRect, b: DOMRect) => {
    const [[gapA, midA], [gapB, midB]] = [aside(from, a), aside(from, b)];
    return gapA - gapB || midA - midB;
  };
  return rows.filter((b) => rows.every((a) => !ahead(a.box, b.box) || sideBySide(a.el, b.el))).sort((a, b) => least(a.box, b.box))[0]?.el;
};

'''+s[b:]
s=s.replace("nextRow(focused, pick, others, dir)","nextRow(focused, others, dir)")
open(f,'w').write(s)
