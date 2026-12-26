import sys,json,numpy as np
from PIL import Image
def load(p):
    j=json.load(open(p+'.json')); w,h=j['w'],j['h']
    f=lambda e: np.frombuffer(open(p+e,'rb').read(),np.uint8).reshape(h,w,4)[::-1]
    return j,f('.in.rgba'),f('.out.rgba')
def marks(a):
    m=np.zeros(a.shape[:2]+(3,),np.uint8); al=a[...,3].astype(int)
    m[al==255]=(40,40,40); m[al==254]=(120,120,120); m[al==253]=(0,200,255); m[al==252]=(0,90,0)
    m[(al<252)&(al>=230)]=(255,160,0); m[(al<230)&(al>=215)]=(255,0,0); m[(al<215)&(al>0)]=(255,0,255); m[al==0]=(255,255,0)
    return m
if __name__=='__main__':
    p=sys.argv[1]; box=tuple(map(int,sys.argv[2].split(','))) if len(sys.argv)>2 else None; k=int(sys.argv[3]) if len(sys.argv)>3 else 1
    j,i,o=load(p); al=i[...,3]; ch=(i[...,:3]!=o[...,:3]).any(2)
    u,c=np.unique(al,return_counts=True); print('alfy',dict(sorted(zip(u.tolist(),c.tolist()),key=lambda t:-t[1])[:14]))
    for n,s in [('postać 223±3',(al>=220)&(al<=226)),('clean 253',al==253),('254',al==254),('thin 252',al==252),('world 255',al==255),('światło 0',al==0),('mieszane <252',(al<252))]: print(n,s.sum(),'zmienione',(ch&s).sum())
    im=np.concatenate([i[...,:3],o[...,:3],marks(i)],0 if box is None else 1)
    if box:
        x0,y0,x1,y1=box; im=np.concatenate([a[y0:y1,x0:x1] for a in (i[...,:3],o[...,:3],marks(i))],1)
    im=Image.fromarray(im.astype(np.uint8)); im=im.resize((im.width*k,im.height*k),0); im.save('out/view.png'); print(im.size)
