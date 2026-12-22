import sys,time; sys.path.insert(0,__file__.rsplit('/',1)[0]); from scena import *
t=time.time(); rows=[]
for f in ('ganger.vrm','base-female.vrm'):
    s=setup(); arm,ms=load(f)
    W=arm.matrix_world
    for b in ('J_Bip_C_Hips','J_Bip_C_Spine','J_Bip_C_Chest','J_Bip_C_UpperChest','J_Bip_C_Neck','J_Bip_C_Head','J_Bip_L_Shoulder','J_Bip_L_UpperArm','J_Bip_L_LowerArm','J_Bip_L_Hand','J_Bip_L_Index1','J_Bip_L_Index3_end','J_Bip_L_Thumb1','J_Bip_L_Little1'):
        print(b,[round(x,3) for x in W@arm.data.bones[b].head_local])
    r=[]
    for az in (0,45,180): look(s,(0,0,.88),az,6,500,760); r.append(shot(s)); print('t',time.time()-t)
    for o in ms:
        for i,m in enumerate(o.data.materials):
            if 'Tops' in m.name: m.node_tree.nodes['Material Output'].inputs[0].links and o.data.polygons
    # bez ubrania: co jest pod spodem
    import bmesh
    for o in ms:
        idx=[i for i,m in enumerate(o.data.materials) if 'CLOTH' in m.name]
        bm=bmesh.new(); bm.from_mesh(o.data); bmesh.ops.delete(bm,geom=[x for x in bm.faces if x.material_index in idx],context='FACES'); bm.to_mesh(o.data); bm.free()
    look(s,(0,0,.88),180,6,500,760); r.append(shot(s)); rows.append(r)
sheet(rows,D+'obiegi/o0_baza.png'); print('razem',time.time()-t)
