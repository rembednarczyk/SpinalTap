import sys; sys.path.insert(0,'/tmp/claude-0/s/999399459739/scratchpad/wybor-ci')
from sim3 import *
L=load(S+'dump-last.json');C=load(S+'dump-ci.json');F=[x for x in load(S+'fails.json') if not x['timeout']]
report(L,C,F); report(L,C,F,mesh=False); report(L,C,F,guards=False); report(L,C,F,readers=False)
for B in (150,200,300,350): report(L,C,F,B=B)
report(L,C,F,fill=0); report(L,C,F,fill=1,fillB=60)
