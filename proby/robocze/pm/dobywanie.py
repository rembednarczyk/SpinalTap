import bpy,sys,glob
fs=sys.argv[sys.argv.index('--')+1:]
for f in fs:
    bpy.ops.wm.read_factory_settings(use_empty=True)
    bpy.ops.import_scene.fbx(filepath=f)
    arm=[o for o in bpy.data.objects if o.type=='ARMATURE'][0]
    sc=bpy.context.scene
    a=arm.animation_data.action; s,e=map(int,a.frame_range)
    fps=sc.render.fps/sc.render.fps_base
    b={n.name.split(':')[-1]:n for n in arm.pose.bones}
    print('KLIP',f.split('/')[-1],'klatki',s,e,'fps',fps,'czas %.2f s'%((e-s)/fps))
    W=lambda n:arm.matrix_world@b[n].head
    for k in range(s,e+1,max(1,(e-s)//16)):
        sc.frame_set(k)
        h=W('Hips'); c=W('Spine2'); lft=(W('LeftArm')-W('RightArm')).normalized()
        from mathutils import Vector
        up=Vector((0,0,1)); fwd=lft.cross(up)
        r=[]
        for n in('RightHand','LeftHand'):
            d=W(n)-h; r.append('%s w bok %+.2f przod %+.2f gora %+.2f'%(n[0],d.dot(lft),d.dot(fwd),d.z))
        print('  %.2f s'%((k-s)/fps),' | '.join(r), 'biodra %.2f'%h.z)
