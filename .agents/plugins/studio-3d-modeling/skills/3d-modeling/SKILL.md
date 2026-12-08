---
name: 3d-modeling
description: >-
  On-demand 3D asset modeling, skeletal rigging, 4-view studio preview rendering,
  BVH mesh-clipping auditing, and Three.js .glb optimization powered by headless
  Blender (bpy) and glTF-Transform. Activate this skill whenever the user asks to
  model, sculpt, rig, preview, convert, fix clipping, or optimize any 3D object,
  character, building, furniture, vehicle, or prop (.glb / .gltf).
---

# 3D Asset Studio Skill (`3d-modeling`)

Use this skill to model high-detail, game-ready `.glb` 3D assets on demand ("需要啥，建模啥") using headless **Blender 5.x (`bpy`)** and **glTF-Transform**, instead of assembling raw Three.js box/cylinder primitives in runtime code.

---

## Core Workflow (Closed-Loop Visual Modeling)

Follow this 4-step closed loop for every 3D asset you create:

1. **Plan Metric Dimensions & Hierarchy**
   - Use real-world meters (`1 unit = 1m`). Note coordinate conversion: **Blender is Z-up (`+Z` up, `-Y` forward)** and automatically exports to **Three.js glTF Y-up (`+Y` up, `+Z` forward)**.
   - Keep `autoCenter: true` and `autoGround: true` so the exported `.glb` rests flush at `y = 0` in Three.js with zero floor clipping or floating.

2. **Build `.glb` + 4-View Studio Preview**
   - **Preferred (MCP Tool)**:
     - Call `blender_build_glb` for custom 3D assets (buildings, vending machines, bridges, classroom props, vehicles, custom characters).
     - Or call `generate_parametric_asset` for built-in presets (`campus_cat`, `rigged_student`, `dorm_loft_desk`, `snow_pine_tree`).
   - **Direct CLI Fallback** (works anytime inside sandbox via `run_command` if MCP tools are not yet loaded in the current session):
     - Run [build_glb.mjs](./scripts/build_glb.mjs) directly with Node.js (see CLI commands below).

3. **Visually Inspect & Check BVH Clipping (`穿模` Audit)**
   - Read the returned JSON `stats`:
     - Verify `boundsThreeJsMeters` (`widthX`, `heightY`, `depthZ`, `minY: 0`).
     - Check `significantOverlaps`: if distinct parts report unintended high `overlapFacePairs`, adjust positions or carve recesses with `apply_boolean(..., operation="DIFFERENCE")`.
   - Call `read_file` on the generated `previewPng` (`1024×1024` 2×2 contact sheet showing **3/4 Isometric**, **Front**, **Right Side**, and **Top** views). Visually verify silhouette, proportions, bevels, and zero clipping before integrating into the game.

4. **Optimize & Load in Three.js**
   - Call `optimize_glb` (or `build_glb.mjs optimize`) to deduplicate materials, weld vertices, and optionally simplify triangle count for WebGL performance.
   - Save project assets under `public/models/<asset_name>.glb` and load them in Three.js via `src/modelLoader.js` (`loadGlbAsset` / `spawnRiggedCharacter`).

---

## Preloaded `studio_helpers` API (Available in `blender_build_glb`)

Every `pythonCode` passed to `blender_build_glb` automatically pre-imports `bpy`, `bmesh`, `math`, `Vector`, `Euler`, `Matrix`, and all functions from [bpy_cheatsheet.md](./references/bpy_cheatsheet.md):

- `make_pbr_material(name, base_color=(r,g,b,1), roughness=0.5, metallic=0.0, emission=None, emission_strength=1.0, alpha=1.0, coat=0.0)`
- `add_beveled_box(name, size=(x,y,z), location=(0,0,0), rotation=(0,0,0), bevel=0.025, segments=3, subsurf=0, material=mat, parent=root)`
- `add_cylinder(name, radius=0.5, cone_top_radius=None, depth=1.0, vertices=32, location=(0,0,0), rotation=(0,0,0), bevel=0.015, material=mat, parent=root)`
- `add_uv_sphere(name, radius=0.5, scale=(1,1,1), location=(0,0,0), subsurf=1, material=mat, parent=root)`
- `add_curved_tube(name, points=[(x,y,z), ...], radius=0.04, cyclic=False, material=mat, parent=root)`
- `add_lathe_profile(name, profile_rz=[(r,z), ...], steps=36, subsurf=0, material=mat, parent=root)`
- `add_extruded_polygon(name, points_xy=[(x,y), ...], height=0.2, bevel=0.012, material=mat, parent=root)`
- `apply_boolean(target_obj, cutter_obj, operation="DIFFERENCE", delete_cutter=True)`
- `apply_bevel(obj, width=0.02, segments=3)` / `apply_subsurf(obj, levels=2)`
- `stash_action(armature_obj, action_name, action)` (exports multiple NLA clips for `THREE.AnimationMixer`)

For full recipes (skeletal rigging, boolean architectural windows, PBR glass/emissive screens), read [bpy_cheatsheet.md](./references/bpy_cheatsheet.md).

---

## Direct Sandbox CLI Commands (`scripts/build_glb.mjs`)

When running in the first turn before MCP reload or from shell scripts, invoke [build_glb.mjs](./scripts/build_glb.mjs):

```bash
# 1. Build from a preset (campus_cat | rigged_student | dorm_loft_desk | snow_pine_tree)
node .agents/plugins/studio-3d-modeling/skills/3d-modeling/scripts/build_glb.mjs preset campus_cat public/models/campus_cat.glb '{"scarfColor":"#dc2626"}'

# 2. Build from a custom Blender Python script file (.py)
node .agents/plugins/studio-3d-modeling/skills/3d-modeling/scripts/build_glb.mjs script /tmp/model_vending.py public/models/vending_machine.glb

# 3. Render 4-view preview PNG + BVH audit of any existing .glb
node .agents/plugins/studio-3d-modeling/skills/3d-modeling/scripts/build_glb.mjs preview public/models/campus_cat.glb

# 4. Optimize .glb for Three.js WebGL
node .agents/plugins/studio-3d-modeling/skills/3d-modeling/scripts/build_glb.mjs optimize public/models/campus_cat.glb
```
