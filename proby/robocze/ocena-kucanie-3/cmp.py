import json,numpy as np
from PIL import Image,ImageDraw
P="/tmp/claude-0/s/999399459739/scratchpad/pm/kucanie/";O="/tmp/claude-0/-home-user/ddc6f520-6741-5c4a-a4fb-ad093091508f/scratchpad/ob5a/"
R=json.load(open(O+"ref.json"));G=json.load(open(O+'../ocena-kucanie-3/g60.json'))
print(list(G))
names={0:"forward",45:"forward right",90:"right",135:"backward right",180:"backward",225:"backward left",270:"left",315:"forward left"}
idx=[0,2,6,3,7,4,8,10] # hips kL kR aL aR tL tR head
def sm(a,n): 
  x=np.linspace(0,len(a)-1,n,endpoint=False); i=x.astype(int);f=(x-i)[:,None,None];return a[i]*(1-f)+a[np.minimum(i+1,len(a)-1)]*f
img=Image.new("RGB",(1680,16*150),"white");d=ImageDraw.Draw(img)
for r,(h,n) in enumerate(names.items()):
  ref=np.array(R["walk crouching "+n]["rows"]).reshape(-1,11,3)[:,idx]; 
  L=len(ref)-1; tr=np.linspace(0,1,L+1)[:,None]*(ref[-1,0]-ref[0,0]); ref=ref.copy(); ref[:,:,[0,2]]-=tr[:,None][:,:,[0,2]]
  for sp in ("1.1","1.75"):
    rows=np.array(G[f"kucki-{h}-{sp}"]["rows"]);g=rows[:,2:26].reshape(-1,8,3)
    y=g[:,3:5].reshape(len(g),-1);per=min(range(36,150),key=lambda q:np.mean((y[:-q]-y[q:])**2) if len(y)>q+20 else 9)
    a=sm(ref-0*ref,40);b=sm(g[:per+1],40);k=(1.0)
    a=a-a[:,:1]*[1,0,1];b=b-b[:,:1]*[1,0,1]
    best=min(range(40),key=lambda s:np.mean((np.roll(a,s,0)[:,1:7]-b[:,1:7])**2));a=np.roll(a,best,0)
    e=np.linalg.norm(a-b,axis=2).mean(0)*100
    print(h,sp,"okres %.2f (wzor 1.0/%.2f)"%(per/60,2.05/float(sp)),"biodra y wz %.2f±%.1fcm gra %.2f±%.1fcm"%(a[:,0,1].mean(),100*np.ptp(a[:,0,1]),b[:,0,1].mean(),100*np.ptp(b[:,0,1])),"blad cm kL kR aL aR",e[1:5].round(1),"wznios kostki wz",(100*a[:,3:5,1].max(0)).round(0),"gra",(100*b[:,3:5,1].max(0)).round(0),"rozstaw x wz",(100*(a[:,4,0]-a[:,3,0]).min()).round(0),(100*(a[:,4,0]-a[:,3,0]).max()).round(0),"gra",(100*(b[:,4,0]-b[:,3,0]).min()).round(0),(100*(b[:,4,0]-b[:,3,0]).max()).round(0),"slide",G[f"kucki-{h}-{sp}"]["slide"])
  for j,m in enumerate((a,b)):
    for c in range(12):
      p=m[int(c*40/12)];cx=70+c*140;cy=(2*r+j)*150+140
      q=np.stack([p[:,0]*.64+p[:,2]*.77, -p[:,1]+ .25*(p[:,0]*.77*-1+p[:,2]*.64)*-1*-1],1)*85+[cx,cy-8]
      s=lambda u,v,cl,w=3:d.line([tuple(q[u]),tuple(q[v])],fill=cl,width=w)
      s(0,7,"gray");s(0,1,"red");s(1,3,"red");s(3,5,"red");s(0,2,"blue");s(2,4,"blue");s(4,6,"blue")
    d.text((3,(2*r+j)*150+3),f"{h} {'WZOR' if j==0 else 'GRA 1.75'}",fill="black")
  d.line([(0,(2*r+2)*150),(1680,(2*r+2)*150)],fill="black")
img.save(O+"st.png")
