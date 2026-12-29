import json,math,sys
S='/tmp/claude-0/s/999399459739/scratchpad/'
def ang(a,b):
    d=abs(sum(x*y for x,y in zip(a,b)));return math.degrees(2*math.acos(min(1,d)))
def dist(a,b): return math.dist(a,b)
for c in ['ripperdoc','kaito','hana','ume','seki','mei','nao']:
    try: h=json.load(open(S+f'v-e7-head-{c}.json'));m=json.load(open(S+f'v-e7-main-{c}.json'))
    except Exception as e: print(c,e);continue
    agg={}
    for a,b in zip(h,m):
        assert (a['a'],a['name'],a['i'])==(b['a'],b['name'],b['i'])
        k=(a['a'],a['name']);g=agg.setdefault(k,dict(arm=0,head=0,body=0,leg=0,dy=0,lowh=9,lowm=9,hih=-9,him=-9,wr=0,soleh=9,solem=9,sh=-9,sm=-9))
        g['arm']=max(g['arm'],max(ang(x,y) for x,y in zip(a['arms'],b['arms'])))
        g['head']=max(g['head'],ang(a['head'],b['head']));g['body']=max(g['body'],ang(a['body'],b['body']))
        g['leg']=max(g['leg'],max(ang(x,y) for x,y in zip(a['legs'],b['legs'])))
        dy=a['y']-b['y'];g['dy']=dy if abs(dy)>abs(g['dy']) else g['dy']
        off=[0,dy,0]
        g['wr']=max(g['wr'],max(dist([p-o for p,o in zip(x,off)],y) for x,y in zip(a['bones'],b['bones'])))
        for n,s in (('h',a),('m',b)):
            if s['low'] is not None: g['low'+n]=min(g['low'+n],s['low']);g['hi'+n]=max(g['hi'+n],s['low'])
            f=min(s['sole']);g['sole'+n]=min(g['sole'+n],f);g['s'+n]=max(g['s'+n],f)
    for k,g in agg.items():
        flag=g['arm']>.05 or g['head']>.05 or g['body']>.05 or abs(g['dy'])>.05 or k[1] in('ko','kocl') and (g['leg']>1 or abs(g['dy'])>.005)
        if flag or '-v' in sys.argv: print(c,*k,'arm%.2f head%.2f body%.2f leg%.1f dy%.3f wrDelta%.3f | low h %.3f..%.3f m %.3f..%.3f | sole h %.3f..%.3f m %.3f..%.3f'%(g['arm'],g['head'],g['body'],g['leg'],g['dy'],g['wr'],g['lowh'],g['hih'],g['lowm'],g['him'],g['soleh'],g['sh'],g['solem'],g['sm']))
