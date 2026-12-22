import sys,numpy as np,pickle
from pomiar2 import *
a=pickle.load(open('wzor/v1.pkl','rb'));b=pickle.load(open('ok.pkl','rb'));print(type(a),list(a)[:12])
def r(x,y,n,d=0):
    if type(x)!=type(y): print(n,'typ');return
    if isinstance(x,dict):
        for k in x: 
            if k in y: r(x[k],y[k],f'{n}.{k}',d+1)
            else: print(n,k,'brak')
    elif isinstance(x,(list,tuple)):
        if len(x)!=len(y): print(n,'len',len(x),len(y));return
        for i,(p,q) in enumerate(zip(x,y)): r(p,q,f'{n}[{i}]',d+1)
    elif isinstance(x,np.ndarray):
        print(n,x.shape,'IDENTYCZNE' if x.shape==y.shape and np.array_equal(x,y) else ('max roznica %.4f'%np.abs(x.astype(float)-y.astype(float)).max() if x.shape==y.shape else f'ksztalt {y.shape}'))
r(a,b,'')
