from gbr import *
import B,A
i=[]
for M in(A,B):
    for kw in(dict(),dict(blink=1.)):
        for y in(0,30): i.append(render(M.build(**kw,extras=False,hair=False),y,size=460,ss=3,h=.10,target=(0,1.612,-.05)))
    i.append(render(M.build(aa=1.,extras=False,hair=False),30,size=460,ss=3,h=.13,target=(0,1.54,-.05)))
sheet(i,5,D+'t3.png')
