import json,sys
d=json.load(open(sys.argv[1]))['biegi']
f=[b for b in d if b['flight']]
print(len(d),'flights',len(f),'any under',sum(b['u']>0 for b in f),'>1/3',sum(b['u']>1/3 for b in f),'max',max(b['u'] for b in f))
area=sum(b['n'] for b in f); print('area share',sum(b['u']*b['n'] for b in f)/area, 'u5',sum(b['u5']*b['n'] for b in f)/area)
print('paving bands any', sum(b['u']>0 for b in d if not b['flight']))
for b in sorted(d,key=lambda b:-b['u'])[:int(sys.argv[2])]: print(b)
import collections
print(collections.Counter(b['c'] for b in f).most_common(50))
