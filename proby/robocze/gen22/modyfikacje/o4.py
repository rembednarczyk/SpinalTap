import sys,time; sys.path.insert(0,__file__.rsplit('/',1)[0]); from przenik import *
t=time.time(); n=sys.argv[-1]; rows=[]; x=(1,0,0)
def S(at,az,d,w,h,f,el=4,**k): look(s,at,az,d,w,h,el,math.radians(f)); return shot(s,**k)
s,arm,mods,rep,ob=mezczyzna(); print(rep); TT={}
for o in mods:
    a=o.data.attributes['czesc'].data; nm=list(o['czesci'])
    for p in o.data.polygons: k=nm[a[p.vertices[0]].value-1].split('_')[0]+'_'+(nm[a[p.vertices[0]].value-1].split('_')+[''])[1]; TT[k]=TT.get(k,0)+len(p.vertices)-2
print(TT)
ps={'stoi':stoi(),**{'lokiec%d'%a:stoi(l=62,ell=a) for a in (60,90,110,125,140)},'barkprzod60':stoi(extra={J+'L_UpperArm':[((0,1,0),70),((1,0,0),-60)]}),'reka78':stoi(l=78)}
b,o=check(arm,mods,ob,ps); 
for k,v in o.items(): print(k,sorted(v,key=lambda q:-q[3])[:9])
print('t',time.time()-t)
pose(arm,stoi()); r=[S((.17,0,1.32),30,2.2,480,650,11),S((.06,0,1.57),62,2.2,560,650,7),S((.06,0,1.57),105,2.2,560,650,7)]
pose(arm,stoi(l=62,ell=125)); r+=[S((.2,-.08,1.22),60,2.2,480,650,13)]; rows.append(r); print('t',time.time()-t)
s,arm,mods,rep,ob=kobieta(); rep.pop('wagi',0); print(rep)
B=lambda k:stoi(extra={J+'C_Spine':[(x,18*k)],J+'C_Chest':[(x,18*k)],J+'C_UpperChest':[(x,14*k)],J+'C_Neck':[(x,10*k)]})
b,o=check(arm,mods,ob,{'stoi':stoi(),'pochyl60':B(1),'odchyl25':B(-.4),'skret':stoi(extra={J+'C_Spine':[((0,0,1),12)],J+'C_Chest':[((0,0,1),12)],J+'C_UpperChest':[((0,0,1),12)],J+'C_Neck':[((0,0,1),30)]})})
for k,v in o.items(): print(k,sorted(v,key=lambda q:-q[3])[:9])
pose(arm,stoi()); r=[S((0,.05,1.17),180,2.2,480,760,14),S((0,.05,1.17),130,2.2,560,760,14),S((0,.05,1.24),155,2.2,560,760,7)]; pose(arm,B(1)); r+=[S((0,-.12,1.10),115,2.2,480,760,17,10)]; rows.append(r)
sheet(rows,D+'obiegi/'+n+'.png'); print('razem',time.time()-t)
