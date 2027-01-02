import json,math
J=json.load(open('J.json'))
d=lambda a,b:math.hypot(a[0]-b[0],a[2]-b[2])
d3=lambda a,b:math.dist(a,b)
N={0:'bio',5:'glo',9:'dL',33:'dP',55:'kL',60:'kP',56:'sL',61:'sP',57:'pL',62:'pP'}
print('take | koniec: biodra x z y, glowa x z y, kolana, kostki, palce, dlonie | przesuw palcow L P (biodra>.35) | oderwanie | max skok/klatke')
for k,F in J.items():
    R0=min(F[9][57][1],F[9][62][1],F[0][57][1],F[0][62][1])
    e=F[-1];s=[0,0]
    for i in range(10,len(F)):
        for j,t in enumerate((57,62)):
            if F[i][t][1]<.085+.02 and F[i-1][t][1]<.105 and F[i][0][1]>.35: s[j]+=d(F[i][t],F[i-1][t])
    # odrywanie: najnizszy staw w klatce
    hov=max((min(p[1] for p in F[i]),i) for i in range(10,len(F)))
    sk=max((d3(F[i][t],F[i-1][t]),i,N[t]) for i in range(10,len(F)) for t in N)
    hb=max((d3(F[i][0],F[i-1][0]),i) for i in range(10,len(F)))
    # predkosc bioder w dol
    low=min((p[1],n) for n,p in enumerate(e))
    print(f"{k:34s} bio {e[0][0]:+.2f} {e[0][2]:+.2f} y{e[0][1]:.2f} glo {e[5][0]:+.2f} {e[5][2]:+.2f} y{e[5][1]:.2f} kol {e[55][1]:.2f} {e[60][1]:.2f} kos {e[56][1]:.2f} {e[61][1]:.2f} pal {e[57][1]:.2f} {e[62][1]:.2f} dl {e[9][1]:.2f} {e[33][1]:.2f} min{low[0]:+.2f}@{low[1]} | sl {s[0]:.2f} {s[1]:.2f} | hov {hov[0]:.2f}@{hov[1]} | sk {sk[0]:.2f}@{sk[1]}{sk[2]} bio {hb[0]:.2f}@{hb[1]}")
K=json.load(open('kosci.json'))
print('WZOR')
for k,v in K.items():
    L=v['k'];s=[0,0]
    for i in range(1,len(L)):
        for j,t in enumerate(('LeftToeBase','RightToeBase')):
            a,b=L[i][t],L[i-1][t]
            if a[2]<.07 and b[2]<.07 and L[i]['Hips'][2]>.38: s[j]+=math.hypot(a[0]-b[0],a[1]-b[1])
    e=L[-1];print(k,'przesuw',[round(x,2) for x in s],'bio',e['Hips'],'glo',e['Head'],'kol',e['LeftLeg'][2],e['RightLeg'][2],'pal',e['LeftToeBase'][2],e['RightToeBase'][2],'dl',e['LeftHand'][2],e['RightHand'][2],'pal0',L[0]['LeftToeBase'][2])
