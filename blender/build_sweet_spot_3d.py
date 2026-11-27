"""
Blender 4.5 Procedural 3D Dessert Cup & Ingredients Generator for THE SWEET SPOT.
Builds named, smooth-shaded, UV-mapped 3D meshes organized by scroll-assembly stage
and exports `public/models/sweet_spot_cup.glb`.
"""

import bpy
import bmesh
import math
import random
import os
from mathutils import Vector, Euler

random.seed(42)

# ---------------------------------------------------------------------------
# 1. Reset Scene
# ---------------------------------------------------------------------------
bpy.ops.wm.read_factory_settings(use_empty=True)
scene = bpy.context.scene

# Cup profile helper: z in [-1.15, 0.88] -> outer radius
Z_BOTTOM = -1.15
Z_RIM = 0.88
R_BOTTOM = 0.64
R_RIM = 0.92


def cup_radius_at(z):
    t = max(0.0, min(1.0, (z - Z_BOTTOM) / (Z_RIM - Z_BOTTOM)))
    return R_BOTTOM + (R_RIM - R_BOTTOM) * (t ** 0.92)


# ---------------------------------------------------------------------------
# 2. Material Helper (Blender 4.5 Principled BSDF compatible)
# ---------------------------------------------------------------------------
def make_mat(name, color, roughness=0.4, metallic=0.0, transmission=0.0, ior=1.45, coat=0.0, subsurface=0.0, alpha=1.0):
    mat = bpy.data.materials.new(name=name)
    mat.use_nodes = True
    nodes = mat.node_tree.nodes
    bsdf = nodes.get("Principled BSDF")
    if bsdf is None:
        bsdf = nodes.new("ShaderNodeBsdfPrincipled")
    bsdf.inputs["Base Color"].default_value = (color[0], color[1], color[2], 1.0)
    bsdf.inputs["Roughness"].default_value = roughness
    bsdf.inputs["Metallic"].default_value = metallic
    bsdf.inputs["IOR"].default_value = ior
    if "Alpha" in bsdf.inputs:
        bsdf.inputs["Alpha"].default_value = alpha
    if transmission > 0:
        if "Transmission Weight" in bsdf.inputs:
            bsdf.inputs["Transmission Weight"].default_value = transmission
        elif "Transmission" in bsdf.inputs:
            bsdf.inputs["Transmission"].default_value = transmission
        mat.blend_method = 'BLEND' if hasattr(mat, 'blend_method') else 'OPAQUE'
    if coat > 0:
        if "Coat Weight" in bsdf.inputs:
            bsdf.inputs["Coat Weight"].default_value = coat
        elif "Clearcoat" in bsdf.inputs:
            bsdf.inputs["Clearcoat"].default_value = coat
    if subsurface > 0:
        if "Subsurface Weight" in bsdf.inputs:
            bsdf.inputs["Subsurface Weight"].default_value = subsurface
    return mat


MAT_CLEAR_PET = make_mat("Mat_ClearPET", (0.97, 0.985, 1.0), roughness=0.04, transmission=0.95, ior=1.49, coat=0.6, alpha=0.28)
MAT_CAKE_CRUMB = make_mat("Mat_CakeCrumb", (0.76, 0.53, 0.24), roughness=0.88, subsurface=0.15)
MAT_SPONGE_CUBE = make_mat("Mat_SpongeCube", (0.83, 0.61, 0.30), roughness=0.82, subsurface=0.2)
MAT_CREAM = make_mat("Mat_Cream", (0.99, 0.965, 0.89), roughness=0.26, coat=0.25, subsurface=0.35)
MAT_COMPOTE = make_mat("Mat_BerryCompote", (0.58, 0.035, 0.11), roughness=0.10, coat=0.85, transmission=0.25)
MAT_STRAWBERRY_OUTER = make_mat("Mat_StrawberryOuter", (0.76, 0.055, 0.12), roughness=0.22, coat=0.55, subsurface=0.3)
MAT_STRAWBERRY_INNER = make_mat("Mat_StrawberryInner", (0.94, 0.28, 0.31), roughness=0.30, coat=0.35, subsurface=0.35)
MAT_BLUEBERRY = make_mat("Mat_Blueberry", (0.09, 0.10, 0.24), roughness=0.28, coat=0.35)
MAT_MANGO = make_mat("Mat_Mango", (0.98, 0.62, 0.06), roughness=0.18, coat=0.5, subsurface=0.35)
MAT_KIWI = make_mat("Mat_Kiwi", (0.30, 0.66, 0.16), roughness=0.24, coat=0.45, subsurface=0.3)
MAT_FUDGE = make_mat("Mat_DarkFudge", (0.09, 0.04, 0.025), roughness=0.12, coat=0.85)
MAT_OREO_WAFER = make_mat("Mat_OreoWafer", (0.065, 0.05, 0.048), roughness=0.78)
MAT_OREO_CREAM = make_mat("Mat_OreoCream", (0.98, 0.97, 0.94), roughness=0.35)
MAT_BISCUIT = make_mat("Mat_GoldenBiscuit", (0.72, 0.44, 0.18), roughness=0.72)
MAT_ALMOND = make_mat("Mat_RoastedAlmond", (0.52, 0.28, 0.12), roughness=0.46, coat=0.15)
MAT_PISTACHIO = make_mat("Mat_Pistachio", (0.46, 0.68, 0.24), roughness=0.52)
MAT_MINT = make_mat("Mat_MintLeaf", (0.12, 0.48, 0.18), roughness=0.34, subsurface=0.25)
MAT_KRAFT = make_mat("Mat_KraftSeal", (0.76, 0.60, 0.42), roughness=0.85)
MAT_BADGE = make_mat("Mat_FrontBadge", (0.96, 0.93, 0.87), roughness=0.62)
MAT_TWINE = make_mat("Mat_JuteTwine", (0.68, 0.52, 0.32), roughness=0.92)
MAT_WOOD_SPOON = make_mat("Mat_BirchSpoon", (0.86, 0.71, 0.50), roughness=0.55)


def link_obj(name, mesh, mat=None, parent=None):
    obj = bpy.data.objects.new(name, mesh)
    scene.collection.objects.link(obj)
    if mat:
        if len(obj.data.materials) == 0:
            obj.data.materials.append(mat)
        else:
            obj.data.materials[0] = mat
    if parent:
        obj.parent = parent
    for poly in obj.data.polygons:
        poly.use_smooth = True
    return obj


def create_empty(name, loc=(0, 0, 0), parent=None):
    empty = bpy.data.objects.new(name, None)
    empty.location = loc
    scene.collection.objects.link(empty)
    if parent:
        empty.parent = parent
    return empty


root = create_empty("SweetSpot_Root")
grp_vessel = create_empty("Grp_00_Vessel", parent=root)
grp_stage1 = create_empty("Grp_01_CakeBase", parent=root)
grp_stage2 = create_empty("Grp_02_CreamVelvet", parent=root)
grp_stage3 = create_empty("Grp_03_FruitsBerries", parent=root)
grp_stage4 = create_empty("Grp_04_CookiesBiscuits", parent=root)
grp_stage5 = create_empty("Grp_05_NutsCrown", parent=root)
grp_stage6 = create_empty("Grp_06_PackagingSeal", parent=root)


# ---------------------------------------------------------------------------
# Helper: Revolved Profile Mesh (Lathe around Z axis)
# ---------------------------------------------------------------------------
def build_lathe_mesh(name, profile_pts, segs=72, wave_fn=None):
    """profile_pts: list of (r, z). Builds smooth revolved surface."""
    bm = bmesh.new()
    rings = []
    for idx_p, (r_base, z_base) in enumerate(profile_pts):
        if r_base <= 1e-5:
            v_center = bm.verts.new((0.0, 0.0, z_base))
            rings.append([v_center])
        else:
            ring = []
            for s in range(segs):
                ang = (2.0 * math.pi * s) / segs
                dr, dz = (0.0, 0.0)
                if wave_fn:
                    dr, dz = wave_fn(ang, idx_p, r_base, z_base)
                rr = max(0.001, r_base + dr)
                zz = z_base + dz
                ring.append(bm.verts.new((rr * math.cos(ang), rr * math.sin(ang), zz)))
            rings.append(ring)

    for i in range(len(rings) - 1):
        r1 = rings[i]
        r2 = rings[i + 1]
        if len(r1) == 1 and len(r2) > 1:
            c = r1[0]
            for s in range(segs):
                sn = (s + 1) % segs
                bm.faces.new((c, r2[sn], r2[s]))
        elif len(r1) > 1 and len(r2) == 1:
            c = r2[0]
            for s in range(segs):
                sn = (s + 1) % segs
                bm.faces.new((r1[s], r1[sn], c))
        elif len(r1) > 1 and len(r2) > 1:
            for s in range(segs):
                sn = (s + 1) % segs
                bm.faces.new((r1[s], r1[sn], r2[sn], r2[s]))

    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    mesh = bpy.data.meshes.new(name)
    bm.to_mesh(mesh)
    bm.free()
    return mesh


# ---------------------------------------------------------------------------
# 3. Stage 0: Crystal Clear PET Cup Body
# ---------------------------------------------------------------------------
cup_profile = [
    (0.0, -1.15),
    (0.42, -1.13),  # recessed center punted base
    (0.56, -1.16),  # base foot ring
    (0.635, -1.15),
    (0.655, -1.04),
    (0.648, -0.98), # subtle lower grip rib
    (0.668, -0.90),
    (0.745, -0.35),
    (0.835, 0.30),
    (0.905, 0.80),
    (0.922, 0.86),
    (0.962, 0.885), # rolled lip outer
    (0.955, 0.912), # rolled lip top
    (0.912, 0.905), # rolled lip inner
    (0.892, 0.85),  # inner wall top
    (0.818, 0.30),
    (0.728, -0.35),
    (0.640, -0.95),
    (0.610, -1.11),
    (0.40, -1.10),
    (0.0, -1.095),
]
mesh_cup = build_lathe_mesh("Cup_Body_Mesh", cup_profile, segs=80)
link_obj("Cup_Body", mesh_cup, MAT_CLEAR_PET, parent=grp_vessel)


# ---------------------------------------------------------------------------
# 4. Stage 1: Golden Biscuit & Sponge Cake Crumb Base + Cake Cubes
# ---------------------------------------------------------------------------
def crumb_wave(ang, idx_p, r, z):
    if z > -0.68 and r > 0.08:
        dz = 0.022 * math.sin(ang * 7.0) + 0.015 * math.cos(ang * 13.0 + r * 8.0)
        dr = 0.008 * math.sin(ang * 19.0 + z * 12.0)
        return dr, dz
    return 0.0, 0.0


crumb_profile = [
    (0.0, -1.09),
    (0.585, -1.09),
    (0.612, -0.96),
    (0.642, -0.78),
    (0.665, -0.62),
    (0.52, -0.60),
    (0.32, -0.615),
    (0.14, -0.595),
    (0.0, -0.605),
]
mesh_crumb = build_lathe_mesh("Layer_CakeCrumb_Mesh", crumb_profile, segs=72, wave_fn=crumb_wave)
link_obj("Layer_CakeCrumb_Bed", mesh_crumb, MAT_CAKE_CRUMB, parent=grp_stage1)

# Individual Sponge Cake Cubes tumbled onto the crumb bed
for i in range(14):
    ang = (2.0 * math.pi * i) / 14.0 + random.uniform(-0.18, 0.18)
    rad = random.uniform(0.12, 0.50) if i < 11 else random.uniform(0.0, 0.22)
    z_pos = -0.54 + random.uniform(-0.04, 0.09)
    bm = bmesh.new()
    bmesh.ops.create_cube(bm, size=0.17)
    bmesh.ops.subdivide_edges(bm, edges=bm.edges, cuts=2, use_grid_fill=True)
    for v in bm.verts:
        # round & organic sponge texture
        n_dir = v.co.normalized()
        v.co = v.co * 0.72 + n_dir * 0.032
        v.co.x += 0.012 * math.sin(v.co.y * 28.0 + i)
        v.co.y += 0.012 * math.cos(v.co.z * 28.0 + i)
        v.co.z += 0.010 * math.sin(v.co.x * 28.0 - i)
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    m_cube = bpy.data.meshes.new(f"Cake_Cube_{i:02d}_Mesh")
    bm.to_mesh(m_cube)
    bm.free()
    obj_c = link_obj(f"Cake_Cube_{i:02d}", m_cube, MAT_SPONGE_CUBE, parent=grp_stage1)
    obj_c.location = (rad * math.cos(ang), rad * math.sin(ang), z_pos)
    obj_c.rotation_euler = (
        random.uniform(-0.4, 0.4),
        random.uniform(-0.4, 0.4),
        random.uniform(0, math.pi * 2),
    )
    obj_c.scale = (random.uniform(0.85, 1.25), random.uniform(0.85, 1.2), random.uniform(0.75, 1.1))


# ---------------------------------------------------------------------------
# 5. Stage 2: Velvety Mascarpone Cream Layer + Fluted Piped Whipped Swirl
# ---------------------------------------------------------------------------
def cream_wave(ang, idx_p, r, z):
    # Scalloped wave along top & bottom edges of cream
    if z > -0.02 and r > 0.25:
        dz = 0.042 * math.sin(ang * 6.0 + 0.5) + 0.018 * math.cos(ang * 12.0)
        return 0.0, dz
    if z < -0.45 and r > 0.25:
        dz = 0.022 * math.cos(ang * 7.0)
        return 0.0, dz
    return 0.0, 0.0


cream_lower_profile = [
    (0.0, -0.50),
    (0.658, -0.53),
    (0.695, -0.32),
    (0.730, -0.08),
    (0.752, 0.08),
    (0.60, 0.10),
    (0.35, 0.08),
    (0.0, 0.09),
]
mesh_cream_lower = build_lathe_mesh("Layer_Cream_Lower_Mesh", cream_lower_profile, segs=72, wave_fn=cream_wave)
link_obj("Layer_Cream_Lower", mesh_cream_lower, MAT_CREAM, parent=grp_stage2)


def build_piped_whipped_swirl(name):
    """Generates a star-nozzle piped soft-serve whipped cream swirl from z=0.22 up to z=1.08."""
    bm = bmesh.new()
    steps = 150
    star_pts = 16  # 8-ridge star nozzle (alternating crests & valleys)
    rings = []
    turns = 2.65
    for i in range(steps):
        t = i / (steps - 1)
        theta = t * turns * 2.0 * math.pi
        # Helical center path spiraling inward and upward
        helix_r = (1.0 - t ** 0.86) * 0.56
        helix_z = 0.26 + t * 0.82
        center = Vector((helix_r * math.cos(theta), helix_r * math.sin(theta), helix_z))

        # Tangent approximation
        dt = 0.005
        t2 = min(1.0, t + dt)
        th2 = t2 * turns * 2.0 * math.pi
        hr2 = (1.0 - t2 ** 0.86) * 0.56
        hz2 = 0.26 + t2 * 0.82
        c2 = Vector((hr2 * math.cos(th2), hr2 * math.sin(th2), hz2))
        tangent = (c2 - center)
        if tangent.length < 1e-6:
            tangent = Vector((0, 0, 1))
        else:
            tangent.normalize()

        up_ref = Vector((0, 0, 1))
        if abs(tangent.dot(up_ref)) > 0.96:
            up_ref = Vector((1, 0, 0))
        normal = tangent.cross(up_ref).normalized()
        binormal = normal.cross(tangent).normalized()

        # Tube radius tapers cleanly at tip into a cute peak curl
        tube_r = 0.235 * (1.0 - 0.88 * (t ** 1.45)) * min(1.0, (t + 0.08) * 5.0)
        ring = []
        for s in range(star_pts):
            phi = (2.0 * math.pi * s) / star_pts + t * 2.2  # slight twist along piping
            ridge = 1.0 + 0.14 * math.cos(s * math.pi)  # star ridges!
            r_local = max(0.003, tube_r * ridge)
            pt = center + (normal * math.cos(phi) + binormal * math.sin(phi)) * r_local
            ring.append(bm.verts.new(pt))
        rings.append(ring)

    # Cap start and end
    v_start = bm.verts.new(Vector((0.56, 0.0, 0.26)))
    for s in range(star_pts):
        sn = (s + 1) % star_pts
        bm.faces.new((v_start, rings[0][sn], rings[0][s]))

    for i in range(steps - 1):
        for s in range(star_pts):
            sn = (s + 1) % star_pts
            bm.faces.new((rings[i][s], rings[i][sn], rings[i + 1][sn], rings[i + 1][s]))

    v_tip = bm.verts.new(Vector((0.0, 0.02, 1.12)))
    for s in range(star_pts):
        sn = (s + 1) % star_pts
        bm.faces.new((rings[-1][s], rings[-1][sn], v_tip))

    # Also add an inner cream cushion core so there are zero gaps inside the spiral
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    mesh = bpy.data.meshes.new(name)
    bm.to_mesh(mesh)
    bm.free()
    return mesh


cream_core_profile = [
    (0.0, 0.16),
    (0.755, 0.16),
    (0.780, 0.34),
    (0.60, 0.56),
    (0.32, 0.76),
    (0.0, 0.86),
]
mesh_cream_core = build_lathe_mesh("Layer_Cream_Core_Mesh", cream_core_profile, segs=64)
link_obj("Layer_Cream_Core", mesh_cream_core, MAT_CREAM, parent=grp_stage2)

mesh_swirl = build_piped_whipped_swirl("Layer_Cream_PipedSwirl_Mesh")
link_obj("Layer_Cream_PipedSwirl", mesh_swirl, MAT_CREAM, parent=grp_stage2)


# ---------------------------------------------------------------------------
# 6. Stage 3: Ruby Berry Compote, Sliced Wall Strawberries, Blueberries & Mango
# ---------------------------------------------------------------------------
def compote_wave(ang, idx_p, r, z):
    if z < 0.08 and r > 0.5:
        # luscious berry glaze drips down inside cup wall
        drip = 0.085 * max(0.0, math.sin(ang * 5.0 - 0.8)) ** 2 + 0.045 * math.sin(ang * 9.0)
        return 0.0, -drip
    if z > 0.25 and r > 0.5:
        return 0.0, 0.025 * math.sin(ang * 8.0)
    return 0.0, 0.0


compote_profile = [
    (0.0, 0.06),
    (0.754, 0.04),
    (0.774, 0.18),
    (0.792, 0.32),
    (0.66, 0.34),
    (0.35, 0.31),
    (0.0, 0.32),
]
mesh_compote = build_lathe_mesh("Layer_Fruit_Compote_Mesh", compote_profile, segs=72, wave_fn=compote_wave)
link_obj("Layer_Fruit_Compote", mesh_compote, MAT_COMPOTE, parent=grp_stage3)


def build_strawberry_half(name):
    """Heart-shaped halved strawberry with flat sliced face (+Y local) to press against cup wall or perch on top."""
    bm = bmesh.new()
    bmesh.ops.create_uvsphere(bm, u_segments=28, v_segments=20, radius=0.20)
    for v in bm.verts:
        # Z in [-0.20, 0.20] -> taper toward tip (+Z) and broaden shoulder (-Z)
        tz = max(0.0, min(1.0, (v.co.z + 0.20) / 0.40))  # 0 at bottom, 1 at tip
        taper = (1.0 - 0.72 * (tz ** 1.35)) * (0.85 + 0.42 * max(0.0, math.sin(tz * math.pi)))
        v.co.x *= taper * 1.05
        v.co.y *= taper * 0.85
        v.co.z *= 1.25
        # Flatten front cut face (y > 0) so it looks cleanly sliced!
        if v.co.y > 0.0:
            v.co.y *= 0.08
        else:
            # subtle seed dimples on outer skin
            v.co.y -= 0.005 * math.sin(v.co.x * 55.0) * math.cos(v.co.z * 55.0)
        # Heart cleft at bottom (-Z)
        if tz < 0.22:
            v.co.z += 0.045 * math.exp(-((v.co.x / 0.07) ** 2))
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    mesh = bpy.data.meshes.new(name)
    bm.to_mesh(mesh)
    bm.free()
    return mesh


# 7 Sliced Strawberries pressed right against inside cup wall (signature Sweet Spot look!)
mesh_straw_wall = build_strawberry_half("Strawberry_Half_SharedMesh")
for i in range(7):
    ang = (2.0 * math.pi * i) / 7.0 + 0.22
    z_s = -0.08 + 0.03 * math.sin(i * 2.1)
    r_s = cup_radius_at(z_s) - 0.062
    obj_s = link_obj(f"Strawberry_Wall_{i:02d}", mesh_straw_wall.copy(), MAT_STRAWBERRY_INNER, parent=grp_stage3)
    obj_s.location = (r_s * math.cos(ang), r_s * math.sin(ang), z_s)
    # Orient flat sliced face (+Y local) radially outward toward the clear cup wall!
    obj_s.rotation_euler = (0.11, 0.0, ang - math.pi / 2.0)
    obj_s.scale = (0.88, 0.72, 0.92)

# Hero Crown Whole/Halved Strawberries on top
for i, (ang, rad, zz, tilt) in enumerate([
    (-1.35, 0.20, 0.96, -0.45),
    (0.65, 0.36, 0.78, 0.55),
    (2.45, 0.34, 0.80, 0.50),
]):
    obj_top_s = link_obj(f"Strawberry_Crown_{i:02d}", mesh_straw_wall.copy(), MAT_STRAWBERRY_OUTER, parent=grp_stage3)
    obj_top_s.location = (rad * math.cos(ang), rad * math.sin(ang), zz)
    obj_top_s.rotation_euler = (tilt, 0.25, ang)
    obj_top_s.scale = (0.92, 1.25, 0.95)


# Plump Blueberries with 5-star calyx indentation
def build_blueberry(name):
    bm = bmesh.new()
    bmesh.ops.create_uvsphere(bm, u_segments=20, v_segments=14, radius=0.082)
    for v in bm.verts:
        v.co.z *= 0.84  # oblate berry shape
        if v.co.z > 0.045:
            ang = math.atan2(v.co.y, v.co.x)
            r_xy = math.hypot(v.co.x, v.co.y)
            if r_xy < 0.045:
                v.co.z -= 0.018
            else:
                v.co.z += 0.008 * math.cos(ang * 5.0)
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    mesh = bpy.data.meshes.new(name)
    bm.to_mesh(mesh)
    bm.free()
    return mesh


mesh_blue = build_blueberry("Blueberry_SharedMesh")
blueberry_spots = [
    (-0.46, -0.26, 0.62), (0.44, -0.30, 0.60), (-0.18, -0.48, 0.58),
    (0.22, -0.46, 0.61), (-0.52, 0.18, 0.56), (0.48, 0.22, 0.57),
    (-0.26, 0.42, 0.63), (0.14, 0.46, 0.62),
]
for i, pos in enumerate(blueberry_spots):
    ob = link_obj(f"Blueberry_{i:02d}", mesh_blue.copy(), MAT_BLUEBERRY, parent=grp_stage3)
    ob.location = pos
    ob.rotation_euler = (random.uniform(-0.5, 0.5), random.uniform(-0.5, 0.5), random.uniform(0, 6.28))
    ob.scale = tuple([random.uniform(0.88, 1.15)] * 3)

# Sun-Ripened Mango Cubes & Emerald Kiwi Slices
for i in range(6):
    ang = (2.0 * math.pi * i) / 6.0 + 0.55
    rad = 0.52
    bm = bmesh.new()
    bmesh.ops.create_cube(bm, size=0.125)
    bmesh.ops.subdivide_edges(bm, edges=bm.edges, cuts=2, use_grid_fill=True)
    for v in bm.verts:
        v.co = v.co * 0.78 + v.co.normalized() * 0.022
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    m_m = bpy.data.meshes.new(f"Mango_Cube_{i:02d}_Mesh")
    bm.to_mesh(m_m)
    bm.free()
    mat_choice = MAT_MANGO if i % 2 == 0 else MAT_KIWI
    name_prefix = "Mango_Chunk" if i % 2 == 0 else "Kiwi_Chunk"
    om = link_obj(f"{name_prefix}_{i:02d}", m_m, mat_choice, parent=grp_stage3)
    om.location = (rad * math.cos(ang), rad * math.sin(ang), 0.46 + 0.03 * (i % 2))
    om.rotation_euler = (0.3 * i, -0.25 * i, ang)


# ---------------------------------------------------------------------------
# 7. Stage 4: Dark Fudge Ganache Ribbon, Oreo Cookies & Golden Biscuits
# ---------------------------------------------------------------------------
def fudge_wave(ang, idx_p, r, z):
    if z < 0.36 and r > 0.55:
        drip = 0.09 * max(0.0, math.cos(ang * 6.0 + 0.4)) ** 3
        return 0.0, -drip
    return 0.0, 0.0


fudge_profile = [
    (0.0, 0.34),
    (0.794, 0.33),
    (0.808, 0.45),
    (0.68, 0.47),
    (0.35, 0.44),
    (0.0, 0.45),
]
mesh_fudge = build_lathe_mesh("Layer_Fudge_Ribbon_Mesh", fudge_profile, segs=72, wave_fn=fudge_wave)
link_obj("Layer_Fudge_Ribbon", mesh_fudge, MAT_FUDGE, parent=grp_stage4)


def build_oreo_cookie(name_prefix, loc, rot, scale=1.0):
    holder = create_empty(name_prefix, loc=loc, parent=grp_stage4)
    holder.rotation_euler = rot
    holder.scale = (scale, scale, scale)
    for idx_w, y_off in enumerate([-0.034, 0.034]):
        bm = bmesh.new()
        bmesh.ops.create_cone(bm, cap_ends=True, cap_tris=False, segments=32, radius1=0.20, radius2=0.195, depth=0.026)
        # Rotate cylinder so flat faces point along Y, and cut bottom slightly so it looks half-submerged/broken!
        bmesh.ops.rotate(bm, verts=bm.verts, cent=(0, 0, 0), matrix=Euler((math.pi / 2, 0, 0)).to_matrix())
        for v in bm.verts:
            ang = math.atan2(v.co.z, v.co.x)
            r_xz = math.hypot(v.co.x, v.co.z)
            if r_xz > 0.16:
                # classic ridged cookie edge!
                scale_r = 1.0 + 0.022 * math.cos(ang * 28.0)
                v.co.x *= scale_r
                v.co.z *= scale_r
            v.co.y += y_off
        bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
        mw = bpy.data.meshes.new(f"{name_prefix}_Wafer_{idx_w}")
        bm.to_mesh(mw)
        bm.free()
        link_obj(f"{name_prefix}_Wafer_{idx_w}", mw, MAT_OREO_WAFER, parent=holder)

    # White vanilla cream filling disc
    bm_c = bmesh.new()
    bmesh.ops.create_cone(bm_c, cap_ends=True, cap_tris=False, segments=28, radius1=0.18, radius2=0.18, depth=0.044)
    bmesh.ops.rotate(bm_c, verts=bm_c.verts, cent=(0, 0, 0), matrix=Euler((math.pi / 2, 0, 0)).to_matrix())
    bmesh.ops.recalc_face_normals(bm_c, faces=bm_c.faces)
    mc = bpy.data.meshes.new(f"{name_prefix}_Cream")
    bm_c.to_mesh(mc)
    bm_c.free()
    link_obj(f"{name_prefix}_Cream", mc, MAT_OREO_CREAM, parent=holder)


build_oreo_cookie("Oreo_Cookie_01", (-0.34, -0.26, 0.78), (0.35, -0.42, 0.55), scale=0.92)
build_oreo_cookie("Oreo_Cookie_02", (0.36, 0.18, 0.74), (-0.30, 0.48, -0.85), scale=0.84)
build_oreo_cookie("Oreo_Cookie_03", (-0.12, 0.38, 0.72), (0.42, 0.22, 2.20), scale=0.78)

# Golden Caramelized Biscuit Wedges & Rolled Wafer Sticks
for i, (loc, rot) in enumerate([
    ((0.30, -0.28, 0.80), (0.28, 0.38, -0.55)),
    ((-0.40, 0.16, 0.73), (-0.32, -0.36, 1.25)),
]):
    bm = bmesh.new()
    bmesh.ops.create_cube(bm, size=1.0)
    bmesh.ops.scale(bm, vec=(0.28, 0.048, 0.36), verts=bm.verts)
    bmesh.ops.subdivide_edges(bm, edges=bm.edges, cuts=3, use_grid_fill=True)
    for v in bm.verts:
        # scalloped biscuit border
        if abs(v.co.x) > 0.12:
            v.co.x += 0.008 * math.sin(v.co.z * 42.0)
        if abs(v.co.z) > 0.15:
            v.co.z += 0.008 * math.sin(v.co.x * 42.0)
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    mb = bpy.data.meshes.new(f"Golden_Biscuit_{i:02d}_Mesh")
    bm.to_mesh(mb)
    bm.free()
    ob = link_obj(f"Golden_Biscuit_{i:02d}", mb, MAT_BISCUIT, parent=grp_stage4)
    ob.location = loc
    ob.rotation_euler = rot

# Rolled Pirouline Wafer Stick tucked stylishly into cream
bm_ws = bmesh.new()
bmesh.ops.create_cone(bm_ws, cap_ends=True, cap_tris=False, segments=24, radius1=0.052, radius2=0.050, depth=0.62)
bmesh.ops.recalc_face_normals(bm_ws, faces=bm_ws.faces)
m_ws = bpy.data.meshes.new("Wafer_Stick_Mesh")
bm_ws.to_mesh(m_ws)
bm_ws.free()
obj_ws = link_obj("Wafer_Stick_01", m_ws, MAT_BISCUIT, parent=grp_stage4)
obj_ws.location = (0.20, 0.08, 0.94)
obj_ws.rotation_euler = (0.22, 0.36, 0.25)


# ---------------------------------------------------------------------------
# 8. Stage 5: Roasted Almonds, Pistachio Shards & Fresh Mint Leaves
# ---------------------------------------------------------------------------
def build_almond(name):
    bm = bmesh.new()
    bmesh.ops.create_uvsphere(bm, u_segments=18, v_segments=14, radius=0.095)
    for v in bm.verts:
        tz = max(0.0, min(1.0, (v.co.z + 0.095) / 0.19))  # 0..1
        taper = (1.0 - 0.68 * (tz ** 1.4)) * (0.75 + 0.5 * max(0.0, math.sin(tz * math.pi)))
        v.co.x *= taper * 0.72
        v.co.y *= taper * 0.42
        v.co.z *= 1.32
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    mesh = bpy.data.meshes.new(name)
    bm.to_mesh(mesh)
    bm.free()
    return mesh


mesh_alm = build_almond("Almond_SharedMesh")
almond_spots = [
    (-0.18, -0.34, 0.74, (0.8, 0.3, 0.5)),
    (0.12, -0.38, 0.72, (1.1, -0.4, 1.4)),
    (-0.36, -0.04, 0.76, (0.9, 0.5, 2.3)),
    (0.38, -0.06, 0.75, (0.7, -0.6, -1.1)),
    (0.04, 0.32, 0.79, (1.0, 0.2, 3.1)),
    (-0.22, 0.26, 0.80, (0.85, -0.3, 4.0)),
    (0.06, -0.14, 0.98, (0.95, 0.4, 0.9)),
]
for i, (ax, ay, az, arot) in enumerate(almond_spots):
    oa = link_obj(f"Roasted_Almond_{i:02d}", mesh_alm.copy(), MAT_ALMOND, parent=grp_stage5)
    oa.location = (ax, ay, az)
    oa.rotation_euler = arot

# Crushed Pistachio & Cashew Shards
for i in range(14):
    ang = (2.0 * math.pi * i) / 14.0 + 0.33
    rad = random.uniform(0.08, 0.48)
    zz = 0.88 - rad * 0.52 + random.uniform(0.02, 0.08)
    bm = bmesh.new()
    bmesh.ops.create_icosphere(bm, subdivisions=1, radius=0.036)
    for v in bm.verts:
        v.co.x *= random.uniform(0.8, 1.35)
        v.co.y *= random.uniform(0.7, 1.2)
        v.co.z *= 0.65
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    mp = bpy.data.meshes.new(f"Pistachio_Shard_{i:02d}_Mesh")
    bm.to_mesh(mp)
    bm.free()
    op = link_obj(f"Pistachio_Shard_{i:02d}", mp, MAT_PISTACHIO, parent=grp_stage5)
    op.location = (rad * math.cos(ang), rad * math.sin(ang), zz)
    op.rotation_euler = (random.uniform(0, 3), random.uniform(0, 3), random.uniform(0, 3))


# Sculpted Mint Leaves at peak
def build_mint_leaf(name):
    bm = bmesh.new()
    nx, ny = 8, 12
    verts_grid = []
    for iy in range(ny):
        ty = iy / (ny - 1)  # 0 stem -> 1 tip
        width = 0.11 * (max(0.0, math.sin(ty * math.pi)) ** 0.75)
        row = []
        for ix in range(nx + 1):
            tx = (ix / nx) * 2.0 - 1.0  # -1..1
            x = tx * width
            # subtle serration on border
            if abs(tx) > 0.85:
                x *= 1.0 + 0.08 * math.sin(ty * 24.0)
            y = ty * 0.28
            # V-fold midrib + graceful downward arch
            z = 0.024 * abs(tx) - 0.065 * (ty ** 1.8) + 0.03 * math.sin(ty * math.pi)
            row.append(bm.verts.new((x, y, z)))
        verts_grid.append(row)
    for iy in range(ny - 1):
        for ix in range(nx):
            bm.faces.new((verts_grid[iy][ix], verts_grid[iy][ix + 1], verts_grid[iy + 1][ix + 1], verts_grid[iy + 1][ix]))
    # Solidify slightly so leaf renders cleanly from both sides
    geom = bmesh.ops.solidify(bm, geom=bm.faces[:] + bm.edges[:] + bm.verts[:], thickness=0.008)
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    mesh = bpy.data.meshes.new(name)
    bm.to_mesh(mesh)
    bm.free()
    return mesh


mesh_mint = build_mint_leaf("Mint_Leaf_SharedMesh")
for i, rot_z in enumerate([-2.2, -0.8]):
    om = link_obj(f"Mint_Leaf_{i:02d}", mesh_mint.copy(), MAT_MINT, parent=grp_stage5)
    om.location = (-0.04, -0.02, 1.08)
    om.rotation_euler = (0.28, 0.12 * (1 if i == 0 else -1), rot_z)


# ---------------------------------------------------------------------------
# 9. Stage 6: Clear Dome Lid, Kraft Seal Strip, Front Badge, Jute Twine & Spoon
# ---------------------------------------------------------------------------
# A. Crystal-Clear Spherical Dome Lid (fits cleanly over cup rim at z=0.88 up to z=1.78)
dome_profile = []
# Snap collar around rim
dome_profile.extend([
    (0.968, 0.855),
    (0.985, 0.885),
    (0.965, 0.925),
    (0.925, 0.945),
])
# Spherical dome arc up to top flat circular label seat (r=0.28 at z=1.78)
for k in range(18):
    tk = k / 17.0
    ang_d = tk * 1.24  # from equator toward pole
    r_d = 0.28 + (0.915 - 0.28) * math.cos(ang_d * (math.pi / 2.0) / 1.24)
    z_d = 0.95 + 0.83 * math.sin(ang_d * (math.pi / 2.0) / 1.24)
    dome_profile.append((r_d, z_d))
dome_profile.extend([
    (0.26, 1.775),
    (0.0, 1.775),
])
mesh_dome = build_lathe_mesh("Cup_Dome_Lid_Mesh", dome_profile, segs=80)
link_obj("Cup_Dome_Lid", mesh_dome, MAT_CLEAR_PET, parent=grp_stage6)


# B. Kraft Tamper-Evident Seal Strip ("SEALED FRESH • PEEL TO INDULGE")
# Arches from front badge (-Y, z=-0.05) up the front wall, over the dome lid top (z=1.79), down back wall (+Y, z=0.45)
def build_seal_strip():
    path_pts = []
    # Front cup wall: z from -0.02 to 0.86 along -Y
    for k in range(14):
        tk = k / 13.0
        zz = -0.02 + tk * 0.88
        rr = cup_radius_at(zz) + 0.012
        path_pts.append(Vector((0.0, -rr, zz)))
    # Rim transition
    path_pts.append(Vector((0.0, -0.992, 0.895)))
    path_pts.append(Vector((0.0, -0.940, 0.955)))
    # Over front dome arc
    for k in range(1, 16):
        tk = k / 15.0
        r_d = 0.28 + (0.920 - 0.28) * math.cos(tk * math.pi / 2.0)
        z_d = 0.955 + 0.835 * math.sin(tk * math.pi / 2.0)
        path_pts.append(Vector((0.0, -r_d, z_d)))
    # Across flat top seat (-0.26 -> +0.26)
    path_pts.append(Vector((0.0, 0.0, 1.792)))
    path_pts.append(Vector((0.0, 0.28, 1.790)))
    # Down back dome arc & upper back cup wall
    for k in range(1, 14):
        tk = k / 13.0
        r_d = 0.28 + (0.920 - 0.28) * math.sin(tk * math.pi / 2.0)
        z_d = 0.955 + 0.835 * math.cos(tk * math.pi / 2.0)
        path_pts.append(Vector((0.0, r_d, z_d)))
    path_pts.append(Vector((0.0, 0.992, 0.895)))
    for k in range(8):
        tk = k / 7.0
        zz = 0.86 - tk * 0.65
        rr = cup_radius_at(zz) + 0.012
        path_pts.append(Vector((0.0, rr, zz)))

    bm = bmesh.new()
    uv_layer = bm.loops.layers.uv.new("UVMap")
    half_w = 0.115  # 23cm scaled strip width
    rows = []
    # Compute cumulative length for clean V UV coordinate
    dists = [0.0]
    for i in range(1, len(path_pts)):
        dists.append(dists[-1] + (path_pts[i] - path_pts[i - 1]).length)
    total_len = dists[-1]

    for p in path_pts:
        v_left = bm.verts.new((p.x - half_w, p.y, p.z))
        v_right = bm.verts.new((p.x + half_w, p.y, p.z))
        rows.append((v_left, v_right))

    for i in range(len(rows) - 1):
        v00, v10 = rows[i]
        v01, v11 = rows[i + 1]
        # Face normal pointing outward (for front -Y, +X cross +Z -> -Y!)
        f = bm.faces.new((v00, v01, v11, v10))
        v_a = dists[i] / total_len
        v_b = dists[i + 1] / total_len
        uvs = [(0.0, v_a), (0.0, v_b), (1.0, v_b), (1.0, v_a)]
        for loop, uv in zip(f.loops, uvs):
            loop[uv_layer].uv = uv

    bmesh.ops.solidify(bm, geom=bm.faces[:] + bm.edges[:] + bm.verts[:], thickness=0.006)
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    mesh = bpy.data.meshes.new("Seal_Strip_Mesh")
    bm.to_mesh(mesh)
    bm.free()
    return mesh


mesh_seal = build_seal_strip()
link_obj("Seal_Strip", mesh_seal, MAT_KRAFT, parent=grp_stage6)

# Also add top circular kraft seal cap on dome flat top (visible in photos!)
bm_cap = bmesh.new()
uv_cap = bm_cap.loops.layers.uv.new("UVMap")
segs_cap = 48
v_c = bm_cap.verts.new((0.0, 0.0, 1.796))
ring_cap = [bm_cap.verts.new((0.25 * math.cos(2 * math.pi * s / segs_cap), 0.25 * math.sin(2 * math.pi * s / segs_cap), 1.796)) for s in range(segs_cap)]
for s in range(segs_cap):
    sn = (s + 1) % segs_cap
    f = bm_cap.faces.new((v_c, ring_cap[s], ring_cap[sn]))
    for loop in f.loops:
        co = loop.vert.co
        loop[uv_cap].uv = (0.5 + co.x / 0.50, 0.5 + co.y / 0.50)
bmesh.ops.solidify(bm_cap, geom=bm_cap.faces[:] + bm_cap.edges[:] + bm_cap.verts[:], thickness=0.005)
bmesh.ops.recalc_face_normals(bm_cap, faces=bm_cap.faces)
m_cap = bpy.data.meshes.new("Top_Dome_Seal_Mesh")
bm_cap.to_mesh(m_cap)
bm_cap.free()
link_obj("Top_Dome_Seal", m_cap, MAT_BADGE, parent=grp_stage6)


# C. Front Circular Medallion Badge ("THE SWEET SPOT • HANDCRAFTED IN NAKURU")
# Curved gently onto the tapered front cup surface at z = -0.18 facing -Y (+Z in Three.js!)
def build_front_badge():
    bm = bmesh.new()
    uv_layer = bm.loops.layers.uv.new("UVMap")
    badge_r = 0.36
    z_center = -0.18
    nx, nz = 24, 24
    # Build polar disk for crisp circular border & planar UVs!
    rings_r = 10
    segs_b = 48
    r_cup_c = cup_radius_at(z_center) + 0.040
    v_center = bm.verts.new((0.0, -r_cup_c, z_center))
    polar_rings = []
    for ir in range(1, rings_r + 1):
        rad_local = badge_r * (ir / rings_r)
        ring = []
        for s in range(segs_b):
            phi = (2.0 * math.pi * s) / segs_b
            lx = rad_local * math.cos(phi)
            lz = rad_local * math.sin(phi)
            zz = z_center + lz
            r_cup = cup_radius_at(zz) + 0.040
            # Wrap x arc along cylinder of radius r_cup facing -Y
            theta_wrap = lx / r_cup
            wx = r_cup * math.sin(theta_wrap)
            wy = -r_cup * math.cos(theta_wrap)
            ring.append((bm.verts.new((wx, wy, zz)), 0.5 + (lx / (2.0 * badge_r)), 0.5 + (lz / (2.0 * badge_r))))
        polar_rings.append(ring)

    # Center fan
    for s in range(segs_b):
        sn = (s + 1) % segs_b
        v1, u1, vv1 = polar_rings[0][s]
        v2, u2, vv2 = polar_rings[0][sn]
        # Front face normal toward -Y
        f = bm.faces.new((v_center, v2, v1))
        f.loops[0][uv_layer].uv = (0.5, 0.5)
        f.loops[1][uv_layer].uv = (u2, vv2)
        f.loops[2][uv_layer].uv = (u1, vv1)

    for ir in range(rings_r - 1):
        for s in range(segs_b):
            sn = (s + 1) % segs_b
            v00, u00, w00 = polar_rings[ir][s]
            v10, u10, w10 = polar_rings[ir][sn]
            v01, u01, w01 = polar_rings[ir + 1][s]
            v11, u11, w11 = polar_rings[ir + 1][sn]
            f = bm.faces.new((v00, v10, v11, v01))
            f.loops[0][uv_layer].uv = (u00, w00)
            f.loops[1][uv_layer].uv = (u10, w10)
            f.loops[2][uv_layer].uv = (u11, w11)
            f.loops[3][uv_layer].uv = (u01, w01)

    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    mesh = bpy.data.meshes.new("Front_Badge_Mesh")
    bm.to_mesh(mesh)
    bm.free()
    return mesh


mesh_badge = build_front_badge()
link_obj("Front_Badge", mesh_badge, MAT_BADGE, parent=grp_stage6)


# D. Natural Jute Twine Wrap + Right-Side Bow Knot
def build_twisted_rope_ring(name, z_level, strand_offset=0.0):
    bm = bmesh.new()
    segs = 96
    tube_segs = 8
    r_cup = cup_radius_at(z_level) + 0.016
    rings = []
    for i in range(segs):
        ang = (2.0 * math.pi * i) / segs
        # Rope twists up/down slightly
        twist = 0.008 * math.sin(ang * 22.0 + strand_offset)
        rr = r_cup + 0.006 * math.cos(ang * 22.0 + strand_offset)
        # Bulge outward slightly on +X right side to wrap around wooden spoon!
        spoon_ang_diff = math.atan2(math.sin(ang - (-0.18)), math.cos(ang - (-0.18)))
        if abs(spoon_ang_diff) < 0.28:
            rr += 0.068 * math.cos((spoon_ang_diff / 0.28) * (math.pi / 2.0)) ** 2
        center = Vector((rr * math.cos(ang), rr * math.sin(ang), z_level + twist))
        tangent = Vector((-math.sin(ang), math.cos(ang), 0.0)).normalized()
        normal = Vector((math.cos(ang), math.sin(ang), 0.0)).normalized()
        binormal = Vector((0.0, 0.0, 1.0))
        ring = []
        for ts in range(tube_segs):
            phi = (2.0 * math.pi * ts) / tube_segs
            pt = center + (normal * math.cos(phi) + binormal * math.sin(phi)) * 0.014
            ring.append(bm.verts.new(pt))
        rings.append(ring)
    for i in range(segs):
        inext = (i + 1) % segs
        for ts in range(tube_segs):
            tsn = (ts + 1) % tube_segs
            bm.faces.new((rings[i][ts], rings[i][tsn], rings[inext][tsn], rings[inext][ts]))
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    mesh = bpy.data.meshes.new(name)
    bm.to_mesh(mesh)
    bm.free()
    return mesh


link_obj("Jute_Twine_Ring_01", build_twisted_rope_ring("Twine_01", -0.14, 0.0), MAT_TWINE, parent=grp_stage6)
link_obj("Jute_Twine_Ring_02", build_twisted_rope_ring("Twine_02", -0.17, 2.1), MAT_TWINE, parent=grp_stage6)


# Twine Bow Loops on right side (+X, slightly toward viewer -Y)
def build_twine_loop(name, dir_sign=1.0):
    bm = bmesh.new()
    steps = 36
    tube_segs = 8
    knot = Vector((0.83, -0.15, -0.155))
    rings = []
    for i in range(steps):
        t = i / (steps - 1)
        ang = t * math.pi
        reach = math.sin(ang) * 0.22
        pt_local = Vector((
            0.05 * math.sin(ang),
            -0.06 * math.sin(ang * 2.0) * dir_sign,
            dir_sign * reach + 0.04 * math.sin(ang * 2.0),
        ))
        # Tilt bow loop outward nicely
        center = knot + Vector((pt_local.x, pt_local.y - 0.08 * math.sin(ang) * dir_sign, pt_local.z))
        ring = []
        for ts in range(tube_segs):
            phi = (2.0 * math.pi * ts) / tube_segs
            ring.append(bm.verts.new(center + Vector((0.012 * math.cos(phi), 0.012 * math.sin(phi), 0.010 * math.sin(phi)))))
        rings.append(ring)
    for i in range(steps - 1):
        for ts in range(tube_segs):
            tsn = (ts + 1) % tube_segs
            bm.faces.new((rings[i][ts], rings[i][tsn], rings[i + 1][tsn], rings[i + 1][ts]))
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    mesh = bpy.data.meshes.new(name)
    bm.to_mesh(mesh)
    bm.free()
    return mesh


link_obj("Jute_Twine_Bow_Up", build_twine_loop("Bow_Up", 1.0), MAT_TWINE, parent=grp_stage6)
link_obj("Jute_Twine_Bow_Down", build_twine_loop("Bow_Down", -1.0), MAT_TWINE, parent=grp_stage6)


# E. Sculpted Eco Birchwood Tasting Spoon (tucked into twine on right side, just like photos!)
def build_wooden_spoon():
    bm = bmesh.new()
    # Build spoon along Z from z_local = -1.05 (bottom handle tip) to z_local = +1.15 (top bowl tip)
    nz = 44
    nx = 16
    grid = []
    for iz in range(nz):
        tz = iz / (nz - 1)  # 0..1
        z = -1.05 + tz * 2.20
        # Width profile: narrow handle (0.048), neck taper (0.038), oval spoon bowl at top (0.145)
        if tz < 0.68:
            # Handle with rounded bottom
            end_round = math.sin(min(1.0, tz * 14.0) * (math.pi / 2.0))
            half_w = (0.048 - 0.010 * (tz / 0.68)) * end_round
            bowl_depth = 0.0
            arch_x = 0.015 * math.sin(tz * math.pi)
        else:
            tb = max(0.0, min(1.0, (tz - 0.68) / 0.32))  # 0..1 along oval spoon head
            half_w = 0.038 + 0.112 * (max(0.0, math.sin(tb * math.pi)) ** 0.78)
            if tb > 0.96:
                half_w *= max(0.08, math.sin((1.0 - tb) / 0.04 * (math.pi / 2.0)))
            bowl_depth = 0.038 * math.sin(tb * math.pi)
            arch_x = -0.025 * math.sin(tb * math.pi)

        row = []
        for ix in range(nx + 1):
            tx = (ix / nx) * 2.0 - 1.0  # -1..1 across spoon width (along Y)
            y = tx * half_w
            # Concave scoop along X
            scoop = -bowl_depth * (1.0 - tx ** 2)
            x = arch_x + scoop
            row.append(bm.verts.new((x, y, z)))
        grid.append(row)

    for iz in range(nz - 1):
        for ix in range(nx):
            bm.faces.new((grid[iz][ix], grid[iz][ix + 1], grid[iz + 1][ix + 1], grid[iz + 1][ix]))

    bmesh.ops.solidify(bm, geom=bm.faces[:] + bm.edges[:] + bm.verts[:], thickness=0.018)
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    mesh = bpy.data.meshes.new("Wooden_Spoon_Mesh")
    bm.to_mesh(mesh)
    bm.free()
    return mesh


obj_spoon = link_obj("Wooden_Spoon", build_wooden_spoon(), MAT_WOOD_SPOON, parent=grp_stage6)
# Position on right side of cup (+X, slightly -Y toward front), angled so the broad oval spoon bowl faces the viewer!
cup_slope_angle = math.atan2(R_RIM - R_BOTTOM, Z_RIM - Z_BOTTOM)
obj_spoon.location = (0.835, -0.185, 0.22)
obj_spoon.rotation_euler = (-0.06, cup_slope_angle, -1.08)


# ---------------------------------------------------------------------------
# 10. Export Clean GLB to public/models/sweet_spot_cup.glb
# ---------------------------------------------------------------------------
out_dir = os.path.abspath(os.path.join(os.path.dirname(__file__), "..", "public", "models"))
os.makedirs(out_dir, exist_ok=True)
out_glb = os.path.join(out_dir, "sweet_spot_cup.glb")

bpy.ops.export_scene.gltf(
    filepath=out_glb,
    export_format='GLB',
    export_yup=True,
    export_apply=True,
    export_materials='EXPORT',
    export_texcoords=True,
    export_normals=True,
)

print(f"SUCCESS_GLB_EXPORT: {out_glb} ({os.path.getsize(out_glb)} bytes, {len(bpy.data.objects)} objects)")
