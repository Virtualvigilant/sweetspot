"""
Blender 4.5 CYCLES Photorealistic Studio Scene & Progressive Scroll Renderer
for THE SWEET SPOT — Handcrafted in Nakuru.

Features:
- True Cycles Path Tracing + Intel OpenImageDenoise + AgX Cinema Color Transform
- Architectural Light-Path Refractive Crystal PET Glass (crystal highlights + bright illuminated interior!)
- Procedural 3D Voronoi/Noise Bump & Subsurface Scattering for sponge cake, mascarpone cream,
  wet glossy ruby strawberries, 70% dark chocolate fudge, Oreo wafers, biscuits, almonds, and birchwood spoon
- High-res mapped "THE SWEET SPOT • HANDCRAFTED IN NAKURU" medallion & "SEALED FRESH" kraft tamper strip
"""

import bpy
import os
import sys
import math
import time

SCRIPT_DIR = os.path.dirname(os.path.abspath(__file__))
PROJECT_DIR = os.path.abspath(os.path.join(SCRIPT_DIR, ".."))
GLB_PATH = os.path.join(PROJECT_DIR, "public", "models", "sweet_spot_cup.glb")
TEX_BADGE = os.path.join(PROJECT_DIR, "public", "textures", "front_badge.png")
TEX_SEAL = os.path.join(PROJECT_DIR, "public", "textures", "seal_strip.png")
OUT_FRAMES_DIR = os.path.join(PROJECT_DIR, "public", "cycles_frames")
os.makedirs(OUT_FRAMES_DIR, exist_ok=True)

# Parse CLI args after `--`: e.g. `-- test` or `-- sequence`
argv = sys.argv[sys.argv.index("--") + 1:] if "--" in sys.argv else ["test"]
MODE = argv[0] if argv else "test"

bpy.ops.wm.read_factory_settings(use_empty=True)
bpy.ops.import_scene.gltf(filepath=GLB_PATH)

scene = bpy.context.scene
scene.render.engine = 'CYCLES'
scene.cycles.device = 'CPU'
scene.cycles.samples = 16
scene.cycles.use_adaptive_sampling = True
scene.cycles.adaptive_threshold = 0.035
scene.cycles.use_denoising = True
scene.cycles.denoiser = 'OPENIMAGEDENOISE'
scene.cycles.max_bounces = 4
scene.cycles.diffuse_bounces = 2
scene.cycles.glossy_bounces = 3
scene.cycles.transmission_bounces = 4
scene.cycles.transparent_max_bounces = 4
scene.cycles.sample_clamp_indirect = 5.0
scene.render.use_persistent_data = True

# Cinema AgX Color Management
try:
    scene.view_settings.view_transform = 'AgX'
    scene.view_settings.look = 'AgX - High Contrast'
except Exception:
    pass
scene.view_settings.exposure = -0.08

scene.render.resolution_x = 760
scene.render.resolution_y = 920
scene.render.film_transparent = True
scene.render.image_settings.file_format = 'WEBP'
scene.render.image_settings.color_mode = 'RGBA'
scene.render.image_settings.quality = 90


# ---------------------------------------------------------------------------
# Cycles Node Tree Builders
# ---------------------------------------------------------------------------
def set_in(node, names, val):
    for nm in names:
        if nm in node.inputs:
            node.inputs[nm].default_value = val
            return


def build_crystal_glass_mat(name, alpha_shadow=0.90):
    """True Cycles refractive crystal PET with LightPath shadow transparency so interior glows!"""
    mat = bpy.data.materials.new(name)
    mat.use_nodes = True
    nt = mat.node_tree
    nt.nodes.clear()

    out = nt.nodes.new("ShaderNodeOutputMaterial")
    mix = nt.nodes.new("ShaderNodeMixShader")
    lp = nt.nodes.new("ShaderNodeLightPath")
    math_mul = nt.nodes.new("ShaderNodeMath")
    math_mul.operation = 'MULTIPLY'
    math_mul.inputs[1].default_value = alpha_shadow

    bsdf = nt.nodes.new("ShaderNodeBsdfPrincipled")
    set_in(bsdf, ["Base Color"], (0.985, 0.992, 1.0, 1.0))
    set_in(bsdf, ["Roughness"], 0.022)
    set_in(bsdf, ["IOR"], 1.49)
    set_in(bsdf, ["Transmission Weight", "Transmission"], 0.97)
    set_in(bsdf, ["Coat Weight", "Clearcoat"], 1.0)
    set_in(bsdf, ["Coat Roughness", "Clearcoat Roughness"], 0.015)

    transp = nt.nodes.new("ShaderNodeBsdfTransparent")
    transp.inputs["Color"].default_value = (0.96, 0.96, 0.97, 1.0)

    nt.links.new(lp.outputs["Is Shadow Ray"], math_mul.inputs[0])
    nt.links.new(math_mul.outputs["Value"], mix.inputs["Fac"])
    nt.links.new(bsdf.outputs["BSDF"], mix.inputs[1])
    nt.links.new(transp.outputs["BSDF"], mix.inputs[2])
    nt.links.new(mix.outputs["Shader"], out.inputs["Surface"])
    return mat


def build_textured_pbr_mat(
    name,
    color_a,
    color_b=None,
    roughness=0.45,
    bump_scale=28.0,
    bump_strength=0.25,
    coat=0.0,
    coat_rough=0.04,
    subsurf=0.0,
    voronoi=False,
    stretch_z=1.0,
):
    mat = bpy.data.materials.new(name)
    mat.use_nodes = True
    nt = mat.node_tree
    nt.nodes.clear()

    out = nt.nodes.new("ShaderNodeOutputMaterial")
    bsdf = nt.nodes.new("ShaderNodeBsdfPrincipled")
    tex_coord = nt.nodes.new("ShaderNodeTexCoord")
    mapping = nt.nodes.new("ShaderNodeMapping")
    mapping.inputs["Scale"].default_value = (1.0, 1.0, stretch_z)

    if voronoi:
        tex = nt.nodes.new("ShaderNodeTexVoronoi")
        tex.inputs["Scale"].default_value = bump_scale
        tex_out = tex.outputs["Distance"]
    else:
        tex = nt.nodes.new("ShaderNodeTexNoise")
        tex.inputs["Scale"].default_value = bump_scale
        tex.inputs["Detail"].default_value = 8.0
        tex.inputs["Roughness"].default_value = 0.65
        tex_out = tex.outputs["Fac"]

    nt.links.new(tex_coord.outputs["Object"], mapping.inputs["Vector"])
    nt.links.new(mapping.outputs["Vector"], tex.inputs["Vector"])

    if color_b:
        mix_col = nt.nodes.new("ShaderNodeMix")
        mix_col.data_type = 'RGBA'
        mix_col.inputs["A"].default_value = (*color_a, 1.0)
        mix_col.inputs["B"].default_value = (*color_b, 1.0)
        nt.links.new(tex_out, mix_col.inputs["Factor"])
        nt.links.new(mix_col.outputs["Result"], bsdf.inputs["Base Color"])
    else:
        set_in(bsdf, ["Base Color"], (*color_a, 1.0))

    set_in(bsdf, ["Roughness"], roughness)
    set_in(bsdf, ["Coat Weight", "Clearcoat"], coat)
    set_in(bsdf, ["Coat Roughness", "Clearcoat Roughness"], coat_rough)
    set_in(bsdf, ["Subsurface Weight", "Subsurface"], subsurf)
    if subsurf > 0:
        set_in(bsdf, ["Subsurface Scale"], 0.04)

    if bump_strength > 0:
        bump = nt.nodes.new("ShaderNodeBump")
        bump.inputs["Strength"].default_value = bump_strength
        bump.inputs["Distance"].default_value = 0.015
        nt.links.new(tex_out, bump.inputs["Height"])
        nt.links.new(bump.outputs["Normal"], bsdf.inputs["Normal"])

    nt.links.new(bsdf.outputs["BSDF"], out.inputs["Surface"])
    return mat


def build_image_label_mat(name, img_path, roughness=0.68, flip_v=False):
    mat = bpy.data.materials.new(name)
    mat.use_nodes = True
    nt = mat.node_tree
    nt.nodes.clear()

    out = nt.nodes.new("ShaderNodeOutputMaterial")
    bsdf = nt.nodes.new("ShaderNodeBsdfPrincipled")
    set_in(bsdf, ["Roughness"], roughness)

    tex_coord = nt.nodes.new("ShaderNodeTexCoord")
    mapping = nt.nodes.new("ShaderNodeMapping")
    if flip_v:
        mapping.inputs["Location"].default_value = (0.0, 1.0, 0.0)
        mapping.inputs["Scale"].default_value = (1.0, -1.0, 1.0)

    img_node = nt.nodes.new("ShaderNodeTexImage")
    img_node.image = bpy.data.images.load(img_path)

    # Subtle paper micro-grain bump
    noise = nt.nodes.new("ShaderNodeTexNoise")
    noise.inputs["Scale"].default_value = 120.0
    bump = nt.nodes.new("ShaderNodeBump")
    bump.inputs["Strength"].default_value = 0.06

    nt.links.new(tex_coord.outputs["UV"], mapping.inputs["Vector"])
    nt.links.new(mapping.outputs["Vector"], img_node.inputs["Vector"])
    nt.links.new(img_node.outputs["Color"], bsdf.inputs["Base Color"])
    nt.links.new(tex_coord.outputs["Object"], noise.inputs["Vector"])
    nt.links.new(noise.outputs["Fac"], bump.inputs["Height"])
    nt.links.new(bump.outputs["Normal"], bsdf.inputs["Normal"])
    nt.links.new(bsdf.outputs["BSDF"], out.inputs["Surface"])
    return mat


# Create Cycles Materials (Rich commercial food contrast)
C_GLASS = build_crystal_glass_mat("Cyc_CrystalPET", alpha_shadow=0.88)
C_CRUMB = build_textured_pbr_mat("Cyc_Crumb", (0.46, 0.24, 0.06), (0.72, 0.44, 0.14), roughness=0.86, bump_scale=55.0, bump_strength=0.60, subsurf=0.15, voronoi=True)
C_SPONGE = build_textured_pbr_mat("Cyc_Sponge", (0.62, 0.36, 0.10), (0.84, 0.56, 0.20), roughness=0.78, bump_scale=42.0, bump_strength=0.48, subsurf=0.25, voronoi=True)
C_CREAM = build_textured_pbr_mat("Cyc_Mascarpone", (0.98, 0.94, 0.84), (1.0, 0.98, 0.92), roughness=0.22, bump_scale=22.0, bump_strength=0.07, coat=0.45, coat_rough=0.08, subsurf=0.50)
C_COMPOTE = build_textured_pbr_mat("Cyc_BerryCompote", (0.24, 0.005, 0.025), (0.48, 0.012, 0.055), roughness=0.035, bump_scale=14.0, bump_strength=0.09, coat=1.0, coat_rough=0.02, subsurf=0.28)
C_STRAW_IN = build_textured_pbr_mat("Cyc_StrawSlice", (0.58, 0.018, 0.045), (0.90, 0.16, 0.19), roughness=0.14, bump_scale=38.0, bump_strength=0.18, coat=0.95, coat_rough=0.03, subsurf=0.40)
C_STRAW_OUT = build_textured_pbr_mat("Cyc_StrawWhole", (0.46, 0.01, 0.03), (0.72, 0.03, 0.07), roughness=0.12, bump_scale=48.0, bump_strength=0.30, coat=1.0, coat_rough=0.025, subsurf=0.35, voronoi=True)
C_BLUEBERRY = build_textured_pbr_mat("Cyc_Blueberry", (0.025, 0.03, 0.10), (0.07, 0.09, 0.22), roughness=0.26, bump_scale=30.0, bump_strength=0.08, coat=0.45, subsurf=0.15)
C_MANGO = build_textured_pbr_mat("Cyc_Mango", (0.92, 0.42, 0.01), (1.0, 0.62, 0.04), roughness=0.12, bump_scale=20.0, bump_strength=0.08, coat=0.85, subsurf=0.45)
C_KIWI = build_textured_pbr_mat("Cyc_Kiwi", (0.14, 0.46, 0.05), (0.30, 0.66, 0.12), roughness=0.14, bump_scale=28.0, bump_strength=0.12, coat=0.85, subsurf=0.40)
C_FUDGE = build_textured_pbr_mat("Cyc_DarkFudge", (0.018, 0.006, 0.003), (0.042, 0.015, 0.008), roughness=0.04, bump_scale=12.0, bump_strength=0.04, coat=1.0, coat_rough=0.02)
C_OREO = build_textured_pbr_mat("Cyc_OreoWafer", (0.035, 0.026, 0.024), (0.07, 0.052, 0.048), roughness=0.85, bump_scale=65.0, bump_strength=0.48, voronoi=True)
C_BISCUIT = build_textured_pbr_mat("Cyc_GoldenBiscuit", (0.62, 0.34, 0.12), (0.78, 0.48, 0.20), roughness=0.72, bump_scale=48.0, bump_strength=0.35, voronoi=True)
C_ALMOND = build_textured_pbr_mat("Cyc_Almond", (0.42, 0.19, 0.07), (0.58, 0.30, 0.12), roughness=0.38, bump_scale=36.0, bump_strength=0.28, coat=0.25, stretch_z=0.25)
C_PISTACHIO = build_textured_pbr_mat("Cyc_Pistachio", (0.36, 0.62, 0.14), (0.58, 0.76, 0.28), roughness=0.48, bump_scale=40.0, bump_strength=0.3)
C_MINT = build_textured_pbr_mat("Cyc_Mint", (0.07, 0.42, 0.12), (0.16, 0.58, 0.20), roughness=0.28, bump_scale=30.0, bump_strength=0.18, subsurf=0.35)
C_TWINE = build_textured_pbr_mat("Cyc_JuteTwine", (0.56, 0.40, 0.22), (0.74, 0.57, 0.35), roughness=0.92, bump_scale=85.0, bump_strength=0.55)
C_SPOON = build_textured_pbr_mat("Cyc_BirchSpoon", (0.78, 0.61, 0.39), (0.88, 0.74, 0.53), roughness=0.46, bump_scale=26.0, bump_strength=0.14, stretch_z=0.12)
C_BADGE = build_image_label_mat("Cyc_FrontBadge", TEX_BADGE, roughness=0.58, flip_v=False)
C_SEAL = build_image_label_mat("Cyc_SealStrip", TEX_SEAL, roughness=0.78, flip_v=False)
C_CREAM_FILL = build_textured_pbr_mat("Cyc_OreoCream", (0.98, 0.97, 0.94), None, roughness=0.32, bump_scale=25.0, bump_strength=0.08)

# Assign Cycles Materials & Record Rest Transforms
stage_groups = {}
all_objs = {}

for obj in bpy.data.objects:
    all_objs[obj.name] = obj
    obj["rest_loc"] = tuple(obj.location)
    obj["rest_rot"] = tuple(obj.rotation_euler)
    obj["rest_scale"] = tuple(obj.scale)
    if obj.name.startswith("Grp_"):
        stage_groups[obj.name] = obj

    if obj.type != 'MESH':
        continue
    nm = obj.name
    mat = None
    if nm in ("Cup_Body", "Cup_Dome_Lid"):
        mat = C_GLASS
    elif nm == "Layer_CakeCrumb_Bed":
        mat = C_CRUMB
    elif nm.startswith("Cake_Cube_"):
        mat = C_SPONGE
    elif nm.startswith("Layer_Cream_"):
        mat = C_CREAM
    elif nm == "Layer_Fruit_Compote":
        mat = C_COMPOTE
    elif nm.startswith("Strawberry_Wall_"):
        mat = C_STRAW_IN
    elif nm.startswith("Strawberry_Crown_"):
        mat = C_STRAW_OUT
    elif nm.startswith("Blueberry_"):
        mat = C_BLUEBERRY
    elif nm.startswith("Mango_Chunk_"):
        mat = C_MANGO
    elif nm.startswith("Kiwi_Chunk_"):
        mat = C_KIWI
    elif nm == "Layer_Fudge_Ribbon":
        mat = C_FUDGE
    elif "_Wafer_" in nm:
        mat = C_OREO
    elif "_Cream" in nm:
        mat = C_CREAM_FILL
    elif nm.startswith("Golden_Biscuit_") or nm.startswith("Wafer_Stick_"):
        mat = C_BISCUIT
    elif nm.startswith("Roasted_Almond_"):
        mat = C_ALMOND
    elif nm.startswith("Pistachio_Shard_"):
        mat = C_PISTACHIO
    elif nm.startswith("Mint_Leaf_"):
        mat = C_MINT
    elif nm in ("Front_Badge", "Top_Dome_Seal"):
        mat = C_BADGE
    elif nm == "Seal_Strip":
        mat = C_SEAL
    elif nm.startswith("Jute_Twine_"):
        mat = C_TWINE
    elif nm == "Wooden_Spoon":
        mat = C_SPOON

    if mat:
        obj.data.materials.clear()
        obj.data.materials.append(mat)

# ---------------------------------------------------------------------------
# Golden-Hour Commercial Food Photography Studio Lighting + Sky Gradient World
# ---------------------------------------------------------------------------
world = bpy.data.worlds.new("CyclesStudioWorld")
scene.world = world
world.use_nodes = True
wnt = world.node_tree
wnt.nodes.clear()
w_out = wnt.nodes.new("ShaderNodeOutputWorld")
w_bg = wnt.nodes.new("ShaderNodeBackground")
w_sky = wnt.nodes.new("ShaderNodeTexGradient")
w_ramp = wnt.nodes.new("ShaderNodeValToRGB")
w_ramp.color_ramp.elements[0].color = (0.08, 0.04, 0.03, 1.0)
w_ramp.color_ramp.elements[1].color = (0.45, 0.30, 0.18, 1.0)
w_bg.inputs["Strength"].default_value = 0.85
wnt.links.new(w_sky.outputs["Fac"], w_ramp.inputs["Fac"])
wnt.links.new(w_ramp.outputs["Color"], w_bg.inputs["Color"])
wnt.links.new(w_bg.outputs["Background"], w_out.inputs["Surface"])


def add_area_light(name, loc, target_pt, energy, size_x, size_y, color):
    ldata = bpy.data.lights.new(name=name, type='AREA')
    ldata.shape = 'RECTANGLE'
    ldata.size = size_x
    ldata.size_y = size_y
    ldata.energy = energy
    ldata.color = color
    lobj = bpy.data.objects.new(name=name, object_data=ldata)
    scene.collection.objects.link(lobj)
    lobj.location = loc
    direction = (target_pt - lobj.location).normalized()
    lobj.rotation_euler = direction.to_track_quat('-Z', 'Y').to_euler()
    return lobj


from mathutils import Vector
target_center = Vector((0.0, 0.0, 0.25))
# Tall right-front vertical softbox for signature commercial glass specular strip!
add_area_light("KeySoftbox", Vector((2.9, -3.4, 1.8)), target_center, 185.0, 1.1, 3.8, (1.0, 0.96, 0.90))
# Warm golden-hour left fill softbox
add_area_light("GoldenFill", Vector((-3.4, -2.6, 1.1)), target_center, 115.0, 1.8, 3.2, (1.0, 0.82, 0.60))
# Overhead soft crown light for cream & fruit highlights
add_area_light("TopCrown", Vector((0.0, -0.6, 4.2)), target_center, 95.0, 2.2, 2.2, (1.0, 0.97, 0.92))
# Strong warm amber rim kicker from behind to make crystal glass edges & berries glow!
add_area_light("BackRimKicker", Vector((-1.4, 3.2, 1.9)), target_center, 210.0, 2.4, 2.8, (1.0, 0.68, 0.38))
add_area_light("RightRimKicker", Vector((2.6, 2.4, 1.2)), target_center, 140.0, 1.4, 2.6, (1.0, 0.85, 0.72))

# Camera setup: remember glTF import in Blender has +Z up, -Y front!
cam_data = bpy.data.cameras.new("CyclesCam")
cam_data.lens = 50
cam = bpy.data.objects.new("CyclesCam", cam_data)
scene.collection.objects.link(cam)
scene.camera = cam


def set_camera_for_progress(p, extra_dist=0.0):
    # Subtle cinematic camera tilt: during stages 1..5 look slightly down into the open cup, then settle level at Stage 6!
    open_look = math.sin(min(1.0, p / 0.92) * math.pi)
    cam_dist = 5.45 + extra_dist
    cam_z = 0.42 + open_look * 0.95
    cam_x = math.sin(p * math.pi * 2.0) * 0.35 * (1.0 - (p ** 3))
    cam.location = Vector((cam_x, -cam_dist, cam_z))
    look_target = Vector((0.0, 0.0, 0.24 - (1.0 - p) * 0.16))
    direction = (look_target - cam.location).normalized()
    cam.rotation_euler = direction.to_track_quat('-Z', 'Y').to_euler()


# ---------------------------------------------------------------------------
# Stage Choreography Helper (Matches 6 Scroll Stages 0.00 -> 1.00!)
# Note: At p = 0.00, Stage 1 (Cake Crumb Base + initial sponge cubes) is ALREADY visible in the crystal cup!
# ---------------------------------------------------------------------------
def clamp01(v):
    return max(0.0, min(1.0, v))


def ease_out_back(t):
    c1 = 1.70158
    c3 = c1 + 1.0
    return 1.0 + c3 * ((t - 1.0) ** 3) + c1 * ((t - 1.0) ** 2)


def ease_out_cubic(t):
    return 1.0 - ((1.0 - t) ** 3)


def apply_cup_state(p, exploded=0.0, peel=0.0):
    root = all_objs.get("SweetSpot_Root")
    if root:
        # Gentle showcase rotation during middle stages, landing dead-front (0.0) at p=0 and p=1!
        spin_z = math.sin(p * math.pi) * 0.52
        root.rotation_euler = (0.0, 0.0, spin_z)

    # Stage 1: Cake Crumb Bed (already 75% settled at p=0.0 so Stage 01 is NEVER empty!) + 14 Sponge Cubes (0.00 -> 0.17)
    crumb = all_objs.get("Layer_CakeCrumb_Bed")
    if crumb:
        rl, rr, rs = crumb["rest_loc"], crumb["rest_rot"], crumb["rest_scale"]
        t_c = 0.72 + 0.28 * ease_out_cubic(clamp01(p / 0.10))
        crumb.hide_render = False
        crumb.scale = (rs[0], rs[1], rs[2] * t_c)
        crumb.location = (rl[0], rl[1], rl[2] - (1.0 - t_c) * 0.15)

    cake_cubes = sorted([o for nm, o in all_objs.items() if nm.startswith("Cake_Cube_")], key=lambda x: x.name)
    for idx, cube in enumerate(cake_cubes):
        rl, rr, rs = cube["rest_loc"], cube["rest_rot"], cube["rest_scale"]
        # First 5 cubes already mid-drop at p=0.0 so frame 0 looks dynamic & appetizing!
        start = -0.04 + (idx / max(1, len(cake_cubes))) * 0.14
        t = clamp01((p - start) / 0.08)
        cube.hide_render = t <= 0.01
        eb = ease_out_back(t)
        sc = max(0.01, clamp01(t * 1.4))
        cube.scale = (rs[0] * sc, rs[1] * sc, rs[2] * sc)
        cube.location = (rl[0], rl[1], rl[2] + (1.0 - eb) * 1.45)
        cube.rotation_euler = (rr[0] + (1.0 - t) * 1.6, rr[1] + (1.0 - t) * 1.3, rr[2])

    # Stage 2: Whipped Mascarpone Cream (0.17 -> 0.35)
    for nm, st, dur in [("Layer_Cream_Lower", 0.16, 0.09), ("Layer_Cream_Core", 0.21, 0.10), ("Layer_Cream_PipedSwirl", 0.22, 0.12)]:
        ob = all_objs.get(nm)
        if not ob:
            continue
        rl, rr, rs = ob["rest_loc"], ob["rest_rot"], ob["rest_scale"]
        t = clamp01((p - st) / dur)
        ob.hide_render = t <= 0.01
        ec = ease_out_back(t) if "Swirl" in nm else ease_out_cubic(t)
        sc = max(0.01, ec)
        ob.scale = (rs[0] * (0.85 + 0.15 * clamp01(t)), rs[1] * (0.85 + 0.15 * clamp01(t)), rs[2] * sc)
        ob.location = (rl[0], rl[1], rl[2] - (1.0 - clamp01(t)) * 0.18)
        if "Swirl" in nm:
            ob.rotation_euler = (rr[0], rr[1], rr[2] + (1.0 - t) * math.pi * 1.4)

    # Stage 3: Ruby Compote, Wall Strawberries & Orchard Fruits (0.35 -> 0.54)
    comp = all_objs.get("Layer_Fruit_Compote")
    if comp:
        rl, rr, rs = comp["rest_loc"], comp["rest_rot"], comp["rest_scale"]
        t = ease_out_cubic(clamp01((p - 0.34) / 0.08))
        comp.hide_render = t <= 0.01
        sc = max(0.01, t)
        comp.scale = (rs[0] * sc, rs[1] * sc, rs[2] * sc)

    wall_berries = sorted([o for nm, o in all_objs.items() if nm.startswith("Strawberry_Wall_")], key=lambda x: x.name)
    for idx, wb in enumerate(wall_berries):
        rl, rr, rs = wb["rest_loc"], wb["rest_rot"], wb["rest_scale"]
        st = 0.36 + (idx / max(1, len(wall_berries))) * 0.07
        t = clamp01((p - st) / 0.065)
        wb.hide_render = t <= 0.01
        eb = ease_out_back(t)
        sc = max(0.01, clamp01(t * 1.35))
        wb.scale = (rs[0] * sc, rs[1] * sc, rs[2] * sc)
        wb.location = (rl[0], rl[1], rl[2] + (1.0 - eb) * 1.1)

    top_fruits = sorted(
        [o for nm, o in all_objs.items() if nm.startswith(("Blueberry_", "Mango_Chunk_", "Kiwi_Chunk_", "Strawberry_Crown_"))],
        key=lambda x: x.name,
    )
    for idx, fr in enumerate(top_fruits):
        rl, rr, rs = fr["rest_loc"], fr["rest_rot"], fr["rest_scale"]
        st = 0.41 + (idx / max(1, len(top_fruits))) * 0.08
        t = clamp01((p - st) / 0.06)
        fr.hide_render = t <= 0.01
        eb = ease_out_back(t)
        sc = max(0.01, clamp01(t * 1.35))
        fr.scale = (rs[0] * sc, rs[1] * sc, rs[2] * sc)
        fr.location = (rl[0], rl[1], rl[2] + (1.0 - eb) * 1.55)

    # Stage 4: Dark Fudge, Oreo Cookies & Golden Biscuits (0.54 -> 0.72)
    fudge = all_objs.get("Layer_Fudge_Ribbon")
    if fudge:
        rl, rr, rs = fudge["rest_loc"], fudge["rest_rot"], fudge["rest_scale"]
        t = ease_out_cubic(clamp01((p - 0.54) / 0.08))
        fudge.hide_render = t <= 0.01
        sc = max(0.01, t)
        fudge.scale = (rs[0] * sc, rs[1] * sc, rs[2] * sc)

    cookie_parents = sorted(
        [
            o for nm, o in all_objs.items()
            if (nm in ("Oreo_Cookie_01", "Oreo_Cookie_02", "Oreo_Cookie_03", "Wafer_Stick_01") or nm.startswith("Golden_Biscuit_"))
        ],
        key=lambda x: x.name,
    )
    for idx, ck in enumerate(cookie_parents):
        rl, rr, rs = ck["rest_loc"], ck["rest_rot"], ck["rest_scale"]
        st = 0.57 + (idx / max(1, len(cookie_parents))) * 0.08
        t = clamp01((p - st) / 0.07)
        vis = t > 0.01
        ck.hide_render = not vis
        for ch in ck.children_recursive:
            ch.hide_render = not vis
        eb = ease_out_back(t)
        sc = max(0.01, clamp01(t * 1.3))
        ck.scale = (rs[0] * sc, rs[1] * sc, rs[2] * sc)
        ck.location = (rl[0], rl[1], rl[2] + (1.0 - eb) * 1.5)

    # Stage 5: Roasted Almonds, Pistachio Shards & Mint Crown (0.72 -> 0.87)
    nuts = sorted([o for nm, o in all_objs.items() if nm.startswith(("Roasted_Almond_", "Pistachio_Shard_"))], key=lambda x: x.name)
    for idx, nt_ob in enumerate(nuts):
        rl, rr, rs = nt_ob["rest_loc"], nt_ob["rest_rot"], nt_ob["rest_scale"]
        st = 0.72 + (idx / max(1, len(nuts))) * 0.09
        t = clamp01((p - st) / 0.055)
        nt_ob.hide_render = t <= 0.01
        eb = ease_out_back(t)
        sc = max(0.01, clamp01(t * 1.35))
        nt_ob.scale = (rs[0] * sc, rs[1] * sc, rs[2] * sc)
        nt_ob.location = (rl[0], rl[1], rl[2] + (1.0 - eb) * 1.45)

    mints = sorted([o for nm, o in all_objs.items() if nm.startswith("Mint_Leaf_")], key=lambda x: x.name)
    for idx, mn in enumerate(mints):
        rl, rr, rs = mn["rest_loc"], mn["rest_rot"], mn["rest_scale"]
        t = clamp01((p - (0.80 + idx * 0.025)) / 0.06)
        mn.hide_render = t <= 0.01
        eb = ease_out_back(t)
        sc = max(0.01, eb)
        mn.scale = (rs[0] * sc, rs[1] * sc, rs[2] * sc)
        mn.location = (rl[0], rl[1], rl[2] + (1.0 - eb) * 0.8)

    # Stage 6: Dome Lid, Seal Strip, Badge, Jute Twine & Birch Spoon (0.87 -> 1.00)
    t_dome = ease_out_cubic(clamp01((p - 0.87) / 0.065))
    t_seal = ease_out_cubic(clamp01((p - 0.91) / 0.06))
    t_twine = ease_out_back(clamp01((p - 0.92) / 0.06))
    t_spoon = ease_out_back(clamp01((p - 0.93) / 0.065))

    peel_lift = peel * 0.95
    for nm in ("Cup_Dome_Lid", "Seal_Strip", "Top_Dome_Seal"):
        ob = all_objs.get(nm)
        if not ob:
            continue
        rl, rr, rs = ob["rest_loc"], ob["rest_rot"], ob["rest_scale"]
        tt = t_dome if nm == "Cup_Dome_Lid" else t_seal
        ob.hide_render = tt <= 0.01
        ob.location = (rl[0], rl[1] + peel * 0.15, rl[2] + (1.0 - tt) * 1.85 + peel_lift)
        ob.rotation_euler = (rr[0] - peel * 0.25, rr[1], rr[2])

    badge = all_objs.get("Front_Badge")
    if badge:
        rl, rr, rs = badge["rest_loc"], badge["rest_rot"], badge["rest_scale"]
        badge.hide_render = t_seal <= 0.01
        sb = max(0.01, ease_out_back(clamp01((p - 0.91) / 0.06)))
        badge.scale = (rs[0] * sb, rs[1] * sb, rs[2] * sb)
        badge.location = (rl[0], rl[1] - (1.0 - t_seal) * 0.35, rl[2])

    for nm in ("Jute_Twine_Ring_01", "Jute_Twine_Ring_02", "Jute_Twine_Bow_Up", "Jute_Twine_Bow_Down"):
        ob = all_objs.get(nm)
        if not ob:
            continue
        rl, rr, rs = ob["rest_loc"], ob["rest_rot"], ob["rest_scale"]
        ob.hide_render = t_twine <= 0.01
        cinch = 1.0 + (1.0 - clamp01((p - 0.92) / 0.06)) * 0.32
        ob.scale = (rs[0] * cinch, rs[1] * cinch, rs[2])

    spoon = all_objs.get("Wooden_Spoon")
    if spoon:
        rl, rr, rs = spoon["rest_loc"], spoon["rest_rot"], spoon["rest_scale"]
        spoon.hide_render = t_spoon <= 0.01
        spoon.location = (rl[0] + peel * 0.12, rl[1], rl[2] + (1.0 - t_spoon) * 1.75)

    # Exploded X-Ray separation along Z (up in Blender!)
    offsets = {
        "Grp_00_Vessel": -0.68,
        "Grp_01_CakeBase": -0.38,
        "Grp_02_CreamVelvet": -0.02,
        "Grp_03_FruitsBerries": 0.38,
        "Grp_04_CookiesBiscuits": 0.78,
        "Grp_05_NutsCrown": 1.12,
        "Grp_06_PackagingSeal": 1.52,
    }
    for gnm, zoff in offsets.items():
        grp = stage_groups.get(gnm)
        if grp:
            rl = grp["rest_loc"]
            grp.location = (rl[0], rl[1], rl[2] + exploded * zoff)


# ---------------------------------------------------------------------------
# Execute Benchmark or Full Sequence Render
# ---------------------------------------------------------------------------
t0 = time.time()
if MODE == "test":
    apply_cup_state(1.0, exploded=0.0, peel=0.0)
    set_camera_for_progress(1.0)
    test_out = os.path.join(OUT_FRAMES_DIR, "cycles_hero.webp")
    scene.render.filepath = test_out
    bpy.ops.render.render(write_still=True)
    print(f"CYCLES_TEST_DONE in {time.time() - t0:.2f}s -> {test_out}")
elif MODE == "exploded_only":
    apply_cup_state(1.0, exploded=1.0, peel=0.0)
    cam.location = Vector((0.0, -7.65, 1.05))
    look_target = Vector((0.0, 0.0, 0.48))
    cam.rotation_euler = (look_target - cam.location).normalized().to_track_quat('-Z', 'Y').to_euler()
    scene.render.filepath = os.path.join(OUT_FRAMES_DIR, "cycles_exploded.webp")
    bpy.ops.render.render(write_still=True)
    print("EXPLODED_REFRAMED_OK", flush=True)
elif MODE == "sequence":
    NUM_FRAMES = 16
    # 1. Render 16 progressive scroll Cycles frames (frame_00.webp .. frame_15.webp)
    for f_idx in range(NUM_FRAMES):
        p = f_idx / (NUM_FRAMES - 1)
        apply_cup_state(p, exploded=0.0, peel=0.0)
        set_camera_for_progress(p)
        fpath = os.path.join(OUT_FRAMES_DIR, f"frame_{f_idx:02d}.webp")
        scene.render.filepath = fpath
        ft = time.time()
        bpy.ops.render.render(write_still=True)
        print(f"FRAME {f_idx + 1}/{NUM_FRAMES} (p={p:.2f}) rendered in {time.time() - ft:.2f}s", flush=True)

    # Copy final frame_15 as cycles_hero.webp so Hero uses the exact ultra-rich final sealed cup!
    import shutil
    shutil.copyfile(os.path.join(OUT_FRAMES_DIR, "frame_15.webp"), os.path.join(OUT_FRAMES_DIR, "cycles_hero.webp"))

    # 2. Render special high-res Cycles interactive state views: Exploded X-Ray & Peeled-Seal Peek!
    apply_cup_state(1.0, exploded=1.0, peel=0.0)
    set_camera_for_progress(0.5, extra_dist=1.45)
    scene.render.filepath = os.path.join(OUT_FRAMES_DIR, "cycles_exploded.webp")
    bpy.ops.render.render(write_still=True)

    apply_cup_state(1.0, exploded=0.0, peel=1.0)
    set_camera_for_progress(0.88, extra_dist=0.55)
    scene.render.filepath = os.path.join(OUT_FRAMES_DIR, "cycles_peek.webp")
    bpy.ops.render.render(write_still=True)

    print(f"ALL_CYCLES_RENDERS_COMPLETE in {time.time() - t0:.2f}s", flush=True)
