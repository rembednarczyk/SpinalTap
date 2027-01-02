import json,sys
for f in sys.argv[1:]:
  g={}
  for t,v in json.load(open(f)).items():
    if not t.startswith('stoj'): continue
    p=t.split('-');s=1.2+float(p[2]);R=v['rows'];fps=round(1/(R[1][0]-R[0][0]))
    i0=next(i for i,r in enumerate(R) if r[0]>=s-1e-6)+(round(.05*fps) if p[3]=='0.15' else 0)
    R=R[i0-1:];y=[r[3]*100 for r in R];h=[r[2+22]*100 for r in R]
    up=max(max(y[i:])-y[i] for i in range(len(y)-1));uh=max(max(h[i:])-h[i] for i in range(len(h)-1))
    st=max(abs(b-a) for a,b in zip(y,y[1:]));dp=min(min(r[-2:]) for r in R)
    an=[max(sum((100*(b[2+k*3+j]-a[2+k*3+j]))**2 for j in range(3))**.5 for a,b in zip(R[2:],R[3:])) for k in (3,4,1,2)]
    g.setdefault(p[3],[]).append((up,uh,st,-dp,*an))
  for k,v in g.items(): print(f,k,'n',len(v),'max: biodra w gore %.1f glowa %.1f biodra/kl %.1f w ziemi %.1f | LAn %.1f RAn %.1f LKn %.1f RKn %.1f'%tuple(max(c) for c in zip(*v)))
