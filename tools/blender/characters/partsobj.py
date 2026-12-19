"""Blender objects of a character's parts (ADR-0132 pkt 6, E2): one object a part, no colour, no texture.

Each object is named by its bone (`body.object_name`), carries `part`, `bone`, `role` and `style` as custom
properties (glTF extras of the node) and one material named by its role, in one neutral grey for every role: the
colour comes later from the projection of the views (E6). Meshes come from explicit vertex and face lists
(`body.build`), never from Blender's primitives.
"""
import json

import bpy

import body

NEUTRAL = (0.5, 0.5, 0.5, 1.0)


def role_material(role):
    m = bpy.data.materials.get(role)
    if m is None:
        m = bpy.data.materials.new(role)
        m.diffuse_color = NEUTRAL
    return m


def make(parts, collection):
    """Objects of `body.build`'s parts, linked to `collection`, in the parts' order."""
    out = []
    for p in parts:
        me = bpy.data.meshes.new(p['name'])
        verts = [tuple(float(x) for x in v) for v in p['verts']]
        me.from_pydata(verts, [], [tuple(int(i) for i in f) for f in p['faces']])
        me.validate()
        me.materials.append(role_material(p['role']))
        ob = bpy.data.objects.new(p['name'], me)
        for key in ('id', 'bone', 'role', 'style', 'side'):
            ob['part' if key == 'id' else key] = p[key]
        collection.objects.link(ob)
        out.append(ob)
    return out


def build_card(path, style, collection):
    """Objects of the character card at `path` (JSON) in `style` (None: the card's bare template)."""
    with open(path, encoding='utf-8') as fh:
        card = json.load(fh)
    return make(body.build(card, style), collection)
