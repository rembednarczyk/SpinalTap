import subprocess,re
W='/home/user/SpinalTap/.claude/worktrees/drzewa/'; M='packages/engine/src/renderer/mapcity/'; T='packages/engine/test/'
P=[('podwojne liscie','prop-block.ts','if (ground && !tiled && deps','if (ground && deps','plants-grown'),
('krzew w own','prop-block.ts','tiled ? pieces.filter((p) => !inDetailTile(p, deps.quality)) : pieces','tiled ? pieces.filter((p) => p.prop === "shrubs" || p.prop === "barrier" || !inDetailTile(p, deps.quality)) : pieces','plants-grown'),
('coarse bez rdzenia','plants-grown.ts','  blob(sink, c, h.x * 0.95, h.y * 0.95, h.z * 0.95, shade(greens[0]!, 0.75));\n','','plants-grown'),
('coarse rdzen maly','plants-grown.ts','h.x * 0.95, h.y * 0.95, h.z * 0.95','h.x * 0.5, h.y * 0.5, h.z * 0.5','plants-grown'),
('coarse czarny','plants-grown.ts','shade(greens[0]!, 0.75)','shade(greens[0]!, 0.1)','plants-grown'),
('zywoplot cofniety','plants-grown.ts','inset: 0.015','inset: 0.2','plants-grown'),
('zywoplot czarny','plants-grown.ts','shade: 0.95 }','shade: 0.1 }','plants-grown'),
('every','plants-grown.ts','every: 4','every: 200','plants-grown'),
('liscie u gory','plants-grown.ts','const low = -Math.min(1, (c.y - 0.08) / core.y);','const low = 0.3;','plants-grown'),
('bez dociagania','plants-grown.ts','const to = (0.86 + 0.16 * hash(which, i, 1, 38)) / Math.max(Math.hypot(out.x, out.y, out.z), 1e-6);','const to = 1;','plants-grown'),
('pien cienszy','tree-grown.ts','at.x + o.x * r, at.y + o.y * r, at.z + o.z * r','at.x + o.x * r / 2, at.y + o.y * r / 2, at.z + o.z * r / 2','tree-grown'),
('pien 4 boki','tree-grown.ts','(r > 0.16 ? 8 :','(r > 9 ? 8 :','tree-grown')]
import concurrent.futures as c,sys
for n,f,a,b,t in P:
    p=W+M+f; o=open(p).read(); assert o.count(a)==1,(n,o.count(a))
    open(p,'w').write(o.replace(a,b))
    try: r=subprocess.run(['node_modules/.bin/vitest','run',T+t+'.test.ts','--bail=1'],cwd=W,capture_output=True,text=True,env={**__import__('os').environ,'SEKI_COVERAGE':'off','VITEST_MAX_WORKERS':'1'},timeout=90)
    finally: open(p,'w').write(o)
    print(n,'PADA' if 'failed' in r.stdout else 'PRZEZYLA',flush=True)
