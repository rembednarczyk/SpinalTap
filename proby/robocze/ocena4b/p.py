import json,math
J=json.load(open('J.json'));K=json.load(open('kosci.json'))
print("glowa od tylu: palec i kostka x,z,y co 0.2s od t")
F=J['kaito/upadek-stoi-tyl-glowa']
for i in range(9,100,5): print(round((i-9)/30,2),'bio',F[i][0],'pL',F[i][57],'pP',F[i][62],'kL',F[i][55],'kP',F[i][60])
L=K['deathHeadBack']['k'];print(K['deathHeadBack']['fps'],len(L))
for i in range(0,len(L),5): print(round(i/30,2),'bio',L[i]['Hips'],'pL',L[i]['LeftToeBase'],'pP',L[i]['RightToeBase'],'kL',L[i]['LeftLeg'],'kP',L[i]['RightLeg'])
F=J['kaito/upadek-chod-przod-tulow']
for i in range(7,20): print('chod',round((i-9)/30,2),'pP',F[i][62],'kosP',F[i][61],'kolP',F[i][60],'pL',F[i][57])
n={9:'dL',33:'dP',55:'kL',60:'kP',56:'sL',61:'sP',5:'glo',57:'pL',62:'pP'}
from collections import defaultdict
b=defaultdict(float)
for k,F in J.items():
  for t in n:
    for i in range(10,len(F)):
      v=math.dist(F[i][t],F[i-1][t]); 
      kk=(k.split('/')[1],n[t])
      if v>b[kk]: b[kk]=v
import itertools
for tk in sorted({x[0] for x in b}): print(tk,{s:round(b[tk,s],2) for s in n.values()})
print('WZOR')
m={'dL':'LeftHand','dP':'RightHand','kL':'LeftLeg','kP':'RightLeg','sL':'LeftFoot','sP':'RightFoot','glo':'Head','pL':'LeftToeBase','pP':'RightToeBase'}
for k,v in K.items(): 
  L=v['k'];print(k,{s:round(max(math.dist(L[i][j],L[i-1][j]) for i in range(1,len(L))),2) for s,j in m.items()})
print('szczyt palcow po lezeniu (bio<.3)')
for k,F in J.items():
  a=next(i for i in range(9,len(F)) if F[i][0][1]<.3)
  print(k,[round(max(f[t][1] for f in F[a:]),2) for t in(57,62)],end='; ')
for k,v in K.items():
  L=v['k'];a=next((i for i in range(len(L)) if L[i]['Hips'][2]<.3),len(L)-1);print('WZ',k,[round(max(f[t][2] for f in L[a:]),2) for t in('LeftToeBase','RightToeBase')])
