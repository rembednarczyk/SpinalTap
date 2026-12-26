"""latka.py we.vrm wy.vrm klucz=wartosc ...: zmienia liczby w extras.sheets[0]"""
import sys,json,struct
b=open(sys.argv[1],'rb').read(); n=struct.unpack('<I',b[12:16])[0]; j=json.loads(b[20:20+n]); rest=b[20+n:]
for kv in sys.argv[3:]:
    k,v=kv.split('='); j['extras']['sheets'][0][k]=json.loads(v)
t=json.dumps(j,separators=(',',':')).encode(); t+=b' '*(-len(t)%4)
open(sys.argv[2],'wb').write(b[:8]+struct.pack('<II',20+len(t)+len(rest),len(t))+b[16:20]+t+rest)
