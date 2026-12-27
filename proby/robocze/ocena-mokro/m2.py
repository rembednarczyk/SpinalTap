import numpy as np,colorsys,sys
from PIL import Image
Z='/tmp/claude-0/s/999399459739/scratchpad/pm/mokro/zdj/'; W='/tmp/claude-0/s/999399459739/scratchpad/wizja/shots/pelna-moc-'
def m(f,b,t):
    a=np.asarray(Image.open(f).convert('RGB').crop(b)).reshape(-1,3)/255.; L=a@[.2126,.7152,.0722]; h,l,s=colorsys.rgb_to_hls(*a.mean(0)); hv=colorsys.rgb_to_hsv(*a.mean(0))
    print(f'{t:34s} L sr {L.mean():.3f} med {np.median(L):.3f} p10 {np.percentile(L,10):.3f} p90 {np.percentile(L,90):.3f} h{hv[0]*360:.0f} nasV {hv[1]:.2f}')

for n,f,b in(('o0 roz 1m','o0',(490,325,680,345)),('o0 roz 2-3m','o0',(480,345,700,410)),('o0 ciemny srodek','o0',(560,520,900,700)),('o0 zielona plama','o0',(20,560,140,620)),('p20 zielona','p20',(20,440,200,510)),('p20 ciemny','p20',(600,560,1000,700)),('p32 roz pas','p32',(420,95,700,140)),('p32 dol','p32',(300,500,1100,710)),('kr deptak','kr',(300,350,900,700)),('rynek bruk','rynek',(300,450,1200,710)),('rynek mgla','rynek',(600,250,1200,300)),('kr mgla','kr',(600,250,780,300))): m('w/'+f+'-22.png',b,n)
m(Z+'po-low/klin-22.png',(1180,330,1280,360),'low klin')
for x in('po-low','po'): m(Z+x+'/klin-22.png',(1000,250,1040,300),x+' klin sciana daleka'); m(Z+x+'/zdobienia-22.png',(285,540,330,590),x+' zdob koniec')
