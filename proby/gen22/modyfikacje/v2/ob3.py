import sys; sys.path.insert(0,__file__.rsplit('/',1)[0]); src=open(__file__.rsplit('/',1)[0]+'/koncowy.py').read().split("if who=='m':")[0]; exec(src)
rows=[]
s,arm,mods,rep,ob=mezczyzna(); print(rep,'HASH',H(mods)); P={'stoi':stoi(),**{'lokiec%d'%a:stoi(l=62,ell=a) for a in (90,120,125)},'reka78':stoi(l=78),'reka65':stoi(l=65)}
b,o=check(arm,mods,ob,P)
for k,v in o.items(): print(k,sorted(v,key=lambda q:-q[3])[:6])
for a in (0,14,60,90,110,125): pose(arm,stoi(l=62,ell=a)); print('silownik',a,round(pose.skok,1))
pose(arm,stoi()); rows.append([S((.0,0,1.30),25,3,440,620,14),S((.17,0,1.2),95,2.2,440,620,17),S((.15,0,1.36),25,2.2,440,620,8.5),S((.15,0,1.34),165,2.2,440,620,9)])
r=[S((.05,0,1.55),75,2.2,440,620,7)]; pose(arm,stoi(l=78)); r.append(S((.12,0,1.2),0,2.2,440,620,15)); pose(arm,stoi(l=62,ell=110)); r.append(S((.17,-.06,1.22),120,2.2,440,620,14,8)); pose(arm,stoi(l=20,ell=30)); r.append(S((.22,0,1.36),20,2.2,440,620,14)); rows.append(r)
s,arm,mods,rep,ob=kobieta(); rep.pop('wagi',0); print(rep,'HASH',H(mods)); Z=(0,0,1)
K={'pochyl':stoi(extra={J+'C_Spine':[(x,18)],J+'C_Chest':[(x,18)],J+'C_UpperChest':[(x,14)],J+'C_Neck':[(x,10)]}),'skret':stoi(extra={J+'C_Spine':[(Z,12)],J+'C_Chest':[(Z,12)],J+'C_UpperChest':[(Z,12)],J+'C_Neck':[(Z,30)]})}
b,o=check(arm,mods,ob,K)
for k,v in o.items(): print(k,sorted(v,key=lambda q:-q[3])[:6])
pose(arm,stoi()); r=[S((0,.05,1.17),180,2.2,440,620,13),S((0,.03,1.34),140,2.2,440,620,6)]
pose(arm,K['pochyl']); r.append(S((0,-.12,1.10),115,2.2,440,620,17,10)); pose(arm,K['skret']); r.append(S((0,.02,1.17),160,2.2,440,620,14)); rows.append(r)
sheet(rows,D+'../obiegi/v2_obieg3.png'); print('razem',time.time()-t0)
