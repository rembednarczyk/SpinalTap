"""Szerokości kurtki, ciała i włosów na wysokości; mier.py plik..."""
import sys;from obwody import *
def czesci(n):
    v=V(n);o=[]
    for mi,m in enumerate(v.J['meshes']):
        for q in m['primitives']: a=q['attributes'];o.append((mi,v.J['materials'][q['material']]['name'],v.A[a['POSITION']].astype(float),v.A[q['indices']].reshape(-1,3).astype(int)))
    return v,o
def tul(P,T,y,xm=.165):
    q=przekroj(P,T,y);return q[np.abs(q[:,0])<xm]
if __name__=='__main__':
    b=base()
    print('ciało (pole)');
    for y in np.arange(.94,1.16,.02): q=tul(b['P'],b['T'],y+.0003);print(f'{y:.2f}',np.ptp(q[:,0]).round(4),q[:,0].min().round(4),q[:,0].max().round(4),'z',q[:,1].min().round(3),q[:,1].max().round(3))
    for n in sys.argv[1:]:
        v,o=czesci(n);print('==',n,[(x[0],x[1],len(x[3])) for x in o])
        P,T=[x for x in o if 'Tops' in x[1]][0][2:]
        for y in np.arange(.94,1.22,.02): q=tul(P,T,y+.0003);print(f'{y:.2f} szer {np.ptp(q[:,0])*100:.2f} lewa {q[:,0].min()*100:.2f} prawa {q[:,0].max()*100:.2f} przód {q[:,1].min()*100:.2f} tył {q[:,1].max()*100:.2f}')
