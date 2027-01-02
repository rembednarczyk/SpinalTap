import json,sys,hashlib,subprocess
sys.path.insert(0,'/home/user/SpinalTap/.claude/worktrees/e14b/tools/blender/characters');import glb
R='/home/user/SpinalTap/.claude/worktrees/e14b/';D=sys.argv[1]
f=R+'packages/app/public/models/ktx2/raport.json';raw=open(D+'/raport-przed.json').read();old=json.loads(raw)
n=[x for x in json.load(open(f)) if x['file']=='seki.vrm'][0];o=[x for x in old if x['file']=='seki.vrm'][0]
print({k:(o[k],n[k]) for k in('before','after','rgbaMiB','blockMiB')})
open(f,'w').write(json.dumps([n if x['file']=='seki.vrm' else x for x in old],indent=1,ensure_ascii=False)+('\n' if raw.endswith('\n') else ''))
for p in ('seki.vrm','ktx2/seki.vrm'):
    a=subprocess.run(['git','-C',R,'show','753da76fa:packages/app/public/models/'+p],capture_output=True).stdout;open(D+'/stary.vrm','wb').write(a)
    G=[glb.Glb(x) for x in (D+'/stary.vrm',R+'packages/app/public/models/'+p)]
    def sumy(g,m): return [[hashlib.sha1(g.array(i).tobytes()).hexdigest() for i in [*q['attributes'].values(),q['indices'],*[t['POSITION'] for t in q.get('targets',[])]]]+[q['material']] for q in m['primitives']]
    def obr(g):
        r=[]
        for i in g.json['images']:
            v=g.json['bufferViews'][i['bufferView']];r.append(hashlib.sha1(bytes(g.bin[v.get('byteOffset',0):v.get('byteOffset',0)+v['byteLength']])).hexdigest())
        return r
    M=[{m['name']:sumy(g,m) for m in g.json['meshes']} for g in G]
    print(p,'siatki dawne takie same:',all(M[1][k]==v for k,v in M[0].items()),'nowe:',[k for k in M[1] if k not in M[0]],'obrazy takie same:',obr(G[0])==obr(G[1]),len(obr(G[1])),'węzły, materiały, kości:',all(G[0].json[k]==G[1].json[k] for k in('nodes','materials')), 'ostatnia siatka',G[1].json['meshes'][-1]['name'])
