import json,os
O='/tmp/claude-0/s/999399459739/scratchpad/dostawy-postoje/'
def rd(n):
    f=O+n+'.jsonl'
    return [json.loads(l) for l in open(f)] if os.path.exists(f) else []
def why(s):
    k=[w['k'] for w in s['who']]
    return 'Seki' if 'Seki' in k else (k[0] if k else 'bryła/nikt')
for t in('przed','po'):
    out={}
    for name,parts in(('jazda 8:00 ziarna 1-12',['a','b']),('jazda 10:00 ziarna 1-3',['g10']),('Seki stoi 100 s, ziarna 1-4',['s1','s2'])):
        rows=[r for p in parts for r in rd(f'{t}-{p}')]
        c={}
        for r in rows:
            for s in r.get('stops',[]): c[why(s)]=c.get(why(s),0)+1
        st=[x['s'] for r in rows for x in r.get('still',[])]
        out[name]={'przejazdy':len(rows),'dojechało':sum(r['end']=='dojechało' and not r.get('jumps') for r in rows),'bez_auta':sum(r['end']=='brak auta' for r in rows),'objechało':sum(r['end']=='objechało' for r in rows),'postoje_auta_ponad_20s':c,'ludzie_ponad_20s':len(st),'najdłuższy_człowiek_s':max(st,default=0),'dotknięcia':sum(len(r.get('hits',[])) for r in rows),'szczegóły':[r for r in rows if r.get('stops') or r.get('still') or r.get('hits')]}
    json.dump(out,open(O+t+'.json','w'),ensure_ascii=False,indent=1)
    for k,v in out.items(): print(t,k,{a:b for a,b in v.items() if a!='szczegóły'})
