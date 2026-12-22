from pokaz import *
new=wczytaj(H+'ok.vrm');old=wczytaj(H+'../A_po.vrm')
for n,ps in(('przed',old),('po',new)):
    hd=[p for p in ps if 'Face' in p.name and 'SKIN' in p.name][0];hr=np.concatenate([p.P for p in ps if 'HAIR' in p.name]);al=np.concatenate([p.P for p in ps])
    top=hr[:,1].max();bot=al[:,1].min();f=hd.P;fr=f[(f[:,2]<np.percentile(f[:,2],30))&(np.abs(f[:,0])<.01)];chin=fr[:,1].min()
    t=np.concatenate([p.P for p in ps if 'Tops' in p.name]);b=t[(t[:,1]>1.15)&(t[:,1]<1.30)]
    print(n,'wzrost',round(top-bot,3),'glowa',round(top-chin,3),'glow',round((top-bot)/(top-chin),2),'wlosy szer',round(np.ptp(hr[:,0]),3))
    for y in(1.22,1.18,1.10,1.0,.95):
        q=al[np.abs(al[:,1]-y)<.012];tq=t[(np.abs(t[:,1]-y)<.012)&(np.abs(t[:,0])<.13)];print('  y',y,'przod z',round(tq[:,2].min(),3),'tyl z',round(tq[:,2].max(),3))
