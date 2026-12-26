from miga import *
for s in ('marsz','obrot'):
    q=[load(S+f'p1d-r2/v3/out/d-{s}{k}') for k in range(3)]; A=np.stack([x[0][...,3] for x in q]); world=(A>=252).all(0)
    print(s,'gra',(fl([x[1][...,:3].astype(int) for x in q])&world).sum(),end=' ')
    for L in (None,(.12,.25),(.2,.4),(.3,.5)):
        O=[np.round(255*out2(x[0],dict(shade='#433658',deep=(.01,.05),warm=(-.1,.15),floor=(.028,.06),share=.6,sh=(.15,.35)),br=brush(x[0],line=L))[0]).astype(int) for x in q]
        print(L,(fl(O)&world).sum(),end=' | ')
    print()
