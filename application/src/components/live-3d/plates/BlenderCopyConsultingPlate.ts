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

// The still image this plate reproduces and its 85mm / 36mm camera, shared with
// build_copy_consulting.py. The camera orbits TARGET, the point at the centre of the still.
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

/** The floor with its baked shadows at rest, crossfading to the clean unshadowed studio cyclorama when turning. */
function createFloor(floor: THREE.Texture, still: THREE.Matrix4) {
  const material = new THREE.ShaderMaterial({
    depthWrite: false,
    depthTest: false,
    uniforms: { uFloor: { value: floor }, uStill: { value: still }, uBakedMix: { value: 1.0 } },
    vertexShader: /* glsl */ `
      varying vec3 vRay;
      void main() {
        vec3 view = vec3(position.x / projectionMatrix[0][0], position.y / projectionMatrix[1][1], -1.0);
        vRay = view * mat3(viewMatrix); // rotates back to world space
        gl_Position = vec4(position.xy, 1.0, 1.0);
      }
    `,
    fragmentShader: /* glsl */ `
      uniform sampler2D uFloor;
      uniform mat4 uStill;
      uniform float uBakedMix;
      varying vec3 vRay;
      ${DITHER}
      const vec2 STILL = vec2(1200.0, 630.0);
      const float PAD = 120.0; // the map continues this many pixels past the still
      const float WALL_Z = -3.0;
      void main() {
        float t = (WALL_Z - cameraPosition.z) / vRay.z;
        if (vRay.y < 0.0) t = min(t, -cameraPosition.y / vRay.y);
        vec4 clip = uStill * vec4(cameraPosition + vRay * t, 1.0);
        vec2 pixel = clip.xy / clip.w * 0.5 * STILL; // from the still's centre
        vec2 uv = pixel / (STILL + 2.0 * PAD) + 0.5;
        vec3 baked = texture2D(uFloor, uv).rgb;
        vec3 clean = texture2D(uFloor, vec2(0.06, clamp(uv.y, 0.02, 0.98))).rgb;
        gl_FragColor = vec4(mix(clean, baked, uBakedMix) + dither(), 1.0);
      }
    `,
  });
  const mesh = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), material);
  mesh.frustumCulled = false;
  mesh.renderOrder = -2;
  return { mesh, material };
}

function createPaperMaterial(tones: THREE.Texture) {
  return new THREE.ShaderMaterial({
    side: THREE.DoubleSide,
    uniforms: { uTones: { value: tones } },
    vertexShader: /* glsl */ `
      centroid varying vec2 vUv;
      centroid varying vec3 vNormal;
      centroid varying vec3 vRestNormal;
      void main() {
        vUv = vec2(uv.x, 1.0 - uv.y); // glTF counts v downwards
        vRestNormal = normal;
        vNormal = mat3(modelMatrix) * normal;
        gl_Position = projectionMatrix * viewMatrix * modelMatrix * vec4(position, 1.0);
      }
    `,
    fragmentShader: /* glsl */ `
      uniform sampler2D uTones;
      centroid varying vec2 vUv;
      centroid varying vec3 vNormal;
      centroid varying vec3 vRestNormal;
      ${DITHER}
      const vec3 KEY_LIGHT = vec3(-0.62, 0.72, 0.31);
      float paperDiff(vec3 N) {
        return 0.46 + 0.54 * max((dot(N, normalize(KEY_LIGHT)) + 0.6) / 1.6, 0.0);
      }
      void main() {
        vec3 col = texture2D(uTones, vUv).rgb;
        float ratio = clamp(paperDiff(normalize(vNormal)) / max(paperDiff(normalize(vRestNormal)), 0.25), 0.84, 1.18);
        col *= mix(1.0, ratio, 0.70);
        gl_FragColor = vec4(clamp(col, 0.0, 1.0) + dither(), 1.0);
      }
    `,
  });
}

/**
 * Smoked glass on a fixed-light turntable: world normals rotate with the wave while the two
 * studio softboxes stay fixed, gliding crisp glints across the obsidian glass. Zero delta at rest.
 */
function createGlassMaterial(tones: THREE.Texture) {
  return new THREE.ShaderMaterial({
    side: THREE.DoubleSide,
    uniforms: { uTones: { value: tones }, uRestEye: { value: CAMERA_POSITION } },
    vertexShader: /* glsl */ `
      attribute vec3 _normal;
      centroid varying vec2 vUv;
      centroid varying vec3 vNormal;
      centroid varying vec3 vRestNormal;
      centroid varying vec3 vWorld;
      centroid varying vec3 vRestWorld;
      void main() {
        vUv = vec2(uv.x, 1.0 - uv.y);
        vRestNormal = _normal;
        vRestWorld = position;
        vec4 world = modelMatrix * vec4(position, 1.0);
        vWorld = world.xyz;
        vNormal = mat3(modelMatrix) * _normal;
        gl_Position = projectionMatrix * viewMatrix * world;
      }
    `,
    fragmentShader: /* glsl */ `
      uniform sampler2D uTones;
      uniform vec3 uRestEye;
      centroid varying vec2 vUv;
      centroid varying vec3 vNormal;
      centroid varying vec3 vRestNormal;
      centroid varying vec3 vWorld;
      centroid varying vec3 vRestWorld;
      ${DITHER}

      const vec3 SOFTBOX_LEFT = vec3(-0.62, 0.72, 0.31);
      const vec3 SOFTBOX_RIGHT = vec3(0.70, 0.64, 0.31);

      float glint(vec3 N, vec3 view) {
        return pow(max(dot(N, normalize(view + SOFTBOX_LEFT)), 0.0), 90.0)
          + 0.7 * pow(max(dot(N, normalize(view + SOFTBOX_RIGHT)), 0.0), 90.0);
      }

      void main() {
        vec3 N = normalize(vNormal);
        vec3 Nrest = normalize(vRestNormal);
        vec3 restView = normalize(uRestEye - vRestWorld);
        vec3 view = normalize(cameraPosition - vWorld);
        // Signed world-fixed softbox differential: darkens old specular spot as new reflection glides across obsidian glass
        float specShift = glint(N, view) - glint(Nrest, restView);
        vec3 col = texture2D(uTones, vUv).rgb;
        col += 0.85 * max(specShift, 0.0) * (1.0 - col) + 0.30 * min(specShift, 0.0) * col;
        gl_FragColor = vec4(clamp(col, 0.0, 1.0) + dither(), 1.0);
      }
    `,
  });
}

/**
 * Real-time version of the copy consulting case study still: cream paper sheets draped along a smoked
 * glass wave. Geometry and maps come from build_copy_consulting.py (Blender), which traces the still
 * through this camera, so the rest pose lines up with it.
 */
export function createBlenderCopyConsultingPlate(
  _renderer: THREE.WebGLRenderer,
  assets: BlenderCopyConsultingAssets
): PlateSceneController {
  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(1, FRAME_ASPECT, 1, 60);

  const setFrame = (aspect: number) => {
    // same crop as CSS `object-fit: cover` on the still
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

  // Fixed upper-left studio softbox casting a silky Gaussian-blurred VSM shadow of the glass & paper wave
  const keyLight = new THREE.DirectionalLight(0xffffff, 1.0);
  keyLight.position.set(-5.8, 6.6, 2.8);
  keyLight.castShadow = true;
  keyLight.shadow.mapSize.set(1024, 1024);
  keyLight.shadow.camera.near = 2;
  keyLight.shadow.camera.far = 18;
  keyLight.shadow.camera.left = -3.8;
  keyLight.shadow.camera.right = 3.8;
  keyLight.shadow.camera.top = 3.8;
  keyLight.shadow.camera.bottom = -3.8;
  keyLight.shadow.radius = 9;
  keyLight.shadow.blurSamples = 18;
  keyLight.shadow.bias = -0.0008;
  scene.add(keyLight);

  const liveShadowMat = new THREE.ShadowMaterial({
    opacity: 0.0,
    depthWrite: false,
    depthTest: true,
  });
  const liveShadowFloor = new THREE.Mesh(
    new THREE.PlaneGeometry(16, 16).rotateX(-Math.PI / 2),
    liveShadowMat
  );
  liveShadowFloor.receiveShadow = true;
  liveShadowFloor.renderOrder = -1;
  scene.add(liveShadowFloor);

  const floor = createFloor(assets.floor, still);
  scene.add(floor.mesh);
  const model = assets.gltfScene.clone(true);
  const glass = model.getObjectByName('Glass') as THREE.Mesh;
  const paper = model.getObjectByName('Paper') as THREE.Mesh;
  glass.material = createGlassMaterial(assets.tones);
  paper.material = createPaperMaterial(assets.tones);
  glass.castShadow = true;
  paper.castShadow = true;
  glass.renderOrder = 0;
  paper.renderOrder = 0;

  const turntable = new THREE.Group();
  turntable.add(glass, paper);
  model.add(turntable);
  scene.add(model);

  const rest = new THREE.Spherical().setFromVector3(CAMERA_POSITION.clone().sub(TARGET));
  const orbit = new THREE.Spherical();

  return {
    scene,
    camera,
    update({ pointerX, pointerY, hover }) {
      const turnY = pointerX * 0.20;
      turntable.rotation.y = turnY;

      // Horizontally fixed camera (stationary studio wall!), gentle vertical inspection tilt
      orbit.set(rest.radius - hover * 0.4, rest.phi - pointerY * 0.05, 0);
      camera.position.setFromSpherical(orbit).add(TARGET);
      camera.lookAt(TARGET);

      // Crossfade baked floor shadow -> real-time fixed-light VSM shadow of the wave
      const turnBlend = THREE.MathUtils.smoothstep(Math.abs(turnY), 0.0, 0.08);
      floor.material.uniforms.uBakedMix.value = 1.0 - turnBlend;
      liveShadowMat.opacity = 0.20 * turnBlend;
    },
    resize: setFrame,
    dispose() {
      liveShadowMat.dispose();
      disposeSceneResources(scene);
    },
  };
}
