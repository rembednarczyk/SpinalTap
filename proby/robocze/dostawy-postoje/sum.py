import json,sys
for fn in sys.argv[1:]:
    rows=[json.loads(l) for l in open(fn)]
    print('##',fn.split('/')[-1],len(rows),'przejazdów; na dobre',sum(r.get('jumps',0) for r in rows),'postoje>20s',sum(len(r.get('stops',[])) for r in rows),'ludzie>20s',sum(len(r.get('still',[])) for r in rows),'dotknięcia',sum(len(r.get('hits',[])) for r in rows))
    for r in rows:
        if r.get('stops') or r.get('still') or r.get('hits') or r['end'] not in('dojechało','objechało'):
            print(r['r'].split('#')[0],r['r'][-4:],'z',r['seed'],r['end'],r.get('s'),'stand',r['stand'] and round(r['stand']))
            for s in r.get('stops',[]): print('   AUTO',s['s'],s['t'],'|'.join(f"{w['k']} {w['key']} f{w['fwd']} l{w['lat']}{' ustępuje' if w['waits'] else ''}" for w in s['who'][:3]))
            for s in r.get('still',[])[:6]: print('   CZŁ',s['id'],s['s'],'f',s['fwd'],'l',s['lat'],'s0',s['s0'],'ustępuje',s['waits'],'rejoin',s['rejoin'])
            for h in r.get('hits',[]): print('   DOTYK',h)
