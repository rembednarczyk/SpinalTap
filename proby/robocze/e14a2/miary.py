from lib import *
f,(kind,p,n,j,w,t,uv)=stan()
for k in('L_UpperArm','L_LowerArm','L_Hand','L_Index1','L_Index3','L_Little1','L_Thumb1','L_Thumb3','L_UpperLeg','L_LowerLeg','L_Foot','L_ToeBase','C_Neck','L_Shoulder'):
    try: print(k,f.where(k).round(4))
    except StopIteration: print(k,'brak')
print('zakres',p.min(0),p.max(0))
ax=f.where('L_UpperArm')
for s in np.arange(.14,.68,.03):
    m=(p[:,0]<0)&(abs(-p[:,0]-s)<.012)&(p[:,1]>1.1);q=p[m]
    if len(q): print('ręka s=%.2f y %.3f..%.3f z %.3f..%.3f'%(s,q[:,1].min(),q[:,1].max(),q[:,2].min(),q[:,2].max()),len(q))
for y in (.5,.48,.46,.44,.42,.40,.35,.2,.12,.1,.08,.06,.04,.02,0.005):
    m=(p[:,0]<0)&(abs(p[:,1]-y)<.012);q=p[m]
    if len(q): print('noga y=%.3f |x| %.3f..%.3f z %.3f..%.3f'%(y,-q[:,0].max(),-q[:,0].min(),q[:,2].min(),q[:,2].max()),len(q))
