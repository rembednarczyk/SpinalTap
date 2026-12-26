from sim import *
P=dict(shade='#6a4f78',share=.45,sh=(.012,.05),floor=(.035,.10),line=(.12,.25),deep=(.01,.05),until=.3)
for n in sys.argv[1:]:
    i,o=load(n); w=brushed(i[...,3].astype(float))>0
    print(n); print(' P1b ',st(i[...,:3]/255.)); print(' v1  ',st(o[...,:3]/255.)); r,_=out2(i,P); print(' v2  ',st(r)); save('out/v2-'+n.split('/')[-1]+'.png',o[...,:3]/255.,r)
