import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import type { PlateSceneController } from '../StudioEngine';
import { disposeSceneResources } from '../studio-shaders';

export interface BlenderCopyConsultingAssets {
  gltfScene: THREE.Group;
  tones: THREE.Texture;
  floor: THREE.Texture;
}

let cachedAssetsPromise: Promise<BlenderCopyConsultingAssets> | null = null;

export function loadBlenderCopyConsultingAssets(): Promise<BlenderCopyConsultingAssets> {
  const textures = new THREE.TextureLoader();
  cachedAssetsPromise ??= Promise.all([
    new GLTFLoader().loadAsync('/3d/copy-consulting.glb'),
    textures.loadAsync('/3d/copy-tones.webp'),
    textures.loadAsync('/3d/copy-floor.webp'),
  ]).then(([gltf, tones, floor]) => {
    for (const map of [tones, floor]) {
      map.generateMipmaps = false;
      map.minFilter = THREE.LinearFilter;
    }
    return { gltfScene: gltf.scene, tones, floor };
  });
  return cachedAssetsPromise;
}

const FRAME_ASPECT = 1200 / 630;
const TAN_HALF_WIDTH = 18 / 85;
const DISTANCE = 16.8;
const PITCH = 0.1;
const CAMERA_POSITION = new THREE.Vector3(0, 2.6, Math.cos(PITCH) * DISTANCE);
const TARGET = new THREE.Vector3(0, 2.6 - Math.sin(PITCH) * DISTANCE, 0);

const DITHER = /* glsl */ `
  float dither() {
    vec3 q = fract(vec3(gl_FragCoord.xyx) * 0.1031);
    q += dot(q, q.yzx + 33.33);
    return (fract((q.x + q.y) * q.z) - 0.5) / 255.0;
  }
`;

function createFloor(floor: THREE.Texture, still: THREE.Matrix4) {
  const mesh = new THREE.Mesh(
    new THREE.PlaneGeometry(2, 2),
    new THREE.ShaderMaterial({
      depthWrite: false,
      depthTest: false,
      uniforms: { uFloor: { value: floor }, uStill: { value: still } },
      vertexShader: /* glsl */ `
        varying vec3 vRay;
        void main() {
          vec3 view = vec3(position.x / projectionMatrix[0][0], position.y / projectionMatrix[1][1], -1.0);
          vRay = view * mat3(viewMatrix);
          gl_Position = vec4(position.xy, 1.0, 1.0);
        }
      `,
      fragmentShader: /* glsl */ `
        uniform sampler2D uFloor;
        uniform mat4 uStill;
        varying vec3 vRay;
        ${DITHER}
        const vec2 STILL = vec2(1200.0, 630.0);
        const float PAD = 120.0;
        const float WALL_Z = -3.0;
        void main() {
          float t = (WALL_Z - cameraPosition.z) / vRay.z;
          if (vRay.y < 0.0) t = min(t, -cameraPosition.y / vRay.y);
          vec4 clip = uStill * vec4(cameraPosition + vRay * t, 1.0);
          vec2 pixel = clip.xy / clip.w * 0.5 * STILL;
          gl_FragColor = vec4(texture2D(uFloor, pixel / (STILL + 2.0 * PAD) + 0.5).rgb + dither(), 1.0);
        }
      `,
    })
  );
  mesh.frustumCulled = false;
  mesh.renderOrder = -1;
  return mesh;
}

function createPaperMaterial(tones: THREE.Texture) {
  return new THREE.ShaderMaterial({
    side: THREE.DoubleSide,
    uniforms: { uTones: { value: tones } },
    vertexShader: /* glsl */ `
      centroid varying vec2 vUv;
      void main() {
        vUv = vec2(uv.x, 1.0 - uv.y);
        gl_Position = projectionMatrix * viewMatrix * vec4(position, 1.0);
      }
    `,
    fragmentShader: /* glsl */ `
      uniform sampler2D uTones;
      centroid varying vec2 vUv;
      ${DITHER}
      void main() {
        gl_FragColor = vec4(texture2D(uTones, vUv).rgb + dither(), 1.0);
      }
    `,
  });
}

function createGlassMaterial(tones: THREE.Texture) {
  return new THREE.ShaderMaterial({
    side: THREE.DoubleSide,
    uniforms: { uTones: { value: tones }, uRestEye: { value: CAMERA_POSITION } },
    vertexShader: /* glsl */ `
      attribute vec3 _normal;
      centroid varying vec2 vUv;
      centroid varying vec3 vNormal;
      centroid varying vec3 vWorld;
      void main() {
        vUv = vec2(uv.x, 1.0 - uv.y);
        vNormal = _normal;
        vWorld = position;
        gl_Position = projectionMatrix * viewMatrix * vec4(position, 1.0);
      }
    `,
    fragmentShader: /* glsl */ `
      uniform sampler2D uTones;
      uniform vec3 uRestEye;
      centroid varying vec2 vUv;
      centroid varying vec3 vNormal;
      centroid varying vec3 vWorld;
      ${DITHER}

      const vec3 SOFTBOX_LEFT = vec3(-0.62, 0.72, 0.31);
      const vec3 SOFTBOX_RIGHT = vec3(0.70, 0.64, 0.31);
      const float SLIDE = 2.5;

      float glint(vec3 N, vec3 view) {
        return pow(max(dot(N, normalize(view + SOFTBOX_LEFT)), 0.0), 120.0)
          + 0.7 * pow(max(dot(N, normalize(view + SOFTBOX_RIGHT)), 0.0), 120.0);
      }

      void main() {
        vec3 N = normalize(vNormal);
        vec3 restView = normalize(uRestEye - vWorld);
        vec3 view = normalize(cameraPosition - vWorld);
        vec3 turned = view - restView;
        float specShift = glint(N, normalize(restView + SLIDE * turned)) - glint(N, restView);
        vec3 col = texture2D(uTones, vUv).rgb;
        col += 0.92 * max(specShift, 0.0) * (1.0 - col) + 0.35 * min(specShift, 0.0) * col;
        gl_FragColor = vec4(clamp(col, 0.0, 1.0) + dither(), 1.0);
      }
    `,
  });
}

export function createBlenderCopyConsultingPlate(
  _renderer: THREE.WebGLRenderer,
  assets: BlenderCopyConsultingAssets
): PlateSceneController {
  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(1, FRAME_ASPECT, 1, 60);

  const setFrame = (aspect: number) => {
    const halfWidth = TAN_HALF_WIDTH * Math.min(1, aspect / FRAME_ASPECT);
    camera.aspect = aspect;
    camera.fov = THREE.MathUtils.radToDeg(2 * Math.atan(halfWidth / aspect));
    camera.updateProjectionMatrix();
  };

  camera.position.copy(CAMERA_POSITION);
  camera.lookAt(TARGET);
  camera.updateMatrixWorld();
  setFrame(FRAME_ASPECT);
  const still = camera.projectionMatrix.clone().multiply(camera.matrixWorldInverse);

  scene.add(createFloor(assets.floor, still));
  const model = assets.gltfScene.clone(true);
  (model.getObjectByName('Glass') as THREE.Mesh).material = createGlassMaterial(assets.tones);
  (model.getObjectByName('Paper') as THREE.Mesh).material = createPaperMaterial(assets.tones);
  scene.add(model);

  const rest = new THREE.Spherical().setFromVector3(CAMERA_POSITION.clone().sub(TARGET));
  const orbit = new THREE.Spherical();

  return {
    scene,
    camera,
    update({ pointerX, pointerY, hover }) {
      orbit.set(rest.radius - hover * 0.4, rest.phi - pointerY * 0.06, pointerX * 0.2);
      camera.position.setFromSpherical(orbit).add(TARGET);
      camera.lookAt(TARGET);
    },
    resize: setFrame,
    dispose() {
      disposeSceneResources(scene);
    },
  };
}
