from r5v import *
import itertools
B=[]
for d,t,p,pt in itertools.product((.35,.4,.45,.5,.55,.6,.7),(1.7,1.8,1.9,2.0,2.1,2.2),(1.6,1.8,2,2.2,2.5),(1.2,1.3,1.4,1.5)):
    o=sumr((.3,d,t,0,p,pt)); up=max(x[1] for x in o); s=max(x[2] for x in o); h=max(float(x[4][5:-1]) for x in o); mn=min(x[3] for x in o)
    first=max(run(v,(.3,d,t,0,p,pt))[0][1] for v in V.values())
    if up<=15 and s<=15 and mn>=0: B.append((h,round(float(up),1),round(float(s),1),round(float(first),2),d,t,p,pt))
B.sort(key=lambda q:(q[0]>.15,-q[7],q[1])); print(len(B)); print(*B[:25],sep='\n')
