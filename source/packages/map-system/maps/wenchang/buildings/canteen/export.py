"""Run inside Blender with canteen.blend open. Export local indexed triangles."""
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
    root, = (o for o in scene.objects if o.get('campus_id') == 'blue-hall')
    assert not bpy.utils.blend_paths(absolute=True, packed=False)
    assert len(scene.timeline_markers) == 4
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
    assert abs(max(heights)-25.91) < .01
    # Sample the crown and both eaves from above.
    for x in (-19.5, -6, 7.5):
        origin = root.matrix_world @ Vector((x, 0, 30))
        hit, point, *_ = scene.ray_cast(bpy.context.evaluated_depsgraph_get(), origin, (0,0,-1))
        expected = 25.83 - 2.54*((x+6)/20)**2
        assert hit and abs(point.z-root.location.z-expected) < .09
    lines = ['// Generated from canteen.blend by export.py. Dimensions in millimetres.', 'export default [']
    for material, (points, indices) in batches.items():
        rgb = [round(c, 6) for c in material.diffuse_color[:3]]
        data = [material.name, rgb, pack('h', [n for p in points for n in p]), pack('H', indices)]
        lines.append('  ' + json.dumps(data) + ',')
    lines.append('];')
    Path(__file__).with_name('mesh.js').write_bytes(('\n'.join(lines)+'\n').encode('ascii'))
    print('Canteen checked:', len(root.children), 'parts,', sum(len(f)//3 for _, f in batches.values()), 'triangles')


if __name__ == '__main__':
    export()
