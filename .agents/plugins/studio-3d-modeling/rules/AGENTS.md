When modeling or upgrading 3D assets in this project:
- Prefer building real `.glb` assets under `public/models/` using the `3d-modeling` skill and `studio-3d-modeling-mcp` tools (`blender_build_glb`, `generate_parametric_asset`, `render_glb_preview`, `optimize_glb`) instead of hand-coding large procedural `THREE.BoxGeometry` assemblies.
- Always render and visually inspect the 4-view preview PNG (`read_file`) and check `significantOverlaps` in the BVH audit output to guarantee clean proportions and zero mesh clipping (`穿模`) before wiring an asset into the Three.js scene.
