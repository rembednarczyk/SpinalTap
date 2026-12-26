import numpy as np
from PIL import Image,ImageDraw
from p import O,F,V,S,A,W,c,rg,G
import sys
def mask(pts):
    im=Image.new('L',(1280,720)); ImageDraw.Draw(im).polygon(pts,fill=1); return np.asarray(im)>0
def zm(p,pts):
    a=A(p); l=a@W; l=G(l,.8); m=mask(pts); q=l[m]; return f"jasn {q.mean():.3f} zmiennosc {q.std()/q.mean():.3f}"
print('#### opaska (prawy i lewy bok okna II p. kliniki, gorne okno) i mur obok')
for n,pts in [('opaska prawa dolne okno',[(913,345),(918,345),(922,424),(917,424)]),('mur obok',[(928,345),(938,345),(940,424),(930,424)]),('opaska lewa',[(833,360),(837,360),(837,436),(833,436)]),('opaska gora gornego',[(840,206),(906,192),(906,197),(840,211)])]:
    for v in('przed','po'): print(n,v,zm(F(v,'zdobienia'),pts))
print('wizja opaska',zm(V('zdobienia'),[(933,300),(940,300),(942,385),(935,385)]),' mur',zm(V('zdobienia'),[(815,320),(830,320),(830,335),(815,335)]))
print('#### tlo tablicy Setka')
def tab(p,pts):
    a=A(p)*255; m=mask(pts); l=a@W; q=a[m]; lq=l[m]; bg=lq<np.percentile(lq,60)+4; q=np.stack([G(a[...,i],1.5) for i in range(3)],2)[m][bg]; r=(q[:,0]+4)/(q[:,1]+4); return f"R/G sr {r.mean():.2f} rozrzut {r.std():.3f} jasn zm {lq[bg].std()/lq[bg].mean():.2f} RGB {q.mean(0).round()}"
T=[(855,352),(1178,277),(1184,322),(858,382)]
for v in('przed','po'):
    print(v,'dzien',tab(O(v,'pierzeja-dzien'),T),'| noc',tab(O(v,'pierzeja'),T))
B=[(1000,60)]
print('#### postacie')
def roz(k,b,src=O,n=''):
    x,y,X,Y=b; a=A(src('przed',k))*255; d=A(src('po',k))*255; u,w=a[y:Y,x:X],d[y:Y,x:X]; e=np.abs(u-w).max(2); us=np.stack([G(u[...,i],2) for i in range(3)],2); ws=np.stack([G(w[...,i],2) for i in range(3)],2)
    print(n,'przed',u.mean((0,1)).round(1),'po',w.mean((0,1)).round(1),'roznica sr %.1f'%e.mean(),'>15: %.1f%%'%(100*(e>15).mean()),'po wygladzeniu ziarna maks %.1f'%np.abs(us-ws)[3:-3,3:-3].max())
roz('twarz',(612,180,650,235),n='Seki twarz'); roz('twarz',(600,300,675,400),n='Seki kamizelka'); roz('twarz',(605,140,665,175),n='Seki wlosy'); roz('twarz',(555,280,580,325),n='Seki rekaw'); roz('twarz',(695,360,715,400),n='Seki reka')
roz('postac',(1148,460,1175,540),n='staruszka plaszcz'); roz('mega',(66,612,92,650),F,'mezczyzna na lawce noc'); roz('mega-dzien',(66,612,92,650),F,'mezczyzna na lawce dzien'); roz('rynek',(672,420,682,455),n='kobieta/osoba Rynek')
