import bpy,sys,json
a=sys.argv[sys.argv.index('--')+1:]
R='/root/mixamo/';out={}
F={'deathHeadBack':'Pro Rifle Pack/death from back headshot.fbx','deathRight':'Pro Rifle Pack/death from right.fbx','deathCrouch':'Pro Rifle Pack/death crouching headshot front.fbx','deathCrouchFront':'crouch/Crouch Death.fbx','deathFront':'zycie/Death.fbx','deathBack':'zycie/Death From The Back.fbx'}
for k,f in F.items():
    bpy.ops.wm.read_factory_settings(use_empty=True)
    try: bpy.ops.import_scene.fbx(filepath=R+f)
    except Exception as e: print('ERR',k,e);continue
    s=[o for o in bpy.data.objects if o.type=='ARMATURE'][0];sc=bpy.context.scene
    fr=s.animation_data.action.frame_range;L=[]
    for i in range(int(fr[0]),int(fr[1])+1):
        sc.frame_set(i);d={}
        for b in s.pose.bones:
            n=b.name.split(':')[-1]
            if 'Thumb' in n or 'Index' in n or 'Middle' in n or 'Ring' in n or 'Pinky' in n: continue
            m=s.matrix_world@b.head;d[n]=[round(v,4) for v in m]
        L.append(d)
    out[k]={'fps':sc.render.fps,'k':L};print(k,sc.render.fps,len(L))
json.dump(out,open(a[0],'w'))
