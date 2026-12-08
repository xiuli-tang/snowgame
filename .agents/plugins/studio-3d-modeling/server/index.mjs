#!/usr/bin/env node
/**
 * 3D Asset Studio MCP Server (Stdio)
 * Powered by Headless Blender 5.x (bpy) + glTF-Transform + Meshoptimizer.
 * Enables on-demand 3D modeling, parametric rigged assets, 4-view studio previews,
 * BVH mesh-clipping audits, and Three.js WebGL .glb optimization.
 */

import { execFile } from "node:child_process";
import fs from "node:fs/promises";
import { existsSync } from "node:fs";
import os from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { promisify } from "node:util";

import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { StdioServerTransport } from "@modelcontextprotocol/sdk/server/stdio.js";
import { NodeIO } from "@gltf-transform/core";
import { ALL_EXTENSIONS } from "@gltf-transform/extensions";
import { dedup, prune, weld, simplify, getBounds } from "@gltf-transform/functions";
import { MeshoptSimplifier } from "meshoptimizer";
import { z } from "zod";

const execFileAsync = promisify(execFile);
const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const BPY_LIB_DIR = path.join(__dirname, "bpy_lib");

function resolveBlenderBinary() {
  const candidates = [
    process.env.BLENDER_BIN,
    "/opt/homebrew/bin/blender",
    "/Applications/Blender.app/Contents/MacOS/Blender",
    "/usr/local/bin/blender",
  ].filter(Boolean);

  for (const bin of candidates) {
    if (existsSync(bin)) return bin;
  }
  throw new Error(
    "Blender executable not found. Checked /opt/homebrew/bin/blender and /Applications/Blender.app/Contents/MacOS/Blender."
  );
}

function extractStudioJson(stdout, stderr) {
  const startTag = "__STUDIO3D_JSON_START__";
  const endTag = "__STUDIO3D_JSON_END__";
  const sIdx = stdout.indexOf(startTag);
  const eIdx = stdout.indexOf(endTag);
  if (sIdx !== -1 && eIdx !== -1 && eIdx > sIdx) {
    const raw = stdout.slice(sIdx + startTag.length, eIdx).trim();
    return JSON.parse(raw);
  }
  throw new Error(
    `Blender did not return structured JSON.\nSTDOUT:\n${stdout.slice(-1800)}\nSTDERR:\n${stderr.slice(-1800)}`
  );
}

async function runBlenderPython(scriptName, payloadObj, timeoutMs = 120000) {
  const blenderBin = resolveBlenderBinary();
  const scriptPath = path.join(BPY_LIB_DIR, scriptName);
  const tmpPayload = path.join(
    os.tmpdir(),
    `studio3d_payload_${Date.now()}_${Math.random().toString(36).slice(2)}.json`
  );

  await fs.writeFile(tmpPayload, JSON.stringify(payloadObj, null, 2), "utf8");
  try {
    const arg = scriptName === "preview_render.py" ? JSON.stringify(payloadObj) : tmpPayload;
    const { stdout, stderr } = await execFileAsync(
      blenderBin,
      ["--background", "--factory-startup", "--python", scriptPath, "--", arg],
      { timeout: timeoutMs, maxBuffer: 16 * 1024 * 1024 }
    );
    return extractStudioJson(stdout, stderr);
  } catch (err) {
    if (err.stdout) {
      try {
        const parsed = extractStudioJson(err.stdout, err.stderr || "");
        if (!parsed.ok) {
          throw new Error(`Blender modeling error: ${parsed.error}\n${parsed.traceback || ""}`);
        }
      } catch (inner) {
        if (inner.message.startsWith("Blender modeling error:")) throw inner;
      }
    }
    throw new Error(
      `Blender execution failed: ${err.message}\nSTDOUT:\n${(err.stdout || "").slice(-1500)}\nSTDERR:\n${(err.stderr || "").slice(-1500)}`
    );
  } finally {
    await fs.unlink(tmpPayload).catch(() => {});
  }
}

function defaultPreviewPath(glbPath) {
  const parsed = path.parse(path.resolve(glbPath));
  return path.join(parsed.dir, "_previews", `${parsed.name}.preview.png`);
}

const server = new McpServer({
  name: "studio-3d-modeling-mcp",
  version: "1.0.0",
});

// 1. Custom on-demand Blender bpy -> GLB + 4-view studio preview
server.tool(
  "blender_build_glb",
  "Build any custom 3D model on demand with headless Blender (bpy) and export a Three.js-ready .glb file plus a 4-view 1024x1024 preview PNG. Pre-imports studio_helpers (make_pbr_material, add_beveled_box, add_cylinder, add_uv_sphere, add_curved_tube, add_lathe_profile, add_extruded_polygon, apply_boolean, apply_bevel, apply_subsurf, stash_action, ground_and_center).",
  {
    pythonCode: z
      .string()
      .describe("Blender Python modeling code. All studio_helpers functions, bpy, bmesh, math, Vector, Euler are preloaded in global scope."),
    outputGlb: z.string().describe("Absolute output .glb file path (e.g. /path/to/public/models/asset.glb)."),
    renderPreview: z.boolean().default(true).describe("Whether to render a 4-view 1024x1024 studio contact sheet PNG."),
    previewPng: z.string().optional().describe("Optional absolute output path for the 4-view preview PNG."),
    autoCenter: z.boolean().default(true).describe("Center model horizontally on X/Z = 0."),
    autoGround: z.boolean().default(true).describe("Place lowest vertex at Y = 0 in Three.js so it rests flush on the ground."),
    draco: z.boolean().default(false).describe("Enable Draco mesh compression."),
  },
  async ({ pythonCode, outputGlb, renderPreview, previewPng, autoCenter, autoGround, draco }) => {
    const absGlb = path.resolve(outputGlb);
    const absPreview = renderPreview ? path.resolve(previewPng || defaultPreviewPath(absGlb)) : null;

    const result = await runBlenderPython("run_build.py", {
      mode: "script",
      pythonCode,
      outputGlb: absGlb,
      previewPng: absPreview,
      autoCenter,
      autoGround,
      draco,
      checkIntersections: true,
    });

    return {
      content: [
        {
          type: "text",
          text: JSON.stringify(result, null, 2),
        },
      ],
    };
  }
);

// 2. Parametric high-detail preset asset builder
server.tool(
  "generate_parametric_asset",
  "Generate a high-detail parametric 3D .glb asset in one call using built-in studio presets: 'campus_cat' (winter cat with scarf), 'rigged_student' (15-part character with Armature skeleton and Idle/Walk/Wave/Sit animations), 'dorm_loft_desk' (6-person dorm bunk+desk), or 'snow_pine_tree'.",
  {
    preset: z.enum(["campus_cat", "rigged_student", "dorm_loft_desk", "snow_pine_tree"]),
    outputGlb: z.string().describe("Absolute output .glb path."),
    params: z.record(z.any()).optional().describe("Optional preset parameters (e.g. jacketColor, scarfColor, coatColor, hasBackpack, height, tiers)."),
    renderPreview: z.boolean().default(true),
    previewPng: z.string().optional(),
  },
  async ({ preset, outputGlb, params, renderPreview, previewPng }) => {
    const absGlb = path.resolve(outputGlb);
    const absPreview = renderPreview ? path.resolve(previewPng || defaultPreviewPath(absGlb)) : null;

    const result = await runBlenderPython("run_build.py", {
      mode: "preset",
      preset,
      params: params || {},
      outputGlb: absGlb,
      previewPng: absPreview,
      autoCenter: true,
      autoGround: true,
      checkIntersections: true,
    });

    return {
      content: [
        {
          type: "text",
          text: JSON.stringify(result, null, 2),
        },
      ],
    };
  }
);

// 3. Render 4-view preview PNG of any existing 3D model
server.tool(
  "render_glb_preview",
  "Render a 1024x1024 4-view studio contact sheet PNG (3/4 Isometric, Front, Right Side, Top) and run a BVH mesh-clipping audit for any .glb, .gltf, .obj, .fbx, or .stl file. Inspect the returned previewPng with read_file.",
  {
    inputPath: z.string().describe("Absolute path to the .glb/.gltf/.obj/.fbx/.stl file."),
    outputPng: z.string().optional().describe("Optional absolute path for the rendered PNG."),
    wireframe: z.boolean().default(false).describe("Overlay wireframe edges to inspect topology."),
  },
  async ({ inputPath, outputPng, wireframe }) => {
    const absIn = path.resolve(inputPath);
    const absOut = path.resolve(outputPng || defaultPreviewPath(absIn));
    const result = await runBlenderPython("preview_render.py", {
      inputPath: absIn,
      outputPng: absOut,
      tileSize: 512,
      wireframe,
      audit: true,
    });
    return {
      content: [
        {
          type: "text",
          text: JSON.stringify(result, null, 2),
        },
      ],
    };
  }
);

// 4. Fast glTF-Transform structural inspector
server.tool(
  "inspect_glb",
  "Fast (<50ms) glTF-Transform structural inspection of a .glb/.gltf file: returns exact Three.js bounding box in meters, vertex/triangle counts, mesh & node hierarchy, PBR materials, textures, skins, and animation clip names.",
  {
    inputGlb: z.string().describe("Absolute path to .glb or .gltf file."),
  },
  async ({ inputGlb }) => {
    const absIn = path.resolve(inputGlb);
    const io = new NodeIO().registerExtensions(ALL_EXTENSIONS);
    const doc = await io.read(absIn);
    const root = doc.getRoot();
    const stat = await fs.stat(absIn);

    let totalVerts = 0;
    let totalTris = 0;
    const meshes = root.listMeshes().map((m) => {
      let mVerts = 0;
      let mTris = 0;
      for (const prim of m.listPrimitives()) {
        const pos = prim.getAttribute("POSITION");
        if (pos) mVerts += pos.getCount();
        const idx = prim.getIndices();
        if (idx) mTris += Math.floor(idx.getCount() / 3);
        else if (pos) mTris += Math.floor(pos.getCount() / 3);
      }
      totalVerts += mVerts;
      totalTris += mTris;
      return { name: m.getName() || "(unnamed)", vertices: mVerts, triangles: mTris };
    });

    const scene = root.getDefaultScene() || root.listScenes()[0];
    const bounds = scene ? getBounds(scene) : { min: [0, 0, 0], max: [0, 0, 0] };
    const size = [
      +(bounds.max[0] - bounds.min[0]).toFixed(4),
      +(bounds.max[1] - bounds.min[1]).toFixed(4),
      +(bounds.max[2] - bounds.min[2]).toFixed(4),
    ];

    const summary = {
      file: absIn,
      fileSizeBytes: stat.size,
      totalVertices: totalVerts,
      totalTriangles: totalTris,
      boundsThreeJs: {
        min: bounds.min.map((v) => +v.toFixed(4)),
        max: bounds.max.map((v) => +v.toFixed(4)),
        sizeXYZ: { widthX: size[0], heightY: size[1], depthZ: size[2] },
      },
      meshCount: meshes.length,
      meshes: meshes.slice(0, 40),
      materials: root.listMaterials().map((m) => m.getName() || "(unnamed)"),
      animations: root.listAnimations().map((a) => ({
        name: a.getName() || "(unnamed)",
        channels: a.listChannels().length,
      })),
      skins: root.listSkins().map((s) => ({
        name: s.getName() || "(unnamed)",
        joints: s.listJoints().length,
      })),
    };

    return {
      content: [{ type: "text", text: JSON.stringify(summary, null, 2) }],
    };
  }
);

// 5. WebGL / Three.js GLB Optimizer
server.tool(
  "optimize_glb",
  "Optimize a .glb file for Three.js WebGL runtime using glTF-Transform and Meshoptimizer: deduplicate accessors/materials, prune unused nodes, weld vertices, and optionally simplify triangle count by ratio.",
  {
    inputGlb: z.string().describe("Absolute path to input .glb."),
    outputGlb: z.string().optional().describe("Optional output .glb path (overwrites inputGlb if omitted)."),
    simplifyRatio: z
      .number()
      .min(0.05)
      .max(1.0)
      .optional()
      .describe("Optional target triangle ratio (e.g. 0.5 reduces triangles by ~50%)."),
    weldVertices: z.boolean().default(true),
  },
  async ({ inputGlb, outputGlb, simplifyRatio, weldVertices }) => {
    const absIn = path.resolve(inputGlb);
    const absOut = path.resolve(outputGlb || inputGlb);
    const beforeStat = await fs.stat(absIn);

    const io = new NodeIO().registerExtensions(ALL_EXTENSIONS);
    const doc = await io.read(absIn);

    const transforms = [dedup(), prune()];
    if (weldVertices) {
      transforms.push(weld());
    }
    if (simplifyRatio && simplifyRatio < 0.999) {
      await MeshoptSimplifier.ready;
      transforms.push(
        simplify({
          simplifier: MeshoptSimplifier,
          ratio: simplifyRatio,
          error: 0.002,
        })
      );
    }

    await doc.transform(...transforms);
    await fs.mkdir(path.dirname(absOut), { recursive: true });
    await io.write(absOut, doc);
    const afterStat = await fs.stat(absOut);

    return {
      content: [
        {
          type: "text",
          text: JSON.stringify(
            {
              ok: true,
              outputGlb: absOut,
              beforeBytes: beforeStat.size,
              afterBytes: afterStat.size,
              savedPercent: +(((beforeStat.size - afterStat.size) / Math.max(1, beforeStat.size)) * 100).toFixed(1),
            },
            null,
            2
          ),
        },
      ],
    };
  }
);

// 6. Convert external .obj / .fbx / .stl into clean grounded .glb
server.tool(
  "convert_to_glb",
  "Convert an external .obj, .fbx, or .stl 3D model into an auto-centered, floor-grounded, Three.js-ready .glb file with a 4-view studio preview PNG.",
  {
    inputPath: z.string().describe("Absolute path to input .obj / .fbx / .stl / .gltf."),
    outputGlb: z.string().describe("Absolute path to output .glb."),
    renderPreview: z.boolean().default(true),
  },
  async ({ inputPath, outputGlb, renderPreview }) => {
    const absIn = path.resolve(inputPath);
    const absOut = path.resolve(outputGlb);
    const absPreview = renderPreview ? defaultPreviewPath(absOut) : null;
    const escapedIn = JSON.stringify(absIn);

    const code = `
from preview_render import import_any_3d
import_any_3d(${escapedIn})
`;
    const result = await runBlenderPython("run_build.py", {
      mode: "script",
      pythonCode: code,
      outputGlb: absOut,
      previewPng: absPreview,
      autoCenter: true,
      autoGround: true,
      checkIntersections: true,
    });

    return {
      content: [{ type: "text", text: JSON.stringify(result, null, 2) }],
    };
  }
);

async function main() {
  const transport = new StdioServerTransport();
  await server.connect(transport);
}

main().catch((err) => {
  console.error("[studio-3d-modeling-mcp] Fatal:", err);
  process.exit(1);
});
