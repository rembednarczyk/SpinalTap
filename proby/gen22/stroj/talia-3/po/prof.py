"""Profil spodni: szerokość, tył i przód na wysokości, obwód jednej nogi."""
import sys;from obwody import *
for n in sys.argv[1:]:
    v=V(H+n+'.vrm');print('==',n)
    q=[q for q in v.J['meshes'][1]['primitives'] if 'Bottoms' in v.J['materials'][q['material']]['name']][0];P=v.A[q['attributes']['POSITION']].astype(float);T=v.A[q['indices']].reshape(-1,3).astype(int)
    print('bryła: y szer | przód tył');print(*[f"{y:.2f}: {a[1]:.1f} | {a[2]:.1f} {a[3]:.1f}" for y in np.arange(.94,.69,-.02) for a in[obw(P,T,y+.0003)]],sep='\n')
    print('prawa noga: y obwód | szer przód tył');print(*[f"{y:.2f}: {a[0]:.1f} | {a[1]:.1f} {a[2]:.1f} {a[3]:.1f}" for y in np.arange(.72,.19,-.02) for a in[obw(P,T,y+.0003,1)]],sep='\n')
