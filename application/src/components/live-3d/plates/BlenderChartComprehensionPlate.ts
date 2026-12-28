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

// The still image this plate reproduces and its camera, shared with build_chart_comprehension.py.
// The camera orbits TARGET, the point at the centre of the still.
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
      const float WALL_Z = -4.2;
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

/**
 * Frosted glass and marble rods on a fixed-light turntable: world-space rod axes and normals
 * rotate with the sculpture while the studio softbox stays fixed. Exactly zero delta at rest.
 */
function createRodMaterial(tones: THREE.Texture, rodCount: number) {
  return new THREE.ShaderMaterial({
    defines: { RODS: rodCount.toFixed(1) },
    uniforms: { uTones: { value: tones }, uRestEye: { value: CAMERA_POSITION } },
    vertexShader: /* glsl */ `
      attribute vec3 _axis; // x, radius, z
      flat varying vec3 vAxis;
      flat varying vec3 vRestAxis;
      flat varying float vRod;
      centroid varying float vHeight;
      centroid varying vec3 vWorld;
      centroid varying vec3 vRestWorld;
      void main() {
        vRestAxis = _axis;
        vec4 worldAxis = modelMatrix * vec4(_axis.x, 0.0, _axis.z, 1.0);
        vAxis = vec3(worldAxis.x, _axis.y, worldAxis.z);
        vRod = uv.x;
        vHeight = 1.0 - uv.y; // glTF counts v downwards
        vRestWorld = position;
        vec4 world = modelMatrix * vec4(position, 1.0);
        vWorld = world.xyz;
        gl_Position = projectionMatrix * viewMatrix * world;
      }
    `,
    fragmentShader: /* glsl */ `
      uniform sampler2D uTones;
      uniform vec3 uRestEye;
      flat varying vec3 vAxis;
      flat varying vec3 vRestAxis;
      flat varying float vRod;
      centroid varying float vHeight;
      centroid varying vec3 vWorld;
      centroid varying vec3 vRestWorld;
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
        vec2 restView = normalize(uRestEye.xz - vRestAxis.xz);
        vec2 side = vec2(view.y, -view.x); // to the viewer's right
        vec2 out2 = (vWorld.xz - vAxis.xz) / vAxis.y;
        vec2 restOut2 = (vRestWorld.xz - vRestAxis.xz) / vRestAxis.y;
        float across = clamp(dot(out2, side), -1.0, 1.0);

        float row;
        float shine = 0.0;
        if (vHeight > 1.5) {
          row = SIDE_H + 0.5 + (dot(out2, view) * 0.5 + 0.5) * (TOP_H - 1.0);
        } else {
          row = clamp((1.0 - vHeight) * SIDE_H, 0.5, SIDE_H - 0.5);
          float turned = atan(dot(restView, side), dot(restView, view)); // around the rod, since rest
          across = clamp(across + 0.6 * turned * (1.0 - across * across), -1.0, 1.0);
          vec2 N = normalize(out2);
          vec2 Nrest = normalize(restOut2);
          float specShift = glint(N, view) - glint(Nrest, restView);
          shine = 0.26 * max(specShift, 0.0) + 0.14 * min(specShift, 0.0);
        }
        vec2 at = vec2(vRod * STRIP_W + 0.5 + (across * 0.5 + 0.5) * (STRIP_W - 1.0), row);
        vec3 col = texture2D(uTones, vec2(at.x / (RODS * STRIP_W), 1.0 - at.y / (SIDE_H + TOP_H))).rgb;
        gl_FragColor = vec4(clamp(col + shine, 0.0, 1.0) + dither(), 1.0);
      }
    `,
  });
}

/** Light reflected off the decks: a soft band that crosses the glass as the sculpture turns, absent at rest. */
const SHEEN = /* glsl */ `
  uniform vec3 uRestEye;
  uniform float uTurnY;
  varying vec3 vWorld;
  varying vec3 vRestWorld;
  float band(vec3 eye) {
    vec3 r = reflect(normalize(vWorld - eye), vec3(0.0, 1.0, 0.0));
    float s = (r.x + 0.35 * vWorld.x - 0.12 * vWorld.z) * 3.0;
    return exp(-pow(s - 1.1, 2.0) * 9.0) + 0.6 * exp(-pow(s + 1.3, 2.0) * 14.0);
  }
  float moved() {
    float camMove = length(normalize(cameraPosition - vWorld) - normalize(uRestEye - vRestWorld));
    return smoothstep(0.0, 0.14, max(camMove, abs(uTurnY) * 1.2));
  }
`;

const SHEEN_VERTEX = /* glsl */ `
  varying vec2 vUv;
  varying vec3 vWorld;
  varying vec3 vRestWorld;
  void main() {
    vUv = vec2(uv.x, 1.0 - uv.y);
    vRestWorld = position;
    vec4 world = modelMatrix * vec4(position, 1.0);
    vWorld = world.xyz;
    gl_Position = projectionMatrix * viewMatrix * world;
  }
`;

function createEdgeMaterial(edges: THREE.Texture) {
  return new THREE.ShaderMaterial({
    side: THREE.DoubleSide,
    uniforms: { uEdges: { value: edges }, uRestEye: { value: CAMERA_POSITION }, uTurnY: { value: 0.0 } },
    vertexShader: SHEEN_VERTEX,
    fragmentShader: /* glsl */ `
      uniform sampler2D uEdges;
      varying vec2 vUv;
      ${SHEEN}
      ${DITHER}
      void main() {
        vec3 col = texture2D(uEdges, vUv).rgb;
        col += 0.42 * band(cameraPosition) * moved() * (1.0 - col);
        gl_FragColor = vec4(col + dither(), 1.0);
      }
    `,
  });
}

/** The far rims of the glass only darken what is behind them. */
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

/** The decks' upper faces: a constant tint, plus the reflected light. */
function createSurfaceMaterial() {
  return new THREE.ShaderMaterial({
    side: THREE.DoubleSide,
    transparent: true,
    premultipliedAlpha: true,
    depthWrite: false,
    uniforms: { uRestEye: { value: CAMERA_POSITION }, uTurnY: { value: 0.0 } },
    vertexShader: SHEEN_VERTEX,
    fragmentShader: /* glsl */ `
      ${SHEEN}
      const float TINT = 0.975; // light that gets through one deck
      void main() {
        float light = band(cameraPosition);
        vec3 col = mix(vec3(0.74, 0.86, 0.84), vec3(1.0), light); // green glass, white softbox
        float reflected = moved() * mix(0.06, 0.2, light);
        gl_FragColor = vec4(col * reflected, 1.0 - TINT * (1.0 - reflected));
      }
    `,
  });
}

/**
 * Real-time version of the chart comprehension case study still: glass and marble rods rising through
 * three glass decks. Geometry and maps come from build_chart_comprehension.py (Blender), which solves
 * the still's camera, so the rest pose lines up with it.
 */
export function createBlenderChartComprehensionPlate(
  _renderer: THREE.WebGLRenderer,
  assets: BlenderChartComprehensionAssets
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

  // Fixed left studio key light casting real-time Gaussian-blurred VSM shadows of all 18 rods onto y = 0
  const keyLight = new THREE.DirectionalLight(0xffffff, 1.0);
  keyLight.position.set(-7.5, 4.6, 1.2);
  keyLight.castShadow = true;
  keyLight.shadow.mapSize.set(1024, 1024);
  keyLight.shadow.camera.near = 2;
  keyLight.shadow.camera.far = 20;
  keyLight.shadow.camera.left = -4.2;
  keyLight.shadow.camera.right = 4.2;
  keyLight.shadow.camera.top = 4.2;
  keyLight.shadow.camera.bottom = -4.2;
  keyLight.shadow.radius = 6;
  keyLight.shadow.blurSamples = 16;
  keyLight.shadow.bias = -0.0008;
  scene.add(keyLight);

  const liveShadowMat = new THREE.ShadowMaterial({
    opacity: 0.0,
    depthWrite: false,
    depthTest: true,
  });
  const liveShadowFloor = new THREE.Mesh(
    new THREE.PlaneGeometry(18, 18).rotateX(-Math.PI / 2),
    liveShadowMat
  );
  liveShadowFloor.receiveShadow = true;
  liveShadowFloor.renderOrder = -1;
  scene.add(liveShadowFloor);

  const floor = createFloor(assets.floor, still);
  scene.add(floor.mesh);
  const model = assets.gltfScene.clone(true);
  const setMaterial = (name: string, material: THREE.Material, renderOrder: number) => {
    const mesh = model.getObjectByName(name) as THREE.Mesh;
    mesh.material = material;
    mesh.renderOrder = renderOrder;
    return mesh;
  };
  const rodCount = (assets.rods.image as HTMLImageElement).width / 48;
  const edgeMat = createEdgeMaterial(assets.edges);
  const surfaceMat = createSurfaceMaterial();
  const rods = setMaterial('Rods', createRodMaterial(assets.rods, rodCount), 0);
  rods.castShadow = true;
  const deckEdges = setMaterial('DeckEdges', edgeMat, 0);
  const deckRims = setMaterial('DeckRims', createRimMaterial(assets.edges), 1);
  const deckSurfaces = setMaterial('DeckSurfaces', surfaceMat, 2);

  const turntable = new THREE.Group();
  turntable.add(rods, deckEdges, deckRims, deckSurfaces);
  model.add(turntable);
  scene.add(model);

  const rest = new THREE.Spherical().setFromVector3(CAMERA_POSITION.clone().sub(TARGET));
  const orbit = new THREE.Spherical();

  return {
    scene,
    camera,
    update({ pointerX, pointerY, hover }) {
      const turnY = pointerX * 0.22;
      turntable.rotation.y = turnY;
      edgeMat.uniforms.uTurnY.value = turnY;
      surfaceMat.uniforms.uTurnY.value = turnY;

      // Horizontally fixed camera (stationary studio wall!), gentle vertical inspection tilt
      orbit.set(rest.radius - hover * 0.45, rest.phi - pointerY * 0.07, 0);
      camera.position.setFromSpherical(orbit).add(TARGET);
      camera.lookAt(TARGET);

      // Crossfade baked floor shadow -> real-time fixed-light VSM shadows of all 18 rods!
      const turnBlend = THREE.MathUtils.smoothstep(Math.abs(turnY), 0.0, 0.08);
      floor.material.uniforms.uBakedMix.value = 1.0 - turnBlend;
      liveShadowMat.opacity = 0.22 * turnBlend;
    },
    resize: setFrame,
    dispose() {
      liveShadowMat.dispose();
      disposeSceneResources(scene);
    },
  };
}
