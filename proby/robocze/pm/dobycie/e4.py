import json,sys,glob,numpy as np
# e4: największy krok dłoni/łokcia/lewej/broni na klatkę od przerwania do +26
S=json.load(open('pr3.json'))
for f in sorted(glob.glob(sys.argv[1]+'/*.json')):
    n=f.split('/')[-1][:-5]; q=S.get(n); 
    if not q or (len(sys.argv)>2 and sys.argv[2] not in n): continue
    at=q.get('rollAt') or q.get('tAt') or q['cues'][1]['at']; r=json.load(open(f))['out']; b=n.split('-')[1]
    st={'pistolet':'hip','karabin':'back'}.get(b,'stowedMelee'); ho='long' if b=='karabin' else 'model'
    w=lambda o:next((o[k]['at'] for k in(ho,st) if k in o and o[k]['on']),None); res={k:[] for k in('ha','el','hl','b')}
    for a,c in zip(r,r[1:]):
        if not at-1<=c['i']<at+26: continue
        for k in('ha','el','hl'): res[k].append(100*np.linalg.norm(np.array(a[k])-np.array(c[k])))
        res['b'].append(100*np.linalg.norm(np.array(w(a))-np.array(w(c))) if w(a) and w(c) else 0)
    print('%-22s'%n,' '.join('%s %4.1f@%-2d'%(k,max(v),at-1+int(np.argmax(v))) for k,v in res.items()), '| d przy',r[at-1]['d'], ('| '+' '.join('%.0f'%x for x in res['ha'])) if len(sys.argv)>2 else '')
