import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { DRACOLoader } from 'three/addons/loaders/DRACOLoader.js';
import * as SkeletonUtils from 'three/addons/utils/SkeletonUtils.js';

const gltfLoader = new GLTFLoader();
const dracoLoader = new DRACOLoader();
dracoLoader.setDecoderPath('https://www.gstatic.com/draco/versioned/decoders/1.5.7/');
gltfLoader.setDRACOLoader(dracoLoader);

const gltfCache = new Map();
const activeMixers = [];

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
              child.receiveShadow = true;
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
                  mat.envMapIntensity = 0.8;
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

      // Disable per-triangle raycasting on high-poly mesh children when a clean hitBox is attached
      if (options.hitBox) {
        root.traverse((c) => {
          if (c.isMesh) {
            c.raycast = noopRaycast;
            c.frustumCulled = !c.isSkinnedMesh;
          }
        });
      }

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
        }

        mixerRecord = { group, mixer, actions, playClip };
        activeMixers.push(mixerRecord);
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

/**
 * Advance all visible character & creature skeletal AnimationMixers each frame.
 */
export function updateAllGlbMixers(dt) {
  for (let i = 0; i < activeMixers.length; i++) {
    const rec = activeMixers[i];
    if (rec.group.visible) {
      rec.mixer.update(dt);
    }
  }
}
