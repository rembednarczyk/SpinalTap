import numpy as np,colorsys,sys
from PIL import Image
Z='/tmp/claude-0/s/999399459739/scratchpad/pm/mokro/zdj/'; W='/tmp/claude-0/s/999399459739/scratchpad/wizja/shots/pelna-moc-'
def m(f,b,t):
    a=np.asarray(Image.open(f).convert('RGB').crop(b)).reshape(-1,3)/255.; L=a@[.2126,.7152,.0722]; h,l,s=colorsys.rgb_to_hls(*a.mean(0)); hv=colorsys.rgb_to_hsv(*a.mean(0))
    print(f'{t:34s} L sr {L.mean():.3f} med {np.median(L):.3f} p10 {np.percentile(L,10):.3f} p90 {np.percentile(L,90):.3f} h{hv[0]*360:.0f} nasV {hv[1]:.2f}')
for k,b in(('prog',(0,600,1280,720)),('mega',(150,610,1000,720)),('zdobienia',(250,640,1100,720))):
    m(W+k+'.png',b,'wzor '+k)
    for v in('przed','po','po-medium','przed-low','po-low'): m(Z+v+f'/{k}-22.png',b,v+' '+k)
print('mgla')
for k,b in(('mega',(585,540,760,590)),('mega',(560,430,800,590)),('zdobienia',(0,540,75,620))):
    m(W+k+'.png',b,'wzor '+k)
    for v in('przed','po','po-medium','przed-low','po-low'): m(Z+v+f'/{k}-22.png',b,v+' '+k)
print('klin/koi')
for n,b in(('klin low mgla nad sciana',(200,250,280,330)),('ramen przed drzwiami',(330,470,500,560)),('klin srodek',(560,620,760,710)),('klin prawo bruk',(950,480,1010,640)),('klin mgla prawo gora',(1180,330,1280,360))):
    for v in('przed','po','przed-low','po-low'): m(Z+v+'/klin-22.png',b,v+' '+n)
for n,b in(('koi drzwi 1m',(590,435,640,480)),('koi 3m',(560,560,760,640)),('koi lewy',(110,540,400,700)),('koi prawo',(850,480,950,600))):
    for v in('przed','po'): m(Z+v+'/koi-22.png',b,v+' '+n)
for n,b in(('zach srodek deptaka',(650,420,850,500)),('zach blisko',(640,560,880,700)),('zach koniec',(620,360,780,395))):
    for v in('przed','po'): m(Z+v+'/zach-22.png',b,v+' '+n)
