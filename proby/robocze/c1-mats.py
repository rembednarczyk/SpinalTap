import json,struct,sys,glob,os
for f in sorted(glob.glob(sys.argv[1]+'/**/*.vrm',recursive=True)+glob.glob(sys.argv[1]+'/**/*.glb',recursive=True)):
    b=open(f,'rb').read(); n=struct.unpack('<I',b[12:16])[0]
    try: j=json.loads(b[20:20+n])
    except Exception as e: print(f,'?'); continue
    ms=j.get('materials',[])
    print(os.path.relpath(f,sys.argv[1]), len(b)//1024,'KB','occ' if any('occlusionTexture' in m for m in ms) else '', '; '.join(m.get('name','-').replace(' (Instance)','') for m in ms)[:420])
