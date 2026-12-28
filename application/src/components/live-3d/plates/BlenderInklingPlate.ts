import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import type { PlateSceneController } from '../StudioEngine';
import { disposeSceneResources } from '../studio-shaders';

export interface BlenderInklingAssets {
  gltfScene: THREE.Group;
  tones: THREE.Texture;
  marble: THREE.Texture;
  shadow: THREE.Texture;
}

let cachedAssetsPromise: Promise<BlenderInklingAssets> | null = null;

export function loadBlenderInklingAssets(): Promise<BlenderInklingAssets> {
  const textures = new THREE.TextureLoader();
  cachedAssetsPromise ??= Promise.all([
    new GLTFLoader().loadAsync('/3d/inkling-rings.glb'),
    textures.loadAsync('/3d/inkling-tones.webp'),
    textures.loadAsync('/3d/inkling-marble.webp'),
    textures.loadAsync('/3d/inkling-shadow.webp'),
  ]).then(([gltf, tones, marble, shadow]) => {
    for (const map of [tones, marble, shadow]) {
      map.generateMipmaps = false;
      map.minFilter = THREE.LinearFilter;
    }
    tones.flipY = false; // sampled with glTF UVs
    tones.wrapS = THREE.RepeatWrapping;
    return { gltfScene: gltf.scene, tones, marble, shadow };
  });
  return cachedAssetsPromise;
}

// The still image this plate reproduces, and the 85mm / 36mm camera solved from its plinth.
const FRAME_ASPECT = 1200 / 630;
const FOCAL_PX = (85 / 36) * 1200;
const TAN_HALF_WIDTH = 18 / 85;
const DISTANCE = 16.8;
const ELEVATION = THREE.MathUtils.degToRad(14.3);
const PITCH = ELEVATION - Math.atan(127 / FOCAL_PX);
const CAMERA_POSITION = new THREE.Vector3(
  0,
  Math.sin(ELEVATION) * DISTANCE,
  Math.cos(ELEVATION) * DISTANCE
);
const LOOK_TARGET = new THREE.Vector3(
  0,
  CAMERA_POSITION.y - Math.tan(PITCH) * CAMERA_POSITION.z,
  0
);

// Windows of the still covered by the ground textures: x, y, width, height in its pixels.
const MARBLE_WINDOW = new THREE.Vector4(260, 360, 680, 212);
const SHADOW_WINDOW = new THREE.Vector4(180, 400, 840, 220);

// tooth contrast is stored this far (in v) below the tooth tone; see BLOCKS in build_inkling.py
const CONTRAST_OFFSET = 14 / 432;

const GRAIN = /* glsl */ `
  float hash(vec2 p) {
    vec3 q = fract(vec3(p.xyx) * 0.1031);
    q += dot(q, q.yzx + 33.33);
    return fract((q.x + q.y) * q.z);
  }
  float dither() { return (hash(gl_FragCoord.xy) - 0.5) / 255.0; }
`;

/** Seamless studio backdrop, fitted to the still. p is -1..1 across its frame, y down. */
const BACKDROP = /* glsl */ `
  vec3 backdrop(vec2 p) {
    float a = p.x * p.x, v = p.y;
    return vec3(1.0003, 1.0002, 1.0002)
      + v * (vec3(-0.0203, -0.0209, -0.0253) + v * (vec3(-0.0695, -0.0703, -0.0784)
      + v * (vec3(-0.0143, -0.0130, -0.0052) + v * (vec3(0.0766, 0.0784, 0.0950)
      + v * (vec3(0.0001, -0.0008, -0.0051) + v * vec3(-0.0431, -0.0442, -0.0538))))))
      + a * (vec3(-0.0058, -0.0052, -0.0072) + v * (vec3(-0.0139, -0.0126, -0.0056)
      + v * (vec3(0.0138, 0.0152, 0.0250) + v * (vec3(0.0244, 0.0231, 0.0172)
      + v * vec3(0.0093, 0.0077, -0.0005)))))
      + a * a * (vec3(-0.0081, -0.0096, -0.0032) + v * (vec3(-0.0107, -0.0114, -0.0138)
      + v * vec3(-0.0197, -0.0204, -0.0243)))
      + a * a * a * vec3(0.0073, 0.0083, 0.0038);
  }
`;

/** Pixel of the still in which a world position was photographed. */
const STILL_PIXEL = /* glsl */ `
  uniform mat4 uStill;
  vec2 stillPixel(vec3 world) {
    vec4 clip = uStill * vec4(world, 1.0);
    return (clip.xy / clip.w * vec2(0.5, -0.5) + 0.5) * vec2(1200.0, 630.0);
  }
  vec2 windowUv(vec2 pixel, vec4 window) {
    vec2 t = (pixel - window.xy) / window.zw;
    return vec2(t.x, 1.0 - t.y);
  }
`;

/**
 * World-fixed studio softboxes: highlights and softbox diffuse wrap sweep physically across
 * the curved rings, knurled tracks, and marble plinth as the sculpture turns on the turntable.
 * Exactly zero delta in the rest pose.
 */
const TRAVELLING_LIGHT = /* glsl */ `
  uniform vec3 uRestEye;
  const vec3 INK_KEY = vec3(-0.45, 0.85, 0.55);
  const vec3 INK_FILL = vec3(0.62, 0.68, -0.25);

  float studioDiffuse(vec3 N) {
    float hemi = 0.44 + 0.14 * (N.y * 0.5 + 0.5);
    float key = 0.58 * max((dot(N, normalize(INK_KEY)) + 0.6) / 1.6, 0.0);
    float fill = 0.14 * max(dot(N, normalize(INK_FILL)), 0.0);
    return hemi + key + fill;
  }
  float diffRatio(vec3 Nlive, vec3 Nrest) {
    return clamp(studioDiffuse(Nlive) / max(studioDiffuse(Nrest), 0.25), 0.78, 1.24);
  }
  float softbox(vec3 N, vec3 eye, vec3 world, float power) {
    vec3 V = normalize(eye - world);
    vec3 H1 = normalize(V + normalize(INK_KEY));
    vec3 H2 = normalize(V + normalize(INK_FILL));
    return pow(max(dot(N, H1), 0.0), power) + 0.55 * pow(max(dot(N, H2), 0.0), power * 0.85);
  }
  float travellingLight(vec3 Nlive, vec3 Nrest, vec3 world, vec3 restWorld, float power) {
    return softbox(Nlive, cameraPosition, world, power) - softbox(Nrest, uRestEye, restWorld, power);
  }
`;

const VERTEX = /* glsl */ `
  centroid varying vec2 vAtlas;
  centroid varying vec2 vTooth;
  varying float vToothSmooth;
  varying vec3 vWorld;
  varying vec3 vRestWorld;
  centroid varying vec3 vNormal;
  centroid varying vec3 vRestNormal;
  void main() {
    vAtlas = uv;
    #ifdef USE_UV1
      vToothSmooth = uv1.x;
      vTooth = uv1; // declared by Three.js when the geometry has it
    #endif
    vRestWorld = position;
    vRestNormal = normal;
    vec4 world = modelMatrix * vec4(position, 1.0);
    vWorld = world.xyz;
    vNormal = mat3(modelMatrix) * normal;
    gl_Position = projectionMatrix * viewMatrix * world;
  }
`;

/** Full-frame backdrop, pinned to the card rather than the world. */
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
        varying vec2 vFrame;
        ${GRAIN}
        ${BACKDROP}
        void main() { gl_FragColor = vec4(backdrop(vFrame) + dither(), 1.0); }
      `,
    })
  );
  mesh.frustumCulled = false;
  mesh.renderOrder = -2;
  return mesh;
}

/** The floor only darkens the backdrop by the baked still shadow, fading out as the live VSM shadow takes over. */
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
      uBakedMix: { value: 1.0 },
    },
    vertexShader: VERTEX,
    fragmentShader: /* glsl */ `
      uniform sampler2D uShadow;
      uniform vec4 uWindow;
      uniform float uBakedMix;
      varying vec3 vWorld;
      ${STILL_PIXEL}
      void main() {
        vec2 t = clamp(windowUv(stillPixel(vWorld), uWindow), 0.0, 1.0);
        vec3 baked = texture2D(uShadow, t).rgb;
        gl_FragColor = vec4(mix(vec3(1.0), baked, uBakedMix), 1.0);
      }
    `,
  });
}

function createMarbleMaterial(marble: THREE.Texture, still: THREE.Matrix4) {
  return new THREE.ShaderMaterial({
    uniforms: {
      uMarble: { value: marble },
      uWindow: { value: MARBLE_WINDOW },
      uStill: { value: still },
      uRestEye: { value: CAMERA_POSITION },
    },
    vertexShader: VERTEX,
    fragmentShader: /* glsl */ `
      uniform sampler2D uMarble;
      uniform vec4 uWindow;
      varying vec3 vWorld;
      varying vec3 vRestWorld;
      centroid varying vec3 vNormal;
      centroid varying vec3 vRestNormal;
      ${GRAIN}
      ${STILL_PIXEL}
      ${TRAVELLING_LIGHT}
      void main() {
        vec3 N = normalize(vNormal);
        vec3 Nrest = normalize(vRestNormal);
        vec3 col = texture2D(uMarble, windowUv(stillPixel(vRestWorld), uWindow)).rgb;
        col *= mix(1.0, diffRatio(N, Nrest), 0.65);
        col += 0.14 * travellingLight(N, Nrest, vWorld, vRestWorld, 14.0);
        gl_FragColor = vec4(clamp(col, 0.0, 1.0) + dither(), 1.0);
      }
    `,
  });
}

function createGlassMaterial(tones: THREE.Texture) {
  return new THREE.ShaderMaterial({
    uniforms: { uTones: { value: tones }, uRestEye: { value: CAMERA_POSITION } },
    vertexShader: VERTEX,
    fragmentShader: /* glsl */ `
      uniform sampler2D uTones;
      centroid varying vec2 vAtlas;
      varying vec3 vWorld;
      varying vec3 vRestWorld;
      centroid varying vec3 vNormal;
      centroid varying vec3 vRestNormal;
      ${GRAIN}
      ${TRAVELLING_LIGHT}
      void main() {
        vec3 N = normalize(vNormal);
        vec3 Nrest = normalize(vRestNormal);
        vec3 col = texture2D(uTones, vAtlas).rgb;
        col *= mix(1.0, diffRatio(N, Nrest), 0.65);
        col += 0.24 * travellingLight(N, Nrest, vWorld, vRestWorld, 14.0);
        col += (hash(floor(vRestWorld.xy * 170.0) + floor(vRestWorld.z * 170.0) * 17.0) - 0.5) * 0.012; // sandblast
        gl_FragColor = vec4(clamp(col, 0.0, 1.0), 1.0);
      }
    `,
  });
}

/** Knurled metal: baked mean tone and contrast, with the teeth themselves drawn at any resolution. */
function createTrackMaterial(tones: THREE.Texture) {
  return new THREE.ShaderMaterial({
    side: THREE.DoubleSide,
    uniforms: { uTones: { value: tones }, uRestEye: { value: CAMERA_POSITION } },
    vertexShader: VERTEX,
    fragmentShader: /* glsl */ `
      uniform sampler2D uTones;
      centroid varying vec2 vAtlas;
      centroid varying vec2 vTooth; // x: tooth number, y: 0..1 bezel, 1..2 teeth, 2..3 inner wall
      varying float vToothSmooth; // same as vTooth.x, but with well-behaved derivatives
      varying vec3 vWorld;
      varying vec3 vRestWorld;
      centroid varying vec3 vNormal;
      centroid varying vec3 vRestNormal;
      ${GRAIN}
      ${TRAVELLING_LIGHT}
      void main() {
        vec3 N = normalize(vNormal);
        vec3 Nrest = normalize(vRestNormal);
        vec3 col = texture2D(uTones, vAtlas).rgb;
        float perPixel = fwidth(vToothSmooth);
        if (vTooth.y > 1.0 && vTooth.y < 2.0) {
          float contrast = texture2D(uTones, vAtlas + vec2(0.0, ${CONTRAST_OFFSET.toFixed(6)})).r;
          float wave = cos(vTooth.x * 6.2831853);
          wave = mix(wave, clamp(wave * 1.8, -1.0, 1.0), 1.0 - smoothstep(0.12, 0.3, perPixel)); // square up close
          col += 1.2 * contrast * wave * (1.0 - smoothstep(0.4, 0.75, perPixel));
        }
        col *= mix(1.0, diffRatio(N, Nrest), 0.50);
        col += 0.34 * travellingLight(N, Nrest, vWorld, vRestWorld, 20.0);
        gl_FragColor = vec4(clamp(col, 0.0, 1.0) + dither(), 1.0);
      }
    `,
  });
}

/**
 * Real-time version of the "Post-Training Inkling 2 Mini" still: three interlocked frosted rings
 * with knurled tracks on a marble plinth. Geometry and tones come from build_inkling.py (Blender),
 * which solves the still's camera, so the rest pose lines up with it.
 */
export function createBlenderInklingPlate(
  _renderer: THREE.WebGLRenderer,
  assets: BlenderInklingAssets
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
  camera.lookAt(LOOK_TARGET);
  camera.updateMatrixWorld();
  setFrame(FRAME_ASPECT);
  const still = camera.projectionMatrix.clone().multiply(camera.matrixWorldInverse);

  const cover = { value: new THREE.Vector2(1, 1) };
  scene.add(createBackdrop(cover));

  const model = assets.gltfScene.clone(true);
  scene.add(model);
  const setMaterial = (name: string, material: THREE.Material) => {
    const mesh = model.getObjectByName(name) as THREE.Mesh;
    mesh.material = material;
    return mesh;
  };
  // Fixed upper-left studio softbox casting a silky Gaussian-blurred VSM shadow of all 3 rings + plinth
  const keyLight = new THREE.DirectionalLight(0xffffff, 1.0);
  keyLight.position.set(-4.2, 7.6, 3.6);
  keyLight.castShadow = true;
  keyLight.shadow.mapSize.set(1024, 1024);
  keyLight.shadow.camera.near = 2;
  keyLight.shadow.camera.far = 18;
  keyLight.shadow.camera.left = -3.2;
  keyLight.shadow.camera.right = 3.2;
  keyLight.shadow.camera.top = 3.2;
  keyLight.shadow.camera.bottom = -3.2;
  keyLight.shadow.radius = 10;
  keyLight.shadow.blurSamples = 18;
  keyLight.shadow.bias = -0.0008;
  scene.add(keyLight);

  const floorMat = createFloorMaterial(assets.shadow, still);
  const floor = setMaterial('StudioFloor', floorMat);
  floor.renderOrder = -2;

  const liveShadowMat = new THREE.ShadowMaterial({
    opacity: 0.0,
    depthWrite: false,
    depthTest: true,
    polygonOffset: true,
    polygonOffsetFactor: -1,
    polygonOffsetUnits: -1,
  });
  const liveShadowFloor = new THREE.Mesh(floor.geometry, liveShadowMat);
  liveShadowFloor.position.copy(floor.position);
  liveShadowFloor.rotation.copy(floor.rotation);
  liveShadowFloor.scale.copy(floor.scale);
  liveShadowFloor.receiveShadow = true;
  liveShadowFloor.renderOrder = -1;
  floor.parent?.add(liveShadowFloor);

  const plinth = setMaterial('MarblePlinth', createMarbleMaterial(assets.marble, still));
  const glass = setMaterial('RingGlass', createGlassMaterial(assets.tones));
  const track = setMaterial('RingTrack', createTrackMaterial(assets.tones));
  for (const m of [plinth, glass, track]) {
    m.castShadow = true;
    m.renderOrder = 0;
  }

  // Mount plinth + rings on a museum turntable pivot under fixed studio lights
  const turntable = new THREE.Group();
  model.add(turntable);
  turntable.add(plinth, glass, track);

  const orbit = new THREE.Spherical();
  const rest = new THREE.Spherical().setFromVector3(CAMERA_POSITION.clone().sub(LOOK_TARGET));

  return {
    scene,
    camera,
    update({ pointerX, pointerY, hover }) {
      const turnY = pointerX * 0.24;
      turntable.rotation.y = turnY;

      // Keep camera horizontally fixed (stationary backdrop & horizon!), gentle vertical tilt + dolly
      orbit.set(rest.radius - hover * 0.55, rest.phi - pointerY * 0.06, 0);
      camera.position.setFromSpherical(orbit).add(LOOK_TARGET);
      camera.lookAt(LOOK_TARGET);

      // Crossfade baked still shadow -> true live VSM cast shadow from the fixed upper-left studio light
      const turnBlend = THREE.MathUtils.smoothstep(Math.abs(turnY), 0.0, 0.08);
      floorMat.uniforms.uBakedMix.value = 1.0 - turnBlend;
      liveShadowMat.opacity = 0.16 * turnBlend;
    },
    resize(aspect) {
      setFrame(aspect);
      cover.value.set(Math.min(1, aspect / FRAME_ASPECT), Math.min(1, FRAME_ASPECT / aspect));
    },
    dispose() {
      liveShadowMat.dispose();
      disposeSceneResources(scene);
    },
  };
}
