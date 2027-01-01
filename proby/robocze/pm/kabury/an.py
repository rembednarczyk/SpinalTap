import json,numpy as np,sys
from PIL import Image
d=sys.argv[1]; J=json.load(open(d+'/g-tyl.json'))
im=Image.open(d+'/g-tyl.png').convert('RGB')
# przebicie: zielone piksele w okolicy
def skin(m,dent=True):
    at=np.array(m['at']).reshape(-1,3); bi=np.array(m['bi'],int).reshape(-1,4); bw=np.array(m['bw']).reshape(-1,4)
    T=np.array(m['T']).reshape(-1,4,4); W=np.array(m['w']).reshape(4,4)
    s=bw.sum(1); room=np.where(s>1.5,(s-2)/10,0); w=bw/np.maximum(s,1e-9)[:,None]
    h=np.c_[at,np.ones(len(at))]; p=np.einsum('vk,vkj->vj',w,np.einsum('vi,vkij->vkj',h,T[bi]))[:,:3]
    off=np.zeros(len(at))
    if dent:
        n=[b for b in m['bones']]; il=n.index('dent-left') if 'dent-left' in n else None
        m['rows']=(il,len(n),T.shape[0])
        if il is not None:
            l,r=T[il],T[il+1]; q=dents(p,room,l,r); off=np.linalg.norm(q-p,axis=1); p=q
    m['off']=off; m['room']=room
    return (np.c_[p,np.ones(len(p))]@W)[:,:3]
ss=lambda a,b,x:(lambda t:t*t*(3-2*t))(np.clip((x-a)/(b-a),0,1))
def under(p,inw,loose,a,b,r):
    ab=b-a; t=np.clip((p-a)@ab/max(ab@ab,1e-6),0,1); w=p-a-t[:,None]*ab; u=(w*inw).sum(1); aside=w-u[:,None]*inw; l=np.linalg.norm(aside,axis=1)
    rnd=1+(0.35-1)*loose*ss(0,.15,-aside[:,1]); off=np.maximum(np.linalg.norm(aside*np.c_[rnd,np.full(len(p),.5),rnd],axis=1)-r,0)
    e=np.where(l<r,np.sqrt(np.maximum(r*r-l*l,0)),-off*.2)-u; h=np.maximum(.04-abs(e),0)/.04; most=.07+(.035-.07)*ss(0,.075,off); here=1-ss(0,.16,off)
    return np.minimum(np.maximum(e,0)+h*h*.01,most)*here*ss(-r-.24,-r-.16,u)
def dents(p,room,l,r):
    st=l[3,3]; print('strength',st)
    a=np.array([l[2,3],r[2,3]])-p[:,[0,2]]; L=np.maximum(np.linalg.norm(a,axis=1),1e-4); inw=np.c_[a[:,0]/L,np.zeros(len(p)),a[:,1]/L]; loose=ss(.025,.045,room)
    x=np.max([under(p,inw,loose,M[i,:3],M[i+1,:3],M[i,3]) for M in(l,r) for i in(0,1)],axis=0)
    x=x+np.minimum(x,.004)*(1-room/.07); x=np.minimum(x,room)*st; return p+inw*np.where(room>.001,x,0)[:,None]
VP=np.array(J['vp']).reshape(4,4); cam=np.array(J['cam'])
if __name__=='__main__':
    print('cam',cam)
    for m in J['meshes']: print(m['name'],m['vis'],m['mat'],len(m['at'])//3,len(m['ix'])//3,m['sub'])
    W0,H0=im.size
    for dent in (True,False):
        ms=[(m,skin(m,dent)) for m in J['meshes'] if m['vis']]
        print('dent',dent,[ (m['name'][-20:],round(float(m['off'].max())*1000,1)) for m,_ in ms])
        # raster okna
        x0,x1,y0,y1=640,780,170,300; K=4; Z=np.full(((y1-y0)*K,(x1-x0)*K),9e9); I=np.full(Z.shape,-1); F=np.zeros(Z.shape,int)
        for mi,(m,p) in enumerate(ms):
            c=np.c_[p,np.ones(len(p))]@VP; w=c[:,3]; X=((c[:,0]/w+1)/2*W0-x0)*K; Y=((1-c[:,1]/w)/2*H0-y0)*K
            t=np.array(m['ix']).reshape(-1,3); 
            for fi,(a,b,g) in enumerate(t):
                xs,ys=X[[a,b,g]],Y[[a,b,g]]
                if min(w[[a,b,g]])<=0 or xs.max()<0 or ys.max()<0 or xs.min()>=Z.shape[1] or ys.min()>=Z.shape[0]: continue
                i0,i1=max(0,int(xs.min())),min(Z.shape[1]-1,int(xs.max())+1); j0,j1=max(0,int(ys.min())),min(Z.shape[0]-1,int(ys.max())+1)
                gx,gy=np.meshgrid(np.arange(i0,i1+1)+.5,np.arange(j0,j1+1)+.5); D=(ys[1]-ys[2])*(xs[0]-xs[2])+(xs[2]-xs[1])*(ys[0]-ys[2])
                if abs(D)<1e-9: continue
                A=((ys[1]-ys[2])*(gx-xs[2])+(xs[2]-xs[1])*(gy-ys[2]))/D; B=((ys[2]-ys[0])*(gx-xs[2])+(xs[0]-xs[2])*(gy-ys[2]))/D; C=1-A-B
                zz=1/(A/w[a]+B/w[b]+C/w[g]); ok=(A>=0)&(B>=0)&(C>=0)&(zz<Z[j0:j1+1,i0:i1+1]); Z[j0:j1+1,i0:i1+1][ok]=zz[ok]; I[j0:j1+1,i0:i1+1][ok]=mi; F[j0:j1+1,i0:i1+1][ok]=fi
        pal=np.array([[40,40,40],[200,60,60],[60,200,60],[60,60,220],[220,200,60],[200,60,200],[60,200,200],[240,140,40],[150,150,150],[250,250,250]]+[[120,90,200]]*30)
        out=pal[(I+1)]
        Image.fromarray(out.astype('uint8')).save(f'{d}/ras{int(dent)}.png'); np.savez(f'{d}/ras{int(dent)}.npz',I=I,F=F,Z=Z)
