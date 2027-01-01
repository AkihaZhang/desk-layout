"""CFI-ZDS1. Continuous double saddle and separately moulded flared fins."""

from math import pi

from geometry import (
    BACK,
    ZERO,
    block,
    disk,
    group,
    loft,
    mat,
    ring,
    spline,
    text,
)
from sony import ps_mark


def cradles(root, core, gloss, liner, gold):
    # In longitudinal section each cup has a long front ramp and steep back wall.
    profile = [
        (-78.2, 25.5),
        (-76.8, 28),
        (-69.2, 29.7),
        (-63, 30.4),
        (-60, 29.8),
        (-57, 26.8),
        (-53, 24.5),
        (-49, 23.8),
        (-43, 24.7),
        (-38.5, 27.4),
        (-35, 32),
        (-33, 39),
        (-33, 43.7),
        (-31, 46),
        (-20, 47.9),
        (0, 51.5),
        (6, 52),
        (8, 50.7),
        (10, 44.2),
        (13, 39.9),
        (17, 37.2),
        (21, 36.5),
        (27, 37.2),
        (31.5, 39.9),
        (35, 44.5),
        (37, 51.5),
        (37.1, 57.3),
        (39, 59.3),
        (46, 60.6),
        (66, 61.9),
        (69.6, 61.1),
        (71, 59),
        (73, 48),
        (76.8, 19.5),
    ]
    rows = []
    for y, z in spline(profile):
        # Roll the deck edge down into a recessed charcoal plinth.
        path = [
            (0, z),
            (10.7, z),
            (11.8, z - 0.15),
            (12.7, z - 0.9),
            (13.3, z - 2),
            (14.3, max(z - 11, 8)),
            (15.8, 7),
            (15.6, 5),
            (14.4, 4),
            (0, 4),
        ]
        rows.append([(x, y, h) for x, h in path] + [(-x, y, h) for x, h in reversed(path[1:-1])])
    shell = loft(root, "Stepped enclosure", core, rows, smooth=True)
    shell.data.materials.append(gloss)
    shell.data.materials.append(liner)
    for face in shell.data.polygons:
        y = face.center.y
        if face.center.z > 16:
            trough = -60 < y < -32 or 8 < y < 38
            face.material_index = 2 if trough else 1
    for i, y in enumerate((-48.9, 21.1)):
        cup = group(root, f"Contact carriage {i + 1}", (0, y, 24 + i * 12.7), (0.171, 0, 0))
        block(cup, "Pivot", core, (0, 0, 1.6), (23, 12.4, 4.8), 5.5, 1.2)
        block(cup, "Insulator surround", liner, (0, 0, 4.2), (19.6, 7.9, 2), 3.91, 0.68)
        block(cup, "Contact well", core, (0, 0, 5.18), (18.6, 7, 0.36), 3.36, 0.12)
        disk(cup, "Guide stem", gloss, (0, 0, 5.65), 2.86, 1.7, 0.3)
        disk(cup, "Locator hole", core, (0, 0, 6.49), 2.1, 0.18)
        ring(cup, "Locator edge", liner, (0, 0, 6.49), 2.06, 0.16)
        for x in (-7.1, -4.5, 4.5, 7.1):
            block(cup, "Spring slot", liner, (x, 0, 5.3), (1.85, 4.3, 0.65), 0.85)
            block(cup, "Leaf spring", gold, (x, 0, 5.96), (1.04, 3.32, 1.11), 0.49, 0.4)
    cap = group(root, "Inlay", (0, 53, 61.12), (0.061, 0, 0))
    ps_mark(cap, liner, ZERO, 0.87)


def fin(root, side, white, core, rubber):
    # One piece over the whole length. Width fans out both upwards and rearwards.
    rows = []
    for y, height in spline(
        [
            (-79.5, 29.7),
            (-79, 31),
            (-77, 31.7),
            (-59, 35.2),
            (52, 56.8),
            (77, 61.65),
            (79, 61.1),
            (79.5, 59.4),
        ],
        5,
    ):

        def x(z, at=y):
            return 19.2 + 1.9 * at / 80 + 0.078 * z

        path = [
            (x(0) - 2.9, 0.7),
            (x(0) - 0.85, 0.7),
            (x(0) - 0.18, 0.93),
            (x(0), 1.6),
            (x(height), height - 0.72),
            (x(height) - 0.22, height - 0.2),
            (x(height) - 0.76, height),
            (x(height) - 1.65, height),
            (x(height) - 2.22, height - 0.29),
            (x(height) - 2.5, height - 0.82),
            (x(0) - 3.2, 1.3),
        ]
        rows.append([(side * a, y, z) for a, z in path])
    loft(root, "Porcelain side fin", white, rows, smooth=True)
    for y in (-54, 0, 53):
        block(
            root,
            "Windage support",
            core,
            (side * (15.7 + y * 0.012), y, 10.8),
            (5.3 + 0.022 * y, 24, 10.8),
            1.8,
            0.7,
        )
    for y in (-61, 57):
        block(root, "Foot", rubber, (side * (17.42 + 1.85 * y / 80), y, 0.47), (2.9, 30, 0.94), 1.4, 0.33)


def build(root):
    white = mat("Porcelain ABS", "f0f1f6", 0.32)
    core = mat("Recess", "10121a")
    gloss = mat("Piano black", "252834", 0.18, 0.21)
    liner = mat("Saddle", "343842", 0.59)
    rubber = mat("Rubber", "181a20", 0.82)
    gold = mat("Spring gold", "f2bf6c", 0.24, 0.66)
    cradles(root, core, gloss, liner, gold)
    for side in [-1, 1]:
        fin(root, side, white, core, rubber)
    block(root, "Base", core, (0, 0, 4.5), (28, 150, 5), 4, 1.4)
    block(root, "Undertray", liner, (0, 0, 2.1), (24.3, 113, 0.6), 3, 0.18)
    text(root, "SONY", core, (0, 29, 1.72), 4.2, (pi, 0, 0))
    text(root, "CFI-ZDS1", core, (0, 19, 1.72), 2.2, (pi, 0, 0))
    for y in (-63, 64):
        for x in (-9.6, 9.6):
            disk(root, "Screw seat", rubber, (x, y, 1.94), 1.28, 0.26, 0.1, 16)
    dc = group(root, "Rear DC input", (0, 76.5, 12.8), BACK)
    disk(dc, "Jack bezel", liner, ZERO, 5.25, 3.9, 0.68)
    disk(dc, "Barrel", core, (0, 0, 2), 3.7, 0.4)
    disk(dc, "Contact", gold, (0, 0, 2.45), 0.92, 0.79, 0.22)
