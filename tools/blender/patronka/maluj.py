"""Maluje mural z rzutów: płaskie barwy, dwutonowy cień (skóra gładka), kropki rastra tylko na fartuchu i tle, granatowe tło, brzeg jak stara farba, pęknięcie tynku pod malunkiem."""
import json, numpy as np
from PIL import Image
from scipy.ndimage import gaussian_filter as gf, binary_dilation as bd, binary_erosion as be, binary_closing as bc, binary_opening as bo, median_filter as mf, distance_transform_edt as dt
WOR=(4.26,6.12); SK=6.; X0,Y0=324.02-.25*SK,.99+.735*SK   # metry obrazu i jego lewy dolny róg w świecie
OKNA=((321.0,323.17),(324.60,326.30))                    # okna z ramami: przerwy między filarami
b=np.asarray(Image.open('g/mural-barwa.png').convert('RGBA')).astype(float); l=np.asarray(Image.open('g/mural-swiatlo.png').convert('L')).astype(float)/255
D,N,I=(np.load(f'g/m-{k}.npy') for k in('Depth','Normal','IndexOB')); D=D[...,0]; I=I[...,0]; N=N[...,:3]
z=np.load('g/mural.npz'); pk=json.loads(str(z['punkty'])); gr=[]; i=0
while f'{i}_p' in z:
    q=json.loads(str(z[f'{i}_m'])); i+=1
    if q['gr'] not in('igla','szwy','nic') or q['lit']: gr.append(q)
H,W=l.shape; fig=b[...,3]>128; l=gf(mf(l,7),1.5); gn=np.array(['']+[q['gr'] for q in gr]); nn_=np.array(['']+[q['n'] for q in gr]); G=gn[I.round().astype(int).clip(0,len(gr))]; NZ=nn_[I.round().astype(int).clip(0,len(gr))]
g=lambda a:np.hypot(np.gradient(a,axis=0),np.gradient(a,axis=1))
d=np.where(fig,D,9.); kr=(g(d)>.006); obw=bd(fig,iterations=6)&~fig
nn=sum(np.abs(np.roll(N,1,k)-N).sum(-1) for k in(0,1)); zal=(nn>.55)&fig&(G!='glowa')
gl=bd(kr&fig,iterations=2)|zal|bd((np.abs(np.roll(I,1,0)-I)+np.abs(np.roll(I,1,1)-I)>0)&fig&(nn>.25)&(G!='glowa'),iterations=1)
yy,xx=np.mgrid[0:H,0:W]; u=(xx+yy)/17.; v=(xx-yy)/17.; ras=(np.cos(u*np.pi)*np.cos(v*np.pi))*.5+.5
xm=xx/W*WOR[0]; ym=(1-yy/H)*WOR[1]; swx=X0+xm; swy=Y0+ym
c=b[...,:3]/255; skora=(G=='glowa')|((NZ=='skora')); fart=(G=='tors')|(G=='kolnierz')
# skóra: jeden gładki próg, drugi głębszy ton bez kropek; reszta: cień i półcień (kropki tylko na fartuchu)
ls=gf(np.where(skora,l,.6),5); cien=np.where(skora,ls<.52,l<.50); pol=(l<.62)&~cien&fart
cc=c.copy(); cc[cien]=c[cien]*[.50,.44,.66]+[.02,.01,.06]; q=cien&skora; cc[q]=c[q]*[.66,.52,.60]+[.02,.0,.05]; q=pol&(ras>.55); cc[q]=c[q]*[.62,.55,.74]+[.015,.01,.04]
# tło: granat i ciemny fiolet w skośnych pasach, cienka mosiężna kreska, raster przy krawędzi pasa
r_=np.random.default_rng(3); sz=lambda s,e=3:(lambda a:(a-a.mean())/a.std())(gf(np.random.default_rng(e).random((H,W)),s)); s9,s4,s30=sz(9),sz(4,5),sz(34,8)
smug=gf(np.random.default_rng(11).random((H,W)),(46,3)); smug=(smug-smug.mean())/smug.std()   # pędzel: pionowe języki
t=np.zeros((H,W,3)); t[:]=(.085,.10,.235); s2=(ym-.55*xm)%1.5; pas=s2<.62; t[pas]=(.17,.135,.34); t[pas&(s2<.20)&(ras>.62)]=(.085,.10,.235); t[np.abs(s2-.62)<.022]=(.80,.47,.20); t*=(1+.05*s30.clip(-2,2))[...,None]
o=np.where(fig[...,None],cc,t); o[gl|obw]=(.05,.045,.085)
# pole farby: języki pędzla u dołu i na bokach, u góry pod gzymsem równo
dol=np.where((swx<323.17),8.40,6.95)+.10*(swx-324)+.11*smug+.04*s9; m=(swy>dol)&(swy<11.42+.025*s9)&(xm>.10+.05*s9+.02*s4)&(xm<4.12+.05*s9+.02*s4)
brz=dt(np.pad(m,1))[1:-1,1:-1]*WOR[0]/W   # metry od brzegu farby
chron=bd(np.isin(G,('glowa','wszczep','proteza'))|((G=='wlosy')),iterations=10)
odp=(sz(15,21)+.35*s9+.12*s4>1.75+1.1*np.clip(brz/.6,0,1))&~chron; m&=~odp
o[m&~chron&(dt(m)*WOR[0]/W<.012)]*=.62   # cień brzegu łuszczącej się farby
# pęknięcie tynku: od miejsca pod dłonią w dół, przez brzeg farby na goły mur; odpryski do cegły przy załamaniach
PK=np.array([(323.40,7.00),(323.62,6.86),(323.86,6.66),(323.74,6.38),(323.95,6.10),(323.84,5.82),(323.97,5.60)])
def odl(P):
    e=np.full((H,W),9.); par=np.zeros((H,W)); L=0
    for a,k in zip(P[:-1],P[1:]):
        w=k-a; n=np.hypot(*w); s=((swx-a[0])*w[0]+(swy-a[1])*w[1])/n**2; s=s.clip(0,1); q=np.hypot(swx-a[0]-s*w[0],swy-a[1]-s*w[1]); par=np.where(q<e,L+s*n,par); e=np.minimum(e,q); L+=n
    return e,par,L
e,par,L=odl(PK); e+=.010*s4; sr=np.interp(par,[0,.25,L*.6,L],[.004,.030,.036,.004]); odl2=[odl(np.array(q))[0]+.006*s4 for q in([(323.62,6.86),(323.40,6.74),(323.31,6.58)],[(323.95,6.10),(324.16,6.02),(324.22,5.84)],[(323.86,6.66),(324.06,6.74),(324.16,6.90)])]
rysa=e<sr
for q in odl2: rysa|=q<.011
cegla=np.zeros((H,W),bool)
for (x,y,a,h) in((323.80,6.52,.15,.20),(323.88,5.95,.12,.16)): cegla|=((swx-x)/a)**2+((swy-y)/h)**2+.28*s9+.12*s4<1
brzeg=bd(cegla|(e<sr+.018),iterations=2)&~cegla&~rysa&(swy<7.35)
ry=(swy/.082).astype(int); fug=((swy/.082)%1<.16)|(((swx+.125*(ry%2))/.25)%1<.05)
o[brzeg]=np.where(m[brzeg][:,None],o[brzeg]*.55,(.52,.48,.56)); o[cegla]=(.46,.20,.17); o[cegla&(((ry*7+((swx+.125*(ry%2))/.25).astype(int)*3)%5)<2)]=(.36,.15,.15); o[cegla&fug]=(.20,.17,.21); o[rysa]=(.03,.025,.045)
m=m|cegla|rysa|brzeg
# pięć różowych ściegów na styku skóry i protezy przy barku, malowanych: bez światła
prot=np.isin(G,('proteza',)); sb=np.zeros((H,W),bool); sc_=sb.copy()
for y in np.linspace(8.88,9.24,5):
    r=int((Y0+WOR[1]-y)/WOR[1]*H); x=swx[r][prot[r]&(swx[r]>324.62)].min(); a,k=np.array([x-.095,y+.02]),np.array([x+.055,y-.02]); w=k-a; s=(((swx-a[0])*w[0]+(swy-a[1])*w[1])/(w@w)).clip(0,1); q=np.hypot(swx-a[0]-s*w[0],swy-a[1]-s*w[1]); sb|=q<.0105; sc_|=q<.0185
o[sc_]=(.05,.045,.085); o[sb]=(.93,.27,.45)
# farbę pod maską rozlać, żeby mipmapy nie brały czerni
ix=dt(~m,return_distances=False,return_indices=True); o=o[ix[0],ix[1]]
Image.fromarray(np.dstack([(o*255).clip(0,255),np.where(m,255,0)]).astype(np.uint8)).save('g/mural-tex-pelny.png')
np.savez_compressed('g/maski.npz',proteza=np.isin(G,('proteza',)),wlosy=G=='wlosy',glowa=np.isin(G,('glowa','wlosy','wszczep')),fig=fig,szwy=sc_); json.dump(dict(pk=PK.tolist(),x0=X0,y0=Y0,w=WOR[0],h=WOR[1],punkty=pk),open('g/maluj.json','w'))
a=Image.new('RGB',(1390,1100),(74,70,110)); f=Image.open('g/mural-tex-pelny.png'); p=f.resize((760,1092)); a.paste(p,(0,0),p); p=f.crop((330,170,700,690)).resize((390,548)); a.paste(p,(770,0),p); p=f.crop((0,800,720,1500)).resize((610,593)); a.paste(p,(770,555),p); a.save('g/pod.png')
