"""Small parametric modelling tools. Local coordinates are millimetres, Z up."""

from itertools import pairwise
from math import cos, pi, sin, tau

import bmesh
import bpy
from mathutils import Vector

ZERO = (0, 0, 0)
FRONT = (pi / 2, 0, 0)
BACK = (pi / 2, 0, pi)
RIGHT = (pi / 2, 0, pi / 2)


def linear(rgb):
    def channel(x):
        x /= 255
        return x / 12.92 if x <= 0.04045 else ((x + 0.055) / 1.055) ** 2.4

    return tuple(channel(x) for x in bytes.fromhex(rgb))


def mat(name, rgb, rough=0.45, metal=0, glow=0, alpha=1):
    existing = bpy.data.materials.get(name)
    if existing:
        return existing
    m = bpy.data.materials.new(name)
    m.use_nodes = True
    m.use_backface_culling = True
    bsdf = m.node_tree.nodes.get("Principled BSDF")
    rgba = (*linear(rgb), alpha)
    m.diffuse_color = rgba
    bsdf.inputs["Base Color"].default_value = rgba
    bsdf.inputs["Roughness"].default_value = rough
    bsdf.inputs["Metallic"].default_value = metal
    if glow:
        bsdf.inputs["Emission Color"].default_value = rgba
        bsdf.inputs["Emission Strength"].default_value = glow
    if alpha != 1:
        m.surface_render_method = "BLENDED"
        bsdf.inputs["Alpha"].default_value = alpha
    return m


def attach(parent, name, data=None, at=ZERO, rot=ZERO):
    obj = bpy.data.objects.new(name, data)
    collection = parent.users_collection[0] if parent else bpy.context.collection
    collection.objects.link(obj)
    obj.parent = parent
    obj.location = at
    obj.rotation_euler = rot
    if not data:
        obj.empty_display_size = 2
    return obj


def group(parent, name, at=ZERO, rot=ZERO):
    return attach(parent, name, None, at, rot)


def bevel(obj, width, segments=3):
    if width > 0:
        mod = obj.modifiers.new("Edge radius", "BEVEL")
        mod.limit_method = "ANGLE"
        mod.width = width
        mod.segments = segments
        mod.harden_normals = True
        mod = obj.modifiers.new("Planar highlights", "WEIGHTED_NORMAL")
        mod.keep_sharp = True
    return obj


def mesh(
    parent,
    name,
    material,
    vertices,
    faces,
    at=ZERO,
    rot=ZERO,
    smooth=False,
    closed=False,
    edges=0,
    segments=3,
):
    geo = bpy.data.meshes.new(name)
    geo.from_pydata(vertices, [], faces)
    if closed:
        bm = bmesh.new()
        bm.from_mesh(geo)
        bmesh.ops.recalc_face_normals(bm, faces=bm.faces[:])
        bm.to_mesh(geo)
        bm.free()
    if material:
        geo.materials.append(material)
    if smooth:
        for f in geo.polygons:
            f.use_smooth = True
    return bevel(attach(parent, name, geo, at, rot), edges, segments)


def loft(parent, name, m, rows, caps=True, **kwargs):
    """Loft closed contours of equal length in any plane."""
    n = len(rows[0])
    end = (len(rows) - 1) * n
    faces = []
    for i in range(0, end, n):
        for j in range(n):
            a, b = i + j, i + (j + 1) % n
            faces.append((a, b, b + n, a + n))
    if caps:
        faces += [tuple(reversed(range(n))), tuple(range(end, end + n))]
    obj = mesh(parent, name, m, [p for row in rows for p in row], faces, closed=caps, **kwargs)
    if caps:
        obj.data.polygons[-1].use_smooth = obj.data.polygons[-2].use_smooth = False
    return obj


def rect(w, d, r, steps=6):
    x, y = w / 2, d / 2
    if not r:
        return [(x, y), (-x, y), (-x, -y), (x, -y)]
    r = min(r, x - 0.001, y - 0.001)
    corners = [(x - r, y - r), (r - x, y - r), (r - x, r - y), (x - r, r - y)]
    return [
        (a + r * cos(t), b + r * sin(t))
        for i, (a, b) in enumerate(corners)
        for j in range(steps + 1)
        for t in [(i + j / steps) * pi / 2]
    ]


def extrude(parent, name, m, points, z0, z1, **kwargs):
    return loft(parent, name, m, [[(x, y, z) for x, y in points] for z in (z0, z1)], **kwargs)


def block(parent, name, m, at, size, radius=0, edge=0, rot=ZERO, steps=5, segments=3):
    w, d, h = size
    return extrude(
        parent,
        name,
        m,
        rect(w, d, radius, steps),
        -h / 2,
        h / 2,
        at=at,
        rot=rot,
        smooth=bool(radius),
        edges=edge,
        segments=segments,
    )


def lathe(parent, name, m, at, profile, n=40, rot=ZERO):
    """Revolve a (radius, height) section, from the bottom to the top."""
    verts, rings, faces = [], [], []
    for radius, z in profile:
        ring = []
        for i in range(n if radius else 1):
            a = i * tau / n
            ring.append(len(verts))
            verts.append((cos(a) * radius, sin(a) * radius, z))
        rings.append(ring)
    for low, high in pairwise(rings):
        for i in range(n):
            face = (
                low[i % len(low)],
                low[(i + 1) % len(low)],
                high[(i + 1) % len(high)],
                high[i % len(high)],
            )
            faces.append(tuple(dict.fromkeys(face)))
    return mesh(parent, name, m, verts, faces, at, rot, smooth=True)


def disk(parent, name, m, at, radius, h, edge=0, n=28, rot=ZERO):
    half = h / 2
    if edge:
        e = min(edge, half * 0.95, radius * 0.9)
        outline = [
            (radius - e, -half),
            (radius - 0.28 * e, -half + 0.28 * e),
            (radius, e - half),
            (radius, half - e),
            (radius - 0.28 * e, half - 0.28 * e),
            (radius - e, half),
        ]
    else:
        outline = [(radius, -half), (radius, half)]
    return lathe(parent, name, m, at, [(0, -half), *outline, (0, half)], n, rot)


def ring(parent, name, m, at, radius, tube, n=32, k=6, rot=ZERO):
    profile = [(radius + tube * cos(i * tau / k), tube * sin(i * tau / k)) for i in range(k + 1)]
    return lathe(parent, name, m, at, profile, n, rot)


def stroke(parent, name, m, points, radius, loop=False, sides=6):
    """Circular swept wire, including closed button marks without end caps."""
    pts = [Vector(p) for p in points]
    rows = []
    normal = None
    for i, p in enumerate(pts):
        prev = pts[i - 1] if loop or i else p
        nxt = pts[(i + 1) % len(pts)] if loop or i < len(pts) - 1 else p
        tangent = ((p - prev).normalized() + (nxt - p).normalized()).normalized()
        if normal is None:
            normal = Vector((0, 0, 1) if abs(tangent.z) < 0.95 else (0, 1, 0))
        binormal = tangent.cross(normal).normalized()
        normal = binormal.cross(tangent)
        rows.append(
            [
                p + radius * (normal * cos(tau * j / sides) + binormal * sin(tau * j / sides))
                for j in range(sides)
            ]
        )
    if loop:
        rows.append(rows[0])
    return loft(parent, name, m, rows, caps=not loop, smooth=True)


def text(parent, label, m, at, size, rot=ZERO, thickness=0, spacing=1):
    curve = bpy.data.curves.new(label, "FONT")
    curve.body = label
    curve.align_x = "CENTER"
    curve.align_y = "CENTER"
    curve.size = size
    curve.extrude = thickness
    curve.resolution_u = 3
    curve.space_character = spacing
    curve.materials.append(m)
    return attach(parent, label, curve, at, rot)


def subtract(body, cutters):
    """Keep editable booleans in the blend. Exclude the cutters from glTF."""
    for tool in cutters:
        mod = body.modifiers.new(tool.name, "BOOLEAN")
        mod.operation = "DIFFERENCE"
        mod.solver = "EXACT"
        mod.object = tool
        tool.display_type = "WIRE"
        tool.hide_render = True
        tool.hide_set(True)


def spline(knots, steps=4):
    """Cubic interpolation through measured sections, with open ends."""
    padded = [knots[0], *knots, knots[-1]]
    for i in range(len(knots) - 1):
        for j in range(steps):
            t = j / steps
            yield tuple(
                b + 0.5 * t * ((c - a) + t * ((2 * a - 5 * b + 4 * c - d) + t * (3 * (b - c) + d - a)))
                for a, b, c, d in zip(*padded[i : i + 4], strict=True)
            )
    yield knots[-1]


def usb(parent, m, at, rot=ZERO):
    port = group(parent, "USB-C", at, rot)
    block(port, "Port rim", m, ZERO, (9.2, 3.7, 0.4), 1.82, 0.12)
    block(port, "Cavity", mat("Recess", "10121a"), (0, 0, 0.19), (8.5, 3, 0.22), 1.47)
    block(
        port, "Tongue", mat("Contact insert", "737684"), (0, 0, 0.36), (6.5, 0.63, 0.22), 0.3, 0.08, steps=3
    )
