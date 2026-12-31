import random
F=[('295',22,3,3),('280',11,7,2),('283',16,4,2),('274',255,3,3),('ramen',209,3,3),('klin',60,3,3),('siec',215,4,1),('732',199,3,1),('364',53,6,3),('kus',219,4,2),('koi',7,8,2),('buks',35,3,3),('setka',133,6,2),('r11',86,4,2)]
P=101
random.seed(5)
best=None
for t in range(400000):
    k=[random.randrange(1,P) for _ in range(6)]+[random.randrange(P)]
    A,B,C,D,E,G,K=k; pen=0; out={}
    for n,b,cs,rs in F:
        lit=[[((c*c*A+r*r*B+c*r*C+b*D+c*E+r*G+K)%P)<30 for c in range(cs)] for r in range(1,rs+1)]
        N=cs*rs; q=sum(map(sum,lit)); want=.30*N
        pen+=abs(q-want)/N*3+(2 if q<min(2,N//3+1) else 0)
        for r in lit:
            for i in range(cs-1): pen+=.15*(r[i] and r[i+1])
        for i in range(rs-1):
            for c in range(cs):
                pen+=.15*(lit[i][c] and lit[i+1][c])
                for dc in(-1,1):
                    if 0<=c+dc<cs: pen+=.05*(lit[i][c] and lit[i+1][c+dc])
        if rs>1: pen+= .3*sum(1 for r in lit if not any(r))
        if n=='koi': pen+=2*(not lit[1][2])*0
        out[n]=lit
        if best and pen>best[0]: break
    else:
        if not best or pen<best[0]: best=(pen,k,out)
print(best[0],best[1])
for n,l in best[2].items(): print(n,' / '.join(''.join('#' if x else '.' for x in r) for r in l[::-1]))
