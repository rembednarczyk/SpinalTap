import bpy
for f in('/root/mixamo/crouch/Crouch Death.fbx','/root/mixamo/crouch/Crouched Walking.fbx'):
    bpy.ops.wm.read_factory_settings(use_empty=True); bpy.ops.import_scene.fbx(filepath=f)
    sc=bpy.context.scene;a=next(o for o in bpy.data.objects if o.type=='ARMATURE');s,e=map(int,a.animation_data.action.frame_range)
    for fr in(s,(s+e)//3,(s+e)//2,e):
        sc.frame_set(fr);M=a.matrix_world;b=lambda n:M@next(x for x in a.pose.bones if x.name.split(':')[-1]==n).head
        up=b('Neck')-b('Hips');r=b('RightUpLeg')-b('LeftUpLeg');front=up.cross(r).normalized()
        print('WYNIK',f[-20:-4],fr,'biodra',[round(x,2) for x in b('Hips')],'głowa',[round(x,2) for x in b('Head')],'przód ciała',[round(x,2) for x in front])
