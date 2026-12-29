import sys,os,tempfile
root=sys.argv[1]; sys.path.insert(0,root+'/tools/blender/garments/test')
import test_garments as T
from concurrent.futures import ProcessPoolExecutor
if __name__=='__main__':
    names=['oyaji','sachiko','tlum-tega']; tmp=tempfile.mkdtemp(prefix='v-e6-')
    cut={n:f'{tmp}/{n}.vrm' for n in names}; whole={n:f'{tmp}/{n}-cale.vrm' for n in names}
    jobs=[T.order(n,cut[n]) for n in names]+[T.order(n,whole[n],'--bez-wyciec') for n in names]
    with ProcessPoolExecutor(2) as p: list(p.map(T.run,jobs))
    os.environ['SEKI_POZY_SIAD']='1'
    poses=T.in_clips(list(cut.values()),tmp)
    with ProcessPoolExecutor(2) as p: seen=dict(zip(cut,p.map(T.look,[(whole[n],x,poses[x]) for n,x in cut.items()])))
    for n,(rows,_,patches,*_) in seen.items():
        for r in rows:
            if r[3]>=T.ORDER_CM: print('WARSTWA',n,*r)
        for r in patches:
            if r[3]>=T.SKIRT_CM2.get((r[1],r[2]),T.PATCH_CM2): print('PLAMA',n,*r)
    print('KONIEC')
