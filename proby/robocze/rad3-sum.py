import sys; sys.path.insert(0,'/tmp/claude-0/s/999399459739/scratchpad/')
import importlib.util
sp=importlib.util.spec_from_file_location('t','/tmp/claude-0/s/999399459739/scratchpad/rad3-tab.py'); t=importlib.util.module_from_spec(sp); sp.loader.exec_module(t)
rd=t.rd
sets=[('n','rad2-n-base.out','rad3-n.out','rad3-fn.out'),('p','rad2-p-base.out','rad3-p.out','rad3-fp.out'),('n2','rad2-n2-base.out','rad3-n2q.out','rad3-fq.out'),('q','rad2-q-base.out','rad3-n2q.out','rad3-fq.out'),('kontrola','v-rad2-all-base.out','rad3-v1.out,rad3-g2.out','rad3-fs.out'),('grafa220','rad3-gr-base.out','rad3-gr-po.out','rad3-fs.out')]
for n,b,x,y in sets:
    try: t.row(rd([b]),rd(x.split(',')),n+' BEZ boku',False); t.row(rd([b]),rd(y.split(',')),n+' Z bokiem',False)
    except Exception as e: print(n,e)
