import json,struct,glob,collections
R='/tmp/claude-0/s/999399459739/scratchpad/v-obrys-wt/packages/app/public/'
for f in sorted(glob.glob(R+'models/*.vrm')+glob.glob(R+'weapons/*.glb')+glob.glob(R+'garments/*.glb')):
    b=open(f,'rb').read(); n=struct.unpack('<I',b[12:16])[0]; j=json.loads(b[20:20+n])
    c=collections.Counter(x['mesh'] for x in j['nodes'] if 'mesh' in x)
    print(f.split('/')[-1],'wspólne siatki węzłów:',{k:v for k,v in c.items() if v>1},'animacje',len(j.get('animations',[])),'wagi',[m['weights'] for m in j['meshes'] if any(m.get('weights',[]))][:1],'sheets' in (j.get('extras') or {}))
