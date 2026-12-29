import sys,json,re,glob,os
N='/tmp/claude-0/s/999399459739/scratchpad/zabytki-nid/'
os.chdir(N);sys.path.insert(0,N);sys.dont_write_bytecode=True
from poly import *
from pdf import ent
from shapely.strtree import STRtree
W='/home/user/SpinalTap/.claude/worktrees/zabytki/'
reg=json.load(open(W+'data/nid/register.json'))
tags={}
for f in glob.glob(W+'data/osm/*.json'):
    d=json.load(open(f))
    for e in d.get('ways',[]): tags['w%d'%e[0]]=e[-1]
    for e in d.get('relations',[]): tags['r%d'%e[0]]=e[-1]
P=allpolys();T=STRtree(P)
own=json.load(open('own.json'));info=json.load(open('info.json'))
g={}
for f in glob.glob(W+'packages/app/public/map/*.chunks.json'):
    def walk(o):
        if isinstance(o,dict):
            if 'outline' in o and 'use' in o and 'id' in o:
                q=o['outline'];g[o['id']]=(Polygon([(o['x']+q[i],o['z']+q[i+1]) for i in range(0,len(q),2)]).buffer(0),o)
            for v in o.values(): walk(v)
        elif isinstance(o,list):
            for v in o: walk(v)
    walk(json.load(open(f)))
def ents(n):
    k=re.sub(r'\D','',n)
    return [e for e in ent if re.search(r'A/?\s?'+k+r'(?!\d)',e)]
def desc(h):
    i=h['id'];q,b=g[i]
    small=[k for k in T.query(q) if P[k].area<15000 and P[k].intersection(q).area>2]
    cov=[(round(P[k].intersection(q).area/q.area,2),round(P[k].intersection(q).area/P[k].area,2),round(P[k].area)) for k in small]
    cov.sort(reverse=True)
    t=tags.get(i.split('/')[0],{})
    o=[(a['INSPIREID'].split('06_')[1],re.sub(r'\s+',' ',a['LEGALFOUNDATIONDOCUMENT'])[:28],a['SITENAME']) for a in own.get(i,[]) if '_UU.' not in a['INSPIREID']]
    return cov[:3],b,q,t,o
if __name__=='__main__':
    print(len(ent),len(g))
    for h in reg['houses']+reg['doubtful']:
        cov,b,q,t,o=desc(h)
        if h.get('match')=='outline' and len(sys.argv)<2: continue
        print('##',h['id'],h.get('entry'),h.get('nid'),h['address'],h.get('match','DOUBT'),'|',b['use'],round(q.area),'lv',b.get('levels'),'cov',cov)
        print('   osm',{k:v for k,v in t.items() if k in('addr:street','addr:housenumber','start_date','building','name','building:levels','building:part','description')},'own',o)
        for e in ents(h.get('entry') or 'x9999')[:2]: print('   nid:',re.sub(r'\s+',' ',e)[:260])
