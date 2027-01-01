"""Tosca 7816. Bent powder-coated side frames and pale veneered shelves."""

import bpy
import numpy as np
from geometry import bevel, block, disk, group, mat, mesh, rect


def veneer():
    # Bake a small, deterministic grain in the UV domain. No downloaded photos.
    width, height = 512, 256
    random = np.random.default_rng(7816)
    y, x = np.mgrid[0:height, 0:width]
    fibre = y + 1.1 * np.sin(0.024 * x + 0.062 * y) + 2.5 * np.sin(0.008 * x + y * 0.025)
    fibre += 0.62 * np.sin(0.04 * x + 0.051 * y)
    for u, v in [(76, 66), (426, 148), (305, 231)]:
        distance = ((x - u) / 78) ** 2 + ((y - v) / 13) ** 2
        fibre += (y - v) * np.exp(-distance) * 0.85
    grain = 0.049 * np.sin(0.6 * fibre) + 0.035 * np.sin(1.75 * fibre + 0.16 * np.sin(x * 0.02))
    grain += 0.033 * np.cos(3.44 * fibre) + random.normal(0, 0.024, x.shape)
    grain += 0.021 * np.sin(fibre * 0.19) + 0.026 * np.cos(fibre * 0.062)
    grain -= 0.13 * (np.sin(1.18 * fibre) > 0.95) * random.random(x.shape)
    rgba = np.ones((height, width, 4), dtype=np.float32)
    rgba[:, :, :3] = np.clip((1.0 + grain[:, :, None]) * [0.838, 0.549, 0.297], 0, 1)
    image = bpy.data.images.new("Ash grain", width=width, height=height, alpha=False)
    image.pixels.foreach_set(np.power(rgba, 1 / 2.2).ravel())
    image.update()
    image.pack()
    wood = mat("Ash veneer", "ffffff", 0.44)
    node = wood.node_tree.nodes.new("ShaderNodeTexImage")
    node.image = image
    wood.node_tree.links.new(
        node.outputs["Color"], wood.node_tree.nodes["Principled BSDF"].inputs["Base Color"]
    )
    return wood


def frame(parent, x, white):
    # A single bent strap with a constant thickness around the corners.
    loops = []
    for dx in [-7.6, 7.6]:
        for inset in [0, 2.25]:
            loops.append(
                [(x + dx, y, z + 96) for y, z in rect(120 - 2 * inset, 188 - 2 * inset, 5.61 - inset, 7)]
            )
    faces = []
    n = len(loops[0])
    for i in range(n):
        j = (i + 1) % n
        for a, b in [(0, 1), (1, 3), (3, 2), (2, 0)]:
            faces.append((a * n + i, a * n + j, b * n + j, b * n + i))
    obj = mesh(parent, "Bent steel", white, sum(loops, []), faces, closed=True)
    bevel(obj, 0.56, 3)
    for y in [-47.5, 47.5]:
        block(
            parent,
            "Anti-slip pad",
            mat("Foot pad", "646365", 0.81),
            (x, y, 1.05),
            (12.93, 14, 2.1),
            2.45,
            0.47,
        )


def shelf(root, z, wood, white, offset):
    part = group(root, "Shelf", (0, 0, z))
    board = block(part, "Veneered board", wood, (0, 0, -3.32), (329, 111.82, 6.64), 1.14, 0.53)
    geo = board.data
    uv = geo.uv_layers.new(name="Grain")
    for face in geo.polygons:
        for j in face.loop_indices:
            x, y, z = geo.vertices[geo.loops[j].vertex_index].co
            u = x / 331 + 0.5
            v = y / 240 + offset
            if abs(face.normal.z) < 0.7:
                v = z / 240 + (0.22 if y < 0 else 0.52)
                if abs(face.normal.x) > 0.65:
                    u = y / 331 + 0.5
            uv.data[j].uv = (u, v)
    for x in [-157.4, 157.4]:
        block(part, "Under-shelf rail", white, (x, 0, -7.58), (15.2, 116, 2.14), 0.86, 0.38)
        for y in [-36.5, 36.5]:
            disk(
                part,
                "Retaining pin",
                mat("Fasteners", "bcc0bf", 0.42, 0.46),
                (x, y, -8.82),
                2.81,
                0.73,
                0.33,
                16,
            )


def build(root):
    white = mat("Powder coat", "f5f4ef", 0.44, 0.055)
    wood = veneer()
    for x in [-157.4, 157.4]:
        frame(root, x, white)
    shelf(root, 187.7, wood, white, 0.251)
    shelf(root, 44.1, wood, white, 0.749)
