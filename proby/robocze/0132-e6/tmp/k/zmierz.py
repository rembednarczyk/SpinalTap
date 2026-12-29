import sys,os
W='/home/user/SpinalTap/.claude/worktrees/mori-atlas'; G=W+'/tools/blender/garments'; C=W+'/tools/blender/characters'
sys.path[:0]=[G+'/test',G,C,C+'/test']
import numpy as np, test_garments as t, garmentcheck as gc
o='/tmp/claude-0/s/999399459739/scratchpad/0132-e6/tmp/k/g/'
if not os.path.exists(o+'cale.vrm'):
    for n,x in (('cut',()),('cale',('--bez-wyciec',))): t.run(t.order('mori',o+n+'.vrm','--baza','/tmp/claude-0/s/999399459739/scratchpad/0132-e6/tmp/k/glowa.vrm',*x,garments='koszula,spodnie,fartuch'))
b=gc.Ubrany(o+'cale.vrm')
print('zdrowy',gc.standing_out(b,('przod',)))
for s in (('troczek',),('szelka_L','szelka_R')):
    for d in (.005,.01,.02): print(s,d,gc.standing_out(t.set_off(b,'fartuch',s,d),('przod',))['fartuch','przod'])
for f in ('cut','cale'):
    b=gc.Ubrany(o+f+'.vrm')
    m=np.isin(b.layer,('koszula','spodnie','fartuch')); T=b.t[m]; pc=b.piece[m]
    face=np.cross(b.p[T[:,1]]-b.p[T[:,0]],b.p[T[:,2]]-b.p[T[:,0]]); own=(face*b.n[T].mean(1)).sum(1)
    import collections
    print(f,(own>0).mean(),collections.Counter(pc[own<=0]),(own>0)[pc!='kolnierz'].mean(),(pc=='kolnierz').sum(), 'rogi', )
    # hem: normal equals to edge's
