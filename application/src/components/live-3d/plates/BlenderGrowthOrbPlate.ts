import * as THREE from 'three';
import type { PlateSceneController } from '../StudioEngine';
import { disposeSceneResources } from '../studio-shaders';

export interface BlenderGrowthOrbAssets {
  tones: THREE.Texture;
  floor: THREE.Texture;
}

let cachedAssetsPromise: Promise<BlenderGrowthOrbAssets> | null = null;

export function loadBlenderGrowthOrbAssets(): Promise<BlenderGrowthOrbAssets> {
  const textures = new THREE.TextureLoader();
  cachedAssetsPromise ??= Promise.all([
    textures.loadAsync('/3d/growth-orb-tones.webp'),
    textures.loadAsync('/3d/growth-orb-floor.webp'),
  ]).then(([tones, floor]) => {
    for (const map of [tones, floor]) {
      map.generateMipmaps = false;
      map.minFilter = THREE.LinearFilter;
    }
    return { tones, floor };
  });
  return cachedAssetsPromise;
}

// The still image this plate reproduces, seen through an 85mm / 36mm camera that orbits the world
// origin. Orb placement comes from build_growth_orb.py, which fits a circle to the orb's outline.
const FRAME_ASPECT = 1200 / 630;
const TAN_HALF_WIDTH = 18 / 85;
const CARD_ZOOM = 2.05; // the card shows the still with `scale-[2.05]`
const DISTANCE = 16.8;
const PITCH = 0.14;
const CAMERA_POSITION = new THREE.Vector3(0, Math.sin(PITCH), Math.cos(PITCH)).multiplyScalar(DISTANCE);
const ORB_CENTER = new THREE.Vector3(-0.0105, -0.01568, 0.00221);
const ORB_RADIUS = 0.7576;

// Window of the still covered by the floor map: x, y, width, height in its pixels.
const FLOOR_WINDOW = new THREE.Vector4(380, 420, 440, 150);

const DITHER = /* glsl */ `
  float dither() {
    vec3 q = fract(vec3(gl_FragCoord.xyx) * 0.1031);
    q += dot(q, q.yzx + 33.33);
    return (fract((q.x + q.y) * q.z) - 0.5) / 255.0;
  }
`;

/** Bare white studio fitted to the still, pinned to the card rather than the world. */
const STUDIO = /* glsl */ `
  uniform vec2 uCover;
  varying vec4 vClip;
  vec3 studio() {
    vec2 frame = vClip.xy / vClip.w * uCover * vec2(1.0, -1.0); // -1..1 across the still, y down
    float u = frame.x, v = frame.y;
    return vec3(0.9808, 0.9812, 0.9782)
        + v * (vec3(-0.0439, -0.0446, -0.0421)
        + v * (vec3(-0.1018, -0.1113, -0.0836)
        + v * (vec3(0.0187, 0.0064, 0.0473)
        + v * (vec3(0.0702, 0.0764, 0.0607)
        + v * (vec3(-0.0022, 0.0081, -0.0266))))))
      + u * (vec3(0.0053, 0.0057, 0.0101)
        + v * (vec3(-0.0050, -0.0032, -0.0052)
        + v * (vec3(-0.0146, -0.0111, -0.0240)
        + v * (vec3(0.0051, 0.0075, 0.0072)
        + v * (vec3(0.0138, 0.0161, 0.0204)))))
      + u * (vec3(-0.0203, -0.0221, -0.0194) + v * (vec3(0.0097, 0.0137, 0.0184) + v * (vec3(-0.0024, 0.0150, -0.0201) + v * vec3(0.0502, 0.0715, 0.0028)))
      + u * (vec3(-0.0076, -0.0120, -0.0278) + v * (vec3(-0.0012, -0.0081, -0.0047) + v * vec3(0.0089, -0.0029, 0.0144))
      + u * (vec3(-0.0008, -0.0009, 0.0125) + v * vec3(-0.0273, -0.0391, -0.0009)
      + u * vec3(0.0032, 0.0098, 0.0221)))));
  }
`;

function createBackdrop(cover: THREE.IUniform<THREE.Vector2>) {
  const mesh = new THREE.Mesh(
    new THREE.PlaneGeometry(2, 2),
    new THREE.ShaderMaterial({
      depthWrite: false,
      depthTest: false,
      uniforms: { uCover: cover },
      vertexShader: /* glsl */ `
        varying vec4 vClip;
        void main() {
          vClip = vec4(position.xy, 1.0, 1.0);
          gl_Position = vClip;
        }
      `,
      fragmentShader: /* glsl */ `
        ${DITHER}
        ${STUDIO}
        void main() {
          gl_FragColor = vec4(studio() + dither(), 1.0);
        }
      `,
    })
  );
  mesh.frustumCulled = false;
  mesh.renderOrder = -1;
  return mesh;
}

/** The studio again, lit by the orb's caustics and dimmed by its shadow. */
function createFloor(cover: THREE.IUniform<THREE.Vector2>, map: THREE.Texture, still: THREE.Matrix4) {
  const mesh = new THREE.Mesh(
    new THREE.PlaneGeometry(12, 12).rotateX(-Math.PI / 2),
    new THREE.ShaderMaterial({
      uniforms: {
        uCover: cover,
        uFloor: { value: map },
        uWindow: { value: FLOOR_WINDOW },
        uStill: { value: still },
      },
      vertexShader: /* glsl */ `
        uniform mat4 uStill;
        varying vec4 vClip;
        varying vec4 vStill;
        void main() {
          vec4 world = modelMatrix * vec4(position, 1.0);
          vStill = uStill * world;
          vClip = projectionMatrix * viewMatrix * world;
          gl_Position = vClip;
        }
      `,
      fragmentShader: /* glsl */ `
        uniform sampler2D uFloor;
        uniform vec4 uWindow;
        varying vec4 vStill;
        ${DITHER}
        ${STUDIO}
        void main() {
          vec2 pixel = (vStill.xy / vStill.w * vec2(0.5, -0.5) + 0.5) * vec2(1200.0, 630.0);
          vec2 t = clamp((pixel - uWindow.xy) / uWindow.zw, 0.0, 1.0);
          vec3 light = texture2D(uFloor, vec2(t.x, 1.0 - t.y)).rgb / 0.8; // bare floor is stored as 0.8
          gl_FragColor = vec4(studio() * light + dither(), 1.0);
        }
      `,
    })
  );
  mesh.position.set(ORB_CENTER.x, ORB_CENTER.y - ORB_RADIUS, ORB_CENTER.z);
  return mesh;
}

/**
 * The coating turns with the orb; the studio light on it does not. The measured tones already hold
 * the still's light and film colours, so only what changed since is applied: nothing in the rest pose.
 */
function createOrb(tones: THREE.Texture, lamp: THREE.Vector3) {
  const uniforms = {
    uTones: { value: tones },
    uRestEye: { value: CAMERA_POSITION },
    uLamp: { value: lamp },
    uHover: { value: 0 },
  };
  const mesh = new THREE.Mesh(
    new THREE.SphereGeometry(ORB_RADIUS, 96, 64),
    new THREE.ShaderMaterial({
      uniforms,
      vertexShader: /* glsl */ `
        varying vec3 vCoating; // surface direction fixed to the orb
        varying vec3 vNormal;
        varying vec3 vCenter;
        void main() {
          vCoating = normal;
          vNormal = mat3(modelMatrix) * normal;
          vCenter = modelMatrix[3].xyz;
          gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
        }
      `,
      fragmentShader: /* glsl */ `
        uniform sampler2D uTones;
        uniform vec3 uRestEye;
        uniform vec3 uLamp;
        uniform float uHover;
        varying vec3 vCoating;
        varying vec3 vNormal;
        varying vec3 vCenter;
        ${DITHER}

        // Interference phase of a 240nm film (index 1.45) in green light, seen at this cosine.
        float filmPhase(float facing) {
          float inside = sqrt(1.0 - (1.0 - facing * facing) / (1.45 * 1.45));
          return 4.0 * 3.14159265 * 1.45 * 240.0 / 540.0 * inside;
        }

        float rimShade(float facing) { return -0.03 * pow(1.0 - max(facing, 0.0), 4.0); }

        const vec3 FIXED_KEY = vec3(-0.52, 0.74, 0.42);
        const vec3 FIXED_RIM = vec3(0.66, 0.52, -0.35);

        float fixedStudioSpec(vec3 N, vec3 v) {
          vec3 H1 = normalize(v + normalize(FIXED_KEY));
          vec3 H2 = normalize(v + normalize(FIXED_RIM));
          return pow(max(dot(N, H1), 0.0), 34.0) + 0.55 * pow(max(dot(N, H2), 0.0), 22.0);
        }

        float studioDiff(vec3 N) {
          return 0.48 + 0.52 * max((dot(N, normalize(FIXED_KEY)) + 0.6) / 1.6, 0.0);
        }

        vec3 turnHue(vec3 col, float angle) {
          const vec3 GREY = vec3(0.57735);
          return col * cos(angle) + cross(GREY, col) * sin(angle) + GREY * dot(GREY, col) * (1.0 - cos(angle));
        }

        void main() {
          vec3 N = normalize(vNormal);
          vec3 coating = normalize(vCoating);
          vec3 view = normalize(cameraPosition - vCenter);
          vec3 restView = normalize(uRestEye - vCenter);

          // angle away from the still camera, laid out around the map's centre; the far half mirrors the near one
          vec3 right = normalize(cross(vec3(0.0, 1.0, 0.0), restView));
          vec2 side = vec2(dot(coating, right), dot(coating, cross(restView, right)));
          float facing = dot(coating, restView);
          float angle = acos(min(abs(facing), 1.0)) / 1.57079633;
          vec3 col = texture2D(uTones, 0.5 + 0.5 * angle * side / max(length(side), 1e-5)).rgb;

          col = turnHue(col, filmPhase(dot(N, view)) - filmPhase(facing));
          float grey = dot(col, vec3(1.0 / 3.0));
          col = grey + (col - grey) * (1.0 + 0.3 * uHover);
          col += rimShade(dot(N, view)) - rimShade(facing);
          // World-fixed studio softboxes: zero at rest, diffuse + specular sweep as the orb rolls in place
          col *= mix(1.0, clamp(studioDiff(N) / max(studioDiff(coating), 0.25), 0.84, 1.18), 0.55);
          float specDelta = fixedStudioSpec(N, view) - fixedStudioSpec(coating, restView);
          col += 0.24 * specDelta;
          gl_FragColor = vec4(clamp(col, 0.0, 1.0) + dither(), 1.0);
        }
      `,
    })
  );
  mesh.position.copy(ORB_CENTER);
  return { mesh, uniforms };
}

/**
 * Real-time version of the Growth Tools still: a frosted orb with an iridescent coating on a white
 * studio floor. The rest pose lines up with the still as the card crops it.
 */
export function createBlenderGrowthOrbPlate(
  _renderer: THREE.WebGLRenderer,
  assets: BlenderGrowthOrbAssets
): PlateSceneController {
  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(1, FRAME_ASPECT, 0.5, 60);
  const cover = { value: new THREE.Vector2(1, 1) };

  const setFrame = (aspect: number, zoom: number) => {
    // same crop as CSS `object-fit: cover` on the still, then `scale`
    cover.value.set(Math.min(1, aspect / FRAME_ASPECT), Math.min(1, FRAME_ASPECT / aspect)).divideScalar(zoom);
    camera.aspect = aspect;
    camera.fov = THREE.MathUtils.radToDeg(2 * Math.atan((TAN_HALF_WIDTH * cover.value.x) / aspect));
    camera.updateProjectionMatrix();
  };

  camera.position.copy(CAMERA_POSITION);
  camera.lookAt(scene.position);
  camera.updateMatrixWorld();
  setFrame(FRAME_ASPECT, 1);
  const still = camera.projectionMatrix.clone().multiply(camera.matrixWorldInverse);

  const lamp = new THREE.Vector3();
  const orb = createOrb(assets.tones, lamp);
  scene.add(createBackdrop(cover), createFloor(cover, assets.floor, still), orb.mesh);

  const orbit = new THREE.Spherical();
  const rest = new THREE.Spherical().setFromVector3(CAMERA_POSITION);

  return {
    scene,
    camera,
    update({ pointerX, pointerY, hover }) {
      // Stationary studio floor & horizon; orb rolls smoothly in place under fixed softboxes
      orbit.set(rest.radius, rest.phi - pointerY * 0.05, 0);
      camera.position.setFromSpherical(orbit);
      camera.lookAt(scene.position);
      orb.mesh.rotation.set(-pointerY * 0.45, pointerX * 0.65, 0);
      orb.uniforms.uHover.value = hover;
    },
    resize(aspect) {
      setFrame(aspect, CARD_ZOOM);
    },
    dispose() {
      disposeSceneResources(scene);
    },
  };
}
