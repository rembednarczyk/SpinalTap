import bpy,sys,json,os
from mathutils import Vector
a=sys.argv[sys.argv.index('--')+1:]; out=a[0]; fs=[l.rstrip('\n') for l in open(a[1])]
B=['Hips','Spine','Spine1','Spine2','Neck','Head','LeftShoulder','LeftArm','LeftForeArm','LeftHand','RightShoulder','RightArm','RightForeArm','RightHand','LeftUpLeg','LeftLeg','LeftFoot','LeftToeBase','RightUpLeg','RightLeg','RightFoot','RightToeBase']
res={}
for f in fs:
    bpy.ops.wm.read_factory_settings(use_empty=True)
    try: bpy.ops.import_scene.fbx(filepath=f,use_anim=True)
    except Exception as e: res[f]={'blad':str(e)[:200]}; continue
    arms=[o for o in bpy.data.objects if o.type=='ARMATURE']
    if not arms or not arms[0].animation_data: res[f]={'blad':'brak ruchu'}; continue
    arm=arms[0]; sc=bpy.context.scene; s,e=[int(round(x)) for x in arm.animation_data.action.frame_range]
    fps=sc.render.fps/sc.render.fps_base; pb={n.name.split(':')[-1]:n for n in arm.pose.bones}
    fr=[]
    for k in range(s,e+1):
        sc.frame_set(k); fr.append([[round(c,4) for c in (arm.matrix_world@pb[b].head)] for b in B])
    res[f]={'fps':fps,'n':len(fr),'kosci':B,'klatki':fr}
json.dump(res,open(out,'w'))
