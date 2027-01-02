s=open('h5/main.ts').read()
def r(a,b):
    global s
    assert s.count(a)==1,(s.count(a),a); s=s.replace(a,b)
r("U: part(D.udoR) }","U: part(D.udoR), UL: part(D.udoL) }")
r("{ name, rows, T, H, U }","{ name, rows, T, H, U, UL }")
r('if (w.way === "belt") pen += 2 * over(E.y','''if (w.way === "belt") { const tip = A.add(fistC.subtract(A).scale(1.6)); const two = (a: Vector3, c: Vector3, x: number, y: number, n = 9) => Math.max(seg(U, a, c, x, y, n), seg(UL, a, c, x, y, n)); v.noga = Math.max(two(A, tip, .025, .025), two(E, A, .038, .028)); top("noga", v.noga, r.i); let bu = -1; if (w.drawn >= .5) { bu = two(wp.at.subtract(barrel.scale(b[0])), wp.at.add(barrel.scale(b[1])), 0, 0, 24); top("bronnoga", bu, r.i); }
      if (r.i < 30 && w.drawn > .52 && w.drawn < .95) pen += 4 * over(v.noga, .02) + 4 * over(bu, .01); if (r.i < 30 && w.drawn <= .52) pen += 2 * over(v.noga, .04); if (loud && loud !== "0" && r.i < 24) console.log("   noga", r.i, cm(v.noga), cm(Math.max(-.99, bu))); }
    if (w.way === "belt") pen += 2 * over(E.y''')
r('"| udo", t("udo")','"| udo", t("udo"), "| noga", t("noga"), t("bronnoga")')
r('half(W.reach); half(W.carry); vec(W.grip.elbow, .2); knobs.push([W, "off", .08, .2, 1]);','if (!process.env.TYLKO) { half(W.reach); vec(W.grip.elbow, .2); knobs.push([W, "off", .08, .2, 1]); } half(W.carry);')
r("if (W.grip.off) vec(","if (W.grip.off && !process.env.TYLKO) vec(")
r('if (W.grip?.chest !== undefined) knobs','if (W.grip?.chest !== undefined && !process.env.TYLKO) knobs')
import os; os.makedirs('h6',exist_ok=True); open('h6/main.ts','w').write(s)
open('hb6.mjs','w').write(open('hb5.mjs').read().replace('/h5','/h6'))
