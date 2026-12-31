from PIL import Image,ImageStat
import numpy as np
O='fragment/ocena-a/'
G='fragment/zdj1/po/';W='wizja/shots/pelna-moc-'
def side(name,fs):
    ims=[Image.open(f).convert('RGB') for f in fs]
    h=720*800//1280 if len(ims)==2 else 450
    w=800
    rows=(len(ims)+1)//2
    c=Image.new('RGB',(1600,450*rows))
    for i,im in enumerate(ims): c.paste(im.resize((800,450),Image.LANCZOS),((i%2)*800,(i//2)*450))
    c.save(O+name)
for k in ['zdobienia','prog','dachy','mega']: side('c-'+k+'.png',[W+k+'.png',G+k+'.png'])
side('szkic.png',['wizja/shots/mrok/klinika-szkic-mrok1.png',G+'zdobienia.png','wizja/shots/mrok/deptak-szkic-mrok1.png',G+'prog.png'])
def m(f):
    a=np.asarray(Image.open(f).convert('RGB')).astype(float)/255
    L=a@[.2126,.7152,.0722]; mx=a.max(2);mn=a.min(2);s=np.where(mx>0,(mx-mn)/np.maximum(mx,1e-6),0)
    print(f.split('/')[-1].ljust(32),'sr %.3f cien<.12 %.0f%% <.2 %.0f%% jasne>.6 %.1f%% nas %.2f neon %.1f%% rgb %s'%(L.mean(),(L<.12).mean()*100,(L<.2).mean()*100,(L>.6).mean()*100,s.mean(),((s>.55)&(mx>.6)).mean()*100,(a.mean((0,1))*255).astype(int)))
import glob
for f in sorted(glob.glob(W+'*.png'))+['wizja/shots/mrok/klinika-szkic-mrok1.png','wizja/shots/mrok/deptak-szkic-mrok1.png']+sorted(glob.glob(G+'*.png')): m(f)
