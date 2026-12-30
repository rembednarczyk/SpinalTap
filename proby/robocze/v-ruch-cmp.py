import json,sys
d=json.load(open(sys.argv[1]))
ks=sorted({tuple(k.split('|')[:2]) for k in d})
for n,f in ks:
    a,b=d[f'{n}|{f}|dzis'],d[f'{n}|{f}|nowe']
    print(f"{n:30s} {f:>3s} "+" ".join(f"{m}:{a[m][0]:.1f}>{b[m][0]:.1f}@{b[m][1]}" for m in ('cm','deg','stopadeg','mied','glowa','klatkadeg'))+f" low {a['low']}>{b['low']}"+(' NaN' if b.get('NaN') else ''))
