# Blender `studio_helpers` Cheatsheet (`blender_build_glb`)

All functions below are pre-imported into `blender_build_glb` scripts alongside `bpy`, `bmesh`, `math`, `Vector`, `Euler`, and `Matrix`.

## Coordinate Convention
- **Blender Modeling Space**: `X` = Right, `-Y` = Front (character/facade facing `-Y`), `+Z` = Up.
- **glTF / Three.js Exported Space**: Automatically converted (`export_yup=True`) so `+Y` = Up and `+Z` = Front.
- Leaving `autoCenter=True` and `autoGround=True` places the model's horizontal center at `(0, 0)` and lowest point at `y = 0` in Three.js.

## 1. Architectural Boolean Recipe (Recessed Windows & Arches without Clipping)
```python
mat_brick = make_pbr_material("BrickWall", (0.58, 0.24, 0.19, 1), roughness=0.82)
mat_glass = make_pbr_material("WarmWindow", (0.95, 0.85, 0.62, 1), roughness=0.15, emission=(1.0, 0.86, 0.58), emission_strength=1.8)
mat_stone = make_pbr_material("StoneTrim", (0.82, 0.84, 0.86, 1), roughness=0.68)

wall = add_beveled_box("MainFacade", size=(6.0, 0.45, 3.8), location=(0, 0, 1.9), bevel=0.02, material=mat_brick)

# Carve 3 recessed window openings with CSG Boolean DIFFERENCE
for wx in (-1.8, 0.0, 1.8):
    cutter = add_beveled_box("WinCutter", size=(1.0, 0.6, 1.5), location=(wx, 0, 2.0), bevel=0.04)
    apply_boolean(wall, cutter, operation="DIFFERENCE", delete_cutter=True)
    # Inset flush glass pane inside carved opening (zero z-fighting!)
    add_beveled_box(f"Glass_{wx}", size=(0.96, 0.04, 1.46), location=(wx, 0, 2.0), bevel=0.005, material=mat_glass)
    add_beveled_box(f"Sill_{wx}", size=(1.12, 0.54, 0.08), location=(wx, 0, 1.24), bevel=0.015, material=mat_stone)
```

## 2. Organic Swept Curves & Revolved Lathe Shapes
```python
mat_brass = make_pbr_material("Brass", (0.85, 0.68, 0.28, 1), roughness=0.28, metallic=0.88)

# Revolved bell / lampshade / pillar
shade = add_lathe_profile(
    "LampShade",
    profile_rz=[(0.04, 0.35), (0.12, 0.32), (0.26, 0.12), (0.28, 0.0)],
    steps=36,
    subsurf=1,
    material=mat_brass,
)

# Swept 3D swan-neck tube
arm = add_curved_tube(
    "SwanNeck",
    points=[(0, 0, 0), (0, 0, 1.8), (0, -0.25, 2.35), (0, -0.65, 2.25)],
    radius=0.032,
    material=mat_brass,
)
```

## 3. Multi-Clip Skeletal Animation Recipe (`THREE.AnimationMixer`)
1. Create an `ARMATURE` object and edit bones in `EDIT` mode.
2. Parent mesh parts to the armature, create a matching `vertex_groups.new(name=bone_name)`, assign weights, and add an `ARMATURE` modifier pointing to the armature.
3. For each animation clip (`Idle`, `Walk`, `Wave`, `Sit`), create `act = bpy.data.actions.new(clip_name)`, insert pose bone keyframes (`pb[bone].keyframe_insert(...)`), and call `stash_action(arm_obj, clip_name, act)`.
4. `export_glb` automatically preserves `ARMATURE` modifiers and exports all NLA strips as named Three.js `gltf.animations` clips.
