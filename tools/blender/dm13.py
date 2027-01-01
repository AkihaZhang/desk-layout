"""Silver DM13 BT transparent-lid CD player, including rear I/O and transport."""

from colorsys import hsv_to_rgb
from math import cos, pi, sin, tau

from geometry import (
    BACK,
    FRONT,
    RIGHT,
    ZERO,
    bevel,
    block,
    disk,
    extrude,
    group,
    lathe,
    mat,
    mesh,
    ring,
    stroke,
    subtract,
    text,
    usb,
)


def platter(root, black, aluminum):
    deck = group(root, "Disc transport", (0, 4.25, 19.65))
    disk(deck, "Recessed tray", black, ZERO, 63.75, 1.68, 0.61, 80)
    disk(deck, "CD substrate", aluminum, (0, 0, 1.61), 60, 1.34, 0.14, 96)
    # A low-amplitude radial colour gradient approximates diffraction. The
    # colour lives on vertices, so the export needs no external textures.
    metal = mat("Optical coating", "ffffff", 0.34, 0.47)
    verts, faces, colors = [], [], []
    count = 112
    for j, (r, value) in enumerate(
        [
            (7.7, 0.58),
            (15.5, 0.98),
            (20, 0.91),
            (21.5, 0.69),
            (23.3, 0.86),
            (54, 0.96),
            (57.2, 0.85),
            (58.1, 0.95),
            (59.75, 0.86),
        ]
    ):
        for i in range(count):
            a = i * tau / count
            verts.append((r * cos(a), r * sin(a), 2.36))
            band = abs(sin(2 * a - 0.015 * r + 0.4)) ** 7
            hue = ((a / pi) + r * 0.004 + 0.09) % 1
            rgb = hsv_to_rgb(hue, 0.09 + 0.51 * band, (0.62 + 0.35 * band) * value)
            colors.append((*rgb, 1))
            if j:
                u, v = (j - 1) * count + i, (j - 1) * count + (i + 1) % count
                faces.append((u, u + count, v + count, v))
    coating = mesh(deck, "Optical surface", metal, verts, faces)
    channel = coating.data.color_attributes.new(name="Diffraction", type="BYTE_COLOR", domain="POINT")
    for vertex, colour in zip(channel.data, colors, strict=True):
        vertex.color_srgb = colour
    node = metal.node_tree.nodes.new("ShaderNodeVertexColor")
    node.layer_name = channel.name
    metal.node_tree.links.new(
        node.outputs["Color"], metal.node_tree.nodes["Principled BSDF"].inputs["Base Color"]
    )
    for radius in [15, 20.37, 21.64, 57.27]:
        ring(deck, "Mastering ring", aluminum, (0, 0, 2.36), radius, 0.19, 92, 4)
    lathe(
        deck,
        "Spindle hub",
        black,
        ZERO,
        [
            (0, 2.23),
            (10, 2.23),
            (9.56, 2.64),
            (7.81, 2.64),
            (7.4, 3.6),
            (6.58, 4.09),
            (5.9, 4.24),
            (0, 4.24),
        ],
    )
    disk(deck, "Centre boss", aluminum, (0, 0, 4.24), 2.08, 0.47, 0.12)
    for i in range(3):
        a = tau * i / 3
        disk(deck, "Release catch", aluminum, (5.2 * cos(a), 5.2 * sin(a), 4.22), 0.85, 0.6, 0.16, 12)


def lcd(parent):
    lit = mat("Dot matrix", "e8f6fa", 0.39, glow=0.58)
    chars = {"0": "abcdef", "2": "abged", "4": "fgbc", "5": "afgcd", "6": "afgecd", "8": "abcdefg"}
    lcd = group(parent, "Playback LCD", (0, 0, 0.81))
    scale = 2.21
    for x, digit in zip([-13, -10, -5.23, -2.23, 2.54, 5.54, 10.27, 13.27], "68050248", strict=True):
        for seg, cx, cy, angle in [
            ("a", 0, 1, 0),
            ("b", 0.5, 0.5, pi / 2),
            ("c", 0.5, -0.5, pi / 2),
            ("d", 0, -1, 0),
            ("e", -0.5, -0.5, pi / 2),
            ("f", -0.5, 0.5, pi / 2),
            ("g", 0, 0, 0),
        ]:
            if seg in chars[digit]:
                shape = [
                    (-1.066, 0),
                    (-0.88, -0.184),
                    (0.88, -0.184),
                    (1.066, 0),
                    (0.88, 0.184),
                    (-0.88, 0.184),
                ]
                extrude(
                    lcd,
                    "Segment",
                    lit,
                    shape,
                    0,
                    0.1,
                    at=(x + cx * scale, cy * scale, 0),
                    rot=(0, 0, angle),
                )
    for y in [-0.91, 0.91]:
        disk(lcd, "Separator", lit, (7.9, y, 0), 0.207, 0.14, n=8)
    text(lcd, "V", lit, (-16.2, 0, 0.06), 3.2)


def keys(root, face, print_ink):
    for i, name in enumerate(["Power", "Previous", "Play", "Next", "Volume down", "Volume up", "Menu"]):
        key = group(root, name, ((i - 3) * 16, -61.67, 27.62))
        disk(key, "Recess", print_ink, ZERO, 4.48, 0.29, n=32)
        disk(key, "Button", face, (0, 0, 0.36), 4.18, 0.84, 0.32, 32)
        if i in [1, 2, 3]:
            sign = -1 if i == 1 else 1
            x = -0.41 * sign
            extrude(
                key,
                "Transport",
                print_ink,
                [(x - sign * 0.96, -1.54), (x + sign * 1.27, 0), (x - sign * 0.96, 1.54)],
                0.76,
                0.89,
            )
            for offset in [1.27, 1.94] if i == 2 else [sign * 1.52]:
                block(key, "Track", print_ink, (offset, 0, 0.811), (0.4, 2.89, 0.13))
        elif i == 0:
            path = [(1.72 * sin(a * 0.237 + 0.535), 1.72 * cos(a * 0.237 + 0.535), 0.82) for a in range(23)]
            stroke(key, "Power symbol", print_ink, path, 0.22)
            block(key, "Power stroke", print_ink, (0, 1.59, 0.84), (0.42, 1.91, 0.21))
        else:
            for y in [-1.16, 0, 1.16] if i == 6 else [0]:
                block(key, "Mark", print_ink, (0, y, 0.84), (3.41, 0.44, 0.18))
            if i == 5:
                block(key, "Mark", print_ink, (0, 0, 0.84), (0.44, 3.41, 0.19))


def jack(parent, x, radius, rim, shade):
    disk(parent, "Audio bezel", rim, (x, 0, 0.64), radius + 0.55, 0.57, 0.16, 32)
    disk(parent, "Headphone socket", shade, (x, 0, 0.99), radius, 0.23, n=32)
    ring(parent, "Lip", rim, (x, 0, 1.07), radius, 0.098, 28, 4)


def ports(root, silver, black, shade, ink):
    front = group(root, "Front panel", (0, -71.14, 12.64), FRONT)
    block(front, "Polished black window", black, ZERO, (105.4, 14.82, 1.46), 7.4, 0.34, steps=11)
    lcd(front)
    jack(front, -45.48, 1.77, ink, shade)
    jack(front, 45.48, 2.21, ink, shade)
    back = group(root, "Rear panel", (0, 71.14, 8.19), BACK)
    block(back, "I/O surround", ink, (0, 1.17, -0.11), (110, 15.69, 0.53), 0.34)
    block(back, "I/O insert", silver, (0, 1.16, 0.11), (109.44, 15.4, 0.28), 0.24)
    jack(back, -48.92, 2.22, ink, shade)
    jack(back, -34.85, 1.76, ink, shade)
    for x, label in [(-19.45, "USB REC"), (7.16, "POWER IN")]:
        usb(back, ink, (x, 0, 0.32))
        text(back, label, ink, (x, 5.34, 0.34), 1.71)
    for x, label in [(-49, "BAL LO"), (-34.89, "LO / SPDIF"), (-7.68, "ESP"), (18.36, "D.MODE")]:
        text(back, label, ink, (x, 5.34, 0.34), 1.59)
        if x > -10:
            block(back, "Switch guide", ink, (x, 0, 0.29), (6.82, 3.71, 0.34), 1.79)
            block(back, label, silver, (x + 0.98, 0, 0.72), (4.31, 3.14, 0.76), 1.56, 0.22)
    block(back, "Door seam", ink, (39.16, -0.11, 0.29), (31.45, 11.62, 0.31), 0.48)
    block(back, "Cover", silver, (39.16, -0.11, 0.48), (30.98, 11.3, 0.42), 0.38, 0.15)
    right = group(root, "Lid release", (68, -43.27, 11.66), RIGHT)
    block(right, "Eject slot", shade, ZERO, (19.16, 6.82, 0.79), 3.37, 0.17)
    block(right, "Slider", ink, (1.82, 0, 0.69), (15.29, 5.56, 1.3), 2.77, 0.35)
    for i in range(6):
        block(right, "Grip ridge", silver, (i * 1.36 - 2, 0, 1.34), (0.35, 3.48, 0.19))


def build(root):
    silver = mat("Brushed aluminium", "d4d7dd", 0.38, 0.45)
    face = mat("Machined aluminium", "e2e4e9", 0.29, 0.38)
    shade = mat("Recess", "10121a")
    black = mat("Display lens", "171c25", 0.17, 0.15)
    ink = mat("Laser etched", "626873", 0.42, 0.23)
    rubber = mat("Rubber", "181a20", 0.82)
    block(root, "Aluminium chassis", silver, (0, 0, 10.76), (136.1, 142.58, 17.89), 8.2, 1.11, steps=10)
    block(root, "Hinge band", shade, (0, 0, 19.85), (134.27, 141, 0.89), 7.74, 0.15)
    platter(root, black, silver)
    lid = block(root, "Lid frame", face, (0, 0, 23.98), (136.1, 142.55, 7.42), 8.2, steps=10)
    hole = block(root, "Window opening", None, (0, 4.25, 23.87), (115.5, 112.76, 11), 1.62, steps=4)
    subtract(lid, [hole])
    bevel(lid, 0.57)
    # A single optical surface prevents double tinting and sorting artefacts.
    smoke = mat("Smoked glass", "263447", 0.14, 0.17, alpha=0.34)
    mesh(
        root,
        "Glass",
        smoke,
        [(x, y + 4.25, 27.13) for x, y in [(-58, -57), (58, -57), (58, 57), (-58, 57)]],
        [(0, 1, 2, 3)],
    )
    for x in (-48, 48):
        block(root, "Hinge", ink, (x, 70.07, 20.01), (16.62, 2.53, 2.72), 0.84, 0.42)
    for x in (-59.7, 59.7):
        for y in (-62, 62):
            disk(root, "Rubber foot", rubber, (x, y, 1.16), 5.1, 2.32, 0.78)
    text(root, "FiiO", ink, (0, 5, 1.73), 7.25, rot=(pi, 0, 0))
    text(root, "DM13 BT", ink, (0, -3, 1.73), 3.41, rot=(pi, 0, 0))
    ports(root, silver, black, shade, ink)
    keys(root, face, ink)
