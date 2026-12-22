import sys;sys.argv=['x']
src=open('pomiar.py').read().split("F=base()")[0];exec(src)
src=open('pomiar.py').read();exec(src[src.index("def lab(c)"):src.index("h=lambda")])
for nm in('A_po','ok'):
    for d_ in(1,2,4,5):
        a=np.asarray(Image.open(H+f'gra/wyniki/{nm}/odleglosci-{d_}.png').convert('RGB'));m=lambda y0,y1,x0,x1:np.median(a[y0:y1,x0:x1].reshape(-1,3),0).astype(int)
        t,b,s=m(190,250,225,265),m(190,250,20,120),m(300,400,20,120);print(nm,d_,'tors',t,'tło obok',b,'ziemia',s)
v,o=p2.dane(H+'seki-ostatni-kurs.vrm')
x=[q for q in o if 'Tops' in q[0]][0];Q=p2.skin(v,x,p2.STOI);t=x[5];E=np.unique(np.sort(np.concatenate([t[:,[0,1]],t[:,[1,2]],t[:,[2,0]]]),1),axis=0)
l0=np.linalg.norm(x[2][E[:,0]]-x[2][E[:,1]],axis=1);l1=np.linalg.norm(Q[E[:,0]]-Q[E[:,1]],axis=1);k=l0>.004;z=np.where(k,l1/np.maximum(l0,1e-6),0);i=np.argsort(-z)[:14]
for j in i: print(z[j].round(2),x[2][E[j,0]].round(3),'dł mm',(l0[j]*1000).round(1),(l1[j]*1000).round(1))
