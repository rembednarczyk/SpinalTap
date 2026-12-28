import numpy as np
from PIL import Image,ImageFilter
from scipy.ndimage import gaussian_filter as gf, binary_dilation as bd, median_filter as mf, zoom
b=np.asarray(Image.open('g/mural-barwa.png').convert('RGBA')).astype(float); l=np.asarray(Image.open('g/mural-swiatlo.png').convert('L')).astype(float)/255
D,N,I=(np.load(f'g/m-{k}.npy') for k in('Depth','Normal','IndexOB')); D=D[...,0]; I=I[...,0]; N=N[...,:3]
H,W=l.shape; fig=b[...,3]>128; l=mf(l,7); l=gf(l,1.5)
d=np.where(fig,D,9.)
g=lambda a:np.hypot(np.gradient(a,axis=0),np.gradient(a,axis=1))
kr=(g(d)>.006); obw=bd(fig,iterations=6)&~fig
nn=sum(np.abs(np.roll(N,1,k)-N).sum(-1) for k in(0,1)); zal=(nn>.55)&fig
gl=bd(kr&fig,iterations=2)|zal|bd((np.abs(np.roll(I,1,0)-I)+np.abs(np.roll(I,1,1)-I)>0)&fig&(nn>.25),iterations=1)
# farba: trzy tony, półcień w kropkach rastra
yy,xx=np.mgrid[0:H,0:W]; u=(xx+yy)/15.; v=(xx-yy)/15.; ras=(np.cos(u*np.pi)*np.cos(v*np.pi))*.5+.5
c=b[...,:3]/255
cien=l<.50; pol=(l<.62)&~cien
cc=c.copy(); cc[cien]=c[cien]*[.50,.44,.66]+[.02,.01,.06]; q=pol&(ras>.55); cc[q]=c[q]*[.62,.55,.74]+[.015,.01,.04]
# tło: pole farby ze skośnymi krawędziami i pasem, bez aureoli
xm=(xx/W)*4.26; ym=(1-yy/H)*5.22
szum=gf(np.random.default_rng(3).random((H,W)),9); szum=(szum-szum.mean())/szum.std()
pole=(ym+ .16*xm>.62+.03*szum)&(ym-.10*xm<4.86+.03*szum)&(xm>.10+.025*szum)&(xm<4.16+.025*szum)
t=np.zeros((H,W,3)); t[:]=(.33,.13,.22); s2=(ym-.55*xm)%1.5; t[(s2<.62)]=(.42,.17,.27); t[(np.abs(s2-.62)<.03)]=(.88,.44,.17)
zac=(szum>1.9); 
o=np.where(fig[...,None],cc,t); o[gl|obw]=(.055,.05,.09)
m=(pole|fig|obw)&(ym+.16*xm>.62+.03*szum); m&=~(zac&~fig&~obw)
# farba obłazi po brzegu
Image.fromarray(np.dstack([(o*255).clip(0,255),np.where(m,255,0)]).astype(np.uint8)).save('g/mural-tex-pelny.png')
Image.fromarray(np.dstack([(o*255).clip(0,255),np.where(m,255,0)]).astype(np.uint8)).resize((1024,1024),Image.LANCZOS).save('g/mural-tex.png')
