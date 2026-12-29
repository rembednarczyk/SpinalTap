import sys,numpy as np
sys.path[:0]=['tools/blender/characters']
import head,karta,face
card=karta.wczytaj('tools/blender/characters/chars/mori/karta.json')
import paint,sculpt as S
old=face.Face.skin
def skin(self):
    up,low=self.lips
    n=np.ptp(self.p[low][:,0])
    for k in face.SHAPES: q=self.shape(k); print(k,'szer',round(np.ptp(q[low][:,0])/n,3),'otwarcie',round((q[up][:,1].max()-q[low][:,1].min()),2),'kaciki',np.round(q[low][[0,-1],1]-self.my,2), 'usta z zew', round(np.ptp(q[up][:,0])/n,3))
    return old(self)
face.Face.skin=skin; head.build(card,'A')
