import re,sys,collections
d=collections.OrderedDict()
for l in open(sys.argv[1]):
    h,_,r=l.partition(': ')
    for c in r.split(' | '):
        m=re.match(r'([a-z]+)[-\d.]+ .*max ([\d.]+)@(\d+)',c.strip())
        d.setdefault(h,{}).setdefault(m[1],[]).append((float(m[2]),int(m[3])))
for h,v in d.items(): print(h,' '.join(f'{k} {max(x)[0]}@{max(x)[1]}' for k,x in v.items()))
