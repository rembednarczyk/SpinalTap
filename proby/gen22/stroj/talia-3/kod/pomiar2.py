"""Pomiary spodni: krok i luz, obwody, rozciągnięcie krawędzi w pozach, paski w zgięciu, szyja i głowa."""
import os,sys
import krawiec as K
from krawiec import *
from vrmio import V
import obwody as O
p2=type(sys)('p2');exec(compile("import sys\nS=''\n"+open(G+'stroj/pomiar_po2.py').read().split('\n',1)[1].split("if __name__")[0],'p2','exec'),p2.__dict__)
from pokaz import Rx,Rz,STOI
def zgiecie(k,u=0): return {**STOI,**{f'J_Bip_{s}_UpperLeg':Rx(u) for s in 'LR'},**{f'J_Bip_{s}_LowerLeg':Rx(-k) for s in 'LR'}}
b=base();F=b['F']
for n in (sys.argv[1:] or ['wzor/v1','ok']) if __name__=="__main__" else []:
    v,o=p2.dane(H+n+'.vrm');D={k:x for x in o for k in('Tops','Bottoms','Accessory','Shoes') if k in x[0]};x=D['Bottoms'];P,T=x[2],x[5]
    print('=====',n,round(os.path.getsize(H+n+'.vrm')/1e6,2),'MB; materiały',len(v.J['materials']),'; trójkąty',sum(len(q[5]) for q in o),'; dół góry',D['Tops'][2][np.unique(D['Tops'][5])][:,1].min().round(3),'; stan',P[np.unique(T)][:,1].max().round(3))
    # krok: najniższy punkt materiału na osi, z przodu do tyłu
    E=np.concatenate([T[:,[0,1]],T[:,[1,2]],T[:,[2,0]]]);a,c=P[E[:,0]],P[E[:,1]];k=(a[:,0]*c[:,0]<=0)&(np.abs(a[:,0]-c[:,0])>1e-9);t=a[k,0]/(a[k,0]-c[k,0]);q=a[k]*(1-t[:,None])+c[k]*t[:,None];q=q[(q[:,1]>.5)&(q[:,1]<.93)];print('krok spodni',q[:,1].min().round(4),'ciało 0.8198, luz mm',round((.8198-q[:,1].min())*1000,1))
    print('biodra',max((round(O.obw(P,T,y)[0],1),round(y,2)) for y in np.arange(.78,.90,.01)),'pas .925',round(O.obw(P,T,.925)[0],1),'udo pod krokiem .74',round(O.obw(P,T,.74,1)[0],1),'kolano',round(O.obw(P,T,.52,1)[0],1),'łydka .40',round(O.obw(P,T,.40,1)[0],1))
    for nm,ps in(('STOI',p2.STOI),('wykrok (udo 45 w przód, 30 w tył)',{**STOI,'J_Bip_L_UpperLeg':Rx(45),'J_Bip_R_UpperLeg':Rx(-30)}),('głębokie kucki (udo 95 w przód)',p2.KUC),('odwrotne KUC2 (stara miara)',p2.KUC2)):
        Q=p2.skin(v,x,ps);l0=np.linalg.norm(P[E[:,0]]-P[E[:,1]],axis=1);l1=np.linalg.norm(Q[E[:,0]]-Q[E[:,1]],axis=1);w=l0>.004;z=l1[w]/l0[w];j=np.argsort(-z)[:3];print('  rozciągnięcie',nm,'p99',np.percentile(z,99).round(2),'max',z.max().round(2),'>1,5:',round((z>1.5).mean()*100,2),'%  gdzie',P[E[w][j,0]].round(3).tolist())
