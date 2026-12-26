import json,numpy as np,sys
for n in sys.argv[1:]:
    j=json.load(open(n+'.json')); w,h=j['w'],j['h']; f=lambda e: np.fromfile(n+e,np.uint8).reshape(h,w,4).astype(int)
    i,o=f('.in.rgba'),f('.out.rgba'); al=i[...,3]; d=abs(i-o)[...,:3].max(2)>0; fig=(al>=219)&(al<=227); cl=fig|(al==253)|(al==0)
    print(n.split('/')[-1],'postać',int((d&fig).sum()),'/',int(fig.sum()),'czyste',int((d&cl).sum()),'/',int(cl.sum()))
