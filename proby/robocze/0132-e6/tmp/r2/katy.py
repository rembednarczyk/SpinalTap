import sys,numpy as np
sys.path[:0]=['tools/blender/characters','tools/blender/garments']
import shoes
x,z=shoes.outline(22,.270)
def angles(q):
    d=np.roll(q,-1,0)-q; d=d[np.linalg.norm(d,axis=1)>1e-9]; a=np.degrees(np.arctan2(d[:,1],d[:,0])); return np.round((np.roll(a,-1)-a+180)%360-180,1)
q=np.column_stack([x,z]); print('rant',angles(q),'dl',np.round(np.linalg.norm(np.roll(q,-1,0)-q,axis=1)*1000,1))
