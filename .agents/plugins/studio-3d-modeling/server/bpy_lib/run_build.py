"""
Unified headless Blender build runner for custom bpy scripts and parametric presets.
Executes modeling code, auto-grounds & centers the mesh, runs BVH clipping audit,
exports Three.js-ready .glb, and optionally renders a 4-view 1024x1024 studio preview PNG.
"""

import json
import math
import os
import sys
import traceback
import bpy
import bmesh
from mathutils import Vector, Euler, Matrix

SCRIPT_DIR = os.path.dirname(os.path.abspath(__file__))
if SCRIPT_DIR not in sys.path:
    sys.path.insert(0, SCRIPT_DIR)

import studio_helpers
from studio_helpers import (
    reset_scene,
    ground_and_center,
    audit_scene_stats,
    export_glb,
)
from presets import PRESET_BUILDERS
from preview_render import render_contact_sheet


def main():
    argv = sys.argv
    if "--" not in argv:
        raise RuntimeError("Expected JSON payload path after '--'")

    payload_path = argv[argv.index("--") + 1]
    with open(payload_path, "r", encoding="utf-8") as f:
        cfg = json.load(f)

    reset_scene()

    mode = cfg.get("mode", "script")
    if mode == "preset":
        preset_name = cfg["preset"]
        if preset_name not in PRESET_BUILDERS:
            raise ValueError(f"Unknown preset '{preset_name}'. Available: {list(PRESET_BUILDERS.keys())}")
        PRESET_BUILDERS[preset_name](cfg.get("params") or {})
    elif mode == "script":
        code = cfg["pythonCode"]
        exec_globals = {
            "__name__": "__studio_script__",
            "bpy": bpy,
            "bmesh": bmesh,
            "math": math,
            "Vector": Vector,
            "Euler": Euler,
            "Matrix": Matrix,
            "studio": studio_helpers,
        }
        for fn_name in dir(studio_helpers):
            if not fn_name.startswith("_"):
                exec_globals[fn_name] = getattr(studio_helpers, fn_name)
        exec(compile(code, "<blender_build_script>", "exec"), exec_globals)
    else:
        raise ValueError(f"Unsupported build mode: {mode}")

    if cfg.get("autoGround", True) or cfg.get("autoCenter", True):
        ground_and_center(
            center_xy=bool(cfg.get("autoCenter", True)),
            ground_z=bool(cfg.get("autoGround", True)),
        )

    stats = audit_scene_stats(check_intersections=bool(cfg.get("checkIntersections", True)))
    output_glb = export_glb(
        cfg["outputGlb"],
        draco=bool(cfg.get("draco", False)),
        export_animations=bool(cfg.get("exportAnimations", True)),
    )

    preview_png = None
    if cfg.get("previewPng"):
        preview_png = render_contact_sheet(
            cfg["previewPng"],
            tile_size=int(cfg.get("tileSize", 512)),
            wireframe=bool(cfg.get("wireframe", False)),
        )

    result = {
        "ok": True,
        "outputGlb": output_glb,
        "fileSizeBytes": os.path.getsize(output_glb),
        "previewPng": preview_png,
        "stats": stats,
    }
    print("__STUDIO3D_JSON_START__")
    print(json.dumps(result, ensure_ascii=False))
    print("__STUDIO3D_JSON_END__")


if __name__ == "__main__":
    try:
        main()
    except Exception as exc:
        err = {
            "ok": False,
            "error": str(exc),
            "traceback": traceback.format_exc(),
        }
        print("__STUDIO3D_JSON_START__")
        print(json.dumps(err, ensure_ascii=False))
        print("__STUDIO3D_JSON_END__")
        sys.exit(1)
