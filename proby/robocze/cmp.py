import json,math
from collections import Counter,defaultdict
M='/tmp/claude-0/-home-user/ddc6f520-6741-5c4a-a4fb-ad093091508f/scratchpad/'
b=json.load(open(M+'base.json'));h=json.load(open(M+'head.json'))
for x,y in zip(b['out'],h['out']): print('ROWNE' if x==y else 'ROZNE',x,'|',y if x!=y else '')
sup=h['sup']
def near(x,z):
    best=None
    for s in sup:
        for a,c in s['walls']:
            ax,az,cx,cz=a['x'],a['z'],c['x'],c['z'];l=(cx-ax)**2+(cz-az)**2
            t=max(0,min(1,((x-ax)*(cx-ax)+(z-az)*(cz-az))/l)) if l else 0
            d=math.hypot(x-ax-t*(cx-ax),z-az-t*(cz-az))
            if best is None or d<best[0]: best=(d,s['id'],s['type'])
    return best
for n in ('near','phone','far'):
    p,q=b['dump'][n],h['dump'][n]
    print(n,'wierzch',p['n'],q['n'],'pozycje te same',p['p']==q['p'],'indeksy',p['i']==q['i'],'alfa',p['c'][3::4]==q['c'][3::4],'uv2.y',p['m'][1::2]==q['m'][1::2])
    ch=[i for i in range(q['n']) if p['c'][4*i:4*i+4]!=q['c'][4*i:4*i+4] or p['u'][2*i:2*i+2]!=q['u'][2*i:2*i+2] or p['m'][2*i:2*i+2]!=q['m'][2*i:2*i+2] or p['nn'][3*i:3*i+3]!=q['nn'][3*i:3*i+3]]
    print('  zmienione',len(ch),'bez alfy 0.83:',sum(abs(q['c'][4*i+3]-.83)>.05 for i in ch), Counter(round(q['c'][4*i+3],3) for i in ch).most_common(8))
    # whole-city: every vertex with super alpha and not a pane
    mk=[i for i in range(q['n']) if abs(q['c'][4*i+3]-.83)<.05]
    pan=max(x for x in q['m'][1::2]); 
    d=[near(q['p'][3*i],q['p'][3*i+2]) for i in mk]
    print('  alfa nadbudowy',len(mk),'max odleglosc od scian',max(x[0] for x in d),Counter(x[2] for x in d))
    band=[i for i in range(q['n']) if .25<q['m'][2*i]<.75]
    print('  uv2.x w pasie plyt',len(band),'z tego bez alfy nadbudowy',sum(abs(q['c'][4*i+3]-.83)>.05 for i in band))
    up=[i for i in mk if abs(q['nn'][3*i+1])<.5 and q['m'][2*i+1]<4096]
    win=[i for i in up if q['m'][2*i]>=1]; print('  pionowe',len(up),'okienne',len(win),'z bay 0:',sum(math.floor((q['m'][2*i]%1)*1000+.5)==0 for i in win))
    print('  okienne pietra',Counter(math.floor(q['m'][2*i]+.0005) for i in win).most_common(6))
    alphas=Counter(round(a,4) for a in q['c'][3::4] if .87<a<.89); print('  alfy przy granicy 0.88',alphas.most_common(4))
