import subprocess,re,sys,collections
def spv(ver,name):
    s=open(f'ppo/{ver}.{name}.json.glsl').read()
    s=re.sub(r'#(extension|version).*','',s)
    s=s.replace('texture2DLodEXT','textureLod').replace('texture2D(','texture(').replace('gl_FragColor','fragOut').replace('textureCube(','texture(')
    s=re.sub(r'\bvarying\b','in',s)
    s='#version 310 es\n#extension GL_OES_standard_derivatives : enable\nprecision highp float;\nprecision highp int;\nout vec4 fragOut;\n'+s
    f=f'ppo/{ver}.{name}.frag'; open(f,'w').write(s)
    r=subprocess.run(['glslangValidator','-G','--aml','--amb','-R','-S','frag','-o',f+'.spv',f],capture_output=True,text=True)
    if r.returncode: print(r.stdout[:1500]); return None
    subprocess.run(['spirv-opt','-O','--skip-validation',f+'.spv','-o',f+'.o.spv'])
    subprocess.run(['spirv-opt','--eliminate-dead-functions','--skip-validation',f+'.spv','-o',f+'.f.spv'])
    out={}
    for k in 'of':
        d=subprocess.run(['spirv-dis','--no-color',f+f'.{k}.spv'],capture_output=True,text=True).stdout
        fn=None;C=collections.defaultdict(lambda:[0,0,0])
        for l in d.split('\n'):
            m=re.search(r'%(\S+) = OpFunction ',l)
            if m: fn=m[1]; continue
            if fn is None: continue
            if re.search(r'Op(Label|Branch|SelectionMerge|LoopMerge|Return|FunctionEnd|Load|Store|AccessChain|Variable|FunctionParameter|CompositeExtract|CompositeConstruct|Phi|FunctionCall|VectorShuffle)\b',l): continue
            if 'Op' not in l: continue
            C[fn][0]+=1
            if 'OpImage' in l and 'Sample' in l: C[fn][1]+=1
            if 'OpExtInst' in l: C[fn][2]+=1
        out[k]=C
    return out
for name in sys.argv[1:]:
    a,b=spv('przed',name),spv('po',name)
    if not a or not b: continue
    t=lambda C:[sum(v[i] for v in C.values()) for i in range(3)]
    print(name,'inline: przed',t(a['o']),'po',t(b['o']))
    for fn in sorted(set(a['f'])|set(b['f'])):
        x,y=a['f'].get(fn,[0]*3),b['f'].get(fn,[0]*3)
        if x!=y: print('   ',fn[:40],x,'->',y)
