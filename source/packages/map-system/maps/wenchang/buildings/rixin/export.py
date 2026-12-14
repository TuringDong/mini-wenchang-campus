"""Export the editable building as a synchronous, offline-friendly Three.js asset.

Coordinates are expressed along the campus survey axes from (-150, 68).
Each material owns a table of XYZ points and a list of four indices per face.
Duplicate the last index for triangles. All fields are little-endian uint16.
"""
import base64
from collections import defaultdict
import json
from pathlib import Path
import struct

import sys
import bpy
from mathutils import Matrix
sys.dont_write_bytecode = True
sys.path.insert(0, str(Path(__file__).resolve().parent))
from verify import site, X, Y, UP, verify


def encode(values):
    return base64.b64encode(struct.pack(f'<{len(values)}H', *values)).decode('ascii')


def srgb(value):
    return round(255 * (12.92 * value if value <= 0.0031308 else 1.055 * value ** (1 / 2.4) - 0.055))


def surfaces(mesh, obj_x):
    """Replace narrow round rods with crossed ribbons. Keep the circular piers."""
    polys = mesh.polygons
    i = 0
    while i < len(polys):
        face = polys[i]
        i += 1
        ids = list(face.vertices)
        n = len(ids)
        if n <= 4:
            yield face, ids
            continue
        # The architectural generator builds tubes as two caps and n side quads.
        end = list(polys[i].vertices)
        assert len(end) == n and all(len(polys[j].vertices) == 4 for j in range(i+1, i+n+1))
        lo, hi = ids[::-1], end
        if n <= 12:
            # Short balusters need just one vertical strip in the facade plane.
            if (face.center - polys[i].center).length < 0.4 and abs(face.normal.z) > .95 and abs(face.center.x + obj_x) > 16.5:
                # Orient strips toward both sides of a diagonal view.
                a = max(range(n//2), key=lambda j: abs(mesh.vertices[lo[j]].co.x - face.center.x))
                yield face, [lo[a], lo[a+n//2], hi[a+n//2], hi[a]]
                i += n + 1
                continue
            for a in (0, n // 4):
                b = a + n // 2
                yield face, [lo[a], lo[b], hi[b], hi[a]]
        else:
            step = 3 if n == 48 else 1
            for a in range(0, n, step):
                b = (a + step) % n
                yield face, [lo[a], lo[b], hi[b], hi[a]]
            for cap in (ids[::step], end[::step]):
                for j in range(2, len(cap)):
                    yield face, [cap[0], cap[j-1], cap[j]]
        i += n + 1


def export():
    verify()
    root, = (o for o in bpy.context.scene.objects
             if o.type == 'EMPTY' and o.get('campus_id') == 'track-wing')
    basis = Matrix((X, Y, UP))
    origin = site(-150, 68) + UP * root.location.z
    batches = defaultdict(list)
    for obj in sorted(root.children, key=lambda o: o.name):
        mesh = obj.data
        coords = [basis @ (obj.matrix_world @ v.co - origin) for v in mesh.vertices]
        for face, ids in surfaces(mesh, (obj.matrix_world.translation - origin).dot(X)):
            mat = mesh.materials[face.material_index]
            name = mat.name
            if '密封条' in name:
                continue
            if len(face.vertices) == 4:
                # Remove tiny fasteners and narrow pane edges at walking scale.
                if face.area < 0.003:
                    continue
                if '梯井透光玻璃' in name and (face.area < 0.14 or face.normal.x + face.normal.y < 0):
                    continue
                if '灰蓝窗玻璃' in name and face.area < 0.14:
                    continue
                if '铝合金' in name and face.area < 0.018:
                    continue
                # Only the outer pane and frame faces are visible against classroom walls.
                if '铝合金' in name or '灰蓝窗玻璃' in name:
                    x, y, _ = coords[ids[0]]
                    normal = face.normal
                    if '廊内教室门窗' in obj.name and normal.y < 0.95:
                        continue
                    if '短翼廊内' in obj.name and normal.x < 0.95:
                        continue
                    if '南门上方' in obj.name and normal.y > -0.95:
                        continue
                    if '南面与背面' in obj.name:
                        outward = (-normal.x if x < 0 else normal.x if x > 94
                                   else normal.y if y > 42 else -normal.y)
                        if outward < .95:
                            continue
            quad = [(round((coords[j].x + 4) * 500),
                     round((coords[j].y + 10) * 1000),
                     round((coords[j].z + 2) * 1000)) for j in ids]
            if len(set(quad)) < 3:
                continue
            batches[mat].append(quad if len(ids) == 4 else quad + quad[-1:])

    lines = ['// Generated from rixin.blend by export.py. See README.md.', 'export default [']
    for mat, faces in sorted(batches.items(), key=lambda item: item[0].name):
        palette = '#' + ''.join(f'{srgb(c):02x}' for c in mat.diffuse_color[:3])
        tile = next((node.inputs['Brick Width'].default_value
                     for node in mat.node_tree.nodes if node.type == 'TEX_BRICK'), 0)
        # Bound each decoded vertex table and avoid huge source lines.
        for start in range(0, len(faces), 1024):
            points = {}
            indices = [points.setdefault(pt, len(points)) for f in faces[start:start+1024] for pt in f]
            data = [palette, round(tile, 3), 'stair' if '梯井透光玻璃' in mat.name else '灰蓝窗玻璃' in mat.name,
                    encode([v for point in points for v in point]), encode(indices)]
            lines.append('  ' + json.dumps(data) + ',')
    lines.append('];')
    Path(__file__).with_name('mesh.js').write_bytes(('\n'.join(lines) + '\n').encode('ascii'))
    print('Web quads:', sum(map(len, batches.values())))


if __name__ == '__main__':
    export()
