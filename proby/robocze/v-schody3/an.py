import json,os,collections
S='/tmp/claude-0/s/999399459739/scratchpad/v-schody3/'
L=lambda p: json.load(open(S+p)) if os.path.exists(S+p) else None
a,b=L('st-przed/v-stopnie.json'),L('st-po/v-stopnie.json')
if a and b:
    for n,d in(('przed',a),('po',b)): print(n,{k:d[k] for k in('n','pod','nad25','nad45')},'pod %.3f%%'%(100*d['pod']/d['n']),'nad45 %.3f%%'%(100*d['nad45']/d['n']),'nad25 %.2f%%'%(100*d['nad25']/d['n']))
    A={tuple(x['s']):x for x in a['out']}
    r=[(x['hi']-A[tuple(x['s'])]['hi'],x,A[tuple(x['s'])]) for x in b['out'] if tuple(x['s']) in A]
    print('najwyższy stopień nad ziemią wzrósł:'); [print(' ',x['c'],x['s'],'przed',y['hi'],y['nad45'],y['nad25'],'po',x['hi'],x['nad45'],x['nad25'],'z',x['m'],x['at']) for d,x,y in sorted(r,key=lambda t:-t[0])[:14]]
    print('pod ziemią po:'); [print(' ',x['c'],x['s'],x['pod'],x['m'],x['lo'],'przed',A.get(tuple(x['s']),{}).get('pod')) for x in sorted(b['out'],key=lambda x:-x['pod'])[:8]]
a,b=L('chod-przed/v-chod.json'),L('chod-po/v-chod.json')
if b:
    K=lambda x:(x['m'],x['w'],x['v'],x['dir'],x['tryb']); A={K(x):x for x in a['wyn']} if a else {}
    T=collections.OrderedDict()
    for x in b['wyn']:
        t=T.setdefault((x['m'],x['w']),[0]*7); y=A.get(K(x)); t[0]+=1; t[1]+=not x['ok']; t[3]+=x['stop']; t[5]+=x['slow']
        if y: t[2]+=not y['ok']; t[4]+=y['stop']; t[6]+=y['slow']
    print('droga: torów | niedojścia po/przed | zatrzymania po/przed | kroki w miejscu po/przed'); [print(' ',k,v) for k,v in T.items()]
    for k,x in ((K(x),x) for x in b['wyn']):
        y=A.get(k)
        if y and x['ok']!=y['ok']: print('GORZEJ' if y['ok'] else 'lepiej',k,'po',x['kon'],x['at'],'przed',y['kon'],y['at'],x['start'],y['start'])
        elif not y and not x['ok']: print('nie',k,x['kon'])
