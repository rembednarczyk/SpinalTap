import json
S='/tmp/claude-0/s/999399459739/scratchpad/'
a=json.load(open(S+'v-schody3/st-przed/v-stopnie.json'));b=json.load(open(S+'v-schody3c/v-stopnie/v-stopnie.json'))
for n,d in(('przed',a),('po',b)): print(n,{k:d[k] for k in('n','pod','nad25','nad45')},*['%s %.3f%%'%(k,100*d[k]/d['n']) for k in('pod','nad25','nad45')])
A={tuple(x['s']):x for x in a['out']}
r=[(x['hi']-A[tuple(x['s'])]['hi'],x,A[tuple(x['s'])]) for x in b['out'] if tuple(x['s']) in A]
print('hi wzrost');[print(' ',x['c'],x['s'],'przed',y['hi'],y['nad45'],y['nad25'],'po',x['hi'],x['nad45'],x['nad25'],'z',x['m'],x['at']) for d,x,y in sorted(r,key=lambda t:-t[0])[:10]]
print('pod');[print(' ',x['c'],x['s'],x['pod'],x['m'],x['lo'],'przed',A.get(tuple(x['s']),{}).get('pod'),A.get(tuple(x['s']),{}).get('lo')) for x in sorted(b['out'],key=lambda x:-x['pod'])[:12]]
print('po hi top');[print(' ',x['c'],x['s'],x['hi'],x['nad45'],x['m'],x['at'],'przed',A[tuple(x['s'])]['hi']) for x in sorted(b['out'],key=lambda x:-x['hi'])[:8]]
