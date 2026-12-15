"""Run inside Blender with art.blend open. Export local indexed triangles."""
import base64
import json
from pathlib import Path
import struct

import bpy
from mathutils import Vector


def pack(fmt, data):
    return base64.b64encode(struct.pack(f'<{len(data)}{fmt}', *data)).decode('ascii')


def export():
    scene = bpy.context.scene
    root, = (o for o in scene.objects if o.get('campus_id') == 'far-wing')
    assert not bpy.utils.blend_paths(absolute=True, packed=False)
    assert len(scene.timeline_markers) == 4
    assert all(any(o.name.endswith(c) for o in root.children) for c in '艺术楼')
    batches = {}
    heights = []
    for obj in sorted(root.children, key=lambda o: o.name):
        mesh = obj.data
        assert not mesh.validate(), obj.name
        transform = root.matrix_world.inverted() @ obj.matrix_world
        vertices = []
        for vertex in mesh.vertices:
            x, y, z = transform @ vertex.co
            vertices.append(tuple(round(v*1000) for v in (x, z, -y)))
            heights.append(z)
        for tri in mesh.loop_triangles:
            material = mesh.materials[tri.material_index]
            points, indices = batches.setdefault(material, ({}, []))
            xyz = [vertices[i] for i in tri.vertices]
            if len(set(xyz)) == 3:
                indices.extend(points.setdefault(v, len(points)) for v in xyz)
    assert abs(max(heights)-21.96) < .01
    # Check the entrance along the centreline, including the shaded landing.
    for i in range(8):
        depth = 4.375-.35*i if i < 7 else 0
        origin = root.matrix_world @ Vector((0, -depth, 3.8))
        hit, point, *_ = scene.ray_cast(bpy.context.evaluated_depsgraph_get(), origin, (0,0,-1))
        assert hit and abs(point.z-root.location.z-.15*min(i+1,7)) < .005, i
    lines = ['// Generated from art.blend by export.py. Dimensions in millimetres.', 'export default [']
    for material, (points, indices) in batches.items():
        rgb = [round(c, 6) for c in material.diffuse_color[:3]]
        data = [material.name, rgb, pack('h', [n for p in points for n in p]), pack('H', indices)]
        lines.append('  ' + json.dumps(data) + ',')
    lines.append('];')
    Path(__file__).with_name('mesh.js').write_bytes(('\n'.join(lines)+'\n').encode('ascii'))
    print('Art checked:', len(root.children), 'parts,', sum(len(f)//3 for _, f in batches.values()), 'triangles')


if __name__ == '__main__':
    export()
