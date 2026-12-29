import json,numpy as np,math,sys
from PIL import Image,ImageDraw
S='/tmp/claude-0/s/999399459739/scratchpad/'
jobs=[('kurosawa-powalony-2.4',315,40),('kurosawa-powalony-3.4',315,0),('kurosawa-sit',45,-35),('ganger-auto-lot',90,-35),('ganger-powalony-3.4',270,0),('kurosawa-powalony-2.4',0,-35)]
P=.003; col={1:(255,120,30),2:(255,190,150),3:(70,70,90),4:(60,110,170),5:(120,120,60)}
out=Image.new('RGB',(1600,1500),(255,0,255))
for n,(name,a,e) in enumerate(jobs):
    d=json.load(open(S+f'v-lezacy2-d-{name}.json')); T=np.array(d['t']); sg=d['sign']
    a,e=math.radians(a),math.radians(e); D=np.array([math.sin(a)*math.cos(e),math.sin(e),math.cos(a)*math.cos(e)])
    x=np.cross([0,1,0],D); x/=np.linalg.norm(x); y=np.cross(D,x)
    V=T[:,:9].reshape(-1,3,3); Q=np.stack([V@x,V@y,V@D],-1)
    c=Q[T[:,9]==1].reshape(-1,3); cx,cy=(c[:,0].min()+c[:,0].max())/2,(c[:,1].min()+c[:,1].max())/2
    W=H=260; ims=[]
    for before in (1,0):
        z=np.full((H,W),-1e9); im=np.full((H,W,3),255,np.uint8); im[:]=(255,0,255); back=np.zeros((H,W),bool)
        for q,k,two in zip(Q,T[:,9],T[:,10]):
            if k==1 and not before: continue
            A,B,C=q; ar=(B[0]-A[0])*(C[1]-A[1])-(B[1]-A[1])*(C[0]-A[0])
            if abs(ar)<1e-12 or (not two and ar*sg<0): continue
            xs=(q[:,0]-cx)/P+W/2; ys=(q[:,1]-cy)/P+H/2
            i0,i1=max(0,math.ceil(xs.min())),min(W-1,math.floor(xs.max())); j0,j1=max(0,math.ceil(ys.min())),min(H-1,math.floor(ys.max()))
            if i1<i0 or j1<j0: continue
            I,J=np.meshgrid(np.arange(i0,i1+1),np.arange(j0,j1+1)); ap=ar/P/P
            u=((I-xs[0])*(ys[2]-ys[0])-(J-ys[0])*(xs[2]-xs[0]))/ap; v=((xs[1]-xs[0])*(J-ys[0])-(ys[1]-ys[0])*(I-xs[0]))/ap
            zz=A[2]+u*(B[2]-A[2])+v*(C[2]-A[2]); m=(u>=-1e-6)&(v>=-1e-6)&(u+v<=1+1e-6)&(zz>z[j0:j1+1,i0:i1+1])
            n3=np.cross(B-A,C-A); sh=.45+.55*abs(n3[2])/np.linalg.norm(n3); b=ar*sg<0
            base=np.array((200,40,40) if (b and k in(3,4)) else col[int(k)])
            z[j0:j1+1,i0:i1+1][m]=zz[m]; im[j0:j1+1,i0:i1+1][m]=(base*sh).astype(np.uint8)
        ims.append(Image.fromarray(im[::-1]).resize((390,390),0))
    X,Y=(n%2)*800,(n//2)*400
    out.paste(ims[0],(X,Y)); out.paste(ims[1],(X+395,Y)); ImageDraw.Draw(out).text((X+4,Y+4),name,fill=(0,0,0))
out.crop((0,0,1600,1200)).save(S+'v-lezacy2-rend.png')
