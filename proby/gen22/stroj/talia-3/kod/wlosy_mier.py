import sys;from mier import *
v,o=czesci(sys.argv[1])
for mi,m,P,T in o:
    u=np.unique(T)
    if P[u][:,1].max()>1.35: print(mi,m,len(T),P[u].min(0).round(4),P[u].max(0).round(4))
H_=[(P,T) for mi,m,P,T in o if 'HAIR' in m.upper()];F_=[(P,T) for mi,m,P,T in o if 'SKIN' in m]
for y in np.arange(1.33,1.61,.01):
    r=[f'{y:.2f}']
    for g,n in((H_,'włosy'),(F_,'skóra')):
        q=np.concatenate([przekroj(P,T,y+.0003) for P,T in g]);r.append(n);
        if len(q): q=q[np.abs(q[:,0])<.12];r+=[q[:,0].min().round(4),q[:,0].max().round(4)] if len(q) else []
    print(*r)
for n in v.J['nodes']:
    if 'Hair' in n.get('name','') and 'end' not in n.get('name',''): pass
print(sum('Hair' in n.get('name','') for n in v.J['nodes']))
