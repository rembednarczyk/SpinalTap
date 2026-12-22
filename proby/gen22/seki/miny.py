import sys;from gbr import *
import A,B
R=[]
for M,n in((A,'A'),(B,'B')):
    if len(sys.argv)>2 and n not in sys.argv[2]: continue
    for kw,l in((dict(),'spokój'),(dict(blink=1.),'mrugnięcie'),(dict(aa=1.),'otwarte usta „a”')): R.append((render(M.build(**kw),float(sys.argv[3]) if len(sys.argv)>3 else 0,size=620,ss=2,h=.27,target=(0,1.605,-.01)),f'{n}: {l}'))
sheet([r[0] for r in R],3,D+sys.argv[1],[r[1] for r in R])
