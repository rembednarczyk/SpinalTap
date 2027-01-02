import re,glob,datetime as D
rows=[]
for f in glob.glob('hist/*.log'):
    prev=None; out=[]
    for l in open(f,errors='ignore'):
        m=re.match(r'\ufeff?(\S+)Z .*?([✓✘])\s+\d+ .*npr-perf.spec.ts:(\d+):\d+ .*\(([\d.]+)(m?s|m)\)',l)
        t=re.match(r'\ufeff?(\d{4}-\S+?)\.\d+Z',l)
        if not m: continue
        at=D.datetime.fromisoformat(m[1][:19]); d=float(m[4])*(60 if m[5]=='m' else 1)/(1000 if m[5]=='ms' else 1)
        gap=(at-prev).total_seconds()-d if prev else 0
        prev=at; out.append((m[3]+('!' if m[2]=='✘' else ''),round(d),round(gap)))
    if out: rows.append((f[5:-4],out))
for f,o in sorted(rows,key=lambda r:next((d for n,d,g in r[1] if n.startswith('199')),0)): print(f,' '.join(f"{n}:{d}"+(f"(+{g})" if g>3 else '') for n,d,g in o))
