"""GN-B2040, mounted horizontally with its cable exit at the left."""

from math import cos, pi, sin

from geometry import (
    FRONT,
    ZERO,
    bevel,
    block,
    disk,
    group,
    lathe,
    mat,
    stroke,
    subtract,
    text,
)


def build(root):
    face = mat("Flame retardant PC", "f5f4f0", 0.41)
    back = mat("Ivory base", "e3e3e1", 0.52)
    seam = mat("Trim", "aaaeb3", 0.49)
    black = mat("Recess", "10121a")
    shutter = mat("Shutter", "42444a", 0.67)
    # Model in the X/Y plane with a local positive Z normal, then stand up
    # the whole assembly. Its back is the mounting plane.
    plane = group(root, "Mounting face", (1.5, 14.5, 27), FRONT)
    block(plane, "Backing", back, (0, 0, 5.1), (252, 53.94, 10.2), 7.24, 1.26, steps=9)
    block(plane, "Parting line", seam, (0, 0, 10.23), (251.37, 53.28, 0.64), 6.99, 0.18)
    plate = block(plane, "Socket moulding", face, (0, 0, 18.84), (252, 54, 16.86), 7.23, 1.65, steps=9)
    # Each position has two parallel pins and a second, inverted three-pin
    # pattern. The ground opening shares a row with the parallel pair.
    apertures = [
        (-9.13, -8.57, 0),
        (9.13, -8.57, 0),
        (0, -8.57, 0),
        (-8.77, 10.26, -pi / 6),
        (8.77, 10.26, pi / 6),
    ]
    for i in range(4):
        outlet = group(plane, f"Socket {i + 1}", (-59.5 + 48.53 * i, 0, 27.27))
        holes = []
        for j, (x, y, a) in enumerate(apertures):
            slot = group(outlet, "Earth" if j == 2 else "Pin", (x, y, 0), (0, 0, a))
            holes.append(
                block(slot, "Blade opening", shutter, (0, 0, -1.37), (3.42, 10.23, 5.5), 0.29, steps=2)
            )
            block(slot, "Depth", black, (0, 0, -2.37), (3.65, 10.47, 1.21))
            block(slot, "Safety shutter", shutter, (0, -0.31, -1.75), (3.24, 8.44, 0.42), rot=(0.015, 0, 0))
        subtract(plate, holes)
    key = group(plane, "Main switch", (-91.32, 0, 27.27))
    subtract(plate, [block(key, "Switch well", None, ZERO, (17.24, 17.24, 4.6), 5.72)])
    for modifier in plate.modifiers:
        if modifier.type == "BOOLEAN":
            modifier.material_mode = "TRANSFER"
    bevel(plate, 0.23, 2)
    block(key, "Switch bezel", seam, (0, 0, -0.85), (17.75, 17.75, 1.34), 5.75, 0.34)
    block(key, "Master switch", face, (0, 0, 0.31), (15.91, 15.91, 2.81), 5.29, 0.72)
    power = [(3.22 * sin(a * 0.181 + 0.516), 3.22 * cos(a * 0.181 + 0.516), 1.711) for a in range(30)]
    stroke(key, "Power symbol", seam, power, 0.24)
    block(key, "Power mark", seam, (0, 2.62, 1.73), (0.47, 3.09, 0.16), 0.22)
    text(plane, "BULL", back, (-111.72, 0, 27.42), 6.39, (0, 0, pi / 2), thickness=0.17)
    status = mat("Status red", "ed492b", 0.22, glow=0.56)
    disk(plane, "Indicator well", shutter, (115.55, 0, 27.28), 1.19, 0.59, 0.19)
    disk(plane, "Indicator", status, (115.55, 0, 27.61), 0.76, 0.38, 0.14)
    # Only the ferrule is part of the layout envelope. Cabling is separate.
    lathe(
        plane,
        "Cable ferrule",
        back,
        (-125.78, 0, 13.42),
        [
            (0, -0.7),
            (7.15, -0.7),
            (7, 1.26),
            (6.47, 1.51),
            (5.75, 1.52),
            (5.66, 2.39),
            (5.9, 2.4),
            (5.9, 2.96),
            (5.42, 3.23),
            (0, 3.23),
        ],
        28,
        (0, -pi / 2, 0),
    )
    disk(plane, "Cord exit", shutter, (-129.03, 0, 13.42), 3.55, 0.38, 0.16, rot=(0, -pi / 2, 0))
    rear = group(plane, "Fixings", ZERO, (0, pi, 0))
    for x in [-111, 111]:
        disk(rear, "Hanging slot", shutter, (x, -2, 0), 3.62, 0.41, 0.13)
        block(rear, "Keyhole", shutter, (x, 1.7, -0.01), (3.6, 9, 0.47), 1.77, 0.16)
    for x in (-115, 0, 115):
        for y in (-18.6, 18.6):
            disk(rear, "Fastener well", seam, (x, y, 0.07), 2.24, 0.38, n=20)
            disk(rear, "Screw", shutter, (x, y, 0.26), 1.42, 0.29, n=16)
            for angle in [0, pi / 2]:
                block(rear, "Cross", black, (x, y, 0.43), (2, 0.43, 0.18), rot=(0, 0, angle))
    text(rear, "BULL     GN-B2040", seam, (0, 0, 0.11), 5.16)
