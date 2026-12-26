from sim import *
for n in sys.argv[1:]:
    i,o=load(n); a=i[...,:3]/255.; g0=grade(a); g1=grade(o[...,:3]/255.); w=brushed(i[...,3].astype(float))>0
    print(n); print(' P1b ',st(g0)); print(' v1  ',st(g1)); fg=np.array(Image.open(n+'.png').convert('RGB'))/255.; print(' png ',st(fg))
