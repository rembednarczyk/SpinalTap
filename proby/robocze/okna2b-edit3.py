f='packages/ui/src/menus/use-screen-nav.ts'
s=open(f).read()
a=s.index("/**\n * Up and down stop at every row: of"); b=s.index("  const least = (a: DOMRect")
s=s[:a]+'''/**
 * Up and down stop at every row: of the elements that way with no row before them, the one that stands least aside.
 * What stands beside has rows of its own (a card's quantity may lie a line lower than the next card's), so the way
 * goes down its own column first and over to another only where that has no more. Where the cone found one (`pick`),
 * what the smallest part with both of them does not hold is passed by: a scrolled list's rows run on behind a button
 * under it.
 */
const nextRow = (focused: HTMLElement, pick: HTMLElement | undefined, others: readonly HTMLElement[], dir: "up" | "down"): HTMLElement | undefined => {
  const part = pick && partOf(focused, pick).parentElement;
  const from = focused.getBoundingClientRect();
  const ahead = (a: DOMRect, b: DOMRect) => (dir === "down" ? under(a, b) : under(b, a));
  const all = boxed(others.filter((el) => !part || part.contains(el))).filter(({ box }) => ahead(from, box));
  const own = all.filter(({ el, box }) => aside(from, box)[0] === 0 || !sideBySide(focused, el));
  const rows = own.length > 0 ? own : all;
'''+s[b:]
s=s.replace("nextRow(focused, others, dir)","nextRow(focused, pick, others, dir)")
open(f,'w').write(s)
