import json,math
J=json.load(open('J.json'));O=json.load(open('../ocena-upadki3/J.json'));K=json.load(open('kosci.json'))
def pl(F,t,a,b,ax): return round(sum(math.dist([F[i][t][x] for x in ax],[F[i-1][t][x] for x in ax]) for i in range(a+1,b+1)),2)
L=K['deathHeadBack']['k']
print('klip 1.17-2.27',[pl(L,t,35,68,(0,1)) for t in('LeftToeBase','RightToeBase','LeftFoot','RightFoot')])
for w in('kaito','hana','mori','ganger'):
  for n,X in(('r4',J),('r3',O)): print(w,n,[pl(X[w+'/upadek-stoi-tyl-glowa'],t,44,77,(0,2)) for t in(57,62,56,61)])
L=K['deathRight']['k'];print('bok klip 0-1.1',[pl(L,t,0,33,(0,1)) for t in('LeftToeBase','RightToeBase')], 'po 1.1-2.5',[pl(L,t,33,min(75,len(L)-1),(0,1)) for t in('LeftToeBase','RightToeBase')])
for w in('kaito','hana','mori','ganger'):
  F=J[w+'/upadek-stoi-prawo-tulow'];print(w,[pl(F,t,9,42,(0,2)) for t in(57,62)],[pl(F,t,42,84,(0,2)) for t in(57,62)])
# naped stopy: skret palca wzgledem kostki /klatke
n={9:'dL',33:'dP',55:'kL',60:'kP',57:'pL',62:'pP'}
for nm,X in(('r4',J),('r3',O)):
  for k,F in X.items():
    for h,t in((56,57),(61,62)):
      for i in range(9,len(F)):
        u=[F[i][t][x]-F[i][h][x] for x in range(3)];v=[F[i-1][t][x]-F[i-1][h][x] for x in range(3)]
        c=sum(a*b for a,b in zip(u,v))/math.hypot(*u)/math.hypot(*v);g=math.degrees(math.acos(max(-1,min(1,c))))
        if g>45: print(nm,k,n[t],'t',round((i-9)/30,2),'skret',round(g))
for nm,X in(('r4',J),('r3',O)):
  for k,F in X.items():
    for t in n:
      for i in range(11,len(F)-1):
        v=math.dist(F[i][t],F[i-1][t])
        if v>=.17 and i<40: print(nm,k,n[t],round((i-9)/30,2),round(v,2),'przed',round(math.dist(F[i-1][t],F[i-2][t]),2),'po',round(math.dist(F[i+1][t],F[i][t]),2))
