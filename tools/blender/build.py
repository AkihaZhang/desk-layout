"""Rebuild the six editable product models and uncompressed glTF files."""

import argparse
import importlib
import json
import sys
from pathlib import Path

import bpy
from mathutils import Vector

HERE = Path(__file__).resolve().parent
sys.path.insert(0, str(HERE))
from geometry import block, group, mat  # noqa: E402

CATALOG = json.loads((HERE.parents[1] / "src/model/accessories.json").read_text(encoding="utf-8"))
MODULES = {
    "controller": "dualsense",
    "chargeDock": "dock",
    "cdPlayer": "dm13",
    "wallStrip": "bull",
    "chargeStation": "belkin",
    "deskRack": "tosca",
}


def bounds(root, camera=None):
    """Include all evaluated vertices, including text, caps and bevels."""
    graph = bpy.context.evaluated_depsgraph_get()
    view = camera.matrix_world.inverted() if camera else None
    low, high = Vector((float("inf"),) * 3), Vector((-float("inf"),) * 3)
    for obj in root.children_recursive:
        if obj.type == "EMPTY" or obj.hide_render:
            continue
        part = obj.evaluated_get(graph)
        geo = part.to_mesh()
        try:
            transform = view @ part.matrix_world if camera else part.matrix_world
            for vertex in geo.vertices:
                point = transform @ vertex.co
                for i in range(3):
                    low[i] = min(low[i], point[i])
                    high[i] = max(high[i], point[i])
        finally:
            part.to_mesh_clear()
    if min(high - low) <= 0:
        raise ValueError(f"{root.name} has an empty envelope")
    return low, high


def fit(root, target):
    """Normalize the evaluated surface around its bottom centre."""
    low, high = bounds(root)
    center = (low + high) / 2
    center.z = low.z
    for child in root.children:
        child.location -= center
    root.scale = [0.001 * t / v for t, v in zip(target, high - low, strict=True)]
    root.empty_display_size = 5
    root["nominal_mm"] = target
    print("Envelope", root.name, [round(d, 2) for d in high - low], "=>", target, flush=True)


def export_product(kind, out):
    product = CATALOG[kind]
    collection = bpy.data.collections.new(product["model"])
    scene = bpy.context.scene
    scene.collection.children.link(collection)
    bpy.context.view_layer.active_layer_collection = bpy.context.view_layer.layer_collection.children[
        collection.name
    ]
    root = group(None, kind)
    importlib.import_module(MODULES[kind]).build(root)
    fit(root, product["mm"])
    bpy.ops.object.select_all(action="DESELECT")
    for obj in [root, *root.children_recursive]:
        if not obj.hide_render:
            obj.select_set(True)
    bpy.context.view_layer.objects.active = root
    bpy.ops.export_scene.gltf(
        filepath=str(out / (kind + ".glb")),
        export_format="GLB",
        use_selection=True,
        export_apply=True,
        export_animations=False,
        export_yup=True,
        export_image_format="JPEG",
        export_image_quality=92,
        export_unused_images=False,
        export_cameras=False,
        export_lights=False,
        export_vertex_color="ACTIVE",
        export_attributes=False,
    )
    return root


def setup_studio(products):
    positions = {
        "controller": (-0.218, -0.071, 0),
        "chargeDock": (-0.224, 0.103, 0),
        "cdPlayer": (-0.01, -0.072, 0),
        "chargeStation": (0.235, -0.076, 0),
        "wallStrip": (-0.063, -0.238, 0),
        "deskRack": (0.044, 0.124, 0),
    }
    for key, root in products.items():
        root.location = positions[key]
    if "chargeDock" in products:
        products["chargeDock"].rotation_euler.z = 1.315
    ctx = bpy.context
    ctx.view_layer.active_layer_collection = ctx.view_layer.layer_collection
    scene = ctx.scene
    scene.unit_settings.system = "METRIC"
    scene.unit_settings.length_unit = "MILLIMETERS"
    scene.render.engine = "CYCLES"
    scene.cycles.samples = 48
    scene.view_settings.look = "AgX - Medium High Contrast"
    scene.cycles.use_denoising = True
    scene.render.resolution_x, scene.render.resolution_y = 2360, 1770
    scene.render.resolution_percentage = 100
    scene.world = bpy.data.worlds.new("Soft studio")
    scene.world.use_nodes = True
    scene.world.node_tree.nodes["Background"].inputs[0].default_value = (0.46, 0.49, 0.54, 1)
    scene.world.node_tree.nodes["Background"].inputs[1].default_value = 0.38
    studio = group(None, "Photo studio")
    studio.empty_display_size = 0.01
    block(studio, "Sweep", mat("Studio surface", "b3babe"), (0, 0, -0.01), (10, 10, 0.02))

    def aim(obj, pos, target):
        obj.location = pos
        obj.rotation_euler = (Vector(target) - Vector(pos)).to_track_quat("-Z", "Y").to_euler()

    for name, pos, size, watts, tint in [
        ("Left softbox", (-0.44, -0.42, 0.68), 0.5, 9, (1.0, 0.96, 0.91)),
        ("Rim", (0.17, 0.42, 0.52), 0.36, 7, (0.875, 0.93, 1.0)),
        ("Fill", (0.52, -0.24, 0.33), 0.44, 3, (1.0, 0.98, 0.975)),
    ]:
        light = bpy.data.lights.new(name, "AREA")
        light.size, light.energy, light.color = size, watts, tint
        obj = bpy.data.objects.new(name, light)
        scene.collection.objects.link(obj)
        obj.parent = studio
        aim(obj, pos, (0, 0, 0.05))
    camera = bpy.data.cameras.new("Overview")
    obj = bpy.data.objects.new("Overview", camera)
    scene.collection.objects.link(obj)
    obj.parent = studio
    camera.type = "ORTHO"
    camera.ortho_scale = 0.78
    camera.clip_start = 0.002
    aim(obj, (0.39, -1.45, 1.29), (0.002, -0.023, 0.047))
    scene.camera = obj
    studio.hide_select = True
    for screen in bpy.data.screens:
        for area in screen.areas:
            if area.type == "VIEW_3D":
                view = area.spaces.active
                view.clip_start, view.clip_end = 0.0001, 12
                view.overlay.show_overlays = False
                view.shading.color_type = "MATERIAL"
                view.shading.show_cavity = True
                view.region_3d.view_distance = 0.78
                view.region_3d.view_perspective = "CAMERA"
    bpy.ops.object.select_all(action="DESELECT")


def thumbnails(out, products):
    """Offline, transparent catalog renders using the same authored surfaces."""
    directions = {
        "controller": (0.25, -0.72, 1.3),
        "chargeDock": (1.18, -0.76, 0.79),
        "cdPlayer": (0.63, -1, 0.91),
        "wallStrip": (0.52, -1, 0.53),
        "chargeStation": (0.27, -1, 0.39),
        "deskRack": (0.54, -1, 0.53),
    }
    scene = bpy.context.scene
    camera = scene.camera
    scene.render.film_transparent = True
    scene.render.image_settings.file_format = "WEBP"
    scene.render.image_settings.color_mode = "RGBA"
    scene.render.image_settings.quality = 96
    scene.render.resolution_x, scene.render.resolution_y = 360, 212
    scene.cycles.samples = 10
    bpy.data.objects["Sweep"].hide_render = True
    for key, product in products.items():
        for k, other in products.items():
            other.users_collection[0].hide_render = key != k
        product.location = (0, 0, 0)
        product.rotation_euler.z = 0
        camera.location = Vector(directions[key])
        camera.rotation_euler = (-camera.location).to_track_quat("-Z", "Y").to_euler()
        low, high = bounds(product, camera)
        center = (low + high) / 2
        center.z = 0
        camera.location += camera.rotation_euler.to_matrix() @ center
        extent = high - low
        camera.data.ortho_scale = 1.09 * max(extent.x, extent.y * 360 / 212)
        scene.render.filepath = str(out / (key + ".webp"))
        bpy.ops.render.render(write_still=True)


def main():
    parser = argparse.ArgumentParser()
    parser.add_argument("--out", type=Path, required=True)
    parser.add_argument("--only", nargs="+", choices=tuple(CATALOG))
    parser.add_argument("--render", action="store_true")
    parser.add_argument("--thumbs", action="store_true")
    args = parser.parse_args(sys.argv[sys.argv.index("--") + 1 :])
    out = args.out.resolve()
    out.mkdir(parents=True, exist_ok=True)
    if not bpy.app.background:
        raise RuntimeError("Build in a new background process using npm run models")
    bpy.ops.wm.read_factory_settings(use_empty=True)
    products = {key: export_product(key, out) for key in args.only or CATALOG}
    setup_studio(products)
    bpy.context.preferences.filepaths.save_version = 0
    bpy.ops.wm.save_as_mainfile(filepath=str(out / "accessories.blend"), compress=True)
    if args.render:
        bpy.context.scene.render.filepath = str(out / "studio.png")
        bpy.ops.render.render(write_still=True)
    if args.thumbs:
        thumbnails(out, products)


if __name__ == "__main__":
    main()
