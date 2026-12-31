import json,glob
A='/tmp/claude-0/s/999399459739/scratchpad/radiowoz-zawracanie/'
R=lambda k:{(f.split('/')[-1].split('-')[0],r['name']):r for f in glob.glob(A+k+'/*.jsonl') for r in map(json.loads,open(f)) if isinstance(r,dict)}
a,b=R('przed'),R('po3')
far=[(k,round(v.get('call',-1),1),a[k]['arr'],v['arr']) for k,v in b.items() if k in a and v['arr']>=0 and v.get('call',0)>10]
print('wysiada >10 m od wezwania po zmianie:',len(far)); print(' z tego na main dojechał:',[x for x in far if x[2]>=0]); print(' zakres m',min(x[1] for x in far),max(x[1] for x in far))
no=[k for k,v in b.items() if k in a and v['arr']>=0 and 'call' not in v]; print('dojazd bez kadłuba (bez odległości):',len(no),'na main dojechał:',sum(a[k]['arr']>=0 for k in no))
g=[(k,a[k]['arr'],b[k]['arr']) for k in a if k in b and a[k]['arr']<0<=b[k]['arr'] and b[k].get('call',99)<=10]; print('zysk przez dojazd wozem:',len(g),g[:6])
