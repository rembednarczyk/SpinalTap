import json,glob,os,collections
R=collections.defaultdict(dict)
for f in glob.glob('r4w/*.json'):
    n=os.path.basename(f)[:-5]; k,nm=n.rsplit('-',1); r=json.load(open(f)); v=[o['top'] if o['on'] else 0 for o in r]; d=max(abs(b-a) for a,b in zip(v,v[1:])); t=[o['tip'] for o in r]
    s=max((((b[0]-a[0])**2+(b[1]-a[1])**2)**.5 if a and b and min(a[1],b[1])>-.05 and min(a[1],b[1])<1.1 else 0) for a,b in zip(t,t[1:])); R[k][nm]=(round(100*d),round(100*s),round(100*next(x for x in v if x>0)))
for k,v in sorted(R.items(),key=lambda q:(q[0][:3],max(x[0] for x in q[1].values()))): print(k,v)
