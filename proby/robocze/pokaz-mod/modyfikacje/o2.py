import sys,time; sys.path.insert(0,__file__.rsplit('/',1)[0]); from postac import *
t=time.time(); n=sys.argv[-1]; rows=[]; bad=[]
def S(at,az,d,w,h,f,el=4,**k): look(s,at,az,d,w,h,el,math.radians(f)); a=shot(s,**k); bad.append(shot.tyl); return a
s,arm,mods,rep,ob=mezczyzna(); print(rep); pose(arm,stoi()); hd=arm.matrix_world@arm.pose.bones[J+'L_Hand'].head
r=[S((.02,0,.89),20,5,430,760,22),S((.17,0,1.28),30,2.2,560,760,14),S((.06,0,1.60),62,2.2,560,760,9),S(hd+Vector((0,0,-.06)),75,2.2,480,760,8)]; rows.append(r)
r=[S((.15,0,1.30),160,2.2,560,760,14)]; pose(arm,stoi(l=62,ell=90)); r+=[S((.17,-.08,1.22),50,2.2,560,760,17,8),S((.25,-.05,1.15),100,2.2,560,760,10,20)]
print('m',time.time()-t,bad)
s,arm,mods,rep,ob=kobieta(); rep.pop('wagi',0); print(rep); pose(arm,stoi()); 
r+=[S((0,.05,1.17),180,2.2,480,760,15)]; rows.append(r)
r=[S((0,.05,1.17),130,2.2,560,760,15),S((0,.05,1.24),150,2.2,560,760,7)]
x=(1,0,0); pose(arm,stoi(extra={J+'C_Spine':[(x,18)],J+'C_Chest':[(x,18)],J+'C_UpperChest':[(x,14)],J+'C_Neck':[(x,10)]})); r+=[S((0,-.12,1.10),110,2.2,480,760,20,8),S((0,-.05,1.15),160,2.2,430,760,14,30)]; rows.append(r)
sheet(rows,D+'obiegi/'+n+'.png'); print('tyl',bad); print('razem',time.time()-t)
