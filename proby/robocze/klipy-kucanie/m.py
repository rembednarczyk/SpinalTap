import bpy,glob,os,math
from mathutils import Vector
fs=sorted(glob.glob('/root/mixamo/crouch/*.fbx'))+['/root/mixamo/Pro Rifle Pack/walk crouching forward.fbx','/root/mixamo/Pro Rifle Pack/idle crouching.fbx']
for f in fs:
    bpy.ops.wm.read_factory_settings(use_empty=True)
    try: bpy.ops.import_scene.fbx(filepath=f)
    except Exception as e: print('WYNIK',os.path.basename(f),e); continue
    sc=bpy.context.scene; a=next(o for o in bpy.data.objects if o.type=='ARMATURE')
    act=a.animation_data.action; s,e=map(int,act.frame_range); fps=sc.render.fps
    def b(n): return next(x for x in a.pose.bones if x.name.split(':')[-1]==n)
    R=[]
    for fr in range(s,e+1,max(1,(e-s)//60)):
        sc.frame_set(fr); M=a.matrix_world
        q={k:M@b(k).head for k in('Hips','Neck','Head','LeftHand','RightHand','LeftShoulder','RightShoulder','LeftForeArm','RightForeArm','LeftArm','RightArm','LeftUpLeg','RightUpLeg','LeftFoot','RightFoot')}; R.append((fr,q))
    sk=1/ (1 if max(q['Head'].z for _,q in R)<5 else 100)
    def lean(q): v=q['Neck']-q['Hips']; return math.degrees(math.acos(max(-1,min(1,v.normalized().z))))
    def elbow(q,S): u=q[S+'Arm']-q[S+'ForeArm'];v=q[S+'Hand']-q[S+'ForeArm']; return math.degrees(u.angle(v))
    h=[q['Hips'].z*sk for _,q in R]; le=[lean(q) for _,q in R]; t=(e-s)/fps
    d=(R[-1][1]['Hips']-R[0][1]['Hips'])*sk; d.z=0
    hl=[((q['LeftHand']-q['RightHand']).length)*sk for _,q in R]; hz=[q[S+'Hand'].z*sk for _,q in R for S in('Left','Right')]
    el=[elbow(q,S) for _,q in R for S in('Left','Right')]
    print('WYNIK %-28s %5.2f s, biodra %.2f-%.2f m, głowa %.2f-%.2f, droga %.2f m (%.2f m/s, x %.2f y %.2f), pochylenie %2.0f-%2.0f, łokieć %3.0f-%3.0f, dłonie wys. %.2f-%.2f, między dłońmi %.2f-%.2f'%(os.path.basename(f)[:-4],t,min(h),max(h),min(q['Head'].z*sk for _,q in R),max(q['Head'].z*sk for _,q in R),d.length,d.length/t,d.x,d.y,min(le),max(le),min(el),max(el),min(hz),max(hz),min(hl),max(hl)))
