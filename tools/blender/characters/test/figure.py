"""Test figure for the view cube (ADR-0132 E1): boxes in a T pose from explicit vertex and face lists.

Blender's axes as in cube.py (z up, front -y, left +x), feet on z = 0, 1.70 m tall, arms 1.60 m across. Box
edges sit on whole centimetres, so a 1 cm shift moves each edge by a known length.
"""
import bpy

BOXES = [  # name: (x0, x1, y0, y1, z0, z1) in metres
    ('J_Bip_C_Hips', -0.16, 0.16, -0.10, 0.10, 0.80, 1.00),
    ('J_Bip_C_Chest', -0.18, 0.18, -0.11, 0.11, 1.00, 1.42),
    ('J_Bip_C_Neck', -0.05, 0.05, -0.05, 0.05, 1.42, 1.48),
    ('J_Bip_C_Head', -0.10, 0.10, -0.12, 0.11, 1.48, 1.70),
    ('J_Bip_L_UpperLeg', 0.02, 0.15, -0.07, 0.07, 0.42, 0.80),
    ('J_Bip_R_UpperLeg', -0.15, -0.02, -0.07, 0.07, 0.42, 0.80),
    ('J_Bip_L_LowerLeg', 0.03, 0.13, -0.06, 0.06, 0.06, 0.42),
    ('J_Bip_R_LowerLeg', -0.13, -0.03, -0.06, 0.06, 0.06, 0.42),
    ('J_Bip_L_Foot', 0.03, 0.13, -0.16, 0.06, 0.00, 0.06),
    ('J_Bip_R_Foot', -0.13, -0.03, -0.16, 0.06, 0.00, 0.06),
    ('J_Bip_L_UpperArm', 0.18, 0.48, -0.05, 0.05, 1.33, 1.41),
    ('J_Bip_R_UpperArm', -0.48, -0.18, -0.05, 0.05, 1.33, 1.41),
    ('J_Bip_L_LowerArm', 0.48, 0.80, -0.04, 0.04, 1.34, 1.40),
    ('J_Bip_R_LowerArm', -0.80, -0.48, -0.04, 0.04, 1.34, 1.40),
]
FACES = [(0, 3, 2, 1), (4, 5, 6, 7), (0, 1, 5, 4), (1, 2, 6, 5), (2, 3, 7, 6), (3, 0, 4, 7)]


def build():
    objs = []
    for name, x0, x1, y0, y1, z0, z1 in BOXES:
        verts = [(x0, y0, z0), (x1, y0, z0), (x1, y1, z0), (x0, y1, z0),
                 (x0, y0, z1), (x1, y0, z1), (x1, y1, z1), (x0, y1, z1)]
        me = bpy.data.meshes.new(name)
        me.from_pydata(verts, [], FACES)
        ob = bpy.data.objects.new(name, me)
        bpy.context.scene.collection.objects.link(ob)
        objs.append(ob)
    return objs
