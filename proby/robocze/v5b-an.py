import json,sys,collections
S='/tmp/claude-0/s/999399459739/scratchpad/'
who=sys.argv[1]
L=lambda r:{q['name']:q for q in json.load(open(S+f'v5b-{r}-{who}.json'))}
a,b=L('wt'),L('base')
g=collections.OrderedDict()
for n in a: g.setdefault(tuple(n.split('|')[:2]),[]).append(n)
for k,ns in g.items():
    r=f'{k[0]:18}{k[1]:>4} '
    for m in ('kneeL','kneeR','ankL','ankR','hips','deep'):
        x=[a[n][m] for n in ns]; y=[b[n][m] for n in ns]
        r+=f'{m} {max(x):5.1f}/{max(y):5.1f} '
    r+=f" j_knee>8: {sum(max(a[n]['j_kneeL'],a[n]['j_kneeR'])>8 for n in ns)}/{sum(max(b[n]['j_kneeL'],b[n]['j_kneeR'])>8 for n in ns)} z {len(ns)} maks {max(max(a[n]['j_kneeL'],a[n]['j_kneeR']) for n in ns):.1f}/{max(max(b[n]['j_kneeL'],b[n]['j_kneeR']) for n in ns):.1f}"
    print(r)
