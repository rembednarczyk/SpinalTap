f='packages/ui/src/menus/use-screen-nav.ts'
s=open(f).read()
a=s.index("/**\n * Up and down stop at every row: the element"); b=s.index("/** Neighbours in a row may overlap")
s=s[:a]+'''/** The part of the smallest one holding both `a` and `b` that `a` stands in: `a` itself, or what is round it. */
const partOf = (a: HTMLElement, b: HTMLElement): HTMLElement => {
  let part = a;
  while (part.parentElement && !part.parentElement.contains(b)) part = part.parentElement;
  return part;
};

/**
 * Do `a` and `b` stand in parts side by side (two cards of a shop, two buttons of a line)? What is in one is then no
 * row over or under what is in the other, however their lines lie. A part without a box of its own is its element.
 */
const sideBySide = (a: HTMLElement, b: HTMLElement): boolean => {
  const [p, q] = [[a, b], [b, a]].map(([el, other]) => {
    const box = partOf(el!, other!).getBoundingClientRect();
    return box.width > 0 ? box : el!.getBoundingClientRect();
  }) as [DOMRect, DOMRect];
  return !under(p, q) && !under(q, p);
};

/**
 * Up and down stop at every row: of the elements that way with no row before them, the one that stands least aside.
 * Cards side by side have rows of their own (a quantity a line lower than the next card's is no row under it), so down
 * a column of cards stays in it. Where the cone found one (`pick`), rows of another part of the window are no rows of
 * this one either: from a slot to the next, what the smallest part with both of them does not hold is passed by.
 */
const nextRow = (focused: HTMLElement, pick: HTMLElement | undefined, others: readonly HTMLElement[], dir: "up" | "down"): HTMLElement | undefined => {
  const part = pick && partOf(focused, pick).parentElement;
  const from = focused.getBoundingClientRect();
  const ahead = (a: DOMRect, b: DOMRect) => (dir === "down" ? under(a, b) : under(b, a));
  const rows = boxed(others.filter((el) => !part || part.contains(el))).filter(({ box }) => ahead(from, box));
  const least = (a: DOMRect, b: DOMRect) => {
    const [[gapA, midA], [gapB, midB]] = [aside(from, a), aside(from, b)];
    return gapA - gapB || midA - midB;
  };
  return rows.filter((b) => rows.every((a) => !ahead(a.box, b.box) || sideBySide(a.el, b.el))).sort((a, b) => least(a.box, b.box))[0]?.el;
};

'''+s[b:]
open(f,'w').write(s)
