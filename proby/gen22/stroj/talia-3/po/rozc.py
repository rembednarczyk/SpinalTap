"""rozc.py plik.vrm...: rozciągnięcie krawędzi kurtki w pozach, także z rękami w górze (granica 2,5)."""
import sys;A=sys.argv[1:];sys.path.insert(0,'/tmp/claude-0/-home-user/ddc6f520-6741-5c4a-a4fb-ad093091508f/scratchpad/gen22/stroj/talia-3/ocena')
from g import *
def R(ax,d): a=np.radians(d);c,s=np.cos(a),np.sin(a);return np.array({'x':[[1,0,0],[0,c,-s],[0,s,c]],'y':[[c,0,s],[0,1,0],[-s,0,c]],'z':[[c,-s,0],[s,c,0],[0,0,1]]}[ax])
B=lambda n:'J_Bip_'+n
rece=lambda k:{B('L_UpperArm'):R('z',k),B('R_UpperArm'):R('z',-k)}
P={'ręce +70':rece(70),'ręce +78':rece(78),'ręce +60':rece(60),'ręce -70':rece(-70),'ręce -78':rece(-78),'skłon':{**rece(-70),B('C_Spine'):R('x',15),B('C_Chest'):R('x',15)},'skręt':{**rece(-70),B('C_Spine'):R('y',20),B('C_Chest'):R('y',20)},'w przód':{B('L_UpperArm'):R('y',80),B('R_UpperArm'):R('y',-80)}}
for n in A:
    g=G(n);t=g.find('Tops')[0];T=t['T'];Q0=t['P'];E=np.unique(np.sort(np.concatenate([T[:,[0,1]],T[:,[1,2]],T[:,[2,0]]]),1),axis=0);l0=np.linalg.norm(Q0[E[:,0]]-Q0[E[:,1]],axis=1);w=l0>.004;print(n)
    for nm,ps in P.items():
        Q=g.skin(t,ps);l1=np.linalg.norm(Q[E[:,0]]-Q[E[:,1]],axis=1);z=l1[w]/l0[w];m=Q0[E[w]].mean(1);i=np.argmax(z);print(' ',nm,round(z.max(),2),m[i].round(2),'>2.5:',int((z>2.5).sum()),'ręka y',Q[:,1].max().round(2))
