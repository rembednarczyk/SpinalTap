import os; os.chdir('/tmp/claude-0/s/999399459739/scratchpad/v-p3b2')
exec(open('mig.py').read().split('for arg')[0]); suf=''
box=(430,240,870,460)
for t in (40,):
    for lab,p,n,s in [('main50','przed','m50','-22'),('r3','../pm/p3b2/mig-r5','kurt50-',''),('r4','../pm/p3b2/mig4','kurt50-',''),('mainM','przed','mega','-22'),('r3','../pm/p3b2/mig-r5','mega-',''),('r4','../pm/p3b2/mig4','mega-','')]:
        suf=s
        try: print(t,lab,m(p,n,t),'| wycinek',m(p,n,t,box).split('  ')[0])
        except Exception as e: print(lab,e)
