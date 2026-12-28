import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import type { PlateSceneController } from '../StudioEngine';
import { disposeSceneResources } from '../studio-shaders';

export interface BlenderChartComprehensionAssets {
  gltfScene: THREE.Group;
  rods: THREE.Texture;
  edges: THREE.Texture;
  floor: THREE.Texture;
}

let cachedAssetsPromise: Promise<BlenderChartComprehensionAssets> | null = null;

export function loadBlenderChartComprehensionAssets(): Promise<BlenderChartComprehensionAssets> {
  const textures = new THREE.TextureLoader();
  cachedAssetsPromise ??= Promise.all([
    new GLTFLoader().loadAsync('/3d/chart-comprehension.glb'),
    textures.loadAsync('/3d/chart-rods.webp'),
    textures.loadAsync('/3d/chart-edges.webp'),
    textures.loadAsync('/3d/chart-floor.webp'),
  ]).then(([gltf, rods, edges, floor]) => {
    for (const map of [rods, edges, floor]) {
      map.generateMipmaps = false;
      map.minFilter = THREE.LinearFilter;
    }
    return { gltfScene: gltf.scene, rods, edges, floor };
  });
  return cachedAssetsPromise;
}

const FRAME_ASPECT = 1200 / 630;
const TAN_HALF_WIDTH = 600 / 3460;
const DISTANCE = 18.6;
const PITCH = 0.1504;
const CAMERA_POSITION = new THREE.Vector3(0, 4, Math.cos(PITCH) * DISTANCE);
const TARGET = new THREE.Vector3(0, 4 - Math.sin(PITCH) * DISTANCE, 0);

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
        const float WALL_Z = -4.2;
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

function createRodMaterial(tones: THREE.Texture, rodCount: number) {
  return new THREE.ShaderMaterial({
    defines: { RODS: rodCount.toFixed(1) },
    uniforms: { uTones: { value: tones }, uRestEye: { value: CAMERA_POSITION } },
    vertexShader: /* glsl */ `
      attribute vec3 _axis; // x, radius, z
      flat varying vec3 vAxis;
      flat varying float vRod;
      centroid varying float vHeight;
      centroid varying vec3 vWorld;
      void main() {
        vAxis = _axis;
        vRod = uv.x;
        vHeight = 1.0 - uv.y;
        vWorld = position;
        gl_Position = projectionMatrix * viewMatrix * vec4(position, 1.0);
      }
    `,
    fragmentShader: /* glsl */ `
      uniform sampler2D uTones;
      uniform vec3 uRestEye;
      flat varying vec3 vAxis;
      flat varying float vRod;
      centroid varying float vHeight;
      centroid varying vec3 vWorld;
      ${DITHER}

      const float STRIP_W = 48.0;
      const float SIDE_H = 480.0;
      const float TOP_H = 16.0;
      const vec2 SOFTBOX = vec2(-0.62, 0.78);

      float glint(vec2 N, vec2 view) {
        return pow(max(dot(N, normalize(view + SOFTBOX)), 0.0), 14.0);
      }

      void main() {
        vec2 view = normalize(cameraPosition.xz - vAxis.xz);
        vec2 restView = normalize(uRestEye.xz - vAxis.xz);
        vec2 side = vec2(view.y, -view.x);
        vec2 out2 = (vWorld.xz - vAxis.xz) / vAxis.y;
        float across = clamp(dot(out2, side), -1.0, 1.0);

        float row;
        float shine = 0.0;
        if (vHeight > 1.5) {
          row = SIDE_H + 0.5 + (dot(out2, view) * 0.5 + 0.5) * (TOP_H - 1.0);
        } else {
          row = clamp((1.0 - vHeight) * SIDE_H, 0.5, SIDE_H - 0.5);
          float turned = atan(dot(restView, side), dot(restView, view));
          across = clamp(across + 0.6 * turned * (1.0 - across * across), -1.0, 1.0);
          vec2 N = normalize(out2);
          float specShift = glint(N, view) - glint(N, restView);
          shine = 0.28 * max(specShift, 0.0) + 0.14 * min(specShift, 0.0);
        }
        vec2 at = vec2(vRod * STRIP_W + 0.5 + (across * 0.5 + 0.5) * (STRIP_W - 1.0), row);
        vec3 col = texture2D(uTones, vec2(at.x / (RODS * STRIP_W), 1.0 - at.y / (SIDE_H + TOP_H))).rgb;
        gl_FragColor = vec4(clamp(col + shine, 0.0, 1.0) + dither(), 1.0);
      }
    `,
  });
}

const SHEEN = /* glsl */ `
  uniform vec3 uRestEye;
  varying vec3 vWorld;
  float band(vec3 eye) {
    vec3 r = reflect(normalize(vWorld - eye), vec3(0.0, 1.0, 0.0));
    float s = (r.x + 0.35 * vWorld.x - 0.12 * vWorld.z) * 3.0;
    return exp(-pow(s - 1.1, 2.0) * 9.0) + 0.6 * exp(-pow(s + 1.3, 2.0) * 14.0);
  }
  float moved() {
    return smoothstep(0.0, 0.16, length(normalize(cameraPosition - vWorld) - normalize(uRestEye - vWorld)));
  }
`;

const SHEEN_VERTEX = /* glsl */ `
  varying vec2 vUv;
  varying vec3 vWorld;
  void main() {
    vUv = vec2(uv.x, 1.0 - uv.y);
    vWorld = position;
    gl_Position = projectionMatrix * viewMatrix * vec4(position, 1.0);
  }
`;

function createEdgeMaterial(edges: THREE.Texture) {
  return new THREE.ShaderMaterial({
    side: THREE.DoubleSide,
    uniforms: { uEdges: { value: edges }, uRestEye: { value: CAMERA_POSITION } },
    vertexShader: SHEEN_VERTEX,
    fragmentShader: /* glsl */ `
      uniform sampler2D uEdges;
      varying vec2 vUv;
      ${SHEEN}
      ${DITHER}
      void main() {
        vec3 col = texture2D(uEdges, vUv).rgb;
        col += 0.45 * band(cameraPosition) * moved() * (1.0 - col);
        gl_FragColor = vec4(col + dither(), 1.0);
      }
    `,
  });
}

function createRimMaterial(edges: THREE.Texture) {
  return new THREE.ShaderMaterial({
    side: THREE.DoubleSide,
    transparent: true,
    depthWrite: false,
    blending: THREE.MultiplyBlending,
    uniforms: { uEdges: { value: edges } },
    vertexShader: SHEEN_VERTEX,
    fragmentShader: /* glsl */ `
      uniform sampler2D uEdges;
      varying vec2 vUv;
      void main() {
        gl_FragColor = vec4(texture2D(uEdges, vUv).rgb, 1.0);
      }
    `,
  });
}

function createSurfaceMaterial() {
  return new THREE.ShaderMaterial({
    side: THREE.DoubleSide,
    transparent: true,
    premultipliedAlpha: true,
    depthWrite: false,
    uniforms: { uRestEye: { value: CAMERA_POSITION } },
    vertexShader: SHEEN_VERTEX,
    fragmentShader: /* glsl */ `
      ${SHEEN}
      const float TINT = 0.975;
      void main() {
        float light = band(cameraPosition);
        vec3 col = mix(vec3(0.74, 0.86, 0.84), vec3(1.0), light);
        float reflected = moved() * mix(0.06, 0.2, light);
        gl_FragColor = vec4(col * reflected, 1.0 - TINT * (1.0 - reflected));
      }
    `,
  });
}

export function createBlenderChartComprehensionPlate(
  _renderer: THREE.WebGLRenderer,
  assets: BlenderChartComprehensionAssets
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
  const setMaterial = (name: string, material: THREE.Material, renderOrder: number) => {
    const mesh = model.getObjectByName(name) as THREE.Mesh;
    mesh.material = material;
    mesh.renderOrder = renderOrder;
  };
  const rodCount = (assets.rods.image as HTMLImageElement).width / 48;
  setMaterial('Rods', createRodMaterial(assets.rods, rodCount), 0);
  setMaterial('DeckEdges', createEdgeMaterial(assets.edges), 0);
  setMaterial('DeckRims', createRimMaterial(assets.edges), 1);
  setMaterial('DeckSurfaces', createSurfaceMaterial(), 2);
  scene.add(model);

  const rest = new THREE.Spherical().setFromVector3(CAMERA_POSITION.clone().sub(TARGET));
  const orbit = new THREE.Spherical();

  return {
    scene,
    camera,
    update({ pointerX, pointerY, hover }) {
      orbit.set(rest.radius - hover * 0.5, rest.phi - pointerY * 0.09, pointerX * 0.24);
      camera.position.setFromSpherical(orbit).add(TARGET);
      camera.lookAt(TARGET);
    },
    resize: setFrame,
    dispose() {
      disposeSceneResources(scene);
    },
  };
}
