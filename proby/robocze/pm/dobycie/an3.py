import json,glob,numpy as np,sys
# an3.py <kat> [wzor]: chwyt, kroki, głębokości (cm), dla klatek w ruchu
SL={'pistolet':'hip','karabin':'back','strzelba':'back','pm':'back','ostrze':'stowedMelee','palka':'stowedMelee'}
FI={'karabin':(-.15+.115,-.045+.015),'strzelba':(-.19+.205,-.005+.03),'pm':(-.15+.115,-.04+.02)}
n3=lambda a,b:100*np.linalg.norm(np.array(a)-np.array(b))
lw=[n3(a['hl'],c['hl']) for a,c in zip(r[1:],r)] if 'hl' in r[0] else [0]
    print('%-20s %9s | %-12s %-12s %-12s %-5s| w ciele: %s'%('','chwyt','lokiec max','dlon max','bron max','postoj','przed ramie dlon udo glowa bron bronGlowa WLASNYBARK (cm @ klatka)'))
for f in sorted(glob.glob(sys.argv[1]+'/*.json')):
    n=f.split('/')[-1][:-5]
    if len(sys.argv)>2 and sys.argv[2] not in n: continue
    r=json.load(open(f))['out']; b=n.split('-')[1]
    st=SL.get(b,'hip'); hold='long' if b in FI else 'model'
    def P(o,p):
        m=o[p]; a=np.array(m['at']); return a+(np.array(m['mz'])*FI[b][0]+np.array(m['top'])*FI[b][1] if b in FI else 0)
    cen=[np.array(o['palm']) if b in FI and 'palm' in o else np.array(o['fist']) for o in r]
    try:
        k=next(i for i,o in enumerate(r) if o['d']>=.5); k2=next((i for i,o in enumerate(r) if i>k+5 and o['d']<.5),None)
        g='%3.1f/%3.1f'%(100*np.linalg.norm(cen[k]-P(r[k],st)),100*np.linalg.norm(cen[k2-1]-P(r[k2-1],st)) if k2 else 0)
        sh=[hold if o['d']>=.5 else st for o in r]; gs=[n3(a[s]['at'],c[t]['at']) for a,s,c,t in zip(r[1:],sh[1:],r,sh)]
    except Exception as e: g='?'; gs=[0]
    mv=[n3(a['ha'],c['ha']) for a,c in zip(r[1:],r)]; el=[n3(a['el'],c['el']) for a,c in zip(r[1:],r)]
    top=lambda v:'%4.1f@%d'%(max(v),r[int(np.argmax(v))+1]['i'])
    i0=next((i for i,x in enumerate(mv) if x>3),0); pos=[i for i in range(i0,min(i0+22,len(mv))) if mv[i]<1]; stop=sum(1 for i in pos if 0.3<r[i+1]['d']<0.8)
    w=[o for o in r if 'w' in o]; D=lambda q:(lambda v:'%5.1f@%-2d'%(100*max(v)[0],max(v)[1]) if v else '   -    ')([(o['w'][q],o['i']) for o in w if q in o['w']])
    print('%-20s %9s | %-12s %-12s %-12s %-5d|'%(n,g,top(el),top(mv),top(gs),stop),' '.join(D(q) for q in ('przed','ramie','dlon','udo','glowa','bron','bronGlowa','bark')))
    if len(sys.argv)>3: print('   lewa',' '.join('%d'%round(x) for x in lw[:58])); print('   dlon',' '.join('%d'%round(x) for x in mv[:58])); print('   bron',' '.join('%d'%round(x) for x in gs[:58]))
