"""WIZ017 three-device stand, with separate phone and watch charging faces."""

from math import pi, radians

from geometry import BACK, ZERO, disk, group, lathe, mat, ring, text


def puck(root, x, z, angle, radius, chrome, white, trim, silicone):
    # The faces have different angles. Both hubs intersect the horizontal bar.
    head = group(root, "MagSafe" if x < 0 else "Watch", (x, 37.8, z), (radians(angle), 0, 0))
    r = radius
    lathe(
        head,
        "Polished cup",
        chrome,
        ZERO,
        [
            (0, -5.49),
            (r * 0.57, -5.49),
            (r - 4.65, -5.09),
            (r - 2.77, -4.31),
            (r - 1.25, -2.93),
            (r - 0.33, -1.33),
            (r, 0.14),
            (r, 1.75),
            (r - 0.18, 2.12),
            (r - 0.47, 2.24),
            (0, 2.24),
        ],
        64,
    )
    disk(head, "Isolation ring", trim, (0, 0, 2.16), r - 0.42, 0.66, 0.19, 64)
    if x < 0:
        lathe(
            head,
            "Silicone shoulder",
            white,
            ZERO,
            [
                (0, 2.26),
                (r - 0.58, 2.28),
                (r - 0.58, 3.75),
                (r - 0.86, 4.39),
                (r - 1.26, 4.79),
                (r - 2.43, 5.21),
                (r - 3.15, 5.24),
                (r - 3.58, 4.98),
                (0, 4.94),
            ],
            64,
        )
        disk(head, "Magnetic contact", silicone, (0, 0, 5.01), r - 3.66, 0.47, 0.16, 64)
        ring(head, "Precision border", trim, (0, 0, 5.14), r - 3.58, 0.12, 64)
    else:
        lathe(
            head,
            "Watch recess",
            white,
            ZERO,
            [
                (0, 2.39),
                (r - 0.56, 2.39),
                (r - 0.56, 4.12),
                (r - 0.92, 4.81),
                (r - 1.62, 5.1),
                (r - 2.85, 5.29),
                (r - 3.39, 5.21),
                (r - 3.81, 4.85),
                (r - 4.75, 4.25),
                (r - 7.21, 3.53),
                (0, 3.19),
            ],
            56,
        )
        ring(head, "Watch rim", trim, (0, 0, 5.06), r - 3.61, 0.17, 56)


def build(root):
    white = mat("Silk white", "f6f6f4", 0.47)
    silicone = mat("Cool silicone", "e6e7e9", 0.73)
    chrome = mat("Polished chrome", "dddee1", 0.155, 0.94)
    trim = mat("Puck seam", "bfc2c8", 0.41, 0.26)
    rubber = mat("Stand ring", "999ca3", 0.82)
    # Continuous section of the disc and its shallow earbud well.
    lathe(
        root,
        "Charging base",
        white,
        ZERO,
        [
            (0, 0.95),
            (62.42, 0.95),
            (64.14, 1.09),
            (65.76, 1.88),
            (66.51, 3.05),
            (66.865, 4.91),
            (66.72, 8.64),
            (66.29, 10.53),
            (65.48, 11.97),
            (64.04, 12.97),
            (62.14, 13.51),
            (54.69, 13.77),
            (41.83, 13.88),
            (31.52, 13.89),
            (28.11, 13.68),
            (25.64, 12.95),
            (23.73, 12.23),
            (20.34, 11.69),
            (13.42, 11.44),
            (0, 11.42),
        ],
        96,
    )
    ring(root, "Non-slip base", rubber, (0, 0, 0.95), 58.47, 0.95, 72, 8)
    disk(root, "Underside", silicone, (0, 0, 0.84), 51.5, 0.38, 0.16, 64)
    text(root, "belkin", rubber, (0, 2, 0.51), 7.9, rot=(pi, 0, 0))
    text(root, "BOOSTCHARGE PRO     WIZ017", rubber, (0, -5.91, 0.51), 2.94, rot=(pi, 0, 0))
    # Rear power input and subtle front status lamp.
    jack = group(root, "DC input", (0, 66.61, 7.23), BACK)
    disk(jack, "Recess", trim, ZERO, 4.11, 1.2, 0.22)
    disk(jack, "Jack", mat("Recess", "10121a"), (0, 0, 0.69), 3.15, 0.39)
    disk(jack, "Pin", chrome, (0, 0, 1.03), 0.86, 0.47)
    text(root, "belkin", rubber, (0, -55.52, 13.86), 4.7, rot=(0.029, 0, 0), thickness=0.026)
    disk(root, "Status bezel", rubber, (0, -38.46, 13.82), 0.87, 0.31, n=18)
    disk(
        root,
        "Status LED",
        mat("Stand glow", "baf5da", 0.21, glow=0.46),
        (0, -38.46, 14.01),
        0.57,
        0.16,
        n=18,
    )
    # One neck, two angled pads. The steel tube remains visible between them.
    axis = group(root, "Stem", (0, 39.33, 0))
    disk(axis, "Gasket", trim, (0, 0, 13.85), 8.81, 0.69, 0.19, 40)
    lathe(
        axis,
        "Post",
        chrome,
        ZERO,
        [
            (0, 13.64),
            (8.35, 13.64),
            (7.77, 14.6),
            (7.57, 17.47),
            (7.37, 102.91),
            (7.28, 106.53),
            (7.04, 108.93),
            (6.51, 110.17),
            (5, 111.31),
            (0, 111.31),
        ],
        44,
    )
    disk(axis, "Crossbar", chrome, (0, 0, 111.63), 5.37, 125.6, 1.54, 44, rot=(0, pi / 2, 0))
    puck(root, -62.01, 112.29, 68, 31.7, chrome, white, trim, silicone)
    puck(root, 62.01, 113.29, 32, 16.28, chrome, white, trim, silicone)
