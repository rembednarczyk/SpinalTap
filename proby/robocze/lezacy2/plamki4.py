# jak plamki3, ale bez glowy (fiolet w promieniu 45 px) i bez dloni (dlon: plama styka sie z zielonym rekawem w promieniu 14 px, a czarne spodnie nie otaczaja jej z 4 stron)
import sys,numpy as np
from PIL import Image
from scipy.ndimage import label,binary_dilation,find_objects
n=13; res={}
for f in sys.argv[2:]:
    a=np.asarray(Image.open(f).convert('RGB')).astype(float); r,g,b=a[...,0],a[...,1],a[...,2]
    orange=(r>90)&(r>1.35*g)&(g>1.1*b)&(r-b>45)
    cloth=(a.max(2)<62)&(a.max(2)-a.min(2)<16)&(a.min(2)>12)   # material spodni, nie kontur i nie skrzynia
    purple=(b>1.3*g)&(r>1.2*g)&(b>120)
    W=a.shape[1]/n
    lab,k=label(orange,np.ones((3,3))); per=np.zeros((2,n),int); where=[]
    for i,s in enumerate(find_objects(lab)):
        m=lab==i+1 if False else None
        c=int(s[1].start//W); fx=(s[1].start%W)/W
        if s[0].start<60 or fx<.42: continue
        y,x=(s[0].start+s[0].stop)//2,(s[1].start+s[1].stop)//2
        if purple[max(0,y-45):y+45,max(0,x-45):x+45].sum()>40: continue
        px=int((lab[s]==i+1).sum())
        box=cloth[max(0,y-22):y+22,max(0,x-22):x+22].mean()
        if box<.4: continue
        per[int(y>=550),c]+=px; where.append((c,int(x-c*W),y,px))
    print(f.split('/')[-2],per.sum(),per.tolist()); where.sort(key=lambda t:-t[3]); print('  ',where[:12]); res[f]=where
