"""Czy głowa w gotowym pliku to bajt w bajt siatka i tekstury wybranej twarzy; nazwy materiałów, kości, sprężyny."""
from zloz import *
def g(p):
    v=V(p);J=v.J;d={}
    for mi,m in enumerate(J['meshes']):
        for q in m['primitives']:
            n=J['materials'][q['material']]['name'];a=q['attributes'];t=v.A[q['indices']].reshape(-1,3);P=v.A[a['POSITION']][np.unique(t)];d[n]=(len(t),P[P[:,1]>1.36],np.asarray(v.img(v.tex(q['material'])).convert('RGB')))
    return v,d
va,a=g(GL+'.vrm')
for f in('../seki-ostatni-kurs_po.vrm','../seki-ostatni-kurs-docelowe_po.vrm'):
    vb,b=g(H+f);print('==',f,'materiały ten sam zestaw:',set(a)==set(b),'| węzły',len(va.J['nodes']),len(vb.J['nodes']),'| rozszerzenia',sorted(vb.J.get('extensions',{})))
    for n in a:
        if any(k in n for k in('Tops','Bottoms','Accessory','Shoes')): continue
        if n not in b: print('BRAK',n);continue
        x,y=a[n],b[n];s=set(map(bytes,np.ascontiguousarray(x[1])));u=set(map(bytes,np.ascontiguousarray(y[1])));print('  ',n[-22:],'trójkąty',x[0],y[0],'punkty głowy te same:',u==s,'brakuje',len(s-u),'tekstura ta sama:',x[2].shape==y[2].shape and bool((x[2]==y[2]).all()))

vv,w1=g(G+'seki/po/v1.vrm');vb,b=g(H+'../seki-ostatni-kurs_po.vrm');A=np.concatenate([x[1] for n,x in w1.items() if 'Face' in n and 'SKIN' in n]);B_=np.concatenate([x[1] for n,x in b.items() if 'Face' in n and 'SKIN' in n]);print('twarz wobec v1: punkty',len(A),len(B_),'odległość max mm',float(cKDTree(B_).query(A)[0].max()*1000).__round__(4),'wzrost',max(x[1][:,1].max() for x in w1.values() if len(x[1])),max(x[1][:,1].max() for x in b.values() if len(x[1])))
