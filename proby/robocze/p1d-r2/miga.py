from sim import *
def fl(F):
    d1=np.abs(F[1]-F[0]).max(2);d2=np.abs(F[2]-F[1]).max(2);b=np.abs(F[2]-F[0]).max(2); return (d1>12)&(d2>12)&(b<=6)
