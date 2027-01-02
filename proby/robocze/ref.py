import bpy,json,glob,os
D="/root/mixamo/Pro Rifle Pack/"
out={}
for n in ["forward","forward right","right","backward right","backward","backward left","left","forward left","T90 left","T90 right"]:
    f=D+("crouching turn 90 "+n[4:] if n[0]=="T" else "walk crouching "+n)+".fbx"
    bpy.ops.wm.read_factory_settings(use_empty=True)
    bpy.ops.import_scene.fbx(filepath=f)
    arm=[o for o in bpy.data.objects if o.type=="ARMATURE"][0]
    a=arm.animation_data.action; s,e=map(int,a.frame_range)
    fr=[]
    for i in range(s,e+1):
        bpy.context.scene.frame_set(i)
        d={}
        for b in arm.pose.bones:
            k=b.name.split(":")[-1]
            if k in("Hips","Spine2","Head","HeadTop_End","LeftUpLeg","LeftLeg","LeftFoot","LeftToeBase","LeftToe_End","RightUpLeg","RightLeg","RightFoot","RightToeBase","RightToe_End","LeftArm","LeftForeArm","LeftHand","RightArm","RightForeArm","RightHand"):
                d[k]=list(arm.matrix_world@b.head)
        fr.append(d)
    out[n]={"fps":bpy.context.scene.render.fps,"fr":fr}
json.dump(out,open("/tmp/claude-0/-home-user/ddc6f520-6741-5c4a-a4fb-ad093091508f/scratchpad/k/ref.json","w"))
