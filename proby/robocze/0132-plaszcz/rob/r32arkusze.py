import json,struct,sys
for f in sys.argv[1:]:
    b=open(f,'rb').read(); n=struct.unpack('<I',b[12:16])[0]; e=json.loads(b[20:20+n]).get('extras',{}); s=e.get('sheets') if isinstance(e,dict) else None; print(f[-60:],[(len(x.get('chains',x.get('joints',[]))),list(x)) for x in s] if s else None)
