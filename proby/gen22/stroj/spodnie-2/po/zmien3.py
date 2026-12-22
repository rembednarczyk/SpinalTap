s=open('spodnie2.py').read()
a="    N/=np.linalg.norm(N,axis=1,keepdims=True)+1e-9;y3=y[p.T]"
assert s.count(a)==1
s=s.replace(a,"""    N/=np.linalg.norm(N,axis=1,keepdims=True)+1e-9;ax=np.abs(x)
    # podbrzusze jako jedna łagodna płaszczyzna lekko zwrócona w górę: granica cienia idzie skosem przez biodro i udo, zamiast obrysowywać krocze
    w=(ss(.795,.825,y)*(1-ss(.930,.950,y))*(1-ss(.085,.140,ax))*ss(.030,.055,-z))[:,None];M=np.stack([x*PLASK[0],np.full_like(x,PLASK[1]),np.full_like(x,-1.)],1);M/=np.linalg.norm(M,axis=1,keepdims=True);N=N*(1-w)+M*w
    # wewnętrzna strona ud: normalna nie stoi całkiem bokiem do kamery z przodu i z tyłu, więc obrys świetlny nie rysuje jasnej linii od kroku do kolana
    N/=np.linalg.norm(N,axis=1,keepdims=True)+1e-9;st=np.sign(x);iw=-st*N[:,0];q=ss(.50,.56,y)*(1-ss(.81,.83,y))*(iw>WEW)*(ax<.075);nx=iw*(1-q)+WEW*q;zz=np.where(N[:,2]>=0,1.,-1.);nz=zz*np.sqrt(np.maximum(1-nx**2-N[:,1]**2,1e-4));N=np.where((q>0)[:,None],np.stack([-st*nx,N[:,1],nz],1),N)
    N/=np.linalg.norm(N,axis=1,keepdims=True)+1e-9;y3=y[p.T]""")
s=s.replace("KOL=.518 ","PLASK=(2.2,.16) # podbrzusze: krzywizna normalnych w poprzek i wychylenie w górę\nWEW=.70 # największa składowa normalnej do środka na wewnętrznej stronie uda\nKOL=.518 ",1)
open('spodnie2.py','w').write(s)
t=open('pomiar2.py').read()
t=t.replace("for nm,ps in(('STOI',p2.STOI),","for nm,ps in(('STOI',p2.STOI),('wykrok (udo 45 w przód, 30 w tył)',{**STOI,'J_Bip_L_UpperLeg':Rx(45),'J_Bip_R_UpperLeg':Rx(-30)}),");open('pomiar2.py','w').write(t)
