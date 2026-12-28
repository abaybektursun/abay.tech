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

const VERTEX = /* glsl */ `
  centroid varying vec2 vAtlas;
  varying float vMetal;
  varying vec3 vWorld;
  centroid varying vec3 vNormal;
  void main() {
    vAtlas = uv;
    #ifdef USE_UV1
      vMetal = uv1.x; // declared by Three.js when the geometry has it
    #endif
    vec4 world = modelMatrix * vec4(position, 1.0);
    vWorld = world.xyz;
    vNormal = mat3(modelMatrix) * normal;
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
  mesh.renderOrder = -2;
  return mesh;
}

/** The floor only darkens the backdrop, by the slab's shadow. */
function createFloorMaterial(shadow: THREE.Texture, still: THREE.Matrix4) {
  return new THREE.ShaderMaterial({
    side: THREE.DoubleSide,
    transparent: true,
    depthWrite: false,
    blending: THREE.MultiplyBlending,
    uniforms: {
      uShadow: { value: shadow },
      uWindow: { value: SHADOW_WINDOW },
      uStill: { value: still },
    },
    vertexShader: VERTEX,
    fragmentShader: /* glsl */ `
      uniform sampler2D uShadow;
      uniform vec4 uWindow;
      uniform mat4 uStill;
      varying vec3 vWorld;
      void main() {
        vec4 clip = uStill * vec4(vWorld, 1.0);
        vec2 pixel = (clip.xy / clip.w * vec2(0.5, -0.5) + 0.5) * vec2(1200.0, 630.0);
        vec2 t = clamp((pixel - uWindow.xy) / uWindow.zw, 0.0, 1.0);
        vec3 light = min(texture2D(uShadow, vec2(t.x, 1.0 - t.y)).rgb / 0.97, 1.0);
        gl_FragColor = vec4(light, 1.0);
      }
    `,
  });
}

function createRibMaterial(tones: THREE.Texture) {
  return new THREE.ShaderMaterial({
    uniforms: {
      uTones: { value: tones },
      uRestEye: { value: CAMERA_POSITION },
      uAcross: { value: new THREE.Vector3(Math.sin(RIB_YAW), 0, Math.cos(RIB_YAW)) },
    },
    vertexShader: VERTEX,
    fragmentShader: /* glsl */ `
      uniform sampler2D uTones;
      uniform vec3 uRestEye;
      uniform vec3 uAcross;
      centroid varying vec2 vAtlas;
      varying float vMetal;
      varying vec3 vWorld;
      centroid varying vec3 vNormal;
      ${GRAIN}

      vec3 alongRib(vec3 v) { return normalize(v - uAcross * dot(v, uAcross)); }

      vec2 studioSpec(vec3 N, vec3 eye) {
        vec3 V = normalize(eye - vWorld);
        vec3 H = normalize(V + normalize(vec3(-0.78, 0.58, 0.22)));
        float facing = smoothstep(0.9, 0.4, abs(dot(N, uAcross)));
        float ceramic = pow(max(dot(N, H), 0.0), 10.0);
        float metal = pow(max(dot(alongRib(N + uAcross * 1e-3), alongRib(H)), 0.0), 22.0) * facing;
        return vec2(ceramic, metal);
      }

      void main() {
        vec3 N = normalize(vNormal);
        vec3 col = texture2D(uTones, vAtlas).rgb;
        vec2 shift = studioSpec(N, cameraPosition) - studioSpec(N, uRestEye);
        col += mix(0.08 * shift.x, 0.24 * shift.y, vMetal);
        gl_FragColor = vec4(clamp(col, 0.0, 1.0) + dither(), 1.0);
      }
    `,
  });
}

/**
 * Real-time 3D orbit version of the HYROX still: cream ceramic and brushed-gunmetal wave ribs
 * on a seamless studio cyclorama.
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

  const floor = model.getObjectByName('StudioFloor') as THREE.Mesh;
  floor.material = createFloorMaterial(assets.shadow, still);
  floor.renderOrder = -1;

  const ribs = model.getObjectByName('Ribs') as THREE.Mesh;
  ribs.material = createRibMaterial(assets.tones);

  const rest = new THREE.Spherical().setFromVector3(CAMERA_POSITION);
  const orbit = new THREE.Spherical();

  return {
    scene,
    camera,
    update({ pointerX, pointerY, hover }) {
      orbit.set(rest.radius - hover * 0.65, rest.phi - pointerY * 0.07, pointerX * 0.24);
      camera.position.setFromSpherical(orbit);
      aim();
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
