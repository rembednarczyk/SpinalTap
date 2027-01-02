import json,sys,glob,numpy as np
# e3-prz.py <kat> [wzor]: kroki dłoni/łokcia/broni/lewej na klatkę od przerwania (cm), w ukl. ciala
for f in sorted(glob.glob(sys.argv[1]+'/*.json')):
    n=f.split('/')[-1][:-5]
    if len(sys.argv)>2 and sys.argv[2] not in n: continue
    r=json.load(open(f))['out']; b=n.split('-')[1]
    st={'pistolet':'hip','karabin':'back'}.get(b,'stowedMelee'); ho='long' if b=='karabin' else 'model'
    def w(o):
        for k in (ho,st,'hand'):
            if k in o and o[k]['on']: return k,o[k]['at']
        return '-',None
    print(n); L=[]
    for a,c in zip(r,r[1:]):
        d=lambda k:100*np.linalg.norm(np.array(a[k])-np.array(c[k])) if k in a and k in c else -1
        (ka,pa),(kc,pc)=w(a),w(c); g=100*np.linalg.norm(np.array(pa)-np.array(pc)) if pa and pc else -1
        L.append((c['i'],c['d'],d('ha'),d('el'),g,kc))
    for q,nm in((2,'dlon'),(3,'lok '),(4,'bron')): print('  ',nm,' '.join(f'{x[q]:3.0f}' for x in L[10:46]))
    print('   gdzie',' '.join(f'{x[5][:3]:>3}' for x in L[10:46]))
