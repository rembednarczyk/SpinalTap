import json,sys
k=sys.argv[1]
for r in json.load(open(f'/tmp/claude-0/s/999399459739/scratchpad/oc-rece2/slad-{k}.json')):
    j=r['jump']; m=[max(range(len(j)),key=lambda i:j[i][s]) for s in(0,1)]
    print(f"{r['who']:9}{r['name']:26} L {j[m[0]][0]}@{m[0]} P {j[m[1]][1]}@{m[1]}  ponad 40 mm:",[(i,*x) for i,x in enumerate(j) if max(x)>40][:9])
    if r['deep']: 
        d=[x for x in r['deep'] if max(x[1:])>8]
        print('     w ciele (klatka, L dłoń, L przedr, P dłoń, P przedr):',d[:30], len(d),'/',len(r['deep']))
