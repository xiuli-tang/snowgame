"""
100% Sandbox-Safe Headless 4-View Studio Contact Sheet Renderer for .glb / .gltf / .obj / .fbx or live Blender scenes.
Produces a crisp 1024x1024 2x2 PNG grid:
  [Top-Left: 3/4 Isometric Hero]   [Top-Right: Front Ortho]
  [Bottom-Left: Right Side Ortho]  [Bottom-Right: Top Ortho]

Uses a fast vectorized NumPy 3-point studio PBR-approx Z-buffer rasterizer + pure-Python zlib PNG writer,
requiring ZERO Metal/OpenGL GPU device access (never crashes in headless sandboxes, SSH, or CI).
"""

import json
import math
import os
import struct
import sys
import zlib
import bpy
import numpy as np
from mathutils import Vector

SCRIPT_DIR = os.path.dirname(os.path.abspath(__file__))
if SCRIPT_DIR not in sys.path:
    sys.path.insert(0, SCRIPT_DIR)

from studio_helpers import reset_scene, compute_scene_bounds, audit_scene_stats


def import_any_3d(filepath):
    ext = os.path.splitext(filepath)[1].lower()
    if ext in {".glb", ".gltf"}:
        bpy.ops.import_scene.gltf(filepath=filepath)
    elif ext == ".obj":
        if hasattr(bpy.ops.wm, "obj_import"):
            bpy.ops.wm.obj_import(filepath=filepath)
        else:
            bpy.ops.import_scene.obj(filepath=filepath)
    elif ext == ".fbx":
        bpy.ops.import_scene.fbx(filepath=filepath)
    elif ext == ".stl":
        if hasattr(bpy.ops.wm, "stl_import"):
            bpy.ops.wm.stl_import(filepath=filepath)
        else:
            bpy.ops.import_mesh.stl(filepath=filepath)
    else:
        raise ValueError(f"Unsupported 3D file extension: {ext}")


def _extract_material_props(mat):
    base = np.array([0.78, 0.80, 0.84], dtype=np.float32)
    rough = 0.55
    metal = 0.0
    emit = np.zeros(3, dtype=np.float32)

    if mat and mat.use_nodes and mat.node_tree:
        for node in mat.node_tree.nodes:
            if node.type == "BSDF_PRINCIPLED":
                if "Base Color" in node.inputs:
                    c = node.inputs["Base Color"].default_value
                    base = np.array([c[0], c[1], c[2]], dtype=np.float32)
                if "Roughness" in node.inputs:
                    rough = float(node.inputs["Roughness"].default_value)
                if "Metallic" in node.inputs:
                    metal = float(node.inputs["Metallic"].default_value)
                em_col = None
                for ename in ("Emission Color", "Emission"):
                    if ename in node.inputs:
                        ec = node.inputs[ename].default_value
                        em_col = np.array([ec[0], ec[1], ec[2]], dtype=np.float32)
                        break
                em_str = float(node.inputs["Emission Strength"].default_value) if "Emission Strength" in node.inputs else 0.0
                if em_col is not None and em_str > 0.0:
                    emit = em_col * min(em_str * 0.35, 1.2)
                break
    return base, rough, metal, emit


def _collect_world_geometry():
    """Extract all evaluated world-space triangles, smooth normals, and material colors into NumPy arrays."""
    depsgraph = bpy.context.evaluated_depsgraph_get()
    pos_chunks = []
    nrm_chunks = []
    col_chunks = []
    rgh_chunks = []
    met_chunks = []
    emi_chunks = []

    for obj in bpy.data.objects:
        if obj.type != "MESH" or obj.hide_render or not obj.visible_get() or obj.name == "Icosphere":
            continue
        eval_obj = obj.evaluated_get(depsgraph)
        mesh = eval_obj.to_mesh()
        mesh.calc_loop_triangles()
        n_tris = len(mesh.loop_triangles)
        if n_tris == 0:
            eval_obj.to_mesh_clear()
            continue

        n_verts = len(mesh.vertices)
        verts = np.empty(n_verts * 3, dtype=np.float32)
        vnorms = np.empty(n_verts * 3, dtype=np.float32)
        mesh.vertices.foreach_get("co", verts)
        mesh.vertices.foreach_get("normal", vnorms)
        verts = verts.reshape((n_verts, 3))
        vnorms = vnorms.reshape((n_verts, 3))

        # World transform
        mw = np.array(eval_obj.matrix_world, dtype=np.float32)
        rot = mw[:3, :3]
        trans = mw[:3, 3]
        verts_w = verts @ rot.T + trans
        inv_t = np.linalg.inv(rot).T if abs(np.linalg.det(rot)) > 1e-8 else rot
        norms_w = vnorms @ inv_t.T
        n_len = np.linalg.norm(norms_w, axis=1, keepdims=True)
        norms_w = norms_w / np.maximum(n_len, 1e-6)

        tri_v = np.empty(n_tris * 3, dtype=np.int32)
        tri_m = np.empty(n_tris, dtype=np.int32)
        mesh.loop_triangles.foreach_get("vertices", tri_v)
        mesh.loop_triangles.foreach_get("material_index", tri_m)
        tri_v = tri_v.reshape((n_tris, 3))

        n_slots = max(1, len(mesh.materials))
        slot_base = np.zeros((n_slots, 3), dtype=np.float32)
        slot_rgh = np.zeros(n_slots, dtype=np.float32)
        slot_met = np.zeros(n_slots, dtype=np.float32)
        slot_emi = np.zeros((n_slots, 3), dtype=np.float32)
        slot_tex = [None] * n_slots
        for s_idx in range(n_slots):
            mat = mesh.materials[s_idx] if s_idx < len(mesh.materials) else None
            b, r, m, e = _extract_material_props(mat)
            slot_base[s_idx] = b
            slot_rgh[s_idx] = r
            slot_met[s_idx] = m
            slot_emi[s_idx] = e
            if mat and getattr(mat, "node_tree", None):
                for nd in mat.node_tree.nodes:
                    if nd.type == "TEX_IMAGE" and nd.image and nd.image.size[0] > 0:
                        im = nd.image
                        slot_tex[s_idx] = np.array(im.pixels[:], dtype=np.float32).reshape((im.size[1], im.size[0], 4))[:, :, :3]
                        break

        tri_m = np.clip(tri_m, 0, n_slots - 1)
        tri_cols = slot_base[tri_m].copy()
        if any(t is not None for t in slot_tex) and len(mesh.uv_layers) > 0:
            tri_loops = np.empty(n_tris * 3, dtype=np.int32)
            mesh.loop_triangles.foreach_get("loops", tri_loops)
            tri_loops = tri_loops.reshape((n_tris, 3))
            n_loops = len(mesh.loops)
            uv_all = np.empty(n_loops * 2, dtype=np.float32)
            mesh.uv_layers[0].data.foreach_get("uv", uv_all)
            uv_all = uv_all.reshape((n_loops, 2))
            tri_uv = uv_all[tri_loops].mean(axis=1)  # (T, 2)
            for s_idx, tex_arr in enumerate(slot_tex):
                if tex_arr is None:
                    continue
                mask_s = tri_m == s_idx
                if not np.any(mask_s):
                    continue
                th, tw, _ = tex_arr.shape
                u_i = np.clip((np.mod(tri_uv[mask_s, 0], 1.0) * (tw - 1)).astype(np.int32), 0, tw - 1)
                v_i = np.clip((np.mod(tri_uv[mask_s, 1], 1.0) * (th - 1)).astype(np.int32), 0, th - 1)
                tri_cols[mask_s] = tex_arr[v_i, u_i]

        pos_chunks.append(verts_w[tri_v])        # (T, 3, 3)
        nrm_chunks.append(norms_w[tri_v])        # (T, 3, 3)
        col_chunks.append(tri_cols)              # (T, 3)
        rgh_chunks.append(slot_rgh[tri_m])       # (T,)
        met_chunks.append(slot_met[tri_m])       # (T,)
        emi_chunks.append(slot_emi[tri_m])       # (T, 3)

        eval_obj.to_mesh_clear()

    if not pos_chunks:
        return None
    return {
        "tri_pos": np.concatenate(pos_chunks, axis=0),
        "tri_nrm": np.concatenate(nrm_chunks, axis=0),
        "tri_col": np.concatenate(col_chunks, axis=0),
        "tri_rgh": np.concatenate(rgh_chunks, axis=0),
        "tri_met": np.concatenate(met_chunks, axis=0),
        "tri_emi": np.concatenate(emi_chunks, axis=0),
    }


def _build_camera_basis(cam_pos, target, up_hint=np.array([0.0, 0.0, 1.0], dtype=np.float32)):
    fwd = target - cam_pos
    fwd = fwd / max(float(np.linalg.norm(fwd)), 1e-6)
    if abs(float(np.dot(fwd, up_hint))) > 0.99:
        up_hint = np.array([0.0, 1.0, 0.0], dtype=np.float32)
    right = np.cross(fwd, up_hint)
    right = right / max(float(np.linalg.norm(right)), 1e-6)
    up = np.cross(right, fwd)
    up = up / max(float(np.linalg.norm(up)), 1e-6)
    return right, up, fwd


def _render_view_tile(geom, center, min_z, max_dim, cam_offset, is_ortho, tile_size=512, wireframe=False):
    # Studio gradient background (top slate-blue -> bottom dark winter navy)
    y_grad = np.linspace(0.0, 1.0, tile_size, dtype=np.float32)[:, None]
    bg_top = np.array([0.18, 0.23, 0.31], dtype=np.float32)
    bg_bot = np.array([0.10, 0.13, 0.18], dtype=np.float32)
    img = (bg_bot * (1.0 - y_grad) + bg_top * y_grad)[:, :, None]
    img = np.broadcast_to(img.transpose(0, 2, 1), (tile_size, tile_size, 3)).copy()
    zbuf = np.full((tile_size, tile_size), 1e9, dtype=np.float32)

    if geom is None:
        return img

    cam_pos = center + cam_offset
    right, up, fwd = _build_camera_basis(cam_pos, center)

    # Add subtle ground reference disc triangles at min_z
    n_disc = 36
    angles = np.linspace(0.0, math.tau, n_disc + 1, dtype=np.float32)
    disc_r = max_dim * 0.64
    disc_tris = np.zeros((n_disc, 3, 3), dtype=np.float32)
    disc_z = min_z - max_dim * 0.003
    for i in range(n_disc):
        disc_tris[i, 0] = [center[0], center[1], disc_z]
        disc_tris[i, 1] = [center[0] + math.cos(angles[i]) * disc_r, center[1] + math.sin(angles[i]) * disc_r, disc_z]
        disc_tris[i, 2] = [center[0] + math.cos(angles[i + 1]) * disc_r, center[1] + math.sin(angles[i + 1]) * disc_r, disc_z]
    disc_nrm = np.broadcast_to(np.array([[[0.0, 0.0, 1.0]]], dtype=np.float32), (n_disc, 3, 3)).copy()
    disc_col = np.full((n_disc, 3), [0.16, 0.20, 0.27], dtype=np.float32)
    disc_rgh = np.full(n_disc, 0.9, dtype=np.float32)
    disc_met = np.zeros(n_disc, dtype=np.float32)
    disc_emi = np.zeros((n_disc, 3), dtype=np.float32)

    tri_pos = np.concatenate([disc_tris, geom["tri_pos"]], axis=0)
    tri_nrm = np.concatenate([disc_nrm, geom["tri_nrm"]], axis=0)
    tri_col = np.concatenate([disc_col, geom["tri_col"]], axis=0)
    tri_rgh = np.concatenate([disc_rgh, geom["tri_rgh"]], axis=0)
    tri_met = np.concatenate([disc_met, geom["tri_met"]], axis=0)
    tri_emi = np.concatenate([disc_emi, geom["tri_emi"]], axis=0)

    # Camera space projection
    rel = tri_pos - cam_pos[None, None, :]
    cx = np.sum(rel * right[None, None, :], axis=-1)
    cy = np.sum(rel * up[None, None, :], axis=-1)
    cz = np.sum(rel * fwd[None, None, :], axis=-1)

    valid = np.all(cz > 0.02, axis=1)
    if not np.any(valid):
        return img

    cx, cy, cz = cx[valid], cy[valid], cz[valid]
    tri_nrm = tri_nrm[valid]
    tri_col = tri_col[valid]
    tri_rgh = tri_rgh[valid]
    tri_met = tri_met[valid]
    tri_emi = tri_emi[valid]

    half = tile_size * 0.5
    if is_ortho:
        ortho_span = max_dim * 1.35
        scale = tile_size / max(ortho_span, 1e-4)
        sx = cx * scale + half
        sy = cy * scale + half
    else:
        fov_scale = half / math.tan(math.radians(38.0 * 0.5))
        sx = (cx / cz) * fov_scale + half
        sy = (cy / cz) * fov_scale + half

    # Vectorized 3-point studio lighting in world space (per-vertex averaged to smooth per-triangle + normal variation)
    vn = np.mean(tri_nrm, axis=1)
    vn_len = np.linalg.norm(vn, axis=1, keepdims=True)
    vn = vn / np.maximum(vn_len, 1e-6)

    # Flip normal toward camera if backfacing on double-sided thin geometry
    view_dir = -fwd[None, :]
    facing = np.sum(vn * view_dir, axis=1, keepdims=True)
    vn = np.where(facing < 0.0, -vn, vn)

    key_dir = right * 0.52 + up * 0.62 - fwd * 0.58
    key_dir /= np.linalg.norm(key_dir)
    fill_dir = -right * 0.65 + up * 0.45 - fwd * 0.60
    fill_dir /= np.linalg.norm(fill_dir)
    rim_dir = -right * 0.25 + up * 0.55 + fwd * 0.80
    rim_dir /= np.linalg.norm(rim_dir)

    ndotl_key = np.clip(np.sum(vn * key_dir[None, :], axis=1), 0.0, 1.0)
    ndotl_fill = np.clip(np.sum(vn * fill_dir[None, :], axis=1), 0.0, 1.0)
    ndotl_rim = np.clip(np.sum(vn * rim_dir[None, :], axis=1), 0.0, 1.0)

    # Hemisphere sky-ground ambient
    hemi = 0.5 * vn[:, 2] + 0.5
    ambient = (0.20 + 0.18 * hemi)[:, None] * np.array([[0.86, 0.92, 1.0]], dtype=np.float32)

    # Blinn-Phong specular
    half_vec = key_dir - fwd
    half_vec /= np.linalg.norm(half_vec)
    ndoth = np.clip(np.sum(vn * half_vec[None, :], axis=1), 0.0, 1.0)
    shininess = np.clip(2.0 / np.maximum(tri_rgh * tri_rgh, 0.04) - 1.0, 4.0, 96.0)
    spec = (ndoth ** shininess) * (0.18 + 0.55 * (1.0 - tri_rgh))

    diffuse_light = (
        ambient
        + ndotl_key[:, None] * np.array([[1.02, 0.97, 0.90]], dtype=np.float32)
        + ndotl_fill[:, None] * np.array([[0.32, 0.38, 0.48]], dtype=np.float32)
        + (ndotl_rim ** 2)[:, None] * np.array([[0.28, 0.34, 0.42]], dtype=np.float32)
    )
    spec_col = (1.0 - tri_met[:, None]) * np.array([[1.0, 0.98, 0.95]], dtype=np.float32) + tri_met[:, None] * tri_col
    lit_linear = tri_col * diffuse_light * (1.0 - 0.35 * tri_met[:, None]) + spec[:, None] * spec_col + tri_emi

    # ACES-like soft Reinhard tone map + linear -> sRGB gamma
    lit_mapped = lit_linear / (1.0 + 0.22 * lit_linear)
    lit_srgb = np.clip(np.power(np.maximum(lit_mapped, 0.0), 1.0 / 2.2), 0.0, 1.0)

    # Fast hybrid rasterization:
    # 1) Sub-pixel / tiny triangles (bbox <= 2px) plotted directly via vectorized index scatter
    min_x = np.clip(np.floor(np.min(sx, axis=1)).astype(np.int32), 0, tile_size - 1)
    max_x = np.clip(np.ceil(np.max(sx, axis=1)).astype(np.int32), 0, tile_size - 1)
    min_y = np.clip(np.floor(np.min(sy, axis=1)).astype(np.int32), 0, tile_size - 1)
    max_y = np.clip(np.ceil(np.max(sy, axis=1)).astype(np.int32), 0, tile_size - 1)

    span_x = max_x - min_x
    span_y = max_y - min_y
    tri_z_mean = np.mean(cz, axis=1)

    # Sort back-to-front by depth first so tiny triangles paint cleanly
    order = np.argsort(-tri_z_mean)
    sx, sy, cz = sx[order], sy[order], cz[order]
    lit_srgb = lit_srgb[order]
    min_x, max_x, min_y, max_y = min_x[order], max_x[order], min_y[order], max_y[order]
    span_x, span_y, tri_z_mean = span_x[order], span_y[order], tri_z_mean[order]

    tiny_mask = (span_x <= 1) & (span_y <= 1)
    if np.any(tiny_mask):
        tx = np.clip(np.round(np.mean(sx[tiny_mask], axis=1)).astype(np.int32), 0, tile_size - 1)
        ty = np.clip(np.round(np.mean(sy[tiny_mask], axis=1)).astype(np.int32), 0, tile_size - 1)
        tz = tri_z_mean[tiny_mask]
        tc = lit_srgb[tiny_mask]
        img[ty, tx] = tc
        zbuf[ty, tx] = tz

    # 2) Barycentric Z-buffer rasterization for visible triangles > 1px
    big_indices = np.nonzero(~tiny_mask)[0]
    for idx in big_indices:
        x0, x1 = int(min_x[idx]), int(max_x[idx])
        y0, y1 = int(min_y[idx]), int(max_y[idx])
        ax, bx, cx_p = float(sx[idx, 0]), float(sx[idx, 1]), float(sx[idx, 2])
        ay, by, cy_p = float(sy[idx, 0]), float(sy[idx, 1]), float(sy[idx, 2])

        denom = (by - cy_p) * (ax - cx_p) + (cx_p - bx) * (ay - cy_p)
        if abs(denom) < 1e-5:
            continue
        inv_d = 1.0 / denom

        px = np.arange(x0, x1 + 1, dtype=np.float32)[None, :] + 0.5
        py = np.arange(y0, y1 + 1, dtype=np.float32)[:, None] + 0.5

        w0 = ((by - cy_p) * (px - cx_p) + (cx_p - bx) * (py - cy_p)) * inv_d
        w1 = ((cy_p - ay) * (px - cx_p) + (ax - cx_p) * (py - cy_p)) * inv_d
        w2 = 1.0 - w0 - w1

        inside = (w0 >= -1e-4) & (w1 >= -1e-4) & (w2 >= -1e-4)
        if not np.any(inside):
            continue

        pz = w0 * float(cz[idx, 0]) + w1 * float(cz[idx, 1]) + w2 * float(cz[idx, 2])
        sub_z = zbuf[y0 : y1 + 1, x0 : x1 + 1]
        hit = inside & (pz < sub_z)
        if not np.any(hit):
            continue

        sub_z[hit] = pz[hit]
        sub_img = img[y0 : y1 + 1, x0 : x1 + 1]
        if wireframe:
            edge = hit & ((w0 < 0.045) | (w1 < 0.045) | (w2 < 0.045))
            sub_img[hit] = lit_srgb[idx]
            sub_img[edge] = lit_srgb[idx] * 0.25 + np.array([0.05, 0.85, 0.95], dtype=np.float32) * 0.75
        else:
            sub_img[hit] = lit_srgb[idx]

    return img


def _write_png_rgb8(filepath, rgb_top_down_u8):
    """Write an (H, W, 3) uint8 numpy array to a valid PNG file using Python stdlib zlib."""
    h, w, _ = rgb_top_down_u8.shape
    os.makedirs(os.path.dirname(os.path.abspath(filepath)), exist_ok=True)

    # Prepend filter byte 0 to every scanline
    filter_col = np.zeros((h, 1), dtype=np.uint8)
    raw_rows = np.hstack([filter_col, rgb_top_down_u8.reshape((h, w * 3))]).tobytes()
    compressed = zlib.compress(raw_rows, level=6)

    def chunk(tag, data):
        crc = zlib.crc32(tag + data) & 0xFFFFFFFF
        return struct.pack("!I", len(data)) + tag + data + struct.pack("!I", crc)

    ihdr = struct.pack("!IIBBBBB", w, h, 8, 2, 0, 0, 0)  # 8-bit truecolor RGB
    png_bytes = b"\x89PNG\r\n\x1a\n" + chunk(b"IHDR", ihdr) + chunk(b"IDAT", compressed) + chunk(b"IEND", b"")
    with open(filepath, "wb") as f:
        f.write(png_bytes)


def render_contact_sheet(output_png, tile_size=512, wireframe=False):
    """Render 4 studio views of the current Blender scene and write a 2x2 PNG contact sheet."""
    min_v, max_v, size_v = compute_scene_bounds()
    center = np.array([0.5 * (min_v.x + max_v.x), 0.5 * (min_v.y + max_v.y), 0.5 * (min_v.z + max_v.z)], dtype=np.float32)
    max_dim = max(float(size_v.x), float(size_v.y), float(size_v.z), 0.25)
    radius = max(0.5 * float(size_v.length), 0.25)
    dist = radius * 2.65

    geom = _collect_world_geometry()

    t_iso = _render_view_tile(
        geom, center, float(min_v.z), max_dim,
        np.array([dist * 0.78, -dist * 0.88, dist * 0.58], dtype=np.float32),
        is_ortho=False, tile_size=tile_size, wireframe=wireframe
    )
    t_front = _render_view_tile(
        geom, center, float(min_v.z), max_dim,
        np.array([0.0, -dist * 1.6, 0.0], dtype=np.float32),
        is_ortho=True, tile_size=tile_size, wireframe=wireframe
    )
    t_side = _render_view_tile(
        geom, center, float(min_v.z), max_dim,
        np.array([dist * 1.6, 0.0, 0.0], dtype=np.float32),
        is_ortho=True, tile_size=tile_size, wireframe=wireframe
    )
    t_top = _render_view_tile(
        geom, center, float(min_v.z), max_dim,
        np.array([0.0, -0.01, dist * 1.8], dtype=np.float32),
        is_ortho=True, tile_size=tile_size, wireframe=wireframe
    )

    # Flip each tile vertically so y=0 is top-left for standard PNG scanlines
    t_iso = t_iso[::-1]
    t_front = t_front[::-1]
    t_side = t_side[::-1]
    t_top = t_top[::-1]

    sheet = np.zeros((tile_size * 2, tile_size * 2, 3), dtype=np.float32)
    sheet[:tile_size, :tile_size] = t_iso
    sheet[:tile_size, tile_size:] = t_front
    sheet[tile_size:, :tile_size] = t_side
    sheet[tile_size:, tile_size:] = t_top

    # Crisp divider crosshairs
    div = np.array([0.38, 0.52, 0.70], dtype=np.float32)
    sheet[tile_size - 1 : tile_size + 1, :] = div
    sheet[:, tile_size - 1 : tile_size + 1] = div

    u8 = np.clip(sheet * 255.0 + 0.5, 0, 255).astype(np.uint8)
    abs_out = os.path.abspath(output_png)
    _write_png_rgb8(abs_out, u8)
    return abs_out


def main():
    argv = sys.argv
    if "--" not in argv:
        raise RuntimeError("Pass JSON config after '--'")
    cfg = json.loads(argv[argv.index("--") + 1])
    input_model = cfg["inputPath"]
    output_png = cfg["outputPng"]
    tile_size = int(cfg.get("tileSize", 512))
    wireframe = bool(cfg.get("wireframe", False))

    reset_scene()
    import_any_3d(input_model)
    stats = audit_scene_stats(check_intersections=bool(cfg.get("audit", True)))
    rendered = render_contact_sheet(output_png, tile_size=tile_size, wireframe=wireframe)
    print("__STUDIO3D_JSON_START__")
    print(json.dumps({"previewPng": rendered, "stats": stats}, ensure_ascii=False))
    print("__STUDIO3D_JSON_END__")


if __name__ == "__main__":
    main()
