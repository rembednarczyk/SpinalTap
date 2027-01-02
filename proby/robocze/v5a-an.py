import json,sys,re,collections
S='/tmp/claude-0/s/999399459739/scratchpad/'
who=sys.argv[1]
a={(q['name'],q['fps']):q for q in json.load(open(S+f'v5a-wt-{who}.json'))}
try: b={(q['name'],q['fps']):q for q in json.load(open(S+f'v5a-base-{who}.json'))}
except: b={}
K=['hips','head','kneeL','kneeR','ankL','ankR','j_hips','j_kneeL','j_kneeR','j_ankL','j_ankR','deep','hang']
def g(n): return re.split(r' -?\d',n)[0]
for fps in (60,30,0):
    print('== fps',fps or 'nierówne')
    gs=collections.OrderedDict()
    for (n,f),q in a.items():
        if f==fps: gs.setdefault(g(n),[]).append(n)
    print(f"{'':18}"+''.join(f'{k:>12}' for k in K))
    for name,ns in gs.items():
        row=f'{name:18}'
        for k in K:
            m=max(a[n,fps].get(k,-9) for n in ns); mb=max((b[n,fps].get(k,-9) for n in ns),default=-9) if b else -9
            row+=f'{m:6.1f}/{mb:5.1f}'
        print(row)
