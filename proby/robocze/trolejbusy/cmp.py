import json,sys
a=json.load(open(sys.argv[1]));b=json.load(open(sys.argv[2]))
print(len(a),len(b), 'kolejnosc zmieniona' if [r['id'] for r in a]!=[r['id'] for r in b] else 'te same id')
for i,(x,y) in enumerate(zip(a,b)):
    if x!=y: print(i,x['use'],y['id'][:230],'L',x['length'],y['length'],'v',x['vehicles'],y['vehicles'],'sp',x['speed'],y['speed'],'then',x.get('then'),y.get('then'),'stops',x['stops'],y['stops'],'turns',y.get('turns'), 'end',y['points'][-1])
