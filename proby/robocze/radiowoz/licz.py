# licz.py <etykieta>: jedna linia na zestaw (dojazdy, średni czas, pchnięcia, uderzenia) i lista uderzeń ponad 2 kJ
import json,sys,glob
D='/tmp/claude-0/s/999399459739/scratchpad/radiowoz/dom/'
def rows(l): 
    out={}
    for fn in glob.glob(D+l+'/*-[0-9].jsonl'):
        for x in open(fn):
            if x[0]=='{': d=json.loads(x); out[d['name']]=d
    return out
a=[rows(l) for l in sys.argv[1:]]
for s in ['slow','put','turn','kap','traf','herd','calls','hunt']:
    for l,r in zip(sys.argv[1:],a):
        v=[d for d in r.values() if d['set']==s]
        if not v: continue
        ok=[d for d in v if d['arr']>=0]; w=[d for d in v if not d.get('inBody')]
        big=[(d['name'],h[0],h[2]) for d in v for h in d['hits'] if h[0]>2000]
        print(f"{s:6}{l:7} n {len(v)} dojazd {len(ok)} czas {sum(d['arr'] for d in ok)/max(1,len(ok)):.1f} pchn>0.3 {sum(d.get('push',0)>.3 for d in w)}/{len(w)} w bryle {sum(d.get('push',0)>.3 for d in v if d.get('inBody'))}/{len(v)-len(w)} biegi z uderzeniem {sum(bool(d['hits']) for d in v)} >2kJ {len(big)} energia {sum(h[0] for d in v for h in d['hits'])} cofanie max {max(d.get('rev',0) for d in v):.1f}", '' if s=='hunt' else big[:6])
if len(a)==2:
    both=[n for n in a[0] if n in a[1]]
    print('utracone dojazdy:',[n for n in both if a[0][n]['arr']>=0>a[1][n]['arr']]); print('zyskane:',[n for n in both if a[1][n]['arr']>=0>a[0][n]['arr']])
    for s in ['calls','put','hunt','slow','turn','traf','kap']:
        t=[(a[0][n]['arr'],a[1][n]['arr']) for n in both if a[0][n]['set']==s and a[0][n]['arr']>=0<=a[1][n]['arr']]
        if t: print(s,'czas wspólnych',f"{sum(x for x,_ in t)/len(t):.2f} -> {sum(y for _,y in t)/len(t):.2f}")
