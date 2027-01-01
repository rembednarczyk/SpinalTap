import json,glob,numpy as np,sys
SL={'pistolet':'hip','karabin':'back','strzelba':'back','pm':'back','ostrze':'stowedMelee','palka':'stowedMelee'}
FI={'karabin':(-.15+.115,-.045+.015),'strzelba':(-.19+.205,-.005+.03),'pm':(-.15+.115,-.04+.02)}
ang=lambda a,b: np.degrees(np.arccos(np.clip(np.dot(a,b)/np.linalg.norm(a)/np.linalg.norm(b),-1,1)))
for f in sorted(glob.glob(sys.argv[1]+'/*.json')):
    d=json.load(open(f)); n=f.split('/')[-1][:-5]; b=n.split('-')[1]; st=SL[b]; rows=d['out']
    hold='long' if b in FI else 'model'
    def P(o,p):
        m=o[p]; a=np.array(m['at'])
        return a+(np.array(m['mz'])*FI[b][0]+np.array(m['top'])*FI[b][1] if b in FI else 0)
    k=next(i for i,o in enumerate(rows) if o['d']>=.5); k2=next(i for i,o in enumerate(rows) if i>k+5 and o['d']<.5)
    shown=[(hold if o['d']>=.5 else st) for o in rows]
    cen=[np.array(o['palm']) if 'palm' in o else np.array(o['fist']) for o in rows]
    if b not in FI: cen=[np.array(o['fist']) for o in rows]
    gr=[np.linalg.norm(c-P(o,st)) for c,o in zip(cen,rows)]
    stp=[np.linalg.norm(np.array(a[s]['at'])-np.array(c[t]['at'])) for a,s,c,t in zip(rows[1:],shown[1:],rows,shown)]
    rot=[ang(a[s]['mz'],c[t]['mz']) for a,s,c,t in zip(rows[1:],shown[1:],rows,shown)]
    wr=[np.linalg.norm(np.array(a['ha'])-np.array(c['ha'])) for a,c in zip(rows[1:],rows)]
    el=[180-ang(np.array(o['el'])-o['sh'],np.array(o['ha'])-o['el']) for o in rows]
    w=slice(2,62)
    print('%-22s dlon-chwyt dob %4.1f schow %4.1f cm | skok broni %4.1f cm (kl %d d %.2f) obrot %3.0f | zamiana %4.1f cm %3.0f st | nadg %4.1f cm/kl (d %.2f) | lokiec min %3.0f'%(n,100*gr[k],100*gr[k2-1],100*max(stp[w]),int(np.argmax(stp[w]))+3,rows[int(np.argmax(stp[w]))+3]['d'],max(rot[w]),100*stp[k-1],rot[k-1],100*max(wr[w]),rows[int(np.argmax(wr[w]))+3]['d'],min(el)))

    if any('fore' in o for o in rows):
        o1=[o for o in rows[2:30] if 'fore' in o]
        def bad(key): return ' '.join('%.2f:%d'%(o['d'],round(100*max(o[key]))) for o in o1 if key in o and max(o[key])>(-.02 if key!='gun' else -.005))
        print('    d:cm w ciele, os przedr (grubosc ok 3.5) |',bad('fore'),'| ramie |',bad('up'),'| dlon |',bad('dlon'),'| bron |',bad('gun'))
