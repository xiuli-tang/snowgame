"""
Parametric high-detail Blender 3D asset presets for rapid on-demand campus/game modeling.
"""

import math
import bpy
from mathutils import Vector, Euler, Matrix
from studio_helpers import (
    reset_scene,
    make_pbr_material,
    add_beveled_box,
    add_cylinder,
    add_uv_sphere,
    add_curved_tube,
    add_lathe_profile,
    apply_subsurf,
    assign_material,
    shade_smooth,
    stash_action,
    ground_and_center,
)


def _hex_to_rgba(hex_str, alpha=1.0):
    s = str(hex_str).lstrip("#")
    if len(s) != 6:
        return (0.8, 0.8, 0.8, alpha)
    # sRGB -> linear approximation for Principled BSDF
    r = pow(int(s[0:2], 16) / 255.0, 2.2)
    g = pow(int(s[2:4], 16) / 255.0, 2.2)
    b = pow(int(s[4:6], 16) / 255.0, 2.2)
    return (r, g, b, alpha)


def build_campus_cat(params=None):
    """Cute sculpted winter SDU orange-and-white campus cat wearing a red scarf."""
    p = params or {}
    coat_hex = p.get("coatColor", "#f59e0b")
    scarf_hex = p.get("scarfColor", "#dc2626")

    mat_orange = make_pbr_material("CatFurPrimary", _hex_to_rgba(coat_hex), roughness=0.78)
    mat_white = make_pbr_material("CatFurWhite", _hex_to_rgba("#fffbeb"), roughness=0.80)
    mat_pink = make_pbr_material("CatPink", _hex_to_rgba("#fda4af"), roughness=0.55)
    mat_eye = make_pbr_material("CatEye", _hex_to_rgba("#1e293b"), roughness=0.12, coat=0.8)
    mat_sparkle = make_pbr_material("CatEyeHighlight", (1, 1, 1, 1), roughness=0.1, emission=(1, 1, 1), emission_strength=1.4)
    mat_scarf = make_pbr_material("CatScarf", _hex_to_rgba(scarf_hex), roughness=0.85)

    root = bpy.data.objects.new("CampusCatRoot", None)
    bpy.context.collection.objects.link(root)

    # Plump sitting body + visible fluffy white chest/belly patch
    add_uv_sphere("CatBody", radius=0.19, scale=(0.92, 1.02, 1.18), location=(0, 0.0, 0.23), subsurf=1, material=mat_orange, parent=root)
    add_uv_sphere("CatBelly", radius=0.142, scale=(0.76, 0.72, 0.94), location=(0, -0.105, 0.215), subsurf=1, material=mat_white, parent=root)

    # Head + puffy cheeks
    add_uv_sphere("CatHead", radius=0.165, scale=(1.08, 0.98, 0.95), location=(0, -0.04, 0.49), subsurf=2, material=mat_orange, parent=root)
    add_uv_sphere("CatMuzzleL", radius=0.048, scale=(1.05, 0.85, 0.82), location=(-0.036, -0.18, 0.455), subsurf=1, material=mat_white, parent=root)
    add_uv_sphere("CatMuzzleR", radius=0.048, scale=(1.05, 0.85, 0.82), location=(0.036, -0.18, 0.455), subsurf=1, material=mat_white, parent=root)
    add_uv_sphere("CatNose", radius=0.018, scale=(1.1, 0.8, 0.8), location=(0, -0.215, 0.475), subsurf=1, material=mat_pink, parent=root)

    # Ears
    for side, sx in (("L", -1.0), ("R", 1.0)):
        add_cylinder(
            f"CatEar_{side}",
            radius=0.055,
            cone_top_radius=0.008,
            depth=0.115,
            vertices=18,
            location=(sx * 0.105, -0.03, 0.64),
            rotation=(math.radians(8), math.radians(sx * 18), 0),
            bevel=0.006,
            material=mat_orange,
            parent=root,
        )
        add_cylinder(
            f"CatEarInner_{side}",
            radius=0.032,
            cone_top_radius=0.005,
            depth=0.082,
            vertices=14,
            location=(sx * 0.104, -0.052, 0.635),
            rotation=(math.radians(10), math.radians(sx * 18), 0),
            bevel=0.003,
            material=mat_pink,
            parent=root,
        )
        # Eyes + sparkle
        add_uv_sphere(f"CatEye_{side}", radius=0.026, scale=(0.95, 0.55, 1.08), location=(sx * 0.068, -0.185, 0.515), subsurf=1, material=mat_eye, parent=root)
        add_uv_sphere(f"CatSparkle_{side}", radius=0.008, location=(sx * 0.060, -0.20, 0.525), subsurf=0, material=mat_sparkle, parent=root)

        # Front paws & hind paws
        add_uv_sphere(f"CatFrontPaw_{side}", radius=0.048, scale=(0.85, 1.15, 0.68), location=(sx * 0.072, -0.13, 0.035), subsurf=1, material=mat_white, parent=root)
        add_uv_sphere(f"CatLegFront_{side}", radius=0.044, scale=(0.85, 0.85, 1.85), location=(sx * 0.072, -0.10, 0.115), subsurf=1, material=mat_orange, parent=root)
        add_uv_sphere(f"CatHindPaw_{side}", radius=0.055, scale=(0.88, 1.28, 0.65), location=(sx * 0.115, 0.03, 0.035), subsurf=1, material=mat_white, parent=root)

    # Cozy knitted winter scarf around neck (12-point ring so NURBS wraps cleanly outside neck) + draped scarf tails
    scarf_pts = [
        (math.cos(a) * 0.148, math.sin(a) * 0.148 - 0.025, 0.365 - 0.012 * math.cos(a))
        for a in [i * math.tau / 12 for i in range(12)]
    ]
    add_curved_tube(
        "CatScarfRing",
        points=scarf_pts,
        radius=0.034,
        cyclic=True,
        material=mat_scarf,
        parent=root,
    )
    add_curved_tube(
        "CatScarfTail",
        points=[
            (0.052, -0.168, 0.352),
            (0.068, -0.198, 0.268),
            (0.078, -0.192, 0.175),
        ],
        radius=0.027,
        cyclic=False,
        material=mat_scarf,
        parent=root,
    )

    # Expressive S-curved tail
    add_curved_tube(
        "CatTail",
        points=[
            (0.0, 0.16, 0.10),
            (0.08, 0.25, 0.14),
            (0.14, 0.29, 0.26),
            (0.10, 0.27, 0.38),
        ],
        radius=0.028,
        cyclic=False,
        material=mat_orange,
        parent=root,
    )

    ground_and_center()
    return root


def build_rigged_student(params=None):
    """Stylized 3D college student / NPC with Armature skeleton and Idle/Walk/Wave/Sit animations."""
    p = params or {}
    jacket_hex = p.get("jacketColor", "#2563eb")
    pants_hex = p.get("pantsColor", "#1e293b")
    hair_hex = p.get("hairColor", "#1f2937")
    scarf_hex = p.get("scarfColor", "#ef4444")
    has_backpack = bool(p.get("hasBackpack", True))

    mat_skin = make_pbr_material("StudentSkin", _hex_to_rgba("#fed7aa"), roughness=0.62)
    mat_hair = make_pbr_material("StudentHair", _hex_to_rgba(hair_hex), roughness=0.72)
    mat_jacket = make_pbr_material("StudentJacket", _hex_to_rgba(jacket_hex), roughness=0.65)
    mat_pants = make_pbr_material("StudentPants", _hex_to_rgba(pants_hex), roughness=0.78)
    mat_shoe = make_pbr_material("StudentShoe", _hex_to_rgba("#f8fafc"), roughness=0.52)
    mat_scarf = make_pbr_material("StudentScarf", _hex_to_rgba(scarf_hex), roughness=0.82)
    mat_eye = make_pbr_material("StudentEye", _hex_to_rgba("#0f172a"), roughness=0.15)
    mat_pack = make_pbr_material("StudentPack", _hex_to_rgba("#334155"), roughness=0.70)

    # Create Armature
    arm_data = bpy.data.armatures.new("StudentRig")
    arm_obj = bpy.data.objects.new("StudentArmature", arm_data)
    bpy.context.collection.objects.link(arm_obj)
    bpy.context.view_layer.objects.active = arm_obj
    bpy.ops.object.mode_set(mode="EDIT")

    eb = arm_data.edit_bones
    b_root = eb.new("Root")
    b_root.head = (0, 0, 0)
    b_root.tail = (0, 0, 0.25)

    b_hips = eb.new("Hips")
    b_hips.head = (0, 0, 0.86)
    b_hips.tail = (0, 0, 1.02)
    b_hips.parent = b_root

    b_chest = eb.new("Chest")
    b_chest.head = (0, 0, 1.02)
    b_chest.tail = (0, 0, 1.38)
    b_chest.parent = b_hips
    b_chest.use_connect = True

    b_head = eb.new("Head")
    b_head.head = (0, 0, 1.40)
    b_head.tail = (0, 0, 1.72)
    b_head.parent = b_chest

    for side, sx in (("L", 1.0), ("R", -1.0)):
        b_arm = eb.new(f"Arm.{side}")
        b_arm.head = (sx * 0.23, 0, 1.34)
        b_arm.tail = (sx * 0.26, 0, 0.84)
        b_arm.parent = b_chest

        b_leg = eb.new(f"Leg.{side}")
        b_leg.head = (sx * 0.11, 0, 0.86)
        b_leg.tail = (sx * 0.11, 0, 0.06)
        b_leg.parent = b_hips

    bpy.ops.object.mode_set(mode="OBJECT")

    def bind_part_to_bone(mesh_obj, bone_name):
        # Bake modifiers & local transform into rest-pose armature space so glTF inverseBindMatrices are exact
        bpy.context.view_layer.objects.active = mesh_obj
        for mod in list(mesh_obj.modifiers):
            try:
                bpy.ops.object.modifier_apply(modifier=mod.name)
            except Exception:
                pass
        mesh_obj.data.transform(mesh_obj.matrix_world)
        mesh_obj.matrix_world = Matrix.Identity(4)
        mesh_obj.data.update()

        mesh_obj.parent = arm_obj
        vg = mesh_obj.vertex_groups.new(name=bone_name)
        vg.add(list(range(len(mesh_obj.data.vertices))), 1.0, "REPLACE")
        mod = mesh_obj.modifiers.new(name="Armature", type="ARMATURE")
        mod.object = arm_obj

    # Torso / puffer jacket
    torso = add_beveled_box("JacketTorso", size=(0.38, 0.24, 0.44), location=(0, 0, 1.18), bevel=0.065, segments=4, subsurf=1, material=mat_jacket)
    bind_part_to_bone(torso, "Chest")

    hips = add_beveled_box("Pelvis", size=(0.33, 0.21, 0.16), location=(0, 0, 0.90), bevel=0.045, segments=3, material=mat_pants)
    bind_part_to_bone(hips, "Hips")

    scarf_pts = [
        (math.cos(a) * 0.165, math.sin(a) * 0.155 - 0.01, 1.395)
        for a in [i * math.tau / 12 for i in range(12)]
    ]
    scarf = add_curved_tube(
        "WinterScarf",
        points=scarf_pts,
        radius=0.042,
        cyclic=True,
        material=mat_scarf,
    )
    bind_part_to_bone(scarf, "Chest")

    if has_backpack:
        pack = add_beveled_box("Backpack", size=(0.28, 0.14, 0.34), location=(0, 0.18, 1.18), bevel=0.045, segments=3, subsurf=1, material=mat_pack)
        bind_part_to_bone(pack, "Chest")

    # Head, hair & eyes
    head = add_uv_sphere("HeadMesh", radius=0.155, scale=(1.0, 0.96, 1.05), location=(0, 0, 1.56), subsurf=2, material=mat_skin)
    bind_part_to_bone(head, "Head")

    hair = add_uv_sphere("HairCap", radius=0.166, scale=(1.03, 1.02, 0.92), location=(0, 0.018, 1.60), subsurf=2, material=mat_hair)
    bind_part_to_bone(hair, "Head")

    for side, sx in (("L", 1.0), ("R", -1.0)):
        eye = add_uv_sphere(f"Eye_{side}", radius=0.019, scale=(0.9, 0.5, 1.15), location=(sx * 0.056, -0.145, 1.555), subsurf=1, material=mat_eye)
        bind_part_to_bone(eye, "Head")

        arm = add_beveled_box(f"Sleeve_{side}", size=(0.11, 0.11, 0.44), location=(sx * 0.245, 0, 1.12), bevel=0.042, segments=3, subsurf=1, material=mat_jacket)
        bind_part_to_bone(arm, f"Arm.{side}")
        hand = add_uv_sphere(f"Hand_{side}", radius=0.046, location=(sx * 0.245, 0, 0.87), subsurf=1, material=mat_skin)
        bind_part_to_bone(hand, f"Arm.{side}")

        leg = add_beveled_box(f"PantLeg_{side}", size=(0.13, 0.13, 0.72), location=(sx * 0.105, 0, 0.47), bevel=0.045, segments=3, subsurf=1, material=mat_pants)
        bind_part_to_bone(leg, f"Leg.{side}")
        shoe = add_beveled_box(f"Sneaker_{side}", size=(0.135, 0.23, 0.095), location=(sx * 0.105, -0.04, 0.05), bevel=0.032, segments=3, subsurf=1, material=mat_shoe)
        bind_part_to_bone(shoe, f"Leg.{side}")

    # Author 4 skeletal animations (stash Sit, Wave, Walk first, and Idle last so Idle is top-of-stack default pose)
    bpy.context.view_layer.objects.active = arm_obj
    arm_obj.animation_data_create()
    pb = arm_obj.pose.bones
    for b in pb:
        b.rotation_mode = "XYZ"

    def reset_pose():
        for b in pb:
            b.location = (0, 0, 0)
            b.rotation_euler = (0, 0, 0)

    # 1. Sit (frames 1..10) - note -X swings legs forward (-Y) in Blender
    act_sit = bpy.data.actions.new("Sit")
    arm_obj.animation_data.action = act_sit
    for frame in (1, 10):
        reset_pose()
        pb["Hips"].location = (0, -0.06, -0.32)
        pb["Leg.L"].rotation_euler = (math.radians(-85), 0, 0)
        pb["Leg.R"].rotation_euler = (math.radians(-85), 0, 0)
        pb["Arm.L"].rotation_euler = (math.radians(-28), 0, 0)
        pb["Arm.R"].rotation_euler = (math.radians(-28), 0, 0)
        pb["Hips"].keyframe_insert(data_path="location", frame=frame)
        for bname in ("Leg.L", "Leg.R", "Arm.L", "Arm.R"):
            pb[bname].keyframe_insert(data_path="rotation_euler", frame=frame)
    stash_action(arm_obj, "Sit", act_sit)

    # 2. Wave (frames 1..30)
    act_wave = bpy.data.actions.new("Wave")
    arm_obj.animation_data.action = act_wave
    for frame, rx, rz in ((1, 0.0, 0.0), (8, -2.55, -0.25), (14, -2.55, 0.20), (20, -2.55, -0.25), (26, -2.55, 0.18), (30, 0.0, 0.0)):
        reset_pose()
        pb["Arm.R"].rotation_euler = (rx, 0, rz)
        pb["Arm.R"].keyframe_insert(data_path="rotation_euler", frame=frame)
    stash_action(arm_obj, "Wave", act_wave)

    # 3. Walk (frames 1..25)
    act_walk = bpy.data.actions.new("Walk")
    arm_obj.animation_data.action = act_walk
    swing = math.radians(28)
    for frame, s in ((1, 1.0), (7, 0.0), (13, -1.0), (19, 0.0), (25, 1.0)):
        reset_pose()
        pb["Leg.L"].rotation_euler = (-s * swing, 0, 0)
        pb["Leg.R"].rotation_euler = (s * swing, 0, 0)
        pb["Arm.L"].rotation_euler = (s * swing * 0.75, 0, 0)
        pb["Arm.R"].rotation_euler = (-s * swing * 0.75, 0, 0)
        pb["Hips"].location = (0, 0, abs(s) * 0.022)
        for bname in ("Leg.L", "Leg.R", "Arm.L", "Arm.R"):
            pb[bname].keyframe_insert(data_path="rotation_euler", frame=frame)
        pb["Hips"].keyframe_insert(data_path="location", frame=frame)
    stash_action(arm_obj, "Walk", act_walk)

    # 4. Idle (frames 1..40) - stashed last so character stands upright in Idle by default
    act_idle = bpy.data.actions.new("Idle")
    arm_obj.animation_data.action = act_idle
    for frame, dz, head_rx in ((1, 0.0, 0.0), (20, 0.015, 0.03), (40, 0.0, 0.0)):
        reset_pose()
        pb["Hips"].location = (0, 0, dz)
        pb["Head"].rotation_euler = (head_rx, 0, 0)
        for bname in ("Hips", "Leg.L", "Leg.R", "Arm.L", "Arm.R"):
            pb[bname].keyframe_insert(data_path="rotation_euler", frame=frame)
        pb["Hips"].keyframe_insert(data_path="location", frame=frame)
        pb["Head"].keyframe_insert(data_path="rotation_euler", frame=frame)
    stash_action(arm_obj, "Idle", act_idle)
    reset_pose()

    return arm_obj


def build_dorm_loft_desk(params=None):
    """6-person SDU dorm upper-bunk + lower-study-desk modular unit with hollow legroom."""
    p = params or {}
    wood_hex = p.get("woodColor", "#d9a066")
    frame_hex = p.get("frameColor", "#475569")
    quilt_hex = p.get("quiltColor", "#3b82f6")

    mat_wood = make_pbr_material("DormOakWood", _hex_to_rgba(wood_hex), roughness=0.58)
    mat_steel = make_pbr_material("DormSteelFrame", _hex_to_rgba(frame_hex), roughness=0.36, metallic=0.72)
    mat_sheet = make_pbr_material("DormMattress", _hex_to_rgba("#f8fafc"), roughness=0.85)
    mat_quilt = make_pbr_material("DormQuilt", _hex_to_rgba(quilt_hex), roughness=0.82)
    mat_led = make_pbr_material("DeskLedStrip", (1, 0.96, 0.88, 1), roughness=0.2, emission=(1.0, 0.95, 0.84), emission_strength=3.0)

    root = bpy.data.objects.new("DormLoftDeskRoot", None)
    bpy.context.collection.objects.link(root)

    w, d, h = 2.02, 0.94, 2.05
    bed_z = 1.52
    desk_z = 0.75

    # 4 corner steel posts
    for sx in (-1, 1):
        for sy in (-1, 1):
            add_cylinder(
                f"Post_{sx}_{sy}",
                radius=0.026,
                depth=h,
                location=(sx * (w * 0.48), sy * (d * 0.46), h * 0.5),
                bevel=0.004,
                material=mat_steel,
                parent=root,
            )

    # Upper bed platform + mattress + pillow + folded quilt
    add_beveled_box("UpperBedPlatform", size=(w, d, 0.055), location=(0, 0, bed_z), bevel=0.012, material=mat_steel, parent=root)
    add_beveled_box("Mattress", size=(w - 0.08, d - 0.08, 0.11), location=(0, 0, bed_z + 0.08), bevel=0.035, subsurf=1, material=mat_sheet, parent=root)
    add_beveled_box("FoldedQuilt", size=(0.76, d - 0.12, 0.095), location=(0.52, 0, bed_z + 0.16), bevel=0.038, subsurf=1, material=mat_quilt, parent=root)
    add_beveled_box("Pillow", size=(0.34, 0.52, 0.085), location=(-0.74, 0, bed_z + 0.16), bevel=0.038, subsurf=1, material=mat_sheet, parent=root)

    # Curved front safety guardrail (leaving ladder entry gap on right)
    add_curved_tube(
        "SafetyGuardRail",
        points=[
            (-0.96, -d * 0.46, bed_z + 0.03),
            (-0.96, -d * 0.46, bed_z + 0.34),
            (-0.35, -d * 0.46, bed_z + 0.36),
            (0.38, -d * 0.46, bed_z + 0.34),
            (0.42, -d * 0.46, bed_z + 0.03),
        ],
        radius=0.016,
        material=mat_steel,
        parent=root,
    )

    # Ladder on front-right
    for lx in (0.52, 0.88):
        add_cylinder(f"LadderRail_{lx}", radius=0.016, depth=bed_z + 0.25, location=(lx, -d * 0.49, (bed_z + 0.25) * 0.5), material=mat_steel, parent=root)
    for step_z in (0.32, 0.64, 0.96, 1.28):
        add_cylinder(f"LadderRung_{step_z}", radius=0.013, depth=0.36, rotation=(0, math.pi * 0.5, 0), location=(0.70, -d * 0.49, step_z), material=mat_steel, parent=root)

    # Hollow underneath study desk (left 1.42m span) + upper bookshelf + wardrobe on right
    add_beveled_box("StudyDesktop", size=(1.42, 0.62, 0.035), location=(-0.25, 0.12, desk_z), bevel=0.008, material=mat_wood, parent=root)
    add_beveled_box("StudyBackboard", size=(1.42, 0.024, 0.72), location=(-0.25, 0.42, desk_z + 0.37), bevel=0.006, material=mat_wood, parent=root)
    add_beveled_box("Bookshelf", size=(1.40, 0.24, 0.026), location=(-0.25, 0.31, desk_z + 0.44), bevel=0.006, material=mat_wood, parent=root)
    add_beveled_box("DeskLed", size=(0.95, 0.025, 0.015), location=(-0.25, 0.24, desk_z + 0.42), bevel=0.004, material=mat_led, parent=root)
    add_beveled_box("SideWardrobe", size=(0.48, 0.84, 1.44), location=(0.72, 0.02, 0.74), bevel=0.012, material=mat_wood, parent=root)

    ground_and_center()
    return root


def build_snow_pine_tree(params=None):
    """Organic layered winter campus pine tree with drooping boughs and puffy snow caps."""
    p = params or {}
    height = float(p.get("height", 4.2))
    tiers = int(p.get("tiers", 4))

    mat_bark = make_pbr_material("PineBark", _hex_to_rgba("#5c4033"), roughness=0.92)
    mat_needle = make_pbr_material("PineFoliage", _hex_to_rgba("#1e4631"), roughness=0.82)
    mat_snow = make_pbr_material("FreshSnowCap", _hex_to_rgba("#f4f8ff"), roughness=0.55, coat=0.15)

    root = bpy.data.objects.new("SnowPineTreeRoot", None)
    bpy.context.collection.objects.link(root)

    trunk_h = height * 0.42
    add_lathe_profile(
        "PineTrunk",
        profile_rz=[
            (0.24, 0.0),
            (0.17, trunk_h * 0.18),
            (0.13, trunk_h * 0.65),
            (0.08, trunk_h * 1.35),
        ],
        steps=20,
        material=mat_bark,
        parent=root,
    )

    base_z = height * 0.26
    span_z = height * 0.68
    for i in range(tiers):
        t = i / max(1, tiers - 1)
        z = base_z + t * span_z
        r = (1.15 - 0.68 * t) * (height / 4.2)
        cone_h = (1.18 - 0.42 * t) * (height / 4.2)
        add_cylinder(
            f"PineTier_{i}",
            radius=r,
            cone_top_radius=r * 0.14,
            depth=cone_h,
            vertices=14,
            location=(0, 0, z),
            bevel=0.04,
            material=mat_needle,
            parent=root,
        )
        add_cylinder(
            f"SnowCap_{i}",
            radius=r * 0.94,
            cone_top_radius=r * 0.10,
            depth=cone_h * 0.46,
            vertices=14,
            location=(0, 0, z + cone_h * 0.28),
            bevel=0.055,
            material=mat_snow,
            parent=root,
        )

    ground_and_center()
    return root


PRESET_BUILDERS = {
    "campus_cat": build_campus_cat,
    "rigged_student": build_rigged_student,
    "dorm_loft_desk": build_dorm_loft_desk,
    "snow_pine_tree": build_snow_pine_tree,
}
