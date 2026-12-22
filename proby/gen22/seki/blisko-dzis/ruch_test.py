import sys,os;HB=os.path.dirname(os.path.abspath(__file__))+'/';sys.path[:0]=[HB]
import ruch,shutil
shutil.copy(HB+'../po/v1.vrm',HB+'_v1.vrm')
for n in('_v1','seki-glowa'): ruch.pose(n,7)
os.remove(HB+'_v1.vrm');os.remove(HB+'_ruch.vrm')
