import sys; sys.path.insert(0,'/tmp/claude-0/s/999399459739/scratchpad/f4'); from szyb import *
B=Baza()
for w in '12345':
    ms,flip,hips,go,wz,leg,pn=B.frames(w)['kucanie']; out=[]
    for k in (10,20,40,60): d=cKDTree(pn[k]).query(wz[k].reshape(16,13,3))[0]*100; out.append('%.1f/%.1f'%(d[6:11,11:13].max(),d[5:,[0,12]].max()))
    print(w,'wzor dach/brzeg kl 10,20,40,60',out)
    for n in sys.argv[1:]: print('   ',n,pokaz({'kucanie':B.licz(n,w,['kucanie'])['kucanie']})) if os.path.exists(f'wyn/{n}/{w}.json') else 0
