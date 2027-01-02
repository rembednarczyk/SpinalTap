import json,math
J=json.load(open('J.json'));K=json.load(open('kosci.json'))
R={'kaito':.05,'hana':.077,'mori':.05,'ganger':.05}
def go(y,xz,hip,rest,a):
    best=0;bi=None;tot=0;i=a
    while i<len(y):
        j=i
        while j+1<len(y) and y[j+1]<rest+.03 and y[j]<rest+.03 and hip[j+1]>.35:j+=1
        if j>i:
            l=sum(math.dist(xz[q],xz[q+1]) for q in range(i,j));tot+=l
            v=max(math.dist(xz[q],xz[q+1]) for q in range(i,j))*30
            if l>best:best=l;bi=(round((i-9)/30,2),round((j-9)/30,2),round(v,1))
            i=j
        i+=1
    return f'{tot:.2f} (naj {best:.2f} {bi})'
for k,F in J.items():
    w=k.split('/')[0]
    if k.endswith('glowa') and '-kucki-przod' not in k and '-tyl-' not in k: continue
    print(k,*[go([f[t][1] for f in F],[(f[t][0],f[t][2]) for f in F],[f[0][1] for f in F],R[w],9) for t in(57,62)],sep=' | ')
for k,v in K.items():
    L=v['k'];print('WZOR',k,*[go([f[t][2]+.0 for f in L],[f[t][:2] for f in L],[f['Hips'][2] for f in L],.02,0) for t in('LeftToeBase','RightToeBase')],sep=' | ')
# skoki stawu miedzy klatkami: najwieksze przyspieszenie
for k,F in J.items():
  for t,n in((55,'kL'),(60,'kP'),(57,'pL'),(62,'pP')):
    for i in range(10,len(F)-1):
      v=math.dist(F[i][t],F[i-1][t]);a=math.dist(F[i-1][t],F[i-2][t]);b=math.dist(F[i+1][t],F[i][t])
      if v>.15 and v>3*max(a,b,.03): print('SKOK',k,n,f't={(i-9)/30:.2f} {v:.2f} m (przed {a:.2f} po {b:.2f})')
