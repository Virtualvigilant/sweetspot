import bpy
import math
import os

bpy.ops.wm.read_factory_settings(use_empty=True)
glb_path = os.path.abspath(os.path.join(os.path.dirname(__file__), "..", "public", "models", "sweet_spot_cup.glb"))
bpy.ops.import_scene.gltf(filepath=glb_path)

scene = bpy.context.scene
scene.render.engine = 'BLENDER_EEVEE_NEXT' if 'BLENDER_EEVEE_NEXT' in [e.identifier for e in bpy.types.RenderSettings.bl_rna.properties['engine'].enum_items] else 'BLENDER_EEVEE'
scene.render.resolution_x = 900
scene.render.resolution_y = 900
scene.render.film_transparent = False

world = bpy.data.worlds.new("StudioWorld")
scene.world = world
world.use_nodes = True
bg = world.node_tree.nodes.get("Background")
if bg:
    bg.inputs[0].default_value = (0.08, 0.045, 0.035, 1.0)
    bg.inputs[1].default_value = 1.2

# Key, Rim, and Fill Lights
def add_light(name, ltype, loc, rot, energy, color=(1, 0.95, 0.88)):
    ldata = bpy.data.lights.new(name=name, type=ltype)
    ldata.energy = energy
    ldata.color = color
    lobj = bpy.data.objects.new(name=name, object_data=ldata)
    scene.collection.objects.link(lobj)
    lobj.location = loc
    lobj.rotation_euler = rot

add_light("Key", 'AREA', (2.8, -3.5, 2.5), (1.1, 0.0, 0.65), 180.0, (1.0, 0.95, 0.88))
add_light("Fill", 'AREA', (-3.2, -2.5, 1.4), (1.2, 0.0, -0.75), 110.0, (1.0, 0.85, 0.68))
add_light("Rim", 'AREA', (0.0, 3.2, 2.8), (-0.9, 0.0, 0.0), 150.0, (1.0, 0.72, 0.55))

cam_data = bpy.data.cameras.new("Cam")
cam_data.lens = 42
cam = bpy.data.objects.new("Cam", cam_data)
scene.collection.objects.link(cam)
cam.location = (0.35, -5.25, 0.55)
cam.rotation_euler = (math.radians(87.0), 0.0, math.radians(3.8))
scene.camera = cam

out_png = r"C:\Users\Blessing Orodi\.gemini\antigravity\brain\3064d54e-8eb8-4a9a-8a87-c54617dc426d\scratch\cup_3d_verify.png"
os.makedirs(os.path.dirname(out_png), exist_ok=True)
scene.render.filepath = out_png
bpy.ops.render.render(write_still=True)
print("RENDERED_OK:", out_png)
