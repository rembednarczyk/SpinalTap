import random
F=[('295',22,3,3),('280',11,7,2),('283',16,4,2),('274',255,3,3),('ramen',209,3,3),('klin',60,3,3),('siec',215,4,1),('732',199,3,1),('364',53,6,3),('kus',219,4,2),('koi',7,8,2),('buks',35,3,3),('setka',133,6,2),('r11',86,4,2)]
P=101;T=28
random.seed(33)
best=None
W={'koi':5,'buks':3,'kus':3,'klin':1,'ramen':0,'274':1,'siec':1}
for t in range(700000):
    k=[random.randrange(1,P) for _ in range(6)]+[random.randrange(P)]
    A,B,C,D,E,G,K=k; pen=0; out={}
    for n,b,cs,rs in F:
        lit=[[((c*c*A+r*r*B+c*r*C+b*D+c*E+r*G+K)%P)<T for c in range(cs)] for r in range(1,rs+1)]
        N=cs*rs; q=sum(map(sum,lit)); want=W.get(n,.27*N)
        pen+=abs(q-want)*(1.6 if n in('ramen','274','klin') else .8 if n in W else .4)+(1 if q<1 and n!='ramen' else 0)
        for r in lit:
            for i in range(cs-1): pen+=.15*(r[i] and r[i+1])
        for i in range(rs-1):
            for c in range(cs):
                pen+=.15*(lit[i][c] and lit[i+1][c])
                for dc in(-1,1):
                    if 0<=c+dc<cs: pen+=.05*(lit[i][c] and lit[i+1][c+dc])
        if rs>1 and n not in('klin','ramen','274'): pen+= .4*sum(1 for r in lit if not any(r))
        if n=='klin': pen+=2*(lit[2][0]+lit[2][1]+lit[2][2]+lit[1][1]+lit[1][2])
        if n=='ramen': pen+=(lit[2][0]+lit[2][2]+lit[1][2]+lit[0][1]+lit[0][2])
        if n=='siec': pen+=lit[0][0]
        if n=='setka': pen+=2*(not any(lit[0]))
        if n=='koi': pen+=lit[1][2]+.5*(lit[1][1]+lit[1][3])+.7*abs(sum(lit[0][:5])-2)+.7*abs(sum(lit[1][:5])-2)
        if n=='kus': pen+=.6*(lit[0][0]+lit[1][0])
        if n=='koi': pen+=2*(not lit[1][2])*0
        out[n]=lit
        if best and pen>best[0]: break
    else:
        if not best or pen<best[0]: best=(pen,k,out)
print(best[0],best[1])
for n,l in best[2].items(): print(n,' / '.join(''.join('#' if x else '.' for x in r) for r in l[::-1]))
