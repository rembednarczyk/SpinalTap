import bpy,sys,json
from mathutils import Vector
R={}
for f in ['weapons/Rifle Put Away','weapons/Drawing Gun','Pro Melee Axe Pack/unarmed equip over shoulder','Pro Melee Axe Pack/standing disarm over shoulder','Pro Melee Axe Pack/unarmed equip underarm','Pro Melee Axe Pack/standing disarm underarm']:
    bpy.ops.wm.read_factory_settings(use_empty=True)
    bpy.ops.import_scene.fbx(filepath='/root/mixamo/'+f+'.fbx')
    arm=[o for o in bpy.data.objects if o.type=='ARMATURE'][0]; sc=bpy.context.scene
    s,e=map(int,arm.animation_data.action.frame_range); fps=sc.render.fps/sc.render.fps_base
    b={n.name.split(':')[-1]:n for n in arm.pose.bones}; W=lambda n:arm.matrix_world@b[n].head
    rows=[]
    for k in range(s,e+1):
        sc.frame_set(k); sh=W('RightArm'); right=(sh-W('LeftArm')); right.z=0; right.normalize(); up=Vector((0,0,1)); fwd=up.cross(right)
        L=(W('RightForeArm')-sh).length+(W('RightHand')-W('RightForeArm')).length
        q=lambda v:[round(v.dot(a)/L,4) for a in(right,up,fwd)]
        h=W('RightHand'); d=lambda n:[round(x,3) for x in (lambda v:[v.dot(right),v.dot(up),v.dot(fwd)])((W(n)-h).normalized())]
        rows.append([q(W('RightForeArm')-sh),q(h-sh),d('RightHandMiddle1'),d('RightHandThumb2'),q(W('LeftHand')-sh)])
    R[f]={'fps':fps,'rows':rows,'L':L}
json.dump(R,open('/tmp/claude-0/s/999399459739/scratchpad/pm/dobycie/klipy.json','w'))
