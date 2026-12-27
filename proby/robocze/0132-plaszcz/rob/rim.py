"""rim.py out names... : the toon rim of light on the coat below the belt, by the file's own normals in the pose; cm2, widest run in a row, cm, and the rest azimuths it falls on"""
import json,sys; sys.path.insert(0,'.')
import wz,numpy as np,garmentcheck as gc,raster
from PIL import Image
V=[('stanie',40,0),('stanie',40,90),('stanie',40,180),('siad',60,0),('siad',60,90),('siad',60,180),('kucanie',70,0),('kucanie',70,90),('siad',99,0),('siad',101,90),('bieg',49,90),('zwrot',29,90)]
rows=[]
for f in sys.argv[2:]:
    b=gc.Ubrany(wz.O+f+'.vrm'); P=next(iter(json.load(open(wz.O+f+'.poz.json')).values())); belt=json.load(open(wz.O+f+'.json'))['pasek_m']; row=[]
    for c,i,turn in V:
        q=P[c][i]; p,flip=b.posed(q); m=np.stack([B@np.array(q[n]).reshape(4,4) if n in q else np.zeros((4,4)) for n,B in zip(b.names,b.binds)])
        M=np.einsum('ij,ijkl->ikl',b.w,m[b.j])[:,:3,:3]; n=np.einsum('ik,ikl->il',b.n,M)*[1,1,flip]; n/=np.linalg.norm(n,axis=1,keepdims=True)+1e-9
        h=np.array(q['J_Bip_C_Hips']).reshape(4,4)[3,:3]*[1,1,flip]+[0,-.12,0]; size=(300,400); half=.45
        front,share=raster.shot(p,b.t,turn,h,half,size,0); px=2*half/size[1]*100
        on=front>=0; k,s=front[on],share[on]; nn=np.einsum('nk,nkc->nc',s,n[b.t[k]]); nn/=np.linalg.norm(nn,axis=1,keepdims=True)+1e-9
        to=raster.axes(turn,0)[2]; back=np.einsum('nc,c->n',np.cross(p[b.t[k,1]]-p[b.t[k,0]],p[b.t[k,2]]-p[b.t[k,0]]),to)<0
        g=(nn@to)*np.where(back,-1,1); coat=b.layer[k]=='plaszcz'; low=b.p[b.t[k]][:,:,1].mean(1)<belt
        img=np.full((*front.shape,3),250,np.uint8); col=np.where(coat[:,None],[90,75,60],[70,80,120]); r=coat&(g<.34); col[r]=[0,230,90]; col[r&(b.piece[k]=='podszewka')]=[255,150,150]; img[on]=col
        rr=np.zeros(front.shape,bool); rr[on]=r&low; run=max((max(map(len,''.join('1' if x else '0' for x in l).split('0'))) for l in rr),default=0)
        a=np.degrees(np.arctan2(np.abs(b.n[b.t[k]].mean(1)[:,0]),-b.n[b.t[k]].mean(1)[:,2]))[r&low]
        print(f,c,i,turn,'pole %.0f cm2 najszerzej %.1f cm'%((r&low).sum()*px*px,run*px),'azymut',np.percentile(a,[10,50,90]).round() if len(a) else '')
        row.append(img.reshape(size[1],size[0],3) if img.ndim==2 else img)
    rows.append(np.concatenate(row,1))
Image.fromarray(np.concatenate(rows)).save(sys.argv[1])
