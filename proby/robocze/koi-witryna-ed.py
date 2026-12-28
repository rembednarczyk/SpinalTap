p="packages/engine/src/renderer/koi-sign-plan.ts"
s=open(p).read()
def r(a,b):
    global s
    assert s.count(a)==1,(s.count(a),a); s=s.replace(a,b)
r("const k = Math.min(1.8, 1 / Math.max(0.3, (mx * d0[0] + my * d0[1]) / l));","const k = Math.min(MITRE, l / (mx * d0[0] + my * d0[1]));")
r("class Bench {","/** How far a tube's corner reaches at most, in its own half widths: a sharper bend is cut off, not drawn to a spike. */\nconst MITRE = 1.8;\n\nclass Bench {")
r("""    for (let r = rows - 1; r >= 0; r--) for (let k = 0; k <= count; k++) {
      const u = from + (k + (r % 2) * 0.5) * step;
      if (u > to + 0.01) continue;
      const y = top(Math.min(Math.max(u, from), to)) - r * high;
      if (y - high < low(Math.min(Math.max(u, from), to)) - 0.02) continue;
      const [a, b] = [Math.max(from, u - step * 0.47), Math.min(to, u + step * 0.47)];
      if (b - a < 0.05) continue;
      const mid = Math.min(Math.max(u, a), b);
""","""    // Every other row half a scale on, one scale shorter.
    for (let r = rows - 1; r >= 0; r--) for (let k = 0; k <= count - (r % 2); k++) {
      const u = from + (k + (r % 2) * 0.5) * step;
      const y = top(u) - r * high;
      if (y - high < low(u) - 0.02) continue;
      const [a, b] = [Math.max(from, u - step * 0.47), Math.min(to, u + step * 0.47)];
""")
r("[b, y1, near], [mid, y2, far], [mid, y2, far]]","[b, y1, near], [u, y2, far], [u, y2, far]]")
r("const STEEL = 0.83;","const STEEL = SUPER_MARK;")
r('import { plainMeta }','import { SUPER_MARK } from "../npr/toon-panes";\nimport { plainMeta }')
open(p,"w").write(s)
