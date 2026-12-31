import subprocess,os
S='/tmp/claude-0/s/999399459739/scratchpad/'; W=S+'v3-flora-wt/'; M=W+'packages/engine/src/renderer/mapcity/'; T='packages/engine/test/'
pg,tg,pb,dt='plants-grown.ts','tree-grown.ts','prop-block.ts','detail-tiles.ts'
A=[T+'tree-grown.test.ts'];B=[T+'plants-grown.test.ts']
P=[('BAZA','',"","",A+B),
('konce bez lisci',pg,'const END_LEAVES = 20','const END_LEAVES = 0',B),
('rdzen zywoplotu 2,5 cm krotszy (jak przed)',pg,'b.length / 2, b.height - inset]','b.length / 2 - inset / 2, b.height - inset]',B),
('rdzen zywoplotu 20 cm za krotki',pg,'b.length / 2, b.height - inset]','b.length / 2 - 0.2, b.height - inset]',B),
('rdzen zywoplotu 30 cm za dlugi',pg,'b.length / 2, b.height - inset]','b.length / 2 + 0.3, b.height - inset]',B),
('pedy bez skracania',pg,'STEM_REACH = 0.92','STEM_REACH = 9',B),
('pedy do polowy',pg,'STEM_REACH = 0.92','STEM_REACH = 0.4',B),
('kopula pedow od ziemi',pg,' || b[o + 1]! < 100 * c.y * 0.5) return v',') return v',B),
('liscie rdzenia 215->120',pg,'CORE_LEAVES = 215','CORE_LEAVES = 120',B),
('liscie rdzenia 215->150',pg,'CORE_LEAVES = 215','CORE_LEAVES = 150',B),
('liscie rdzenia 215->240',pg,'CORE_LEAVES = 215','CORE_LEAVES = 240',B),
('listek rdzenia 0.15->0.09',pg,'CORE_LEAF = 0.15','CORE_LEAF = 0.09',B),
('rozklad 1.2->2.5',pg,'** 1.2 *','** 2.5 *',B),
('krzew z daleka bez lisci',pg,"  leaves(sink, places, greens, { perCluster: 1, leaf: 0.22, form: SMALL_LEAF }, SHRUB_CLUMP, SHRUB_LIFT);\n",'',B),
('krzew z daleka za jasny',pg,'shade(greens[0]!, 0.75)','shade(greens[0]!, 1.4)',B),
('krzew z daleka rdzen 0.95->0.75',pg,'h.x * 0.95, h.y * 0.95, h.z * 0.95','h.x * 0.75, h.y * 0.75, h.z * 0.75',B),
('zywoplot z daleka za jasny',pg,'shade: 0.95 }','shade: 1.6 }',B),
('kafel z bliska zgrubny i pelny naraz',dt,'(this.full[i] ? t.full : t.coarse))]','(this.full[i] ? ([t.full[0], t.coarse[1]] as const) : t.coarse))]',B),
('pien grubszy x1.3',tg,'at.x + o.x * r, at.y + o.y * r, at.z + o.z * r','at.x + o.x * r * 1.3, at.y + o.y * r * 1.3, at.z + o.z * r * 1.3',A),
('konary 5->3 boki',tg,'r > 0.07 ? 5 : 4','r > 0.07 ? 3 : 4',A),
('ostatni pierscien w punkt',tg,'at.x + o.x * r, at.y + o.y * r, at.z + o.z * r','at.x + o.x * r * (i === nodes.length - 1 ? 0 : 1), at.y + o.y * r, at.z + o.z * r',A),
]
for n,f,a,b,t in P:
    if f:
        o=open(M+f).read()
        if o.count(a)!=1: print('BRAK',n,o.count(a),flush=True); continue
        open(M+f,'w').write(o.replace(a,b))
    try: r=subprocess.run(['node_modules/.bin/vitest','run',*t],cwd=W,capture_output=True,text=True,env={**os.environ,'SEKI_COVERAGE':'off','VITEST_MAX_WORKERS':'1'},timeout=110); x=r.stdout+r.stderr
    except subprocess.TimeoutExpired: x='TIMEOUT'
    finally:
        if f: open(M+f,'w').write(o)
    import re
    fl=re.findall(r'FAIL .*?> (.*)',x); print('PADA' if ' failed' in x else 'PRZEZYWA' if ' passed' in x else 'BLAD '+x[-300:],n,'|',(re.findall(r'Tests .*',x) or [''])[0].strip(),'|',fl[0][:90] if fl else '',flush=True)
