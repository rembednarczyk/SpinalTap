import sys;sys.argv=['q','talk,pace']
exec(open('q.py').read().split("if __name__")[0])
X0=np.array([5.56,14.67,48.88,-14.96,-60.28,6.76,.12,.02,.03,0,6.88,0,.66])
c='setsuko';M,C0=place(X0,c)
for a in ('talk','pace'):
  print(a)
  for v in range(-60,61,15):
    r=[]
    for u in range(-45,46,15):
        C=C0+M[:,0]*u+M[:,1]*v;o=[]
        for h,_ in HS[(a,c)]:
            q=(h-C)@M;k=(np.abs(q[:,0])<36)&(np.abs(q[:,1])<71);o.append(6-q[k,2].min() if k.any() else -99)
        r.append('%4d/%4d'%(max(o),np.median(o)))
    print('v%4d'%v,'  '.join(r))
print([round(float(np.linalg.norm(b-C0))) for _,b in HS[('talk',c)]])
fr=HS[('talk',c)]
for h,b in fr[:19:3]:
    q=(h-C0)@M;k=(np.abs(q[:,0])<36)&(np.abs(q[:,1])<71)
    kk=q[k]; print('n',len(kk),'z min',kk[:,2].min().round() if len(kk) else None,'at',kk[kk[:,2].argmin()].round() if len(kk) else None,'worst list',sorted((6-kk[:,2]).round().tolist())[-6:])
