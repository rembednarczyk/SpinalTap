# r33seria.py NAME.. : the ink's longest run at the belt (cm) in each picture 20..134, side view of the crouch
import sys; from r33tusz import *; from multiprocessing import Pool
def one(a):
    f,i=a; b,q,F,on,N,e=ink(f,'kucanie',i); coat=np.zeros(F.shape,bool); coat[on]=b.layer[F[on]]=='plaszcz'; pc=np.full(F.shape,'',object); pc[on]=b.piece[F[on]]
    arm=np.isin(pc,('rekaw_L','rekaw_R')); far=~nd.binary_dilation(arm,iterations=2); hip=(np.array(q['J_Bip_C_Hips']).reshape(4,4)[3,:3])
    k=(e>.5)&coat&far; lab,n=nd.label(k,np.ones((3,3))); m=0
    for j in range(1,n+1):
        y,x=np.where(lab==j)
        if np.ptp(x)>2*np.ptp(y) and 270<y.mean()<420: m=max(m,np.ptp(x)+1)
    return m*.249
if __name__=='__main__':
    with Pool(3) as p:
        for f in sys.argv[1:]:
            K=list(range(28,46))+list(range(46,94,8))+list(range(94,112)); r=p.map(one,[(f,i) for i in K]); print(f,' '.join(f'{i}:{v:.1f}' for i,v in zip(K,r) if v>1),'| max %.1f, klatek >1 cm: %d z %d'%(max(r),sum(v>1 for v in r),len(r)))
