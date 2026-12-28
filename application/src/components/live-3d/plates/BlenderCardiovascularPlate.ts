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

// The still image this plate reproduces and its 85mm / 36mm camera, shared with
// build_cardiovascular.py. The camera orbits the world origin, which lies on the table (y = 0).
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

/** The table with baked ruby caustic at rest, crossfading to clean unshadowed tabletop when turning. */
function createTable(table: THREE.Texture, still: THREE.Matrix4) {
  const material = new THREE.ShaderMaterial({
    depthWrite: false,
    depthTest: false,
    uniforms: { uTable: { value: table }, uStill: { value: still }, uBakedMix: { value: 1.0 } },
    vertexShader: /* glsl */ `
      varying vec3 vRay;
      void main() {
        vec3 view = vec3(position.x / projectionMatrix[0][0], position.y / projectionMatrix[1][1], -1.0);
        vRay = view * mat3(viewMatrix); // rotates back to world space
        gl_Position = vec4(position.xy, 1.0, 1.0);
      }
    `,
    fragmentShader: /* glsl */ `
      uniform sampler2D uTable;
      uniform mat4 uStill;
      uniform float uBakedMix;
      varying vec3 vRay;
      ${DITHER}
      const vec2 STILL = vec2(1200.0, 630.0);
      const float PAD = 120.0; // the map continues this many pixels past the still
      void main() {
        vec3 hit = cameraPosition - vRay * cameraPosition.y / vRay.y;
        vec4 clip = uStill * vec4(hit, 1.0);
        vec2 pixel = clip.xy / clip.w * 0.5 * STILL; // from the still's centre
        vec2 uv = pixel / (STILL + 2.0 * PAD) + 0.5;
        vec3 baked = texture2D(uTable, uv).rgb;
        // Clean unshadowed studio tabletop interpolated from the shadow-free top & bottom edges
        vec3 topCol = texture2D(uTable, vec2(clamp(uv.x, 0.02, 0.98), 0.94)).rgb;
        vec3 botCol = texture2D(uTable, vec2(clamp(uv.x, 0.02, 0.98), 0.06)).rgb;
        vec3 clean = mix(botCol, topCol, clamp(uv.y, 0.0, 1.0));
        gl_FragColor = vec4(mix(clean, baked, uBakedMix) + dither(), 1.0);
      }
    `,
  });
  const mesh = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), material);
  mesh.frustumCulled = false;
  mesh.renderOrder = -2;
  return { mesh, material };
}

/**
 * Ruby glass on a fixed-light turntable: world-space normals and tube axis rotate with the
 * turntable while the studio softboxes stay fixed, sweeping bright glints along the glass.
 */
function createGlassMaterial(tones: THREE.Texture) {
  return new THREE.ShaderMaterial({
    uniforms: { uTones: { value: tones }, uRestEye: { value: CAMERA_POSITION } },
    vertexShader: /* glsl */ `
      attribute vec3 _axis;
      centroid varying float vAlong;
      centroid varying vec3 vAxis;
      centroid varying vec3 vNormal;
      centroid varying vec3 vRestNormal;
      centroid varying vec3 vWorld;
      centroid varying vec3 vRestWorld;
      void main() {
        vAlong = uv.x;
        vRestNormal = normal;
        vRestWorld = position;
        vec4 world = modelMatrix * vec4(position, 1.0);
        vWorld = world.xyz;
        vAxis = mat3(modelMatrix) * _axis;
        vNormal = mat3(modelMatrix) * normal;
        gl_Position = projectionMatrix * viewMatrix * world;
      }
    `,
    fragmentShader: /* glsl */ `
      uniform sampler2D uTones;
      uniform vec3 uRestEye;
      centroid varying float vAlong;
      centroid varying vec3 vAxis;
      centroid varying vec3 vNormal;
      centroid varying vec3 vRestNormal;
      centroid varying vec3 vWorld;
      centroid varying vec3 vRestWorld;
      ${DITHER}

      const vec3 SOFTBOX = vec3(-0.58, 0.80, -0.16);
      const vec3 RIM_BOX = vec3(0.62, 0.72, 0.30);

      float glint(vec3 N, vec3 view) {
        return pow(max(dot(N, normalize(view + SOFTBOX)), 0.0), 72.0)
          + 0.45 * pow(max(dot(N, normalize(view + normalize(RIM_BOX))), 0.0), 48.0);
      }

      void main() {
        vec3 N = normalize(vNormal);
        vec3 Nrest = normalize(vRestNormal);
        vec3 axis = normalize(vAxis);
        vec3 view = normalize(cameraPosition - vWorld);
        vec3 restView = normalize(uRestEye - vRestWorld);
        vec3 side = normalize(cross(axis, view));
        vec3 front = cross(side, axis);

        float across = clamp(dot(N, side), -1.0, 1.0);
        float turned = atan(dot(restView, side), dot(restView, front)); // around the rod, since rest
        across = clamp(across + turned * (1.0 - across * across), -1.0, 1.0);

        vec3 col = texture2D(uTones, vec2(vAlong, across * 0.5 + 0.5)).rgb;
        // Signed world-fixed softbox differential: dims old reflection as new reflection sweeps across the glass
        float specShift = glint(N, view) - glint(Nrest, restView);
        col += 0.68 * max(specShift, 0.0) + 0.28 * min(specShift, 0.0);
        gl_FragColor = vec4(clamp(col, 0.0, 1.0) + dither(), 1.0);
      }
    `,
  });
}

/**
 * Real-time version of the cardiovascular case study still: a ruby glass tube bent into two PPG
 * pulse waves. Geometry and tones come from build_cardiovascular.py (Blender), which works in the
 * pixel space of the still, so the rest pose lines up with it.
 */
export function createBlenderCardiovascularPlate(
  _renderer: THREE.WebGLRenderer,
  assets: BlenderCardiovascularAssets
): PlateSceneController {
  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(1, FRAME_ASPECT, 0.5, 60);

  const setFrame = (aspect: number) => {
    // same crop as CSS `object-fit: cover` on the still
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

  // Fixed upper-left studio softbox casting a silky ruby-tinted VSM shadow of the pulse tube onto y = 0
  const keyLight = new THREE.DirectionalLight(0xffffff, 1.0);
  keyLight.position.set(-4.5, 7.2, -1.6);
  keyLight.castShadow = true;
  keyLight.shadow.mapSize.set(1024, 1024);
  keyLight.shadow.camera.near = 2;
  keyLight.shadow.camera.far = 18;
  keyLight.shadow.camera.left = -4.2;
  keyLight.shadow.camera.right = 4.2;
  keyLight.shadow.camera.top = 4.2;
  keyLight.shadow.camera.bottom = -4.2;
  keyLight.shadow.radius = 7;
  keyLight.shadow.blurSamples = 16;
  keyLight.shadow.bias = -0.0008;
  scene.add(keyLight);

  const liveShadowMat = new THREE.ShadowMaterial({
    color: new THREE.Color(0x9b1c1c),
    opacity: 0.0,
    depthWrite: false,
    depthTest: true,
  });
  const liveShadowTable = new THREE.Mesh(
    new THREE.PlaneGeometry(18, 18).rotateX(-Math.PI / 2),
    liveShadowMat
  );
  liveShadowTable.receiveShadow = true;
  liveShadowTable.renderOrder = -1;
  scene.add(liveShadowTable);

  const table = createTable(assets.table, still);
  scene.add(table.mesh);
  const model = assets.gltfScene.clone(true);
  const tube = model.getObjectByName('PulseTube') as THREE.Mesh;
  tube.material = createGlassMaterial(assets.tones);
  tube.castShadow = true;
  tube.renderOrder = 0;

  const turntable = new THREE.Group();
  turntable.add(tube);
  model.add(turntable);
  scene.add(model);

  const orbit = new THREE.Spherical();
  const rest = new THREE.Spherical().setFromVector3(CAMERA_POSITION);

  return {
    scene,
    camera,
    update({ pointerX, pointerY, hover }) {
      const turnY = pointerX * 0.20;
      turntable.rotation.y = turnY;

      // Horizontally fixed camera, gentle vertical tilt + subtle zoom on hover
      orbit.set(rest.radius - hover * 0.55, rest.phi - pointerY * 0.08, 0);
      camera.position.setFromSpherical(orbit);
      camera.lookAt(scene.position);

      // Crossfade baked caustic -> live fixed-light ruby-tinted VSM cast shadow
      const turnBlend = THREE.MathUtils.smoothstep(Math.abs(turnY), 0.0, 0.08);
      table.material.uniforms.uBakedMix.value = 1.0 - turnBlend;
      liveShadowMat.opacity = 0.24 * turnBlend;
    },
    resize: setFrame,
    dispose() {
      liveShadowMat.dispose();
      disposeSceneResources(scene);
    },
  };
}
