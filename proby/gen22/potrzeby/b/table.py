import json,collections
o=json.load(open('looks.json'))
def s(v): return ' '.join(f"{k}={v[k]}" for k in('skin','hair','top','bottom') if v.get(k))+' '+('T~ ' if v.get('topFrom') is not None else '')+('B~ ' if v.get('bottomFrom') is not None else '')+','.join(a['id']+a['color'] for a in v['accessories'])+' '+(str(v['figure']) if v['figure']!={'stoop':0,'build':1,'pace':1} else '')
for k,x in o['cast'].items(): print(k,x['url'][:-4],x['scale'],s(x['v']))
print()
for k,x in o['bg'].items(): print(k,x['url'][:-4],x['scale'],x['id'],s(x['v']))
c=collections.Counter(x['url'] for k,x in o['bg'].items() if k.startswith('seller'));print(c)
print('różne pary plik+wariant sprzedawców',len({(x['url'],x['id']) for k,x in o['bg'].items() if k.startswith('seller')}), 'z',sum(k.startswith('seller') for k in o['bg']))
