import json,sys,numpy as np
from PIL import Image,ImageDraw
# rysuje siatki: z-bufor, cieniowanie płaskie, dwa widoki (bok, przód/3/4), siatka podłogi; część pod ziemią zasłania podłoga
def draw(tri,col,view,W=330,H=300,c=(0,.75,0),scale=135):
    ang,el=view; ca,sa=np.cos(ang),np.sin(ang); ce,se=np.cos(el),np.sin(el)
    R=np.array([[ca,0,-sa],[0,1,0],[sa,0,ca]]); X=np.array([[1,0,0],[0,ce,se],[0,-se,ce]])
    M=X@R
    img=np.full((H,W,3),(200,208,220),np.uint8); zb=np.full((H,W),1e9)
    def ras(tr,cols):
        p=(tr-np.array(c))@M.T
        sx=W/2+p[...,0]*scale; sy=H*0.62-p[...,1]*scale; z=p[...,2]
        for i in range(len(tr)):
            x,y,d=sx[i],sy[i],z[i]
            x0,x1=max(0,int(x.min())),min(W-1,int(np.ceil(x.max()))); y0,y1=max(0,int(y.min())),min(H-1,int(np.ceil(y.max())))
            if x1<x0 or y1<y0: continue
            D=(y[1]-y[2])*(x[0]-x[2])+(x[2]-x[1])*(y[0]-y[2])
            if abs(D)<1e-9: continue
            gx,gy=np.meshgrid(np.arange(x0,x1+1),np.arange(y0,y1+1))
            a=((y[1]-y[2])*(gx-x[2])+(x[2]-x[1])*(gy-y[2]))/D; b=((y[2]-y[0])*(gx-x[2])+(x[0]-x[2])*(gy-y[2]))/D; g=1-a-b
            m=(a>=-.01)&(b>=-.01)&(g>=-.01); zz=a*d[0]+b*d[1]+g*d[2]
            s=zb[y0:y1+1,x0:x1+1]; m&=zz<s; s[m]=zz[m]; img[y0:y1+1,x0:x1+1][m]=cols[i]
    G=[];C=[]
    for i in range(-5,6):
        for j in range(-5,6):
            q=[(i*.4+c[0],0,j*.4+c[2]),((i+1)*.4+c[0],0,j*.4+c[2]),((i+1)*.4+c[0],0,(j+1)*.4+c[2]),(i*.4+c[0],0,(j+1)*.4+c[2])]
            G+= [[q[0],q[1],q[2]],[q[0],q[2],q[3]]]; k=(150,155,165) if (i+j)%2 else (135,140,150); C+=[k,k]
    ras(np.array(G),C); ras(tri,col); return img
PAL={"skin":(235,190,160),"face":(240,200,170),"hair":(70,50,40),"legs":(60,70,110),"top":(230,230,235)}
def arkusz(f,out,every=1,sel=None):
    d=json.load(open(f)); rows=[]
    sel=sel or range(len(d["times"]))
    for v in [(1.2,.15),(-2.2,.5)]:
        r=[]
        for t in sel:
            T=[];C=[]
            for p,q in zip(d["parts"],d["frames"][t]):
                P=np.array(q).reshape(-1,3); I=np.array(p["idx"]).reshape(-1,3); tr=P[I]; n=np.cross(tr[:,1]-tr[:,0],tr[:,2]-tr[:,0]); n/=np.linalg.norm(n,axis=1,keepdims=True)+1e-9
                sh=.55+.45*np.abs(n@np.array([.4,.8,.45])); b=np.array(PAL.get(p["part"],[(180,120,120),(120,160,120),(170,160,110),(130,130,180)][hash(p["name"])%4]))
                T.append(tr); C.append((sh[:,None]*b).astype(np.uint8))
            T=np.concatenate(T); C=np.concatenate(C); m=T[...,::2].reshape(-1,2); c=(float((m[:,0].min()+m[:,0].max())/2),.6,float((m[:,1].min()+m[:,1].max())/2))
            im=Image.fromarray(draw(T,C,v,c=c)); ImageDraw.Draw(im).text((4,4),f"{d['times'][t]} kl. ({d['times'][t]/60:.2f}s)",fill=(0,0,0)); r.append(np.array(im))
        rows.append(np.concatenate(r,1))
    Image.fromarray(np.concatenate(rows,0)).save(out)
if __name__=="__main__":
    f=sys.argv[1]; arkusz(f,sys.argv[2],sel=[int(x) for x in sys.argv[3].split(",")] if len(sys.argv)>3 else None)
