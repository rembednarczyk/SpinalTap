from vm_a import *
for q in [(r,d,t,0,st,1) for r in(.3,) for d in(.7,.8,.9) for t in(1.5,1.7) for st in(.7,.85,1,1.2,1.4)]:
    o=[]; 
    for v in V.values():
        top,tt=run(v,*q); df=np.diff(top); ins=lambda a:0<=a[0]<=1 and 0<=a[1]<=1
        k=max([np.hypot(*(b-a)) for a,b in zip(tt,tt[1:]) if ins(a) and ins(b)]+[0]); o.append((round(100*abs(df).max()),round(100*k),round(100*min(0,df.min())),round(100*top[1])))
    print(q,o)
