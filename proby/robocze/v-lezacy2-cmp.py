import json
S='/tmp/claude-0/s/999399459739/scratchpad/'
a=json.load(open(S+'v-lezacy2-przed.json')); b=json.load(open(S+'v-lezacy2-po.json'))
print(len(a),len(b)); 
for k in b:
    if k in a:
        x,y=a[k],b[k]
        bad = y['any']>10 or y['any']>x['any']+1 or y['low']<x['low']-1.5 or y['parts']>x['parts']+3 or abs(y['endX'])>5 or abs(y['endY']-x['endY'])>5
        print('!!' if bad else '  ',k,*(f"{n} {x[n]}->{y[n]}" for n in ('any','side','parts','low','endY','endX')), y['at'])
