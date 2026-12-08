"""
High-level Blender (bpy) 3D modeling, PBR shading, rigging, boolean,
BVH clipping audit, and glTF 2.0 (.glb) export toolkit for 3D Asset Studio.
Compatible with Blender 4.x and 5.x headless background mode.
"""

import math
import os
import bpy
import bmesh
from mathutils import Vector, Euler, Matrix
from mathutils.bvhtree import BVHTree


def reset_scene():
    """Clear all objects, meshes, materials, armatures, actions, and orphan data."""
    if bpy.context.active_object and bpy.context.active_object.mode != "OBJECT":
        bpy.ops.object.mode_set(mode="OBJECT")

    for obj in list(bpy.data.objects):
        bpy.data.objects.remove(obj, do_unlink=True)

    for block_collection in (
        bpy.data.meshes,
        bpy.data.materials,
        bpy.data.armatures,
        bpy.data.actions,
        bpy.data.curves,
        bpy.data.cameras,
        bpy.data.lights,
        bpy.data.images,
    ):
        for block in list(block_collection):
            if block.users == 0:
                block_collection.remove(block)


def _set_bsdf_input(bsdf, names, value):
    for name in names:
        if name in bsdf.inputs:
            bsdf.inputs[name].default_value = value
            return True
    return False


def make_pbr_material(
    name,
    base_color=(0.8, 0.8, 0.8, 1.0),
    roughness=0.5,
    metallic=0.0,
    emission=None,
    emission_strength=1.0,
    alpha=1.0,
    coat=0.0,
):
    """Create or update a clean glTF-compatible Principled BSDF material."""
    if len(base_color) == 3:
        base_color = (base_color[0], base_color[1], base_color[2], alpha)

    mat = bpy.data.materials.get(name) or bpy.data.materials.new(name=name)
    mat.use_nodes = True
    nodes = mat.node_tree.nodes
    links = mat.node_tree.links
    nodes.clear()

    out_node = nodes.new(type="ShaderNodeOutputMaterial")
    out_node.location = (300, 0)

    bsdf = nodes.new(type="ShaderNodeBsdfPrincipled")
    bsdf.location = (0, 0)
    links.new(bsdf.outputs["BSDF"], out_node.inputs["Surface"])

    _set_bsdf_input(bsdf, ["Base Color"], base_color)
    _set_bsdf_input(bsdf, ["Roughness"], float(roughness))
    _set_bsdf_input(bsdf, ["Metallic"], float(metallic))
    _set_bsdf_input(bsdf, ["Alpha"], float(alpha))

    if coat > 0:
        _set_bsdf_input(bsdf, ["Coat Weight", "Clearcoat"], float(coat))

    if emission is not None:
        em_col = (emission[0], emission[1], emission[2], 1.0) if len(emission) == 3 else emission
        _set_bsdf_input(bsdf, ["Emission Color", "Emission"], em_col)
        _set_bsdf_input(bsdf, ["Emission Strength"], float(emission_strength))

    if alpha < 0.999:
        if hasattr(mat, "blend_method"):
            mat.blend_method = "BLEND"
        if hasattr(mat, "surface_render_method"):
            mat.surface_render_method = "BLENDED"

    return mat


def assign_material(obj, material):
    if material is None or obj is None or not hasattr(obj.data, "materials"):
        return
    if len(obj.data.materials) == 0:
        obj.data.materials.append(material)
    else:
        obj.data.materials[0] = material


def shade_smooth(obj, auto_angle_deg=42.0):
    """Enable smooth shading across Blender 4.x / 5.x."""
    if obj is None or obj.type != "MESH":
        return
    for poly in obj.data.polygons:
        poly.use_smooth = True
    if hasattr(obj.data, "use_auto_smooth"):
        obj.data.use_auto_smooth = True
        obj.data.auto_smooth_angle = math.radians(auto_angle_deg)


def apply_bevel(obj, width=0.02, segments=3, limit_angle_deg=32.0):
    mod = obj.modifiers.new(name="Bevel", type="BEVEL")
    mod.width = float(width)
    mod.segments = int(segments)
    mod.limit_method = "ANGLE"
    mod.angle_limit = math.radians(limit_angle_deg)
    if hasattr(mod, "harden_normals"):
        mod.harden_normals = False
    return mod


def apply_subsurf(obj, levels=2):
    mod = obj.modifiers.new(name="Subsurf", type="SUBSURF")
    mod.levels = int(levels)
    mod.render_levels = int(levels)
    return mod


def _finalize_obj(obj, name, location=(0, 0, 0), rotation=(0, 0, 0), scale=(1, 1, 1), material=None, parent=None, smooth=True):
    obj.name = name
    if obj.data:
        obj.data.name = f"{name}_Mesh"
    obj.location = Vector(location)
    obj.rotation_euler = Euler(rotation, "XYZ")
    obj.scale = Vector(scale)
    if material is not None:
        assign_material(obj, material)
    if parent is not None:
        obj.parent = parent
    if smooth and obj.type == "MESH":
        shade_smooth(obj)
    return obj


def add_beveled_box(
    name,
    size=(1.0, 1.0, 1.0),
    location=(0.0, 0.0, 0.0),
    rotation=(0.0, 0.0, 0.0),
    bevel=0.025,
    segments=3,
    subsurf=0,
    material=None,
    parent=None,
):
    mesh = bpy.data.meshes.new(f"{name}_Mesh")
    bm = bmesh.new()
    bmesh.ops.create_cube(bm, size=1.0)
    bmesh.ops.scale(bm, vec=Vector(size), verts=bm.verts)
    bm.to_mesh(mesh)
    bm.free()

    obj = bpy.data.objects.new(name, mesh)
    bpy.context.collection.objects.link(obj)
    _finalize_obj(obj, name, location=location, rotation=rotation, material=material, parent=parent, smooth=True)
    if bevel > 0:
        apply_bevel(obj, width=bevel, segments=segments)
    if subsurf > 0:
        apply_subsurf(obj, levels=subsurf)
    return obj


def add_cylinder(
    name,
    radius=0.5,
    depth=1.0,
    vertices=32,
    location=(0.0, 0.0, 0.0),
    rotation=(0.0, 0.0, 0.0),
    bevel=0.015,
    cone_top_radius=None,
    material=None,
    parent=None,
):
    r2 = radius if cone_top_radius is None else cone_top_radius
    mesh = bpy.data.meshes.new(f"{name}_Mesh")
    bm = bmesh.new()
    bmesh.ops.create_cone(
        bm,
        cap_ends=True,
        cap_tris=False,
        segments=int(vertices),
        radius1=float(radius),
        radius2=float(r2),
        depth=float(depth),
    )
    bm.to_mesh(mesh)
    bm.free()

    obj = bpy.data.objects.new(name, mesh)
    bpy.context.collection.objects.link(obj)
    _finalize_obj(obj, name, location=location, rotation=rotation, material=material, parent=parent, smooth=True)
    if bevel > 0:
        apply_bevel(obj, width=bevel, segments=2)
    return obj


def add_uv_sphere(
    name,
    radius=0.5,
    scale=(1.0, 1.0, 1.0),
    segments=18,
    rings=12,
    location=(0.0, 0.0, 0.0),
    rotation=(0.0, 0.0, 0.0),
    subsurf=1,
    material=None,
    parent=None,
):
    mesh = bpy.data.meshes.new(f"{name}_Mesh")
    bm = bmesh.new()
    bmesh.ops.create_uvsphere(bm, u_segments=int(segments), v_segments=int(rings), radius=float(radius))
    bmesh.ops.scale(bm, vec=Vector(scale), verts=bm.verts)
    bm.to_mesh(mesh)
    bm.free()

    obj = bpy.data.objects.new(name, mesh)
    bpy.context.collection.objects.link(obj)
    _finalize_obj(obj, name, location=location, rotation=rotation, material=material, parent=parent, smooth=True)
    if subsurf > 0:
        apply_subsurf(obj, levels=subsurf)
    return obj


def add_curved_tube(
    name,
    points,
    radius=0.04,
    bevel_resolution=8,
    resolution_u=16,
    cyclic=False,
    fill_caps=True,
    material=None,
    parent=None,
):
    """Create a smooth 3D swept tube along control points and convert to clean mesh."""
    curve_data = bpy.data.curves.new(f"{name}_Curve", type="CURVE")
    curve_data.dimensions = "3D"
    curve_data.resolution_u = int(resolution_u)
    curve_data.bevel_depth = float(radius)
    curve_data.bevel_resolution = int(bevel_resolution)
    if hasattr(curve_data, "use_fill_caps"):
        curve_data.use_fill_caps = bool(fill_caps)

    spline = curve_data.splines.new("CATMULL_ROM" if "CATMULL_ROM" in [i.identifier for i in curve_data.splines.bl_rna.functions["new"].parameters["type"].enum_items] else "NURBS")
    spline.points.add(len(points) - 1)
    for idx, pt in enumerate(points):
        w = pt[3] if len(pt) > 3 else 1.0
        spline.points[idx].co = (float(pt[0]), float(pt[1]), float(pt[2]), float(w))
    spline.use_cyclic_u = bool(cyclic)
    if hasattr(spline, "use_endpoint_u"):
        spline.use_endpoint_u = not cyclic

    curve_obj = bpy.data.objects.new(f"{name}_TmpCurve", curve_data)
    bpy.context.collection.objects.link(curve_obj)
    depsgraph = bpy.context.evaluated_depsgraph_get()
    eval_obj = curve_obj.evaluated_get(depsgraph)
    mesh = bpy.data.meshes.new_from_object(eval_obj)
    mesh.name = f"{name}_Mesh"
    bpy.data.objects.remove(curve_obj, do_unlink=True)
    bpy.data.curves.remove(curve_data, do_unlink=True)

    obj = bpy.data.objects.new(name, mesh)
    bpy.context.collection.objects.link(obj)
    return _finalize_obj(obj, name, material=material, parent=parent, smooth=True)


def add_lathe_profile(
    name,
    profile_rz,
    steps=36,
    location=(0.0, 0.0, 0.0),
    rotation=(0.0, 0.0, 0.0),
    subsurf=0,
    material=None,
    parent=None,
):
    """Revolve a 2D (radius, z) profile around the Z axis."""
    mesh = bpy.data.meshes.new(f"{name}_Mesh")
    bm = bmesh.new()
    verts = [bm.verts.new((float(r), 0.0, float(z))) for (r, z) in profile_rz]
    for i in range(len(verts) - 1):
        bm.edges.new((verts[i], verts[i + 1]))

    geom = list(bm.verts) + list(bm.edges)
    bmesh.ops.spin(
        bm,
        geom=geom,
        angle=math.tau,
        steps=int(steps),
        axis=(0.0, 0.0, 1.0),
        cent=(0.0, 0.0, 0.0),
    )
    bmesh.ops.remove_doubles(bm, verts=bm.verts, dist=1e-4)
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    bm.to_mesh(mesh)
    bm.free()

    obj = bpy.data.objects.new(name, mesh)
    bpy.context.collection.objects.link(obj)
    _finalize_obj(obj, name, location=location, rotation=rotation, material=material, parent=parent, smooth=True)
    if subsurf > 0:
        apply_subsurf(obj, levels=subsurf)
    return obj


def add_extruded_polygon(
    name,
    points_xy,
    height=0.2,
    bevel=0.012,
    location=(0.0, 0.0, 0.0),
    rotation=(0.0, 0.0, 0.0),
    material=None,
    parent=None,
):
    """Extrude a 2D (x, y) polygon along +Z."""
    mesh = bpy.data.meshes.new(f"{name}_Mesh")
    bm = bmesh.new()
    bottom_verts = [bm.verts.new((float(x), float(y), 0.0)) for (x, y) in points_xy]
    bottom_face = bm.faces.new(bottom_verts)
    res = bmesh.ops.extrude_face_region(bm, geom=[bottom_face])
    extruded_verts = [e for e in res["geom"] if isinstance(e, bmesh.types.BMVert)]
    bmesh.ops.translate(bm, verts=extruded_verts, vec=Vector((0.0, 0.0, float(height))))
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    bm.to_mesh(mesh)
    bm.free()

    obj = bpy.data.objects.new(name, mesh)
    bpy.context.collection.objects.link(obj)
    _finalize_obj(obj, name, location=location, rotation=rotation, material=material, parent=parent, smooth=True)
    if bevel > 0:
        apply_bevel(obj, width=bevel, segments=2)
    return obj


def apply_boolean(target_obj, cutter_obj, operation="DIFFERENCE", solver="FLOAT", delete_cutter=True):
    """Apply CSG boolean operation cleanly and optionally remove cutter."""
    mod = target_obj.modifiers.new(name=f"Bool_{cutter_obj.name}", type="BOOLEAN")
    mod.operation = operation
    mod.object = cutter_obj
    if hasattr(mod, "solver"):
        available = [i.identifier for i in mod.bl_rna.properties["solver"].enum_items]
        if solver in available:
            mod.solver = solver
        elif "FAST" in available:
            mod.solver = "FAST"

    bpy.context.view_layer.objects.active = target_obj
    target_obj.select_set(True)
    bpy.ops.object.modifier_apply(modifier=mod.name)
    target_obj.select_set(False)

    if delete_cutter:
        mesh_data = cutter_obj.data
        bpy.data.objects.remove(cutter_obj, do_unlink=True)
        if mesh_data and mesh_data.users == 0:
            bpy.data.meshes.remove(mesh_data)
    return target_obj


def compute_scene_bounds(objects=None):
    """Return (min_vec, max_vec, size_vec) in Blender world coordinates (Z-up)."""
    depsgraph = bpy.context.evaluated_depsgraph_get()
    objs = (
        objects
        if objects is not None
        else [
            o
            for o in bpy.data.objects
            if o.type == "MESH" and not o.hide_render and o.visible_get() and not o.name.startswith("Bone_") and o.name != "Icosphere"
        ]
    )
    if not objs:
        zero = Vector((0.0, 0.0, 0.0))
        return zero, zero, zero

    min_v = Vector((1e9, 1e9, 1e9))
    max_v = Vector((-1e9, -1e9, -1e9))
    found = False
    for obj in objs:
        eval_obj = obj.evaluated_get(depsgraph)
        mesh = eval_obj.to_mesh()
        mat = eval_obj.matrix_world
        for v in mesh.vertices:
            wv = mat @ v.co
            min_v.x = min(min_v.x, wv.x)
            min_v.y = min(min_v.y, wv.y)
            min_v.z = min(min_v.z, wv.z)
            max_v.x = max(max_v.x, wv.x)
            max_v.y = max(max_v.y, wv.y)
            max_v.z = max(max_v.z, wv.z)
            found = True
        eval_obj.to_mesh_clear()

    if not found:
        zero = Vector((0.0, 0.0, 0.0))
        return zero, zero, zero
    return min_v, max_v, (max_v - min_v)


def ground_and_center(center_xy=True, ground_z=True):
    """Align root objects so X/Y are centered at 0 and lowest vertex sits exactly at Z=0 (Y=0 in Three.js)."""
    saved_pose_modes = []
    for obj in bpy.data.objects:
        if obj.type == "ARMATURE" and obj.data:
            saved_pose_modes.append((obj, obj.data.pose_position))
            obj.data.pose_position = "REST"

    bpy.context.view_layer.update()
    min_v, max_v, _ = compute_scene_bounds()
    dx = -0.5 * (min_v.x + max_v.x) if center_xy else 0.0
    dy = -0.5 * (min_v.y + max_v.y) if center_xy else 0.0
    dz = -min_v.z if ground_z else 0.0
    offset = Vector((dx, dy, dz))
    for obj in bpy.data.objects:
        if obj.parent is None and obj.type in {"MESH", "ARMATURE", "EMPTY"}:
            obj.location += offset

    for obj, prev_mode in saved_pose_modes:
        obj.data.pose_position = prev_mode
    bpy.context.view_layer.update()
    return compute_scene_bounds()


def stash_action(armature_obj, action_name, action=None):
    """Push an action onto an NLA track so glTF exports multiple named clips."""
    act = action or (armature_obj.animation_data.action if armature_obj.animation_data else None)
    if act is None:
        return None
    act.name = action_name
    act.use_fake_user = True
    if not armature_obj.animation_data:
        armature_obj.animation_data_create()
    track = armature_obj.animation_data.nla_tracks.new()
    track.name = action_name
    start = int(round(act.frame_range[0]))
    strip = track.strips.new(action_name, start, act)
    strip.name = action_name
    armature_obj.animation_data.action = None
    return track


def audit_scene_stats(check_intersections=True):
    """Compute polycount, bounds, animations, materials, and BVH mesh overlap report."""
    depsgraph = bpy.context.evaluated_depsgraph_get()
    mesh_objs = [o for o in bpy.data.objects if o.type == "MESH" and not o.hide_render and o.name != "Icosphere" and not o.name.startswith("Bone_")]
    min_v, max_v, size_v = compute_scene_bounds(mesh_objs)

    total_verts = 0
    total_tris = 0
    bvh_entries = []

    for obj in mesh_objs:
        eval_obj = obj.evaluated_get(depsgraph)
        mesh = eval_obj.to_mesh()
        mesh.calc_loop_triangles()
        total_verts += len(mesh.vertices)
        total_tris += len(mesh.loop_triangles)

        if check_intersections and len(mesh.polygons) > 0 and len(mesh_objs) <= 45:
            bm = bmesh.new()
            bm.from_mesh(mesh)
            bm.transform(eval_obj.matrix_world)
            # Shrink slightly along normals (-1.5mm) so flush resting surfaces don't trigger false positives
            for v in bm.verts:
                v.co -= v.normal * 0.0015
            bvh = BVHTree.FromBMesh(bm, epsilon=0.0)
            bvh_entries.append((obj.name, bvh))
            bm.free()

        eval_obj.to_mesh_clear()

    overlaps = []
    if check_intersections and len(bvh_entries) > 1:
        for i in range(len(bvh_entries)):
            name_a, bvh_a = bvh_entries[i]
            for j in range(i + 1, len(bvh_entries)):
                name_b, bvh_b = bvh_entries[j]
                pairs = bvh_a.overlap(bvh_b)
                if len(pairs) > 24:
                    overlaps.append({"partA": name_a, "partB": name_b, "overlapFacePairs": len(pairs)})

    animations = []
    for act in bpy.data.actions:
        fr = act.frame_range
        animations.append({
            "name": act.name,
            "frames": [int(round(fr[0])), int(round(fr[1]))],
        })

    return {
        "meshCount": len(mesh_objs),
        "vertexCount": total_verts,
        "triangleCount": total_tris,
        "materialCount": len(bpy.data.materials),
        "materials": [m.name for m in bpy.data.materials],
        "animations": animations,
        "boundsThreeJsMeters": {
            "widthX": round(float(size_v.x), 4),
            "heightY": round(float(size_v.z), 4),
            "depthZ": round(float(size_v.y), 4),
            "minY": round(float(min_v.z), 4),
        },
        "significantOverlaps": overlaps[:15],
    }


def export_glb(output_path, draco=False, export_animations=True):
    """Export current Blender scene to a Three.js-ready glTF 2.0 binary (.glb)."""
    os.makedirs(os.path.dirname(os.path.abspath(output_path)), exist_ok=True)
    kwargs = {
        "filepath": os.path.abspath(output_path),
        "export_format": "GLB",
        "export_yup": True,
        "export_apply": True,
        "export_animations": bool(export_animations),
    }
    op_props = bpy.ops.export_scene.gltf.get_rna_type().properties.keys()
    if "export_draco_mesh_compression_enable" in op_props:
        kwargs["export_draco_mesh_compression_enable"] = bool(draco)
    if "export_nla_strips" in op_props:
        kwargs["export_nla_strips"] = True
    if "export_materials" in op_props:
        kwargs["export_materials"] = "EXPORT"

    # Keep armature modifiers un-applied if an armature exists so skinning exports properly
    has_armature = any(o.type == "ARMATURE" for o in bpy.data.objects)
    if has_armature:
        for obj in bpy.data.objects:
            if obj.type == "MESH":
                bpy.context.view_layer.objects.active = obj
                for mod in list(obj.modifiers):
                    if mod.type != "ARMATURE":
                        try:
                            bpy.ops.object.modifier_apply(modifier=mod.name)
                        except Exception:
                            pass
        kwargs["export_apply"] = False

    bpy.ops.export_scene.gltf(**kwargs)
    return os.path.abspath(output_path)
