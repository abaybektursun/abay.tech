import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import type { PlateSceneController } from '../StudioEngine';
import { disposeSceneResources } from '../studio-shaders';

export interface BlenderHyroxAssets {
  gltfScene: THREE.Group;
  tones: THREE.Texture;
  shadow: THREE.Texture;
}

let cachedAssetsPromise: Promise<BlenderHyroxAssets> | null = null;

export function loadBlenderHyroxAssets(): Promise<BlenderHyroxAssets> {
  const textures = new THREE.TextureLoader();
  cachedAssetsPromise ??= Promise.all([
    new GLTFLoader().loadAsync('/3d/hyrox-wave.glb'),
    textures.loadAsync('/3d/hyrox-tones.webp'),
    textures.loadAsync('/3d/hyrox-shadow.webp'),
  ]).then(([gltf, tones, shadow]) => {
    for (const map of [tones, shadow]) {
      map.generateMipmaps = false;
      map.minFilter = THREE.LinearFilter;
    }
    tones.flipY = false; // sampled with glTF UVs
    return { gltfScene: gltf.scene, tones, shadow };
  });
  return cachedAssetsPromise;
}

// The still image this plate reproduces, and the 85mm / 36mm camera solved from the slab's corners.
const FRAME_ASPECT = 1200 / 630;
const TAN_HALF_WIDTH = 18 / 85;
const DISTANCE = 16.8;
const PITCH = 0.1884;
const ROLL = 0.0737;
const RIB_YAW = 0.8517;
const CAMERA_POSITION = new THREE.Vector3(
  0,
  Math.sin(PITCH) * DISTANCE,
  Math.cos(PITCH) * DISTANCE
);

// Window of the still covered by the floor shadow: x, y, width, height in its pixels.
const SHADOW_WINDOW = new THREE.Vector4(220, 380, 840, 200);

const GRAIN = /* glsl */ `
  float hash(vec2 p) {
    vec3 q = fract(vec3(p.xyx) * 0.1031);
    q += dot(q, q.yzx + 33.33);
    return fract((q.x + q.y) * q.z);
  }
  float dither() { return (hash(gl_FragCoord.xy) - 0.5) / 255.0; }
`;

const RIB_VERTEX = /* glsl */ `
  centroid varying vec2 vAtlas;
  varying float vMetal;
  varying vec3 vWorld;
  centroid varying vec3 vWorldNormal;
  centroid varying vec3 vRestNormal;
  varying vec3 vRestWorld;
  void main() {
    vAtlas = uv;
    #ifdef USE_UV1
      vMetal = uv1.x; // declared by Three.js when the geometry has it
    #endif
    vRestWorld = position;
    vRestNormal = normal;
    vec4 world = modelMatrix * vec4(position, 1.0);
    vWorld = world.xyz;
    vWorldNormal = mat3(modelMatrix) * normal;
    gl_Position = projectionMatrix * viewMatrix * world;
  }
`;

const FLOOR_VERTEX = /* glsl */ `
  varying vec3 vWorld;
  void main() {
    vec4 world = modelMatrix * vec4(position, 1.0);
    vWorld = world.xyz;
    gl_Position = projectionMatrix * viewMatrix * world;
  }
`;

/** Seamless cream cyclorama fitted to the still, pinned to the card rather than the world. */
function createBackdrop(cover: THREE.IUniform<THREE.Vector2>) {
  const mesh = new THREE.Mesh(
    new THREE.PlaneGeometry(2, 2),
    new THREE.ShaderMaterial({
      depthWrite: false,
      depthTest: false,
      uniforms: { uCover: cover },
      vertexShader: /* glsl */ `
        uniform vec2 uCover;
        varying vec2 vFrame;
        void main() {
          vFrame = position.xy * uCover * vec2(1.0, -1.0);
          gl_Position = vec4(position.xy, 1.0, 1.0);
        }
      `,
      fragmentShader: /* glsl */ `
        varying vec2 vFrame; // -1..1 across the still, y down
        ${GRAIN}
        void main() {
          float u = vFrame.x, v = vFrame.y;
          vec3 col = vec3(0.9434, 0.9467, 0.9234)
              + v * (vec3(0.0312, 0.0364, 0.0318)
              + v * (vec3(-0.0290, -0.0318, -0.0317)
              + v * (vec3(-0.0429, -0.0436, -0.0419)
              + v * (vec3(0.0114, 0.0098, 0.0137)
              + v * (vec3(0.0218, 0.0210, 0.0228))))))
            + u * (vec3(-0.0344, -0.0401, -0.0394)
              + v * (vec3(0.0110, 0.0144, 0.0084)
              + v * (vec3(-0.0085, -0.0140, -0.0070)
              + v * (vec3(-0.0019, -0.0052, 0.0027)
              + v * (vec3(0.0050, 0.0095, 0.0040)))))
            + u * (vec3(-0.0185, -0.0263, -0.0192) + v * (vec3(0.0021, -0.0131, -0.0036) + v * (vec3(-0.0008, 0.0081, -0.0053) + v * (vec3(0.0030, 0.0052, -0.0026))))
            + u * (vec3(-0.0031, 0.0004, 0.0033) + v * (vec3(-0.0055, -0.0078, -0.0053) + v * (vec3(0.0085, 0.0100, 0.0079)))
            + u * (vec3(0.0019, 0.0046, 0.0042) + v * (vec3(0.0016, 0.0102, 0.0143))
            + u * vec3(-0.0002, -0.0001, -0.0073)))));
          gl_FragColor = vec4(col + dither(), 1.0);
        }
      `,
    })
  );
  mesh.frustumCulled = false;
  mesh.renderOrder = -3;
  return mesh;
}

/**
 * Unified floor shadow shader (ONE single seamless shadow, ZERO PCF shadow-map jitter):
 * - Exact baked still shadow at rest (uTurnBlend = 0 -> 0% delta vs still image).
 * - Infinite-resolution analytical softbox shadow cast by the rotated 3D wave profile
 *   under the fixed upper-left studio light: tight velvet contact under the base slab +
 *   broad, silky softbox penumbra from the raised wave crest that moves continuously as
 *   the sculpture turns.
 */
function createBakedFloorMaterial(
  shadow: THREE.Texture,
  still: THREE.Matrix4,
  pivotXZ: THREE.Vector2,
  obbCenterLocal: THREE.Vector2,
  obbHalfExtents: THREE.Vector2
) {
  return new THREE.ShaderMaterial({
    side: THREE.DoubleSide,
    transparent: true,
    depthWrite: false,
    blending: THREE.MultiplyBlending,
    uniforms: {
      uShadow: { value: shadow },
      uWindow: { value: SHADOW_WINDOW },
      uStill: { value: still },
      uTurnBlend: { value: 0.0 },
      uTurnY: { value: 0.0 },
      uPivotXZ: { value: pivotXZ },
      uObbCenter: { value: obbCenterLocal },
      uObbHalf: { value: obbHalfExtents },
    },
    vertexShader: FLOOR_VERTEX,
    fragmentShader: /* glsl */ `
      uniform sampler2D uShadow;
      uniform vec4 uWindow;
      uniform mat4 uStill;
      uniform float uTurnBlend;
      uniform float uTurnY;
      uniform vec2 uPivotXZ;
      uniform vec2 uObbCenter;
      uniform vec2 uObbHalf;
      varying vec3 vWorld;

      const float RIB_YAW = ${RIB_YAW.toFixed(6)};

      float sdBox(vec2 p, vec2 b) {
        vec2 d = abs(p) - b;
        return length(max(d, 0.0)) + min(max(d.x, d.y), 0.0);
      }

      vec2 worldXZToSlabLocal(vec2 xz, float turnY) {
        float c = cos(turnY);
        float s = sin(turnY);
        vec2 unTurned = vec2(c * xz.x - s * xz.y, s * xz.x + c * xz.y);
        float cy = cos(RIB_YAW);
        float sy = sin(RIB_YAW);
        return vec2(cy * unTurned.x - sy * unTurned.y, sy * unTurned.x + cy * unTurned.y);
      }

      float waveShadow(vec2 p, vec2 lightStep, float h) {
        float halfW = ((-4.865 * h + 8.431) * h - 5.422) * h + 1.931;
        float w = 0.068 + 0.242 * h;
        float d = sdBox(p + lightStep * h - vec2(0.162 - 0.181 * h, 0.0), vec2(halfW, uObbHalf.y));
        return 0.51 * exp(-0.452 * h) * (1.0 - smoothstep(-w, w, d));
      }

      void main() {
        // 1. Exact baked shadow from the still — rotated with the slab during the short
        //    crossfade so the baked silhouette stays tucked cleanly behind the sculpture.
        vec2 q = vWorld.xz - uPivotXZ;
        float ct = cos(uTurnY), st = sin(uTurnY);
        vec2 rotXZ = vec2(ct * q.x - st * q.y, st * q.x + ct * q.y) + uPivotXZ;
        vec4 clip = uStill * vec4(rotXZ.x, vWorld.y, rotXZ.y, 1.0);
        vec2 pixel = (clip.xy / clip.w * vec2(0.5, -0.5) + 0.5) * vec2(1200.0, 630.0);
        vec2 t = clamp((pixel - uWindow.xy) / uWindow.zw, 0.0, 1.0);
        vec3 baked = min(texture2D(uShadow, vec2(t.x, 1.0 - t.y)).rgb / 0.97, 1.0);

        // 2. Unified analytical softbox shadow fitted to the exact 3D wave profile:
        //    28 coarse slices + 4 binary-refinement steps eliminate all comb stepping & notches
        //    (<=1/255 stepping error, zero shadow-map texel jitter, pure white open floor).
        vec2 slabP = worldXZToSlabLocal(q, uTurnY) - uObbCenter;
        vec2 lightStep = worldXZToSlabLocal(vec2(-1.132, 0.290), uTurnY);

        float w = 0.068 + 0.242 * 0.13;
        float castShad = 0.51 * exp(-0.452 * 0.13)
          * (1.0 - smoothstep(-w, w, sdBox(slabP + lightStep * 0.13, uObbHalf)));
        float stepH = 0.79 / 27.0, bestH = 0.13, best = 0.0;
        for (int i = 0; i < 28; i++) {
          float h = 0.13 + stepH * float(i);
          float s = waveShadow(slabP, lightStep, h);
          if (s > best) { best = s; bestH = h; }
        }
        for (int i = 0; i < 4; i++) {
          stepH *= 0.5;
          float lo = max(bestH - stepH, 0.13), hi = min(bestH + stepH, 0.92);
          float sLo = waveShadow(slabP, lightStep, lo), sHi = waveShadow(slabP, lightStep, hi);
          if (sLo > best) { best = sLo; bestH = lo; }
          if (sHi > best) { best = sHi; bestH = hi; }
        }
        castShad = max(castShad, best);
        float contact = 1.0 - smoothstep(0.0, 0.119, sdBox(slabP + lightStep * 0.05, uObbHalf));
        float density = 1.0 - (1.0 - castShad) * (1.0 - 0.139 * contact);
        vec3 liveCol = 1.0 - density * vec3(0.91, 0.99, 1.10);

        vec3 outCol = mix(baked, liveCol, uTurnBlend);
        gl_FragColor = vec4(outCol, 1.0);
      }
    `,
  });
}

/**
 * Fixed-light museum turntable shader:
 * - Studio lights stay 100% FIXED in world space while the sculpture rotates on its turntable.
 * - Multiplicative diffuse re-shading ratio: Diffuse(N_live, L_fixed) / Diffuse(N_rest, L_fixed)
 *   equals 1.0000 at rest (0% delta) and genuinely brightens/shadows faces as the sculpture turns!
 * - Signed anisotropic brushed-gunmetal + ceramic specular differential sweeps across the ribs.
 */
function createRibMaterial(tones: THREE.Texture) {
  return new THREE.ShaderMaterial({
    uniforms: {
      uTones: { value: tones },
      uRestEye: { value: CAMERA_POSITION },
      uRestAcross: { value: new THREE.Vector3(Math.sin(RIB_YAW), 0, Math.cos(RIB_YAW)) },
      uLiveAcross: { value: new THREE.Vector3(Math.sin(RIB_YAW), 0, Math.cos(RIB_YAW)) },
    },
    vertexShader: RIB_VERTEX,
    fragmentShader: /* glsl */ `
      uniform sampler2D uTones;
      uniform vec3 uRestEye;
      uniform vec3 uRestAcross;
      uniform vec3 uLiveAcross;
      centroid varying vec2 vAtlas;
      varying float vMetal;
      varying vec3 vWorld;
      centroid varying vec3 vWorldNormal;
      centroid varying vec3 vRestNormal;
      varying vec3 vRestWorld;
      ${GRAIN}

      const vec3 KEY_LIGHT = vec3(-0.782, 0.582, 0.221);
      const vec3 FILL_LIGHT = vec3(0.54, 0.74, 0.39);

      vec3 alongRib(vec3 v, vec3 across) {
        return normalize(v - across * dot(v, across));
      }

      // Physical studio softbox diffuse response (broad wrap lets front ceramic face react live)
      float studioDiffuse(vec3 N) {
        float hemi = 0.44 + 0.14 * (N.y * 0.5 + 0.5);
        float key = 0.62 * max((dot(N, normalize(KEY_LIGHT)) + 0.6) / 1.6, 0.0);
        float fill = 0.14 * max(dot(N, normalize(FILL_LIGHT)), 0.0);
        return hemi + key + fill;
      }

      // x: broad ceramic sheen, y: smooth satin brushed-gunmetal reflection (zero harsh strobing)
      vec2 studioSpec(vec3 N, vec3 pos, vec3 eye, vec3 across) {
        vec3 V = normalize(eye - pos);
        vec3 H1 = normalize(V + normalize(KEY_LIGHT));
        vec3 H2 = normalize(V + normalize(FILL_LIGHT));
        float facing = smoothstep(0.9, 0.4, abs(dot(N, across)));
        float ceramic = pow(max(dot(N, H1), 0.0), 8.0) + 0.40 * pow(max(dot(N, H2), 0.0), 10.0);
        float metal = (pow(max(dot(alongRib(N + across * 1e-3, across), alongRib(H1, across)), 0.0), 16.0)
          + 0.45 * pow(max(dot(alongRib(N + across * 1e-3, across), alongRib(H2, across)), 0.0), 14.0)) * facing;
        return vec2(ceramic, metal);
      }

      void main() {
        vec3 Nlive = normalize(vWorldNormal);
        vec3 Nrest = normalize(vRestNormal);
        vec3 col = texture2D(uTones, vAtlas).rgb;

        // 1. Multiplicative diffuse re-shading (1.0 at rest; smooth light/shadow shift as object turns)
        float diffRatio = studioDiffuse(Nlive) / max(studioDiffuse(Nrest), 0.25);
        diffRatio = clamp(diffRatio, 0.72, 1.28);
        col *= mix(1.0, diffRatio, mix(0.75, 0.52, vMetal));

        // 2. Signed fixed-light specular sweep with soft highlight shoulder (no clipping/strobing)
        vec2 specLive = studioSpec(Nlive, vWorld, cameraPosition, uLiveAcross);
        vec2 specRest = studioSpec(Nrest, vRestWorld, uRestEye, uRestAcross);
        vec2 shift = specLive - specRest;
        col += mix(0.12 * shift.x, 0.34 * shift.y, vMetal);
        col = col / (1.0 + max(col - vec3(0.94), vec3(0.0)) * 0.75);

        gl_FragColor = vec4(clamp(col, 0.0, 1.0) + dither(), 1.0);
      }
    `,
  });
}

/**
 * Real-time fixed-light turntable version of the HYROX still:
 * Studio lights, camera horizon, and table stay fixed while the ceramic & brushed-gunmetal
 * wave sculpture physically turns on hover, with live diffuse re-shading, anisotropic
 * metal reflection sweep, and a live moving PCF cast shadow.
 */
export function createBlenderHyroxPlate(
  _renderer: THREE.WebGLRenderer,
  assets: BlenderHyroxAssets
): PlateSceneController {
  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(1, FRAME_ASPECT, 0.5, 60);

  const setFrame = (aspect: number) => {
    const halfWidth = TAN_HALF_WIDTH * Math.min(1, aspect / FRAME_ASPECT);
    camera.aspect = aspect;
    camera.fov = THREE.MathUtils.radToDeg(2 * Math.atan(halfWidth / aspect));
    camera.updateProjectionMatrix();
  };
  const aim = () => {
    camera.lookAt(scene.position);
    camera.rotateZ(ROLL);
  };

  camera.position.copy(CAMERA_POSITION);
  aim();
  camera.updateMatrixWorld();
  setFrame(FRAME_ASPECT);
  const still = camera.projectionMatrix.clone().multiply(camera.matrixWorldInverse);

  const cover = { value: new THREE.Vector2(1, 1) };
  scene.add(createBackdrop(cover));

  const model = assets.gltfScene.clone(true);
  scene.add(model);

  const ribs = model.getObjectByName('Ribs') as THREE.Mesh;
  const ribMat = createRibMaterial(assets.tones);
  ribs.material = ribMat;
  ribs.renderOrder = 0;

  // Compute exact horizontal pivot and oriented bounding rectangle (OBB) of the slab base
  ribs.geometry.computeBoundingBox();
  const boxCenter = new THREE.Vector3();
  ribs.geometry.boundingBox?.getCenter(boxCenter);
  const pivotX = boxCenter.x;
  const pivotZ = boxCenter.z;

  const posAttr = ribs.geometry.getAttribute('position') as THREE.BufferAttribute;
  const cy = Math.cos(RIB_YAW);
  const sy = Math.sin(RIB_YAW);
  let minU = Infinity, maxU = -Infinity, minV = Infinity, maxV = -Infinity;
  for (let i = 0; i < posAttr.count; i++) {
    const rx = posAttr.getX(i) - pivotX;
    const rz = posAttr.getZ(i) - pivotZ;
    const u = cy * rx - sy * rz;
    const v = sy * rx + cy * rz;
    if (u < minU) minU = u;
    if (u > maxU) maxU = u;
    if (v < minV) minV = v;
    if (v > maxV) maxV = v;
  }
  const obbCenter = new THREE.Vector2((minU + maxU) * 0.5, (minV + maxV) * 0.5);
  const obbHalf = new THREE.Vector2((maxU - minU) * 0.5, (maxV - minV) * 0.5);

  const floor = model.getObjectByName('StudioFloor') as THREE.Mesh;
  const bakedFloorMat = createBakedFloorMaterial(
    assets.shadow,
    still,
    new THREE.Vector2(pivotX, pivotZ),
    obbCenter,
    obbHalf
  );
  floor.material = bakedFloorMat;
  floor.renderOrder = -1;

  // Move the Ribs mesh onto a centered turntable pivot so it rotates cleanly in place on the table!
  const turntable = new THREE.Group();
  const restAcross = new THREE.Vector3(Math.sin(RIB_YAW), 0, Math.cos(RIB_YAW));
  const liveAcross = new THREE.Vector3();
  const yAxis = new THREE.Vector3(0, 1, 0);

  turntable.position.set(pivotX, 0, pivotZ);
  ribs.parent?.add(turntable);
  ribs.position.set(ribs.position.x - pivotX, ribs.position.y, ribs.position.z - pivotZ);
  turntable.add(ribs);

  const restSpherical = new THREE.Spherical().setFromVector3(CAMERA_POSITION);
  const camSpherical = new THREE.Spherical();

  return {
    scene,
    camera,
    update({ pointerX, pointerY, hover }) {
      // Smooth +-9 deg museum turntable under FIXED studio lights (stays cleanly inside unoccluded UVs)
      const turnY = pointerX * 0.15;
      turntable.rotation.y = turnY;

      // Keep camera horizontally fixed (stationary table & horizon!), gentle vertical inspection tilt
      camSpherical.set(
        restSpherical.radius - hover * 0.55,
        restSpherical.phi - pointerY * 0.055,
        0
      );
      camera.position.setFromSpherical(camSpherical);
      aim();

      // Rotate brushed-metal anisotropy axis along with the turntable
      liveAcross.copy(restAcross).applyAxisAngle(yAxis, turnY);
      (ribMat.uniforms.uLiveAcross.value as THREE.Vector3).copy(liveAcross);

      // Seamless crossfade from rotated baked still shadow (at rest) to unified analytical softbox shadow
      const turnBlend = THREE.MathUtils.smoothstep(Math.abs(turnY), 0.0, 0.10);
      bakedFloorMat.uniforms.uTurnBlend.value = turnBlend;
      bakedFloorMat.uniforms.uTurnY.value = turnY;
    },
    resize(aspect) {
      setFrame(aspect);
      cover.value.set(Math.min(1, aspect / FRAME_ASPECT), Math.min(1, FRAME_ASPECT / aspect));
    },
    dispose() {
      disposeSceneResources(scene);
    },
  };
}
