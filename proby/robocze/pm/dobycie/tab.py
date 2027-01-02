import json,sys,numpy as np
d=sys.argv[1]; a0,a1=int(sys.argv[2]),int(sys.argv[3])
for n in sys.argv[4:]:
    q=json.load(open(f'{d}/{n}.json'));r=q['out'];print(n,q['reach'])
    for a,b in zip(r,r[1:]):
        if not a0<=b['i']<=a1: continue
        f=lambda v:' '.join('%4d'%round(100*x) for x in v)
        print('%2d %.2f'%(b['i'],b['d']),'sh',f(b['sh']),'| el',f(b['el']),'| ha',f(b['ha']),'| de %2.0f dh %2.0f'%(100*np.linalg.norm(np.subtract(b['el'],a['el'])),100*np.linalg.norm(np.subtract(b['ha'],a['ha']))),'| fist',f(b.get('fist',[0]*3)),'| cz',b.get('wb',''))
