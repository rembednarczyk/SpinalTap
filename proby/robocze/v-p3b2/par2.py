from PIL import Image
import numpy as np, json
from scipy.optimize import brentq
K=json.load(open('kadry.json'))
def cam(k):
    o,c=[np.array([k[a][b] for b in 'xyz'],float) for a in ('oko','cel')]
    w=c-o; w/=np.linalg.norm(w); r=np.cross([0,1,0],w); r/=np.linalg.norm(r); u=np.cross(w,r); return o,r,u,w,360/np.tan(np.radians(k['fov']/2))
def proj(C,p): o,r,u,w,f=C; d=p-o; return 640+f*(d@r)/(d@w), 360-f*(d@u)/(d@w)
def reg(A,B,b,lo,hi):
    x0,y0,x1,y1=b; P=A[y0:y1,x0:x1]; P=P-P.mean((0,1)); best=(1e9,)
    for dy in range(-6,7):
      for d in np.arange(lo,hi,.25):
        i=int(np.floor(d)); f=d-i
        if y0+dy<0 or x0+i<0 or x1+i+1>1280 or y1+dy>720: continue
        Q=B[y0+dy:y1+dy,x0+i:x1+i]*(1-f)+B[y0+dy:y1+dy,x0+i+1:x1+i+1]*f
        e=np.abs(Q-Q.mean((0,1))-P).mean()
        if e<best[0]: best=(e,d,dy)
    return best
def run(n,pts,lo,hi):
    A,B=[np.asarray(Image.open(f'po/{n}{i}-22.png').convert('RGB')).astype(float) for i in (0,1)]
    C0,C1=cam(K[n+'0']),cam(K[n+'1'])
    for name,b in pts.items():
        e,d,dy=reg(A,B,b,lo,hi); X,Y=(b[0]+b[2])/2,(b[1]+b[3])/2; o,r,u,w,f=C0
        ray=w+r*(X-640)/f-u*(Y-360)/f; ray/=-ray[2]
        g=lambda z: proj(C1,o+ray*z)[0]-X-d
        try: z=brentq(g,3,60)
        except Exception: z=float('nan')
        print(f'{n} {name}: przes. {d:.2f}px (dy {dy}, błąd {e:.1f}) -> głębokość {z:.2f} m')
run('luk',{'szpros':(515,300,545,480),'szpros2':(715,300,745,480),'lampa (1,9)':(595,515,685,565),'lampa3':(805,520,868,565),'narożnik sali':(780,170,815,500),'tył: kinkiet':(525,635,570,685),'tył: plafon':(560,90,625,115)},-80,80)
run('okno',{'szpros':(630,250,645,560),'rama P':(755,240,790,590),'klosz lewa':(565,250,615,345),'ściana tył/bok':(560,430,612,460),'klosz prawa':(660,250,700,345)},-80,80)
