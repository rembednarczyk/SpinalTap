import subprocess,re,sys,time
W='/tmp/claude-0/s/999399459739/scratchpad/v2-flora-wt/'
D=W+'packages/engine/src/renderer/mapcity/'
T='packages/engine/test/'
tg,pg,dt,pb='tree-grown.ts','plants-grown.ts','detail-tiles.ts','prop-block.ts'
A=[T+'tree-grown.test.ts']; B=[T+'plants-grown.test.ts']; C=[T+'plants-grown.test.ts',T+'detail-tiles.test.ts',T+'litter-wiring.test.ts',T+'clinic-trees.test.ts']
M=[
('pierscien obrocony o 1 bok na wezel (skret)',tg,'(k / sides) * Math.PI * 2), Math.sin((k / sides) * Math.PI * 2)]','((k + i) / sides) * Math.PI * 2), Math.sin(((k + i) / sides) * Math.PI * 2)]',A),
('pien o polowe ciensszy',tg,'at.x + o.x * r, at.y + o.y * r, at.z + o.z * r','at.x + o.x * r * 0.5, at.y + o.y * r * 0.5, at.z + o.z * r * 0.5',A),
('przewezenie na zgieciach',tg,'at.x + o.x * r, at.y + o.y * r, at.z + o.z * r','at.x + o.x * r * (i % 2 ? 0.4 : 1), at.y + o.y * r * (i % 2 ? 0.4 : 1), at.z + o.z * r * (i % 2 ? 0.4 : 1)',A),
('boki pnia 8->4',tg,'r > 0.16 ? 8','r > 0.16 ? 4',A),
('trojkat drugi odwrocony na 3. galezi',tg,'face(sink, last.ring[k]!, ring[j]!, ring[k]!, n);','face(sink, last.ring[k]!, ring[j]!, ring[k]!, b === branches[2] && i === 1 && k === 0 ? v3(-n.x, -n.y, -n.z) : n);',A),
('krzew nad ziemia: foot 0.4->0.75',pg,'foot: 0.4','foot: 0.75',B),
('liscie rdzenia tylko na gorze',pg,'const low = -Math.min(1, (c.y - 0.08) / core.y);','const low = 0.3;',B),
('liscie rdzenia 190->40',pg,'const CORE_LEAVES = 190','const CORE_LEAVES = 40',B),
('kepy bez dociagania do kopuly',pg,'const to = (0.86 + 0.16 * hash(which, i, 1, 38)) / Math.max(Math.hypot(out.x, out.y, out.z), 1e-6);','const to = 1;',B),
('rdzen krzewu reach 0.84->0.3',pg,'reach: 0.84','reach: 0.3',B),
('krzew z daleka: rdzen 0.95->0.5',pg,'h.x * 0.95, h.y * 0.95, h.z * 0.95','h.x * 0.5, h.y * 0.5, h.z * 0.5',B),
('krzew z daleka: bez rdzenia',pg,'  blob(sink, c, h.x * 0.95','  if (which < 0) blob(sink, c, h.x * 0.95',B),
('krzew z daleka czarny',pg,'shade(greens[0]!, 0.75)','shade(greens[0]!, 0.1)',B),
('zywoplot z daleka: rdzen inset 0.015->0.2',pg,'inset: 0.015','inset: 0.2',B),
('zywoplot z daleka czarny',pg,'inset: 0.015, shade: 0.95','inset: 0.015, shade: 0.1',B),
('zywoplot z daleka every 4->1',pg,'every: 4','every: 1',B),
('zywoplot z daleka every 4->200',pg,'every: 4','every: 200',B),
('liscie tez w zgrubnym',dt,'ground && !coarse && quality','ground && quality',C),
('liscie na low',dt,'!coarse && quality !== "low" && dropsLeaves','!coarse && dropsLeaves',C),
('liscie podwojnie: blok i kafel',pb,'ground && !tiled && deps','ground && deps',C),
('kafle bez krzewow (zielen w bloku)',dt,'p.prop === "bollard" || isGrownGreen(p)','p.prop === "bollard"',C),
('zgrubny krzew = pelny',dt,'(coarse ? coarseShrubOf(p.shape - 1) : nearModel(p.prop, p.shape, quality))','nearModel(p.prop, p.shape, quality)',C),
('zgrubny krzew innego ksztaltu',dt,'coarseShrubOf(p.shape - 1)','coarseShrubOf(p.shape)',C),
('zielen rysowana podwojnie w bloku',pb,'!inDetailTile(p, deps.quality)','!inDetailTile(p, deps.quality) || p.prop === "shrubs" || p.prop === "barrier"',C),
('TileLayout bez gruntu w bloku',pb,'deps.quality, deps.drawnGround)','deps.quality)',C),
]
only=sys.argv[1:]
for n,f,a,b,t in M:
    p=D+f; s=open(p).read()
    if s.count(a)<1: print('BRAK MIEJSCA',n,flush=True); continue
    open(p,'w').write(s.replace(a,b,1)); t0=time.time()
    try:
        r=subprocess.run(['pnpm','exec','vitest','run',*t,'--maxWorkers=1'],cwd=W,capture_output=True,text=True,timeout=200); o=r.stdout+r.stderr
    except subprocess.TimeoutExpired: o='LIMIT CZASU'; r=None
    finally: open(p,'w').write(s)
    fails=re.findall(r'^\s*FAIL\s+(.*)$',o,re.M)
    m=re.search(r'^\s*Tests\s+.*$',o,re.M)
    print(('PADA    ' if r and r.returncode else 'PRZEZYWA' if r else 'LIMIT'),n,'|',m.group(0).strip() if m else o[-200:],'|',(fails[0][-110:] if fails else ''),f'{time.time()-t0:.0f}s',flush=True)
