import numpy as np,sys
sys.path.insert(0,'/tmp/claude-0/s/999399459739/scratchpad/v4-gladkie')
from an import load
from PIL import Image
def render(P,I,C,N,yaw,px,box,bg=(150,160,180),light=(0.4,0.8,0.45),pitch=0):
    # look along -z after yaw ; box x0,x1,y0,y1
    c,s=np.cos(yaw),np.sin(yaw); R=np.array([[c,0,-s],[0,1,0],[s,0,c]]); Q=P@R.T; Nn=N@R.T
    cp,sp=np.cos(pitch),np.sin(pitch); X=np.array([[1,0,0],[0,cp,-sp],[0,sp,cp]]); Q=Q@X.T
    x0,x1,y0,y1=box; W,H=int((x1-x0)/px),int((y1-y0)/px); Z=np.full((H,W),-1e9); im=np.tile(np.array(bg,float),(H,W,1))
    L=np.array(light)/np.linalg.norm(light)
    for t in I:
        a,b,d=Q[t]; ax,ay=(a[0]-x0)/px,(y1-a[1])/px; bx,by=(b[0]-x0)/px,(y1-b[1])/px; dx,dy=(d[0]-x0)/px,(y1-d[1])/px
        A=(bx-ax)*(dy-ay)-(dx-ax)*(by-ay)
        if abs(A)<1e-9: continue
        X0,X1=max(0,int(min(ax,bx,dx))),min(W-1,int(max(ax,bx,dx))+1); Y0,Y1=max(0,int(min(ay,by,dy))),min(H-1,int(max(ay,by,dy))+1)
        if X1<X0 or Y1<Y0: continue
        gx,gy=np.meshgrid(np.arange(X0,X1+1)+.5,np.arange(Y0,Y1+1)+.5)
        u=((bx-gx)*(dy-gy)-(dx-gx)*(by-gy))/A; v=((dx-gx)*(ay-gy)-(ax-gx)*(dy-gy))/A; w=1-u-v
        k=(u>=0)&(v>=0)&(w>=0); z=u*a[2]+v*b[2]+w*d[2]; ZZ=Z[Y0:Y1+1,X0:X1+1]; k&=z>ZZ
        l=0.55+0.55*max(0,float(Nn[t].mean(0)@L)); col=np.clip((C[t[0]][:3]**(1/2.2) if False else C[t[0]][:3])*l*255*1.3,0,255)
        ZZ[k]=z[k]; im[Y0:Y1+1,X0:X1+1][k]=col
    return im.astype(np.uint8)
if __name__=='__main__':
    rows=[]
    for sp in range(5):
        row=[]
        for w in range(3):
            for yaw in (0,1.57):
              for k in ('mid','far'):
                row.append(render(*[load(f'{k}-{sp}-{w}')[i] for i in (0,1,2,3)],yaw,0.075,(-4.9,4.9,-0.3,12)))
        rows.append(np.hstack(row))
    Image.fromarray(np.vstack(rows)).save('/tmp/claude-0/s/999399459739/scratchpad/v4-gladkie/trees.png')
