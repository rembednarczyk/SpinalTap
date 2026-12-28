import sys; from PIL import Image; import numpy as np
V='/tmp/claude-0/s/999399459739/scratchpad/wizja/shots/pelna-moc-zdobienia.png'
def f(p,b):
    a=np.asarray(Image.open(p).convert('RGB').crop(b)).astype(float); l=a@[.2126,.7152,.0722]; lo,hi=np.percentile(l,[10,90]); m=a.reshape(-1,3).mean(0)
    return f'{lo:.0f}-{hi:.0f} {hi/max(lo,1):.2f} sr {l.mean():.0f} rgb {m.round().astype(int).tolist()}'
# pola: klinika między oknami, Plaster, ramen, (prog) Lombard, Koi
Z={'klin1':(640,300,680,370),'klin2':(765,240,830,320),'plast':(1180,200,1240,300),'plast2':(975,220,1010,300)}
Q={'lomb':(250,300,290,390),'koi':(520,310,545,400),'koi2':(660,360,690,430)}
for d in sys.argv[1:]:
    for n,B in (('zdobienia',Z),('prog',Q)):
        import glob
        g=glob.glob(f'{d}/{n}*.png')
        for p in g:
            print(p.split('p3a3a/')[-1])
            for k,b in B.items(): print('  ',k,f(p,b))
for k,b in {'wz-klin':(800,440,840,470),'wz-klin2':(820,330,850,400),'wz-plast':(985,300,1015,370),'wz-pl2':(1160,350,1190,420)}.items(): print(k,f(V,b))
