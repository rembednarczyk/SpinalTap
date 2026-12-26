exec(open('mig.py').read().split('for arg')[0])
for t in (15,25,40,60,90):
    print(t,*[m(p,n+'%'[:0],t) if 0 else m(p,n,t).split('  ')[0]+' /kraw '+m(p,n,t).split()[-1] for p,n,suf in [('przed','m50','-22'),('../pm/p3b2/mig-r2','kurt50-',''),('../pm/p3b2/mig-r5','kurt50-','')] if not globals().__setitem__('suf',suf)],sep=' | ')
