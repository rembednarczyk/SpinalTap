"""Wczytanie głowy z ganger.vrm (bez Blendera)."""
import json,struct,numpy as np
P='/home/user/SpinalTap/.claude/worktrees/adr0132-22-12/packages/app/public/models/ganger.vrm'
CT={5120:'i1',5121:'u1',5122:'<i2',5123:'<u2',5125:'<u4',5126:'<f4'};NC={'SCALAR':1,'VEC2':2,'VEC3':3,'VEC4':4,'MAT4':16}
def load():
    b=open(P,'rb').read();n,=struct.unpack_from('<I',b,12);j=json.loads(b[20:20+n]);o=20+n+8
    def acc(i):
        a=j['accessors'][i];dt=np.dtype(CT[a['componentType']]);c=NC[a['type']]
        if 'bufferView' not in a: r=np.zeros((a['count'],c),dt)
        else:
            v=j['bufferViews'][a['bufferView']];s=v.get('byteStride',0) or dt.itemsize*c
            st=o+v.get('byteOffset',0)+a.get('byteOffset',0)
            raw=np.frombuffer(b,np.uint8,(a['count']-1)*s+dt.itemsize*c,st)
            idx=(np.arange(a['count'])[:,None]*s+np.arange(dt.itemsize*c)).ravel()
            r=raw[idx].tobytes();r=np.frombuffer(r,dt).reshape(-1,c)
        if 'sparse' in a:
            r=r.copy();sp=a['sparse'];vi=j['bufferViews'][sp['indices']['bufferView']];vv=j['bufferViews'][sp['values']['bufferView']]
            ii=np.frombuffer(b,CT[sp['indices']['componentType']],sp['count'],o+vi.get('byteOffset',0)+sp['indices'].get('byteOffset',0))
            r[ii]=np.frombuffer(b,dt,sp['count']*c,o+vv.get('byteOffset',0)+sp['values'].get('byteOffset',0)).reshape(-1,c)
        return r
    return j,acc
