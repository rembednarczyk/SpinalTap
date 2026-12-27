import json
S='/tmp/claude-0/s/999399459739/scratchpad/'
t=open(S+'rad2-scene.ts').read()
a='sim.step(); t = (i + 1) / 60;';assert t.count(a)==1
t=t.replace(a,a+' for (const e of all()) if (e.vehicle || e.car) for (const x of [e.id, e.position.x, e.position.z, e.yaw]) HB.setFloat64(0, x), HH = Math.imul(HH ^ HB.getUint32(0), 16777619), HH = Math.imul(HH ^ HB.getUint32(4), 16777619);')
t=t.replace('const r1 =','const HB = new DataView(new ArrayBuffer(8)); let HH = 0;\nconst r1 =',1)
t=t.replace('  let t = 0;\n','  let t = 0; HH = 2166136261 | 0;\n',1)
b='return { route: o.route,';assert t.count(b)==1
t=t.replace(b,'return { h: HH >>> 0, route: o.route,')
open(S+'v-rad4-scene.ts','w').write(t)
K=lambda r:(r['route'],r['s'],r['seed'],r['dens'],r.get('next'),r.get('wreck'))
old={}
for f in ['v-rad3-a-head.out','v-rad3-b-head.out','v-rad3-c-head.out','v-rad3-w-head.out']:
    for l in open(S+f): r=json.loads(l); old[K(r)]=(f,r)
au={}
for f in ['rad3-fn.out','rad3-fp.out','rad3-fq.out','rad3-fs.out','rad3-gr-po.out']:
    for l in open(S+f): r=json.loads(l); au.setdefault(K(r),(f,r))
inputs={}
import glob
for f in glob.glob(S+'rad*.in')+glob.glob(S+'v-rad*.in')+glob.glob(S+'rad*.all')+glob.glob(S+'rad*.p0*'):
    for l in open(f):
        try: o=json.loads(l)
        except Exception: continue
        if 'route' in o: inputs.setdefault(K(o),[]).append((f.split('/')[-1],o))
def show(n,d):
    print(n,len(d))
    for k,(f,r) in d.items():
        if r['hits'] : print(k,f,r['ms']//1000,[(h['S'],h['kJ'],h['who'] if isinstance(h['who'],str) else h['who']['r'],h['stage'][:3]) for h in r['hits']], [o.get('secs') for _,o in inputs.get(k,[])][:4])
show('kontrola',old);show('autor',au)
