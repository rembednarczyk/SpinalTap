import sys;sys.path.insert(0,'.')
src=open('ask.py').read().replace("ids=[r['id'] for r,*_ in doubt]+['w66286367','w66335142']","""S={r['id'] for r,*_ in sure}
U2=unary_union([p for p in P if p.area<15000])
ids=[r['id'] for r in rows if not r['kept'] and r['id'] not in S and geo[r['id']].intersection(U2).area>=.5*r['area']]+['w66286367','w66335142']
print(len(ids),sum(i in own2 for i in ids),flush=True)
if len(sys.argv)>1: sys.exit()""")
exec(src)
