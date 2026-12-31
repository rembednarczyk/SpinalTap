import re,sys
sys.argv=['x'];exec(open('spv.py').read().split('for name in')[0])
n='fel-lite.facade'
src=open(f'ppo/po.{n}.json.glsl').read()
R='mod(floor(seed * 256.0) * 40.0 + %s * 2.0 + 32.0, 107.0) / 107.0'
fn='''float vRoll(float seed, float c) {
float r = mod(floor(seed * 256.0) * 40.0 + c * 2.0 + 32.0, 107.0) / 107.0;
return r > 0.66 && r <= 0.82 ? (mod(c, 2.0) < 0.5 && (c < 3.5 || r < 0.73364) ? r + 2.0 : 0.0) : r;
}
'''
L=src.split('\n');out=[];i=0
CL=None
for l in L:
    m=re.match(r'^(if \((\(abs\(vWorldPos.*?< 0\.45\))\)) h = ',l)
    if l.startswith('float h = (') and '* 40.0' in l:
        old='hash(vec2(c, seed * 53.0))'
        out.append('float hc = CLIN ? 0.0 : c;')
        if 'night >' in l: out.append('float hOn = mix(0.35, 0.65, hash(vec2(hc, seed * 31.0))); float h = night > hOn ? vRoll(seed, hc) : hash(vec2(hc, seed * 53.0));')
        else: out.append('float h = vRoll(seed, hc);')
        continue
    if m: CL=m[2]; continue
    if l.startswith('if (!(night > mix(') and 'h = -1.0' in l: l=re.sub(r'if \(!\(night > mix\(0\.35, 0\.65, hash\(vec2\(c, seed \* 31\.0\)\)\)\)','if (!(night > hOn)',l)
    out.append(l)
t='\n'.join(out).replace('CLIN',CL)
j=t.index('float hash(vec2'); j=t.index('}',j)+2
t=t[:j]+fn+t[j:]
open(f'ppo/chudy.{n}.json.glsl','w').write(t)
tot=lambda C:[sum(v[i] for v in C.values()) for i in range(3)]
for v in('przed','po','chudy'):
    s=spv(v,n)
    if s: print(v,tot(s['o']),{k.split('_v')[0].split('_f')[0]:x for k,x in s['f'].items() if k.startswith(('facadeGlass','shopSpill','doorGlass','facadeRoom'))})
