import sys; sys.path.insert(0,__file__.rsplit('/',1)[0]); from postac import *
s,arm,mods,rep,ob=mezczyzna(False); B=rest(arm)
for k in ('L_Shoulder','L_UpperArm','L_LowerArm','L_Hand','C_Neck','C_Head','L_Thumb1','L_Thumb2','L_Index1','L_Middle1','L_Little1'): print(k,B[J+k].round(4))
body=ob['cialo']
V=np.array([body.matrix_world@v.co for v in body.data.vertices])
for o in bpy.data.objects:
    if o.type=='MESH': q=np.array([o.matrix_world@v.co for v in o.data.vertices]); print(o.name,len(q),q.min(0).round(3),q.max(0).round(3))
s,arm,mods,rep,ob=mezczyzna(False)
import postac
face=[o for o in bpy.data.objects if 'Face_00_SKIN' in o.name]
q=np.array([o.matrix_world@v.co for o in face for v in o.data.vertices]); 
for z in np.arange(1.50,1.68,.01):
    m=(abs(q[:,2]-z)<.006)&(q[:,0]>.03); 
    if m.any(): a=q[m]; print(round(z,3),'xmax',a[:,0].max().round(3),'y przy xmax',a[a[:,0].argmax(),1].round(3), 'y dla x>.07',a[a[:,0]>.07][:,1].min().round(3) if (a[:,0]>.07).any() else '',a[a[:,0]>.07][:,1].max().round(3) if (a[:,0]>.07).any() else '')
hair=[o for o in bpy.data.objects if o.type=='MESH' and 'Hair' in o.name]
tf,of=bvh(face+[ob['cialo']]); th,oh=bvh(hair); 
print('x skóry / x włosów po (y,z)')
for z in np.arange(1.46,1.70,.015):
    r=[]
    for y in np.arange(-.07,.10,.015):
        a=tf.ray_cast(Vector((.4,y,z)),Vector((-1,0,0)))[0]; b=th.ray_cast(Vector((.4,y,z)),Vector((-1,0,0)))[0]; r.append('%4s/%-4s'%(int(a.x*1000) if a else '-',int(b.x*1000) if b else '-'))
    print('%.3f'%z,' '.join(r))
s,arm,mods,rep,ob=kobieta(False); B=rest(arm)
for k in ('C_Hips','C_Spine','C_Chest','C_UpperChest','C_Neck','C_Head'): print('K',k,B[J+k].round(4))
hair=[o for o in bpy.data.objects if o.type=='MESH' and 'Hair' in o.name]; face=[o for o in bpy.data.objects if 'Face_00_SKIN' in o.name]
t,_=bvh([ob['cialo']]+face); th,_=bvh(hair)
for z in np.arange(.94,1.50,.015):
    r=[]
    for x in (0,.02,.035):
        a=t.ray_cast(Vector((x,1,z)),Vector((0,-1,0)))[0]; b=th.ray_cast(Vector((x,1,z)),Vector((0,-1,0)))[0]; r.append('%4s/%-4s'%(int(a.y*1000) if a else '-',int(b.y*1000) if b else '-'))
    print('%.3f'%z,' '.join(r))
