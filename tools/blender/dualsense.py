"""White DualSense. Sculpt the two sides of the chassis from shared sections."""

from math import atan, cos, pi, sin, tau

import bmesh
import bpy
from geometry import (
    BACK,
    FRONT,
    ZERO,
    block,
    disk,
    extrude,
    group,
    lathe,
    loft,
    mat,
    mesh,
    rect,
    ring,
    spline,
    stroke,
    text,
    usb,
)
from sony import ps_mark

# Each section follows the dark centre, the white wing and the lower case.
# Y at the two edges diverges near the inside bend of the grip. This makes
# a continuous curve from the headset jack to the ends of the handles.
# y, colour break X, outside X, crown Z, bottom Z, inside X/Y, inner top / bottom
SECTIONS = [
    (48.8, 32.0, 46.4, 41.0, 24.8, 0, 48.8, 43.2, 24.8),
    (47.9, 33.1, 53.0, 46.4, 18.7, 0, 48.1, 47.5, 21.0),
    (46.2, 33.0, 59.0, 49.1, 14.0, 0, 46.6, 50.0, 18.6),
    (42.4, 32.5, 63.1, 51.3, 10.4, 0, 42.9, 51.0, 17.1),
    (34, 30.7, 66.7, 52.6, 8.8, 0, 34, 51.7, 15.4),
    (23.6, 28.9, 70.8, 51.8, 7.4, 0, 23.6, 51, 14.2),
    (18, 28.2, 72.7, 51, 6.4, 0, 18, 50.4, 13.6),
    (14, 28.4, 73.9, 50.55, 5.7, 0, 14, 49.9, 13.6),
    (10, 30.0, 75.0, 50.2, 5.0, 0, 10, 49.5, 13.7),
    (6.2, 33.9, 76.0, 49.7, 4.4, 0, 6.2, 49.1, 14.1),
    (0, 39.2, 77.4, 48.6, 3.3, 0, 0, 48.2, 14.7),
    (-6, 43, 78.5, 47.4, 2.4, 0, -6, 47.1, 15.7),
    (-10, 45.1, 79, 46.5, 1.8, 0, -10, 46.1, 17.3),
    (-13, 46.7, 79.4, 45.8, 1.4, 0, -13, 44.8, 19.4),
    (-15.3, 47.9, 79.65, 45.1, 1.0, 0, -15.3, 42.1, 22.3),
    (-16.8, 48.6, 79.76, 44.7, 0.8, 0, -16.4, 39.1, 25.8),
    (-18.6, 49.45, 79.9, 44.1, 0.61, 10, -16.5, 39.1, 25.6),
    (-20.8, 50.4, 80, 43.4, 0.4, 21, -16.69, 39.1, 25.3),
    (-23, 51.4, 79.98, 42.6, 0.23, 30.4, -16.3, 38.3, 24.7),
    (-25.6, 52.5, 79.96, 41.6, 0.13, 35.3, -16.2, 36.9, 23.2),
    (-28.2, 53.6, 79.81, 40.5, 0.03, 39.7, -18.25, 35.4, 21),
    (-32.3, 55.2, 79.35, 38.6, 0, 44.5, -23, 33.6, 18.5),
    (-37.3, 57.15, 78.53, 35.9, 0.41, 48.4, -30, 30.8, 15.8),
    (-42.6, 59.0, 77.1, 32.6, 1.44, 52.45, -39, 27.5, 13.1),
    (-47.5, 60.82, 75.1, 28.3, 3.53, 55.8, -46.9, 23.6, 10.8),
    (-51, 62.16, 72, 23.6, 6.6, 57.6, -51.1, 19.3, 10),
    (-52.5, 63.7, 69.1, 19.8, 9.1, 60.2, -52.65, 16.4, 11.8),
    (-53, 64.3, 66.4, 16.7, 12.6, 62.9, -53, 15.4, 13.8),
    (-53.12, 64.55, 64.88, 14.93, 14.48, 64.36, -53.11, 14.78, 14.58),
]


def grip_contour(section):
    y, split, outer, high, low, inside, iy, iz, floor = section
    inside = max(0, inside)
    mid = (high + low) * 0.5
    thick = high - low
    width = outer - split

    def inner(u, z):
        return (inside + (split - inside) * u, iy + (y - iy) * u, z)

    def wing(u, z):
        return (split + width * u, y, z)

    # Merge the centre plane smoothly. At the sides, curl tightly around
    # the inside edge and leave an opening for each hand.
    curl = min(1, inside / 39)

    def crown(u, v):
        t = min(1, u / 0.72)
        a = t * t * (3 - 2 * t)
        return inner(u, iz + (high - iz) * ((1 - curl) * a + curl * v))

    def belly(u, v):
        t = min(1, max(0, (u - 0.09) / 0.91))
        a = 1 - t * t * (3 - 2 * t)
        return inner(u, low + (floor - low) * (a * (1 - curl) + v * curl))

    # Rolled edge, shadow reveal between the two colours and parting line.
    return [
        inner(0, iz),
        crown(0.075, 0.52),
        crown(0.19, 0.84),
        crown(0.37, 0.953),
        crown(0.61, 0.97),
        inner(0.85, high - 0.21),
        inner(0.99, high - 0.27),
        inner(1, high - 0.55),
        wing(0.012, high - 0.11),
        wing(0.046, high),
        wing(0.29, high - 0.04),
        wing(0.56, high - 0.018 * thick),
        wing(0.73, high - 0.05 * thick),
        wing(0.844, high - 0.107 * thick),
        wing(0.925, high - 0.192 * thick),
        wing(0.976, high - 0.31 * thick),
        wing(1, mid + 0.29),
        wing(0.997, mid),
        wing(1, mid - 0.28),
        wing(0.983, mid - 0.115 * thick),
        wing(0.91, mid - 0.264 * thick),
        wing(0.77, mid - 0.392 * thick),
        wing(0.56, low + 0.035 * thick),
        wing(0.28, low),
        wing(0, low + 0.017 * thick),
        belly(0.78, 0.15),
        belly(0.5, 0.26),
        belly(0.3, 0.43),
        belly(0.115, 0.66),
        belly(0.025, 0.86),
        inner(0, floor),
        inner(0, floor + (iz - floor) * 0.53),
    ]


def mould(root, white, black, seam):
    rows = [grip_contour(section) for section in spline(SECTIONS, 3)]
    n = len(rows[0])
    vertices = [p for row in rows for p in row]
    faces, materials = [], []
    for i in range(len(rows) - 1):
        for j in range(n):
            if j >= n - 2 and rows[i][0][0] == rows[i + 1][0][0] == 0:
                continue
            a, b = n * i + j, n * i + (j + 1) % n
            faces.append((a, b, b + n, a + n))
            materials.append(2 if j in (7, 16, 17) else int(j < 7 or j >= 31))
    faces += [tuple(range(n)), tuple(range(len(vertices) - n, len(vertices)))]
    obj = mesh(root, "Continuous split shell", white, vertices, faces, smooth=True)
    obj.data.materials.append(black)
    obj.data.materials.append(seam)
    materials.extend([0, 0])  # End caps.
    for face, index in zip(obj.data.polygons, materials, strict=True):
        face.material_index = index
    # Weld the medial plane to keep specular highlights continuous across it.
    bm = bmesh.new()
    bm.from_mesh(obj.data)
    bmesh.ops.remove_doubles(bm, verts=bm.verts[:], dist=0.004)
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces[:])
    bm.to_mesh(obj.data)
    bm.free()
    mirror = obj.modifiers.new("Symmetric handles", "MIRROR")
    mirror.use_clip = True
    mirror.merge_threshold = 0.005
    return obj


def touchpad(root, white, black):
    # A two-radius trapezoid. The blue strips sit below the lip of the pad.
    def path(shrink, lift):
        rows = []
        for a, b, r, start in [
            (29.6 - shrink, 44.7 - shrink, 3.6, -10),
            (-29.6 + shrink, 44.7 - shrink, 3.6, 90),
            (-19.1 + shrink, 21 + shrink, 8.55, 170),
            (19.1 - shrink, 21 + shrink, 8.55, 270),
        ]:
            for j in range(9):
                t = (start + 10 * j if start in (90, 270) else start + 12.5 * j) * pi / 180
                x = a + r * cos(t)
                y = b + r * sin(t)
                z = 53.32 - 0.00118 * x * x - 0.0035 * (y - 32) ** 2 + lift
                rows.append((x, y, z))
        return rows

    light = mat("Ice blue", "206aff", 0.22, glow=0.95)
    loft(
        root, "Pad surround", black, [path(-1.15, -5), path(-1.08, -1.27), path(-0.83, -0.94)], smooth=True
    )
    loft(
        root,
        "Side light pipes",
        light,
        [path(-0.81, -1.09), path(-0.77, -0.48), path(-0.65, -0.36)],
        smooth=True,
    )
    edge = [path(0, -2), path(0, 0), path(0.16, 0.44), path(0.63, 0.65)]
    pad = loft(root, "Capacitive pad", white, edge, smooth=True)
    # Retopologize the broad top to avoid a faceted fan across the pad.
    bm = bmesh.new()
    bm.from_mesh(pad.data)
    bm.faces.ensure_lookup_table()
    bm.faces.remove(bm.faces[-1])
    bm.verts.ensure_lookup_table()
    span = len(edge[-1])
    loop = [bm.verts[len(bm.verts) - span + i] for i in range(span)]
    for step in range(1, 5):
        f = 1 - step / 5
        ring_vertices = []
        for x, y, _ in edge[-1]:
            x, y = x * f, 30 + (y - 30) * f
            ring_vertices.append(bm.verts.new((x, y, 53.97 - 0.00118 * x * x - 0.0035 * (y - 32) ** 2)))
        for j in range(span):
            bm.faces.new([loop[j - 1], loop[j], ring_vertices[j], ring_vertices[j - 1]]).smooth = True
        loop = ring_vertices
    bm.faces.new(loop).smooth = True
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces[:])
    bm.to_mesh(pad.data)
    bm.free()


def stick(parent, x, black, liner, rubber):
    base = group(parent, "Analog stick", (x, -0.4, 47.56), (0.137, 0, 0))
    lathe(
        base,
        "Socket fillet",
        black,
        ZERO,
        [
            (0, -3),
            (14.9, -3),
            (14.9, -0.18),
            (14.52, 0.65),
            (13.67, 1.41),
            (12.18, 1.88),
            (11.47, 1.92),
            (11.25, 1.62),
            (10.9, 0.56),
            (0, 0.56),
        ],
        48,
    )
    ring(base, "Chamfer", liner, (0, 0, 1.86), 11.71, 0.19, 48)
    lathe(
        base,
        "Gimbal",
        rubber,
        ZERO,
        [
            (0, 0.6),
            (10.5, 0.6),
            (10.1, 1.63),
            (8.66, 3.46),
            (6.82, 4.68),
            (4.56, 5.12),
            (4.05, 6),
            (4.05, 10),
            (5, 10.6),
            (0, 10.6),
        ],
    )
    lathe(
        base,
        "Concave thumb grip",
        liner,
        ZERO,
        [
            (0, 9.7),
            (4.6, 9.7),
            (6.52, 10.7),
            (8.11, 11.75),
            (9.08, 12.9),
            (9.41, 13.71),
            (9.48, 14.77),
            (9.15, 15.94),
            (8.65, 16.48),
            (7.9, 16.81),
            (6.95, 16.73),
            (6.49, 16.39),
            (5.78, 15.87),
            (3.2, 15.51),
            (0, 15.46),
        ],
        52,
    )
    ring(base, "Thumb channel", rubber, (0, 0, 16.27), 6.39, 0.14, 48)
    # An alternating radius gives the rubber knurling silhouette without
    # creating a separate high-poly cylinder for every rib.
    rows = []
    for z, r in [(13.5, 9.43), (14.3, 9.65), (15.32, 9.56), (16.05, 9.13)]:
        rows.append(
            [
                ((r - 0.18 * (j % 2)) * cos(tau * j / 128), (r - 0.18 * (j % 2)) * sin(tau * j / 128), z)
                for j in range(128)
            ]
        )
    loft(base, "Fine edge knurl", black, rows, caps=False, smooth=True)


def face_controls(root, shell, black, inset, pearl, ink):
    # Derive each button tangent from the evaluated case instead of guessing
    # the height at the sloping outside edge.
    surface = shell.evaluated_get(bpy.context.evaluated_depsgraph_get())

    def z(x, y):
        hit, at, _, _ = surface.ray_cast((x, y, 75), (0, 0, -1))
        if not hit:
            raise ValueError(f"Key outside shell at {x}, {y}")
        return at.z

    def mount(name, x, y):
        dy = atan((z(x, y + 4) - z(x, y - 4)) / 8)
        dx = atan((z(x - 4, y) - z(x + 4, y)) / 8)
        return group(root, name, (x, y, z(x, y)), (dy, dx, 0))

    for i in range(4):
        t = pi / 2 * i
        x, y = 49.65 + 11.48 * cos(t), 23.55 + 11.48 * sin(t)
        obj = mount(["Circle", "Triangle", "Square", "Cross"][i], x, y)
        disk(obj, "Button socket", black, (0, 0, -1.01), 5.39, 2.32, 0.1, 32)
        ring(obj, "Moulded lip", inset, (0, 0, 0.02), 5.47, 0.22, 36)
        lathe(
            obj,
            "Pearl key",
            pearl,
            ZERO,
            [
                (0, -0.8),
                (4.98, -0.8),
                (5.05, 0),
                (5.05, 3.05),
                (4.84, 3.56),
                (4.26, 3.92),
                (3.49, 4.16),
                (0, 4.31),
            ],
            36,
        )
        ring(obj, "Cap glint", inset, (0, 0, 3.97), 4.08, 0.109, 32, 5)
        if i == 0:
            ring(obj, "Circle legend", ink, (0, 0, 4.238), 3.01, 0.285, 32)
        elif i == 1:
            stroke(
                obj,
                "Triangle legend",
                ink,
                [(0, 3.23, 4.24), (-3.28, -2.34, 4.24), (3.28, -2.34, 4.24)],
                0.36,
                True,
            )
        elif i == 2:
            stroke(
                obj, "Square legend", ink, [(a, b, 4.26) for a, b in rect(5.23, 5.23, 0.19, 2)], 0.28, True
            )
        else:
            for sign in [-1, 1]:
                stroke(
                    obj,
                    "Cross legend",
                    ink,
                    [(-2.48, sign * 2.48, 4.22), (0, 0, 4.34), (2.48, -sign * 2.48, 4.22)],
                    0.32,
                )

    outline = [
        (0, 1.12),
        (0.84, 1.46),
        (4.08, 4.71),
        (4.47, 5.42),
        (4.47, 9.06),
        (4.27, 10.21),
        (3.43, 11.16),
        (2, 11.7),
        (0, 11.88),
    ]
    outline += [(-x, y) for x, y in outline[1:-1][::-1]]
    for i in range(4):
        angle = i * pi / 2
        key = mount("Directions", -49.7 - 6.5 * sin(angle), 23.56 + 6.5 * cos(angle))
        obj = group(key, "Direction", (6.5 * sin(angle), -6.5 * cos(angle), 0), (0, 0, angle))
        extrude(
            obj,
            "Button socket",
            black,
            [(x * 1.12, (y - 6) * 1.103 + 6) for x, y in outline],
            -2.6,
            0.15,
            edges=0.19,
        )
        loft(
            obj,
            "Directional rocker",
            pearl,
            [
                [(x * f, (y - 6) * f + 6, z + y * 0.107) for x, y in outline]
                for f, z in [(1, -0.77), (1, 1.99), (0.972, 2.52), (0.88, 2.95), (0.49, 3.08)]
            ],
            smooth=True,
        )
        extrude(obj, "Arrow", ink, [(0, 9.13), (-1.34, 7.21), (1.34, 7.21)], 3.18, 3.28, rot=(0.1065, 0, 0))


def triggers(root, black, rubber, ink):
    for side in [-1, 1]:
        label = "R" if side > 0 else "L"
        obj = group(root, label + " shoulder", (49.36 * side, 43.07, 0), (0, 0, -side * 0.145))
        # Each trigger narrows towards its toe below the back of the grip.
        for key, profile, material in [
            (
                2,
                [
                    (0.05, 12.6, 6.6, 4.79),
                    (0.75, 15.55, 7.3, 4.78),
                    (3.5, 17.85, 9.8, 3.82),
                    (10, 20.3, 11.2, 3.3),
                    (15.7, 21.46, 12.42, 2.72),
                    (23.6, 21.7, 13.82, 2.55),
                    (24.5, 21.12, 12.72, 2.63),
                ],
                rubber,
            ),
            (
                1,
                [
                    (25.38, 21.2, 12.22, 2.72),
                    (26.28, 21.69, 13.6, 2.45),
                    (37.86, 21.6, 12.7, 1.96),
                    (43.74, 20.99, 12.73, 1.25),
                    (46.87, 19.85, 11.4, 1.05),
                    (48.4, 17.3, 9.53, 0.92),
                    (48.82, 14.66, 8.15, 0.62),
                ],
                black,
            ),
        ]:
            rows = [[(x, y + delta, z) for x, y in rect(w, d, 3.83, 7)] for z, w, d, delta in profile]
            loft(obj, label + str(key), material, rows, smooth=True)
        block(obj, "Trigger pivot", rubber, (0, 0.69, 24.8), (20.3, 12.41, 3.6), 4, 0.66)
        text(obj, label + "1", ink, (0, 8.99, 31), 3.7, rot=(1.65, 0, pi), thickness=0.06)
        text(obj, label + "2", ink, (0, 9.35, 19), 3.7, rot=BACK, thickness=0.06)


def centre(root, black, liner, recess, white, ink):
    # Grille perforations, status point and mute key.
    obj = group(root, "Central controls", (0, 0, 48.15), (0.135, 0, 0))
    for y, count in [(8.7, 5), (6.45, 4)]:
        for i in range(count):
            x = (i - 0.5 * (count - 1)) * 2.65
            disk(obj, "Speaker port", recess, (x, y, 0.17), 0.84, 0.47, 0, 14)
    block(obj, "Mute bezel", recess, (0, -9.4, -0.99), (10.7, 3.1, 1.7), 1.55, 0.48)
    block(obj, "Mute", liner, (0, -9.36, -0.17), (8.9, 1.85, 1.1), 0.9, 0.36)
    disk(obj, "Mic port", recess, (0, -12.3, -1.21), 0.81, 0.38, n=18)
    ps_mark(obj, recess, (0, -1.05, 0.59), 1)
    for x in (-1, 0, 1):
        block(obj, "Player light", white, (x * 2.35, 10.47, 0.17), (1.67, 0.51, 0.35), 0.25)
    for sign in [-1, 1]:
        button = group(
            root,
            "Create" if sign < 0 else "Options",
            (sign * 37.63, 37.48, 51.91),
            (0.009, sign * 0.03, -sign * 0.195),
        )
        block(button, "Shadow line", liner, ZERO, (4.32, 7.94, 1.66), 2.13, 0.2)
        block(button, "Select key", white, (0, 0, 0.85), (3.81, 7.28, 1.56), 1.89, 0.48)
        for j in (-1, 0, 1):
            if sign > 0:
                block(button, "Options mark", ink, (0, 5.62 + j * 0.67, -0.62), (2.91, 0.24, 0.29))
            else:
                stroke(button, "Create mark", ink, [(j * 1.05, 4.93, -0.46), (j * 1.56, 6.22, -0.86)], 0.17)
    usb(root, liner, (0, 48.91, 36.4), BACK)
    text(root, "SONY", ink, (0, 48.95, 28.68), 3.43, rot=BACK, thickness=0.045, spacing=1.12)
    ports = group(root, "Headset and charging contacts", (0, -16.75, 31.32), FRONT)
    block(ports, "Jack housing", black, ZERO, (20.43, 8.43, 1.05), 3.94, 0.27)
    disk(ports, "Audio socket", recess, (0, 0, 0.66), 2.21, 0.41, 0.12)
    ring(ports, "3.5 mm rim", liner, (0, 0, 0.81), 2.37, 0.25)
    for x in (-7.13, -4.53, 4.53, 7.13):
        block(
            ports,
            "Contact",
            mat("Spring gold", "f2bf6c", 0.24, 0.66),
            (x, 0, 0.63),
            (1.24, 3.5, 0.32),
            0.61,
            0.14,
        )
    label = group(root, "Product identification", (0, 23.56, 14.03), (pi + 0.067, 0, 0))
    text(label, "SONY", ink, (0, -2.41, 0.02), 2.63, spacing=1.12)
    text(label, "DualSense   CFI-ZCT1W", ink, (0, 0.27, 0.05), 1.62)
    text(label, "Wireless Controller", ink, (0, 2.04, 0.09), 1.31)
    disk(label, "Reset", recess, (-15.5, -1.4, 0.84), 0.94, 3, n=14)


def build(root):
    white = mat("Porcelain ABS", "f0f1f6", 0.32)
    black = mat("Graphite shell", "242734", 0.41)
    seam = mat("Seam", "747988", 0.67)
    liner = mat("Elastomer", "393d49", 0.61)
    rubber = mat("Rubber", "181a20", 0.82)
    recess = mat("Recess", "10121a")
    pearl = mat("Pearl keys", "e1e4ee", 0.17, 0.13)
    inset = mat("Polycarbonate rim", "bec2ce", 0.18, 0.24)
    ink = mat("Key legend", "676e81", 0.52)
    shell = mould(root, white, black, seam)
    touchpad(root, white, black)
    for x in (-25.45, 25.45):
        stick(root, x, black, liner, rubber)
    face_controls(root, shell, black, inset, pearl, ink)
    triggers(root, black, rubber, ink)
    centre(root, black, liner, recess, white, ink)
