import sys,time; sys.path.insert(0,__file__.rsplit('/',1)[0]); from przenik import *
t0=time.time(); n=sys.argv[-1]; x=(1,0,0); rows=[]
def S(at,az,d,w,h,f,el=4,**k): look(s,at,az,d,w,h,el,math.radians(f)); return shot(s,**k)
s,arm,mods,rep,ob=mezczyzna(); print(rep)
b,o=check(arm,mods,ob,{'stoi':stoi(),'lokiec90':stoi(l=62,ell=90),'lokiec120':stoi(l=62,ell=120),'lokiec125':stoi(l=62,ell=125),'reka78':stoi(l=78),'reka65':stoi(l=65)})
for k,v in o.items(): print(k,sorted(v,key=lambda q:-q[3])[:7])
pose(arm,stoi())
rows.append([S((.0,0,1.30),25,3,440,620,14),S((.17,0,1.2),95,2.2,440,620,17),S((.12,0,1.22),165,2.2,440,620,15),S((.17,0,1.40),20,2.2,440,620,8)])
r=[S((.05,0,1.55),60,2.2,440,620,7.5),S((0,0,1.57),0,2.2,440,620,8)]; h=arm.matrix_world@arm.pose.bones[J+'L_Hand'].head; r.append(S(h+Vector((0,0,-.07)),70,2.2,440,620,6.5))
pose(arm,stoi(l=62,ell=90)); r.append(S((.17,-.06,1.22),120,2.2,440,620,14,8)); rows.append(r)
s,arm,mods,rep,ob=kobieta(); rep.pop('wagi',0); print(rep)
B=stoi(extra={J+'C_Spine':[(x,18)],J+'C_Chest':[(x,18)],J+'C_UpperChest':[(x,14)],J+'C_Neck':[(x,10)]})
b,o=check(arm,mods,ob,{'pochyl':B})
for k,v in o.items(): print(k,sorted(v,key=lambda q:-q[3])[:7])
pose(arm,stoi()); r=[S((0,.05,1.17),180,2.2,440,620,13),S((0,.05,1.17),130,2.2,440,620,13),S((0,.03,1.34),140,2.2,440,620,6)]
pose(arm,B); r.append(S((0,-.12,1.10),115,2.2,440,620,17,10)); rows.append(r)
sheet(rows,D+'../obiegi/'+n+'.png'); print('razem',time.time()-t0)
