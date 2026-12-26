import sys; sys.path.insert(0,'/tmp/claude-0/s/999399459739/scratchpad/e3f3')
from lib import *
from PIL import Image
pk,who,name,clip=sys.argv[1:5]; b=gc.Ubrany(D+f'/mori/{name}.vrm'); own=ruch.front(b); ims=[]
for fr in map(int,sys.argv[5:]):
    P=poses(pk,who,name,clip)[fr]; g=ruch.in_hips(b,P,own).reshape(16,13,3)
    print(fr,'rzad 11,13,15 kolumny 0..12 (w biodrach)'); print(g[[11,13,15]][:,[0,1,3,6,9,11,12]])
    q=np.array(P['J_Bip_C_Hips']).reshape(4,4); yaw=np.degrees(np.arctan2(q[2,0],q[2,2])); 
    p,flip=b.posed(P); t=b.t[np.isin(b.layer,('spodnie','fartuch'))]; lay=b.layer[np.isin(b.layer,('spodnie','fartuch'))]; col=np.where(lay=='fartuch',0,1); C=np.array([[200,170,120],[60,80,200]],float)
    nn=np.zeros_like(p); fn=np.cross(p[t[:,1]]-p[t[:,0]],p[t[:,2]]-p[t[:,0]])
    for k in range(3): np.add.at(nn,t[:,k],fn)
    nn/=np.linalg.norm(nn,axis=1,keepdims=True)+1e-12
    o=p[own[-60:]]; m=o.mean(0)
    # przod plachty: kierunek z bioder
    d=np.array([0,0,-1])@np.linalg.inv(np.eye(3)) ; f=(p[own[6]]-p[np.unique(b.t[b.layer=='spodnie'])].mean(0)); turn=np.degrees(np.arctan2(-f[0],-f[2]))
    ims.append(np.concatenate([raster.shaded(p,t,nn,lambda k,s:C[col[k]],turn+a,m,.3,(420,420)) for a in (-80,-40,0,40,80)],1))
Image.fromarray(np.concatenate(ims,0)).save(D+'/l.png')
