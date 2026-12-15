"""Run in background Blender with rixin.blend loaded. Never saves the scene."""

import math

import bpy
from mathutils import Vector
from mathutils.bvhtree import BVHTree


# Snapshot of track-wing in core/layout.js and the site transform in core/plan.js.
# Blender keeps the site's X axis, negates Z for Y, and uses Z for elevation.
RING = [
    (-150, 68), (-151, 22), (-136, 22), (-135, 52), (-124, 52),
    (-124, 48.4), (-115, 48.4), (-115, 52), (-90, 51), (-90, 47.4),
    (-81, 47.4), (-81, 51), (-56, 51), (-56, 64),
]
X = Vector((math.sin(-0.46), -math.cos(-0.46), 0))
Y = Vector((math.cos(-0.46), math.sin(-0.46), 0))
UP = Vector((0, 0, 1))


def site(u, v):
    return X * (u - 67) - Y * (v - 15) + Vector((0, 10, 0))


def verify():
    scene = bpy.context.scene
    root, = (obj for obj in scene.objects
             if obj.type == 'EMPTY' and obj.get('campus_id') == 'track-wing')
    assert not bpy.data.libraries and not bpy.utils.blend_paths(absolute=True, packed=False)
    assert all(image.packed_file for image in bpy.data.images if image.type == 'IMAGE')
    for frame in range(1, 9):
        scene.frame_set(frame)
        assert scene.camera.name.startswith(f'RX{frame:02}'), frame

    vertices, faces = [], []
    for obj in root.children:
        assert obj.type == 'MESH' and not obj.data.validate(), obj.name
        start = len(vertices)
        vertices.extend(obj.matrix_world @ vert.co for vert in obj.data.vertices)
        faces.extend(tuple(start + i for i in face.vertices) for face in obj.data.polygons)

    # Compare in plan, ignoring roof and foundation height.
    points = {tuple(round(value, 3) for value in pt.xy) for pt in vertices}
    for uv in RING:
        target = site(*uv).xy
        assert min(math.dist(point, target) for point in points) < 0.002, uv

    # Count full wooden door leaves along the track, excluding the short return.
    for storey in range(2, 7):
        facade, = (o for o in root.children if f'{storey}F · 廊内教室门窗' in o.name)
        doors = []
        for f in facade.data.polygons:
            if '浅色木门' in facade.data.materials[f.material_index].name and f.normal.y > .95:
                doors.append((facade.matrix_world @ f.center - site(*RING[0])).dot(X))
        if storey == 6:
            assert len(doors) == 4 and all(35 < x < 60 for x in doors), doors
            continue
        assert len(doors) == 10, doors
        assert [sum(a < x < b for x in doors) for a,b in [(15,26),(35,60),(69,94)]] == [2,4,4]
        rail, = (o for o in root.children if f'{storey}F · 折线挑廊' in o.name)
        for vertex in rail.data.vertices:
            delta = rail.matrix_world @ vertex.co - site(*RING[0])
            if delta.dot(X) < 17 and delta.dot(Y) > 17.8:
                assert abs(delta.dot(X) + (delta.dot(Y)-16) / 30 - 15) < .16
    for shaft in ('西梯井','东梯井','短翼北梯井'):
        runs = [o for o in root.children if shaft in o.name and '双跑' in o.name]
        assert len(runs) == (4 if shaft == "短翼北梯井" else 5), shaft
        for run in runs:
            steps = sorted((run.matrix_world @ f.center).z for f in run.data.polygons
                           if f.normal.z > .99 and .31 < f.area < .45)
            assert len(steps) == 20, run.name
            assert all(abs(b-a-3.65/20) < .001 for a,b in zip(steps,steps[1:]))
    tree = BVHTree.FromPolygons(vertices, faces)
    origin = site(*RING[0]) + UP * root.location.z

    def point(x, y, height):
        # The gate facade skews by 4 m along the 94 m wing.
        if y > 14:
            return origin + X*x + Y*(y+2) + UP*height
        skew = 4 * x / 94
        return origin + X * x + Y * (skew + y * (16 - skew) / 14) + UP * height

    def floor(x, y, height):
        hit = tree.ray_cast(point(x, y, height), -UP, height)[0]
        assert hit is not None, (x, y, height)
        return hit.z - origin.z

    # The middle roof is one full storey above the two wings.
    for x, y in [(19, 6), (78, 6), (8, 30)]:
        assert abs(floor(x, y, 28) - 18.34) < .01
    assert abs(floor(47, 6, 28) - 22.405) < .01
    # Direct access from the short wing across the west gallery to the landing.
    for i in range(5):
        z = .09 + 3.65*i
        for x in (13.5, 15.3, 20, 25.6, 26.6):
            surface = .103 if i == 0 and x > 21.82 else z
            assert abs(floor(x, 14.8, z+1) - surface) < .002, (i, x)
        assert tree.ray_cast(point(13.5, 14.8, z+1), X, 13.1)[0] is None, i

    for x in (32.1, 33, 34, 35, 35.3, 36, 37, 38, 38.5):
        for height in (0.2, 0.83, 1.65, 2.25):
            assert tree.ray_cast(point(x, -3, height), Y, 22)[0] is None, (x, height)

    # Each profile starts on grade, crosses four risers and ends in a level 1F lobby.
    offsets = (-0.18, 0.18, 0.54, 0.90, 1.26, 2.1, 3.5, 4.1, 4.65, 5.6, 6.85)
    for foot, direction in ((26.32, -1), (44.68, 1)):
        for y in (2.44, 4.15, 6.02):
            for i, offset in enumerate(offsets):
                x = foot + offset * direction
                z = floor(x, y, 2.9)
                expected = 0.103 + min(i, 4) * 0.135
                assert abs(z - expected) < 0.002, (x, y, z, expected)
                assert tree.ray_cast(point(x, y, z + 0.05), UP, 2.15)[0] is None, (x, y)
        # Check both former stair openings from above the second-floor slab.
        for y in (0.75, 1.65, 2.7, 3.85, 4.95, 6.04, 6.64):
            for offset in (1, 2, 3.15):
                x = foot + direction * offset
                assert abs(floor(x, y, 4.4) - 3.74) < 0.002, (x, y)

    print('Rixin OK: 3 stairwells, 5 west connections, 14 anchors, 4 x (2+4+4) + central 6F, 8 cameras, 36 passage rays, 6 stair profiles, 42 slab samples.')


if __name__ == '__main__':
    assert bpy.app.background and __debug__, 'Use background Blender with assertions enabled'
    verify()
