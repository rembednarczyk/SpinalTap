"""Luz wspólnego rdzenia w zdrowej ręce ganger.vrm (mm). Rdzeń: obrót wokół kości, siłowniki, staw łokcia."""
import io,contextlib
with contextlib.redirect_stdout(io.StringIO()): exec(open(__file__.replace('luz','promienie')).read())
def cloud(a,c):
    A,C=P[p+a],P[p+c]; l=np.linalg.norm(C-A); u=(C-A)/l; r=S-A; x=r@u; q=r-np.outer(x,u)
    e3=np.array([0,1,0])-u*u[1]; e3/=np.linalg.norm(e3); e2=np.cross(e3,u); k=(np.linalg.norm(q,axis=1)<100)&(x>-40)&(x<l+15)
    return np.c_[x,q@e2,q@e3][k]
def free(pc,x,y,z):   # promień skóry w kierunku punktu minus promień punktu
    s=pc[abs(pc[:,0]-x)<5]; an=np.arctan2(s[:,2],s[:,1]); b=np.arctan2(z,y); d=abs((an-b+np.pi)%(2*np.pi)-np.pi)<.22
    return np.median(np.hypot(s[d,1],s[d,2]))-np.hypot(y,z) if d.sum()>1 else np.nan
A_=np.radians(np.arange(0,360,30))
def circ(pc,x,cy,cz,r): return np.nanmin([free(pc,x,cy+r*np.cos(a),cz+r*np.sin(a)) for a in A_])
U,Lw=cloud("UpperArm","LowerArm"),cloud("LowerArm","Hand")
for n,pc,prof,off in (("ramie rdzen",U,[(8,27),(20,20),(30,22),(76,22),(80,19),(130,19),(168,19),(182,22),(192,20)],(0,0)),
  ("ramie silownik L",U,[(52,8.5),(80,8.5),(114,8.5),(140,4.5),(172,4.5)],(13,-30)),("ramie silownik P",U,[(52,8.5),(80,8.5),(114,8.5),(140,4.5),(172,4.5)],(-13,-30)),
  ("przedr rdzen",Lw,[(30,20),(45,22),(78,22),(82,13),(150,13),(170,10),(205,10),(225,11),(236,12)],(0,0)),
  ("przedr sil. L",Lw,[(50,6),(80,6),(105,6)],(9,-19)),("przedr sil. P",Lw,[(50,6),(80,6),(105,6)],(-9,-19)),("przedr tlok",Lw,[(130,3),],(8,-14)),("przedr tlok k",Lw,[(170,3)],(7,-9))):
    print(n,[(x,r,round(float(circ(pc,x,*off,r)),1)) for x,r in prof])
print("kula barku r29",[(round(29*np.sin(t)),round(float(circ(U,29*np.sin(t),0,0,29*np.cos(t))),1)) for t in np.linspace(0,1.1,5)])
print("piasta r22 h16",round(min(free(Lw,x,y,z) for x in(8,14) for y in(-22+x*.3,22-x*.3) for z in(-16,16)),1),"widelec 16x24",round(min(free(U,x,y,z) for x in(205,214,219) for y in(-16,16) for z in(-24,24)),1))
print('--- poprawka')
for sg in(1,-1): print("silownik ramienia",sg,[(x,round(float(circ(U,x,sg*y,z,r)),1)) for x,y,z,r in((52,10,-26,7),(80,10,-26,7),(108,10,-26,7),(114,9,-24,3.5),(140,8,-23,3.5),(164,6,-22,3.5))])
for hy,hz in((14,22),(12,22),(12,21),(10,21)): print("widelec",hy,hz,[(x,round(min(free(U,x,y,z) for y in(-hy,0,hy) for z in(-hz,hz)),1)) for x in(196,205,212,219)])
print("luz ramie rdzen",[(x,r,round(float(circ(U,x,0,0,r)),1)) for x,r in((172,21),(182,21),(188,18))])
print("OST",[(x,round(float(min(free(U,x,y,z) for y in(-10,0,10) for z in(-20,20))),1)) for x in(196,205,212,219)], round(float(min(free(Lw,x,y,z) for x in(2,10,16) for y in(-22+x*.3,22-x*.3) for z in(-12,12))),1))
