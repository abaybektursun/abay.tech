import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import type { PlateSceneController } from '../StudioEngine';
import { disposeSceneResources } from '../studio-shaders';

export interface BlenderCardiovascularAssets {
  gltfScene: THREE.Group;
  tones: THREE.Texture;
  table: THREE.Texture;
}

let cachedAssetsPromise: Promise<BlenderCardiovascularAssets> | null = null;

export function loadBlenderCardiovascularAssets(): Promise<BlenderCardiovascularAssets> {
  const textures = new THREE.TextureLoader();
  cachedAssetsPromise ??= Promise.all([
    new GLTFLoader().loadAsync('/3d/cardiovascular-pulse.glb'),
    textures.loadAsync('/3d/cardiovascular-tones.webp'),
    textures.loadAsync('/3d/cardiovascular-table.webp'),
  ]).then(([gltf, tones, table]) => {
    for (const map of [tones, table]) {
      map.generateMipmaps = false;
      map.minFilter = THREE.LinearFilter;
    }
    return { gltfScene: gltf.scene, tones, table };
  });
  return cachedAssetsPromise;
}

const FRAME_ASPECT = 1200 / 630;
const TAN_HALF_WIDTH = 18 / 85;
const DISTANCE = 16.8;
const PITCH = 0.9;
const CAMERA_POSITION = new THREE.Vector3(
  0,
  Math.sin(PITCH) * DISTANCE,
  Math.cos(PITCH) * DISTANCE
);

const DITHER = /* glsl */ `
  float dither() {
    vec3 q = fract(vec3(gl_FragCoord.xyx) * 0.1031);
    q += dot(q, q.yzx + 33.33);
    return (fract((q.x + q.y) * q.z) - 0.5) / 255.0;
  }
`;

function createTable(table: THREE.Texture, still: THREE.Matrix4) {
  const mesh = new THREE.Mesh(
    new THREE.PlaneGeometry(2, 2),
    new THREE.ShaderMaterial({
      depthWrite: false,
      depthTest: false,
      uniforms: { uTable: { value: table }, uStill: { value: still } },
      vertexShader: /* glsl */ `
        varying vec3 vRay;
        void main() {
          vec3 view = vec3(position.x / projectionMatrix[0][0], position.y / projectionMatrix[1][1], -1.0);
          vRay = view * mat3(viewMatrix);
          gl_Position = vec4(position.xy, 1.0, 1.0);
        }
      `,
      fragmentShader: /* glsl */ `
        uniform sampler2D uTable;
        uniform mat4 uStill;
        varying vec3 vRay;
        ${DITHER}
        const vec2 STILL = vec2(1200.0, 630.0);
        const float PAD = 120.0;
        void main() {
          vec4 clip = uStill * vec4(cameraPosition - vRay * cameraPosition.y / vRay.y, 1.0);
          vec2 pixel = clip.xy / clip.w * 0.5 * STILL;
          gl_FragColor = vec4(texture2D(uTable, pixel / (STILL + 2.0 * PAD) + 0.5).rgb + dither(), 1.0);
        }
      `,
    })
  );
  mesh.frustumCulled = false;
  mesh.renderOrder = -1;
  return mesh;
}

function createGlassMaterial(tones: THREE.Texture) {
  return new THREE.ShaderMaterial({
    uniforms: { uTones: { value: tones }, uRestEye: { value: CAMERA_POSITION } },
    vertexShader: /* glsl */ `
      attribute vec3 _axis;
      centroid varying float vAlong;
      centroid varying vec3 vAxis;
      centroid varying vec3 vNormal;
      centroid varying vec3 vWorld;
      void main() {
        vAlong = uv.x;
        vAxis = _axis;
        vNormal = normal;
        vWorld = position;
        gl_Position = projectionMatrix * viewMatrix * vec4(position, 1.0);
      }
    `,
    fragmentShader: /* glsl */ `
      uniform sampler2D uTones;
      uniform vec3 uRestEye;
      centroid varying float vAlong;
      centroid varying vec3 vAxis;
      centroid varying vec3 vNormal;
      centroid varying vec3 vWorld;
      ${DITHER}

      const vec3 SOFTBOX = vec3(-0.58, 0.80, -0.16);
      const vec3 RIM_BOX = vec3(0.62, 0.72, 0.30);

      float glint(vec3 N, vec3 view) {
        return pow(max(dot(N, normalize(view + SOFTBOX)), 0.0), 72.0)
          + 0.45 * pow(max(dot(N, normalize(view + normalize(RIM_BOX))), 0.0), 48.0);
      }

      void main() {
        vec3 N = normalize(vNormal);
        vec3 axis = normalize(vAxis);
        vec3 view = normalize(cameraPosition - vWorld);
        vec3 restView = normalize(uRestEye - vWorld);
        vec3 side = normalize(cross(axis, view));
        vec3 front = cross(side, axis);

        float across = clamp(dot(N, side), -1.0, 1.0);
        float turned = atan(dot(restView, side), dot(restView, front));
        across = clamp(across + turned * (1.0 - across * across), -1.0, 1.0);

        vec3 col = texture2D(uTones, vec2(vAlong, across * 0.5 + 0.5)).rgb;
        float specShift = glint(N, view) - glint(N, restView);
        col += 0.78 * max(specShift, 0.0) + 0.32 * min(specShift, 0.0);
        gl_FragColor = vec4(clamp(col, 0.0, 1.0) + dither(), 1.0);
      }
    `,
  });
}

export function createBlenderCardiovascularPlate(
  _renderer: THREE.WebGLRenderer,
  assets: BlenderCardiovascularAssets
): PlateSceneController {
  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(1, FRAME_ASPECT, 0.5, 60);

  const setFrame = (aspect: number) => {
    const halfWidth = TAN_HALF_WIDTH * Math.min(1, aspect / FRAME_ASPECT);
    camera.aspect = aspect;
    camera.fov = THREE.MathUtils.radToDeg(2 * Math.atan(halfWidth / aspect));
    camera.updateProjectionMatrix();
  };

  camera.position.copy(CAMERA_POSITION);
  camera.lookAt(scene.position);
  camera.updateMatrixWorld();
  setFrame(FRAME_ASPECT);
  const still = camera.projectionMatrix.clone().multiply(camera.matrixWorldInverse);

  scene.add(createTable(assets.table, still));
  const model = assets.gltfScene.clone(true);
  (model.getObjectByName('PulseTube') as THREE.Mesh).material = createGlassMaterial(assets.tones);
  scene.add(model);

  const orbit = new THREE.Spherical();
  const rest = new THREE.Spherical().setFromVector3(CAMERA_POSITION);

  return {
    scene,
    camera,
    update({ pointerX, pointerY, hover }) {
      orbit.set(rest.radius - hover * 0.65, rest.phi - pointerY * 0.1, pointerX * 0.24);
      camera.position.setFromSpherical(orbit);
      camera.lookAt(scene.position);
    },
    resize: setFrame,
    dispose() {
      disposeSceneResources(scene);
    },
  };
}
