#!/usr/bin/env node
/**
 * Direct CLI helper for the 3d-modeling skill.
 * Works completely offline inside the sandbox using headless Blender 5.x + glTF-Transform.
 */

import { execFile } from "node:child_process";
import fs from "node:fs/promises";
import { existsSync } from "node:fs";
import os from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { promisify } from "node:util";

const execFileAsync = promisify(execFile);
const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const PLUGIN_ROOT = path.resolve(__dirname, "../../..");
const BPY_LIB_DIR = path.join(PLUGIN_ROOT, "server", "bpy_lib");

function resolveBlender() {
  for (const bin of [
    process.env.BLENDER_BIN,
    "/opt/homebrew/bin/blender",
    "/Applications/Blender.app/Contents/MacOS/Blender",
  ]) {
    if (bin && existsSync(bin)) return bin;
  }
  throw new Error("Blender not found at /opt/homebrew/bin/blender");
}

function extractJson(stdout, stderr) {
  const s = stdout.indexOf("__STUDIO3D_JSON_START__");
  const e = stdout.indexOf("__STUDIO3D_JSON_END__");
  if (s !== -1 && e !== -1) {
    return JSON.parse(stdout.slice(s + "__STUDIO3D_JSON_START__".length, e).trim());
  }
  throw new Error(`Unexpected Blender output:\n${stdout}\n${stderr}`);
}

function defaultPreview(glbPath) {
  const p = path.parse(path.resolve(glbPath));
  return path.join(p.dir, "_previews", `${p.name}.preview.png`);
}

async function runBlender(scriptName, payload, asFile = true) {
  const blender = resolveBlender();
  const pyScript = path.join(BPY_LIB_DIR, scriptName);
  const tmpFile = path.join(os.tmpdir(), `studio3d_cli_${Date.now()}.json`);
  try {
    let arg;
    if (asFile) {
      await fs.writeFile(tmpFile, JSON.stringify(payload, null, 2), "utf8");
      arg = tmpFile;
    } else {
      arg = JSON.stringify(payload);
    }
    const { stdout, stderr } = await execFileAsync(
      blender,
      ["--background", "--factory-startup", "--python", pyScript, "--", arg],
      { timeout: 120000, maxBuffer: 16 * 1024 * 1024 }
    );
    return extractJson(stdout, stderr);
  } finally {
    await fs.unlink(tmpFile).catch(() => {});
  }
}

async function main() {
  const [cmd, arg1, arg2, arg3] = process.argv.slice(2);
  if (!cmd) {
    console.error(
      "Usage:\n" +
        "  build_glb.mjs preset <presetName> <output.glb> [paramsJson]\n" +
        "  build_glb.mjs script <script.py> <output.glb> [preview.png]\n" +
        "  build_glb.mjs preview <input.glb> [output.png]\n" +
        "  build_glb.mjs optimize <input.glb> [simplifyRatio]"
    );
    process.exit(1);
  }

  if (cmd === "preset") {
    const outGlb = path.resolve(arg2);
    const params = arg3 ? JSON.parse(arg3) : {};
    const res = await runBlender("run_build.py", {
      mode: "preset",
      preset: arg1,
      params,
      outputGlb: outGlb,
      previewPng: defaultPreview(outGlb),
      autoCenter: true,
      autoGround: true,
      checkIntersections: true,
    });
    console.log(JSON.stringify(res, null, 2));
    return;
  }

  if (cmd === "script") {
    const code = await fs.readFile(path.resolve(arg1), "utf8");
    const outGlb = path.resolve(arg2);
    const previewPng = arg3 ? path.resolve(arg3) : defaultPreview(outGlb);
    const res = await runBlender("run_build.py", {
      mode: "script",
      pythonCode: code,
      outputGlb: outGlb,
      previewPng,
      autoCenter: process.env.STUDIO_NO_CENTER !== "1",
      autoGround: process.env.STUDIO_NO_CENTER !== "1",
      checkIntersections: true,
    });
    console.log(JSON.stringify(res, null, 2));
    return;
  }

  if (cmd === "preview") {
    const inPath = path.resolve(arg1);
    const outPng = arg2 ? path.resolve(arg2) : defaultPreview(inPath);
    const res = await runBlender(
      "preview_render.py",
      { inputPath: inPath, outputPng: outPng, tileSize: 512, audit: true },
      false
    );
    console.log(JSON.stringify(res, null, 2));
    return;
  }

  if (cmd === "optimize") {
    const { createRequire } = await import("node:module");
    const req = createRequire(path.join(PLUGIN_ROOT, "server", "index.mjs"));
    const { NodeIO } = await import(req.resolve("@gltf-transform/core"));
    const { ALL_EXTENSIONS } = await import(req.resolve("@gltf-transform/extensions"));
    const { dedup, prune, weld, simplify } = await import(req.resolve("@gltf-transform/functions"));
    const { MeshoptSimplifier } = await import(req.resolve("meshoptimizer"));

    const absIn = path.resolve(arg1);
    const before = (await fs.stat(absIn)).size;
    const io = new NodeIO().registerExtensions(ALL_EXTENSIONS);
    const doc = await io.read(absIn);
    const transforms = [dedup(), prune(), weld()];
    if (arg2) {
      await MeshoptSimplifier.ready;
      transforms.push(simplify({ simplifier: MeshoptSimplifier, ratio: parseFloat(arg2), error: 0.002 }));
    }
    await doc.transform(...transforms);
    await io.write(absIn, doc);
    const after = (await fs.stat(absIn)).size;
    console.log(JSON.stringify({ ok: true, file: absIn, beforeBytes: before, afterBytes: after }, null, 2));
    return;
  }

  throw new Error(`Unknown command: ${cmd}`);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
