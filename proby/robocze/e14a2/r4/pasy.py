"""pasy.py <widok> <x0> <x1> <y od> <y do> <krok> <orto...>: odcinki cienia skóry w wierszach, mm od osi; wzór | gra."""
import sys;A=sys.argv[1:];sys.argv=['x'];sys.path.insert(0,'.')
import zloz,numpy as np;from PIL import Image
K=.001
def cut(o,i,x0,x1,y0,y1):
    w,h=round((x1-x0)/K),round((y1-y0)/K)
    if o is None: R=zloz.REF.resize((w,h),Image.BICUBIC,box=(zloz.CX[i]+x0/.0035,512-y1/.0035,zloz.CX[i]+x1/.0035,512-y0/.0035))
    else:
        s=zloz.K*1.04;c=640*i+320;f=o.height-.05*zloz.K;R=o.resize((w,h),Image.BICUBIC,box=(c+x0*s,f-y1*s,c+x1*s,f-y0*s))
    return np.asarray(R).astype(float)
def klasy(a):
    l=a@[.3,.59,.11];warm=a[...,0]>a[...,2]+12
    k=np.full(l.shape,'.');k[warm&(l>=192)]='o';k[warm&(l<192)&(l>115)]='#';k[(l<=115)]='x';k[~warm&(l>115)]=' ';return k
def odcinki(r,x0,z='#',least=5):
    out=[];i=0
    while i<len(r):
        j=i
        while j<len(r) and r[j]==r[i]:j+=1
        if r[i]==z and j-i>=least: out.append('%d..%d'%(1000*x0+i,1000*x0+j))
        i=j
    return ' '.join(out)
def skora(r,x0):
    k=np.flatnonzero((r=='o')|(r=='#'));return '[%d %d]'%(1000*x0+k[0],1000*x0+k[-1]) if len(k) else '-'
if __name__=='__main__':
    i=int(A[0]);x0,x1,ya,yb,st=map(float,A[1:6]);O=[None]+[Image.open(zloz.W+f'orto-{d}/orto.png').convert('RGB') for d in A[6:]]
    C=[klasy(cut(o,i,x0,x1,min(ya,yb)-.01,max(ya,yb)+.01)) for o in O]
    for y in np.arange(ya,yb,-st):
        rr=[c[round((max(ya,yb)+.01-y)/K)] for c in C];print('%4d '%round(y*1000),' | '.join('%-11s %-34s'%(skora(r,x0),odcinki(r,x0)) for r in rr))
