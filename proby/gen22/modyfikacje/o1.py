import sys,time; sys.path.insert(0,__file__.rsplit('/',1)[0]); from postac import *
t=time.time(); n=sys.argv[-1]; rows=[]
s,arm,mods,rep,ob=mezczyzna(); print(rep); pose(arm,stoi())
r=[]
for at,az,d,w,h,f in (((.02,0,.89),25,5,460,760,22),((.17,0,1.18),35,2.2,560,760,20),((.17,0,1.18),130,2.2,560,760,20)): look(s,at,az,d,w,h,4,math.radians(f)); r.append(shot(s))
pose(arm,stoi(l=62,ell=90)); look(s,(.17,-.08,1.22),50,2.2,560,760,8,math.radians(19)); r.append(shot(s)); rows.append(r)
print('m',time.time()-t)
s,arm,mods,rep,ob=kobieta(); print(rep); pose(arm,stoi()); r=[]
for at,az,d,w,h,f in (((0,0,.80),150,5,460,760,20),((0,.05,1.15),180,2.2,560,760,18),((0,.05,1.15),125,2.2,560,760,18)): look(s,at,az,d,w,h,4,math.radians(f)); r.append(shot(s))
x=(1,0,0); pose(arm,stoi(extra={J+'C_Spine':[(x,18)],J+'C_Chest':[(x,18)],J+'C_UpperChest':[(x,14)],J+'C_Neck':[(x,10)]})); look(s,(0,-.12,1.10),110,2.2,560,760,8,math.radians(20)); r.append(shot(s)); rows.append(r)
sheet(rows,D+'obiegi/'+n+'.png'); print('razem',time.time()-t)
