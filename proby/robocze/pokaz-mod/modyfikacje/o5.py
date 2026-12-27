import sys,time,hashlib,json; sys.path.insert(0,__file__.rsplit('/',1)[0]); from przenik import *
t=time.time(); n=sys.argv[-1]; rows=[]; x=(1,0,0)
def S(at,az,d,w,h,f,el=4,**k): look(s,at,az,d,w,h,el,math.radians(f)); return shot(s,**k)
def H(ms):
    h=hashlib.sha256()
    for o in ms:
        a=np.empty(len(o.data.vertices)*3,np.float32); o.data.vertices.foreach_get('co',a); h.update(a.tobytes()); a=np.empty(len(o.data.loops),np.int32); o.data.loops.foreach_get('vertex_index',a); h.update(a.tobytes())
        h.update(repr([[(g.group,round(g.weight,6)) for g in v.groups] for v in o.data.vertices]).encode())
    return h.hexdigest()[:16]
s,arm,mods,rep,ob=mezczyzna(); print(rep,'HASH',H(mods),hashlib.sha256(open(TMP+'atlas.png','rb').read()).hexdigest()[:16])
b,o=check(arm,mods,ob,{'stoi':stoi(),'lokiec90':stoi(l=62,ell=90),'lokiec125':stoi(l=62,ell=125),'reka78':stoi(l=78)})
for k,v in o.items(): print(k,sorted(v,key=lambda q:-q[3])[:6])
pose(arm,stoi()); r=[S((.15,0,1.34),25,2.2,480,650,9),S((.13,0,1.34),150,2.2,480,650,9),S((.17,0,1.2),95,2.2,480,650,14)]; rows.append(r)
for v in ('tekstura',True):
    s,arm,mods,rep,ob=kobieta(v); rep.pop('wagi',0); print(v,rep,'HASH',H(mods)); pose(arm,stoi()); r=[S((0,.05,1.17),180,2.2,480,650,14),S((0,.05,1.17),130,2.2,480,650,14)]; pose(arm,stoi(extra={J+'C_Spine':[(x,18)],J+'C_Chest':[(x,18)],J+'C_UpperChest':[(x,14)],J+'C_Neck':[(x,10)]})); r+=[S((0,-.12,1.10),115,2.2,480,650,17,10)]; rows.append(r)
sheet(rows,D+'obiegi/'+n+'.png'); print('razem',time.time()-t)
