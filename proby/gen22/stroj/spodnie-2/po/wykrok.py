from pomiar2 import *
import sys
v,o=p2.dane(H+'ok.vrm');x=[x for x in o if 'Bottoms' in x[0]][0];P,T=x[2],x[5];E=np.concatenate([T[:,[0,1]],T[:,[1,2]],T[:,[2,0]]])
Q=p2.skin(v,x,{**STOI,'J_Bip_L_UpperLeg':Rx(45),'J_Bip_R_UpperLeg':Rx(-30)});l0=np.linalg.norm(P[E[:,0]]-P[E[:,1]],axis=1);l1=np.linalg.norm(Q[E[:,0]]-Q[E[:,1]],axis=1);w=l0>.004;z=np.where(w,l1/np.maximum(l0,1e-6),0);j=np.argsort(-z)[:30:2]
b=base();W=wagi=__import__('kroj_po').wagi_po(P[E[j]].reshape(-1,3)).reshape(-1,2,b['W'].shape[1]);ix=b['ix'];c=[ix['J_Bip_C_Hips'],ix['J_Bip_L_UpperLeg'],ix['J_Bip_R_UpperLeg']]
for i,k in enumerate(j): print(round(z[k],2),(l0[k]*1000).round(1),(l1[k]*1000).round(1),P[E[k,0]].round(3),P[E[k,1]].round(3),W[i,0,c].round(2),W[i,1,c].round(2))
print((z>2.5).sum())
nm={i:n for n,i in ix.items()}
for q in W[0]: k=np.argsort(-q)[:7];print([(nm[a],round(float(q[a]),3)) for a in k])
