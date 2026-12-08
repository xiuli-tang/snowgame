# 3D Asset Studio (`studio-3d-modeling`)

Local Antigravity plugin bundling the **`studio-3d-modeling-mcp`** MCP server and **`3d-modeling`** skill for on-demand 3D `.glb` asset generation, skeletal rigging, 4-view studio preview rendering, BVH clipping detection, and WebGL mesh optimization.

## Components
- **MCP Server (`studio-3d-modeling-mcp`)**:
  - `blender_build_glb`: Execute Blender `bpy` Python modeling code with `studio_helpers` preloaded and export `.glb` + 4-view contact sheet PNG.
  - `generate_parametric_asset`: Instant parametric rigged characters (`rigged_student`), winter campus cat (`campus_cat`), dorm loft desk (`dorm_loft_desk`), and winter foliage (`snow_pine_tree`).
  - `render_glb_preview`: Render a `1024×1024` 2×2 multi-angle preview (`ISO`, `Front`, `Side`, `Top`) + BVH overlap audit for any `.glb`/`.obj`/`.fbx`/`.stl`.
  - `inspect_glb`: Fast `<50ms` structural & bounding-box audit via `@gltf-transform/core`.
  - `optimize_glb`: Deduplicate, prune, weld, and Meshoptimizer-simplify `.glb` models for Three.js.
  - `convert_to_glb`: Convert external `.obj`/`.fbx`/`.stl` files into centered, floor-grounded `.glb` assets.
- **Skill (`3d-modeling`)**: Closed-loop visual 3D modeling workflow and CLI fallback (`scripts/build_glb.mjs`).
