import sys;sys.path.insert(0,'/tmp/claude-0/-home-user/ddc6f520-6741-5c4a-a4fb-ad093091508f/scratchpad/gen22/stroj/ocena-wykonanie/strona')
from pomiar import *
for n in sys.argv[1:]:
    v,o=dane(S+n+'.vrm');print(n)
    for x in o:
        for k in('Tops','Bottoms','Accessory','Shoes'):
            if k in x[0]: L=loops(x[2],x[5]);print(k,len(L));[print('  ',l) for l in L[:12]]
