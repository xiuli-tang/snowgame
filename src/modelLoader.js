import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { DRACOLoader } from 'three/examples/jsm/loaders/DRACOLoader.js';
import * as SkeletonUtils from 'three/examples/jsm/utils/SkeletonUtils.js';

const gltfLoader = new GLTFLoader();
const dracoLoader = new DRACOLoader();
dracoLoader.setDecoderPath('https://www.gstatic.com/draco/versioned/decoders/1.5.7/');
gltfLoader.setDRACOLoader(dracoLoader);

const gltfCache = new Map();
const trackedGlbInstances = [];

const invisibleHitMaterial = new THREE.MeshBasicMaterial({ visible: false });
const noopRaycast = () => {};

/**
 * Load and cache a .glb template from ./models/<file> once, then share geometry/textures across clones.
 */
export function loadGlbTemplate(url) {
  if (!gltfCache.has(url)) {
    const promise = new Promise((resolve, reject) => {
      gltfLoader.load(
        url,
        (gltf) => {
          gltf.scene.traverse((child) => {
            if (child.isMesh) {
              child.castShadow = true;
              child.receiveShadow = !child.isSkinnedMesh;
              // Ensure generous bounding sphere on SkinnedMesh so hardware frustum culling never clips animated limbs
              if (child.geometry) {
                child.geometry.computeBoundingSphere();
                if (child.isSkinnedMesh && child.geometry.boundingSphere) {
                  child.geometry.boundingSphere.radius = Math.max(
                    child.geometry.boundingSphere.radius * 1.45,
                    1.35
                  );
                }
              }
              const mats = Array.isArray(child.material) ? child.material : [child.material];
              for (const mat of mats) {
                if (!mat) continue;
                if (typeof mat.roughness === 'number') {
                  mat.roughness = Math.max(mat.roughness, 0.58);
                }
                if (typeof mat.metalness === 'number') {
                  mat.metalness = Math.min(mat.metalness, 0.25);
                }
                if ('envMapIntensity' in mat) {
                  mat.envMapIntensity = 0.75;
                }
              }
            }
          });
          resolve(gltf);
        },
        undefined,
        (err) => {
          console.warn('[modelLoader] Failed to load GLB:', url, err);
          reject(err);
        }
      );
    });
    gltfCache.set(url, promise);
  }
  return gltfCache.get(url);
}

/**
 * Synchronously prepare a THREE.Group (with optional zero-draw-call raycast hitBox)
 * and asynchronously attach a static or rigged/animated .glb model into it.
 */
export function attachGlbToGroup(group, modelFile, options = {}) {
  const url = modelFile.startsWith('./') || modelFile.startsWith('/') ? modelFile : `./models/${modelFile}`;

  if (options.hitBox) {
    const [hx, hy, hz] = options.hitBox;
    const hitMesh = new THREE.Mesh(new THREE.BoxGeometry(hx, hy, hz), invisibleHitMaterial);
    hitMesh.position.set(0, hy * 0.5, 0);
    hitMesh.name = '__HitBox__';
    group.add(hitMesh);
  }

  let desiredClip = options.initialClip || 'Idle';
  let desiredSpeed = options.timeScale || 1.0;
  let mixerRecord = null;

  group.userData.playAnim = (clipName, fadeSeconds = 0.22, timeScale = 1.0) => {
    desiredClip = clipName;
    desiredSpeed = timeScale;
    if (mixerRecord) {
      mixerRecord.playClip(clipName, fadeSeconds, timeScale);
    }
  };

  loadGlbTemplate(url)
    .then((gltf) => {
      let hasSkinned = false;
      gltf.scene.traverse((c) => {
        if (c.isSkinnedMesh) hasSkinned = true;
      });

      const root = hasSkinned ? SkeletonUtils.clone(gltf.scene) : gltf.scene.clone(true);
      const meshChildren = [];

      root.traverse((c) => {
        if (c.isMesh) {
          c.frustumCulled = true;
          if (options.hitBox) {
            c.raycast = noopRaycast;
          }
          meshChildren.push(c);
        }
      });

      if (options.scale !== undefined) {
        if (Array.isArray(options.scale)) {
          root.scale.set(options.scale[0], options.scale[1], options.scale[2]);
        } else {
          root.scale.multiplyScalar(options.scale);
        }
      }
      if (options.rotationY) {
        root.rotation.y = options.rotationY;
      }
      if (options.offset) {
        root.position.set(options.offset[0], options.offset[1], options.offset[2]);
      }

      group.add(root);

      let maxDim = 2.0;
      if (options.hitBox) {
        maxDim = Math.max(options.hitBox[0], options.hitBox[1], options.hitBox[2]) * 0.75;
      } else if (modelFile.includes('library')) {
        maxDim = 18.0;
      } else if (modelFile.includes('kiosk')) {
        maxDim = 6.5;
      }

      if (gltf.animations && gltf.animations.length > 0) {
        const mixer = new THREE.AnimationMixer(root);
        const actions = {};
        for (const clip of gltf.animations) {
          actions[clip.name] = mixer.clipAction(clip);
        }

        let activeAction = null;
        let activeName = null;

        function playClip(name, fadeSeconds = 0.22, timeScale = 1.0) {
          const target = actions[name] || actions.Idle || Object.values(actions)[0];
          if (!target) return;
          target.timeScale = timeScale;
          const resolvedName = target.getClip().name;
          if (activeName === resolvedName && activeAction) {
            return;
          }
          target.reset().play();
          if (activeAction && fadeSeconds > 0) {
            activeAction.crossFadeTo(target, fadeSeconds, false);
          } else if (activeAction) {
            activeAction.stop();
          }
          activeAction = target;
          activeName = resolvedName;
        }

        playClip(desiredClip, 0, desiredSpeed);
        if (options.phaseOffset) {
          mixer.update(options.phaseOffset);
        } else {
          mixer.update(0.001);
        }

        mixerRecord = {
          group,
          root,
          meshChildren,
          isCharacter: true,
          radius: Math.max(1.35, maxDim),
          mixer,
          actions,
          playClip,
          accumDt: (trackedGlbInstances.length % 5) * 0.015,
          castShadowActive: true
        };
        trackedGlbInstances.push(mixerRecord);
      } else if (hasSkinned || maxDim <= 3.5) {
        // Track smaller static props for shadow distance LOD
        trackedGlbInstances.push({
          group,
          root,
          meshChildren,
          isCharacter: false,
          radius: Math.max(1.5, maxDim),
          mixer: null,
          accumDt: 0,
          castShadowActive: true
        });
      }

      group.userData.glbRoot = root;
      if (options.onReady) options.onReady(root, mixerRecord);
    })
    .catch(() => {});

  return group;
}

/**
 * Convenience factory creating a new THREE.Group backed by a .glb file.
 */
export function createGlbProp(modelFile, options = {}) {
  const group = new THREE.Group();
  return attachGlbToGroup(group, modelFile, options);
}

// Reusable math objects for zero-allocation per-frame Frustum, Zone Occlusion & Animation LOD culling
const _projScreenMatrix = new THREE.Matrix4();
const _frustum = new THREE.Frustum();
const _sphere = new THREE.Sphere();

function isZoneOccluded(gx, gy, gz, px, py, pz) {
  // 1. Canteen interior (solid walls x in [-34.2, -10.0], z in [-14.2, 8.2])
  const objInCanteen = gx >= -34.2 && gx <= -10.1 && gz >= -14.1 && gz <= 8.1;
  if (objInCanteen) {
    // Only visible if player is inside or right in front of East entrance (x <= -2, z in [-16, 12])
    if (px > -2.0 || pz < -16.5 || pz > 12.5) return true;
  }

  // 2. Science Building 1F-5F interior (x in [142.2, 170.0], z in [-82.8, -38.8])
  const objInScience = gx >= 142.3 && gx <= 170.0 && gz >= -82.8 && gz <= -38.8;
  const playerInScience = px >= 137.5 && px <= 171.0 && pz >= -84.0 && pz <= -36.5;
  if (objInScience) {
    if (!playerInScience) return true;
    // Multi-floor slab occlusion: cull floors more than 1 floor away from player!
    if (Math.abs(gy - py) > 4.6) return true;
  } else if (playerInScience && px >= 143.0) {
    // Player is deep inside Science Building: cull distant outdoor characters (> 38m)
    const d2 = (gx - px) * (gx - px) + (gz - pz) * (gz - pz);
    if (d2 > 38 * 38) return true;
  }

  // 3. Enlarged Dorm 1 inner corridor & Room 101 (x in [-39.2, -12.1], z in [93.1, 108.7])
  const objInDorm1Hall = gx >= -39.2 && gx <= -12.1 && gz >= 93.1 && gz <= 108.7;
  const playerInDorm1 = px >= -39.8 && px <= -3.5 && pz >= 92.2 && pz <= 112.5;
  if (objInDorm1Hall && !playerInDorm1) return true;
  if (!objInDorm1Hall && px < -26.0 && pz > 93.1 && pz < 103.5) {
    const d2 = (gx - px) * (gx - px) + (gz - pz) * (gz - pz);
    if (d2 > 28 * 28) return true;
  }

  // 4. 4-Story SDU Main Library interior (x in [144.3, 178.0], z in [-152.0, -100.0])
  const objInSduLib = gx >= 144.3 && gx <= 178.0 && gz >= -152.0 && gz <= -100.0;
  const playerInSduLib = px >= 138.0 && px <= 179.0 && pz >= -153.5 && pz <= -98.5;
  if (objInSduLib) {
    if (!playerInSduLib) return true;
    // Multi-floor slab occlusion (LIB_FLOOR_H = 4.2m)
    if (Math.abs(gy - py) > 4.7) return true;
  } else if (playerInSduLib && px >= 145.5) {
    const d2 = (gx - px) * (gx - px) + (gz - pz) * (gz - pz);
    if (d2 > 38 * 38) return true;
  }

  return false;
}

/**
 * Spatial Zone Occlusion + Bounding-Sphere Frustum Culling + Dynamic Shadow Distance + 3-Tier Animation LOD
 */
export function updateAllGlbMixers(dt, camera = null, playerPos = null) {
  const hasCam = Boolean(camera && playerPos);
  let px = 0;
  let py = 0;
  let pz = 0;

  if (hasCam) {
    camera.updateMatrixWorld();
    _projScreenMatrix.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse);
    _frustum.setFromProjectionMatrix(_projScreenMatrix);
    px = playerPos.x;
    py = playerPos.y;
    pz = playerPos.z;
  }

  for (let i = 0; i < trackedGlbInstances.length; i++) {
    const rec = trackedGlbInstances[i];
    if (!rec.group.visible) continue;

    if (!hasCam) {
      if (rec.mixer) rec.mixer.update(dt);
      continue;
    }

    const pos = rec.group.position;
    const gx = pos.x;
    const gy = pos.y;
    const gz = pos.z;

    const dx = gx - px;
    const dy = gy - py;
    const dz = gz - pz;
    const distSq = dx * dx + dy * dy + dz * dz;

    // 1) Hard distance cull (> 84m for characters/props) + Indoor/Outdoor Zone Occlusion
    const maxVisDistSq = rec.isCharacter ? 84 * 84 : 115 * 115;
    if (distSq > maxVisDistSq || (rec.isCharacter && isZoneOccluded(gx, gy, gz, px, py, pz))) {
      if (rec.root.visible) rec.root.visible = false;
      continue;
    }

    // 2) Bounding-Sphere Frustum Test (keep characters within 8m unculled so nearby shadows/turns are seamless)
    let inView = distSq <= 64;
    if (!inView) {
      _sphere.center.set(gx, gy + rec.radius * 0.65, gz);
      _sphere.radius = rec.radius;
      inView = _frustum.intersectsSphere(_sphere);
    }

    if (!inView) {
      if (rec.root.visible) rec.root.visible = false;
      continue;
    }

    if (!rec.root.visible) rec.root.visible = true;

    // 3) Dynamic Shadow-Caster Distance LOD (only cast crisp shadows within 24m of player!)
    const wantShadow = distSq <= 24 * 24;
    if (wantShadow !== rec.castShadowActive) {
      rec.castShadowActive = wantShadow;
      for (let m = 0; m < rec.meshChildren.length; m++) {
        rec.meshChildren[m].castShadow = wantShadow;
      }
    }

    // 4) 3-Tier Skeletal Animation Temporal Throttling (60Hz near -> 20Hz mid -> 10Hz far)
    if (rec.mixer) {
      if (distSq <= 22 * 22) {
        rec.mixer.update(dt + rec.accumDt);
        rec.accumDt = 0;
      } else {
        rec.accumDt += dt;
        const interval = distSq <= 48 * 48 ? 0.05 : 0.11;
        if (rec.accumDt >= interval) {
          rec.mixer.update(rec.accumDt);
          rec.accumDt = 0;
        }
      }
    }
  }
}
