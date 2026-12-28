import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import type { PlateSceneController } from '../StudioEngine';
import { disposeSceneResources } from '../studio-shaders';

export interface BlenderSteeringAssets {
  gltfScene: THREE.Group;
  floorLight: THREE.Texture;
}

let cachedAssetsPromise: Promise<BlenderSteeringAssets> | null = null;

export function loadBlenderSteeringAssets(): Promise<BlenderSteeringAssets> {
  cachedAssetsPromise ??= Promise.all([
    new GLTFLoader().loadAsync('/3d/steering-curve.glb'),
    new THREE.TextureLoader().loadAsync('/3d/steering-table-baked.png'),
  ]).then(([gltf, floorLight]) => {
    floorLight.anisotropy = 4;
    return { gltfScene: gltf.scene, floorLight };
  });
  return cachedAssetsPromise;
}

// The still image this plate reproduces, and the 85mm / 36mm camera it was framed with.
const FRAME = new THREE.Vector2(1200, 630);
const FRAME_ASPECT = FRAME.x / FRAME.y;
const TAN_HALF_WIDTH = 18 / 85;
const CAMERA_POSITION = new THREE.Vector3(0, 1.25, 16.8);
const LOOK_TARGET = new THREE.Vector3(0, -0.14, 0);

const GRAIN = /* glsl */ `
  float hash(vec2 p) {
    vec3 q = fract(vec3(p.xyx) * 0.1031);
    q += dot(q, q.yzx + 33.33);
    return fract((q.x + q.y) * q.z);
  }
`;

const WORLD_VERTEX = /* glsl */ `
  varying vec3 vWorld;
  centroid varying vec3 vNormal;
  centroid varying vec3 vRestNormal;
  void main() {
    vRestNormal = normal;
    vec4 world = modelMatrix * vec4(position, 1.0);
    vWorld = world.xyz;
    vNormal = mat3(modelMatrix) * normal;
    gl_Position = projectionMatrix * viewMatrix * world;
  }
`;

/** Studio wall: luminous left of centre, falling to cool grey on the right. Fitted to the still. */
function createWall() {
  const material = new THREE.ShaderMaterial({
    depthWrite: false,
    depthTest: false,
    uniforms: { uCover: { value: new THREE.Vector2(1, 1) } },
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
      void main() {
        float u = vFrame.x, v = vFrame.y;
        float tone = 0.9722 - 0.0110*v - 0.0049*v*v - 0.0026*v*v*v
          - 0.0150*u + 0.0088*u*v - 0.0213*u*u - 0.0085*u*u*v - 0.0170*u*u*v*v
          + 0.0011*u*u*u + 0.0036*u*u*u*v - 0.0185*u*u*u*u;
        vec3 col = tone + mix(vec3(0.002, 0.0005, -0.002), vec3(-0.0015, 0.0, 0.0015), smoothstep(-0.6, 0.9, u));
        gl_FragColor = vec4(col + (hash(gl_FragCoord.xy) - 0.5) / 200.0, 1.0);
      }
    `,
  });
  const mesh = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), material);
  mesh.frustumCulled = false;
  mesh.renderOrder = -1;
  return { mesh, material };
}

/** Round table: fixed studio lighting grade + baked rest shadow that fades cleanly to live fixed-light shadow. */
function createTableMaterial(floorLight: THREE.Texture, stillViewProjection: THREE.Matrix4) {
  return new THREE.ShaderMaterial({
    side: THREE.DoubleSide,
    uniforms: {
      uFloorLight: { value: floorLight },
      uStill: { value: stillViewProjection },
      uBakedMix: { value: 1.0 },
    },
    vertexShader: WORLD_VERTEX,
    fragmentShader: /* glsl */ `
      uniform sampler2D uFloorLight;
      uniform mat4 uStill;
      uniform float uBakedMix;
      varying vec3 vWorld;
      ${GRAIN}
      void main() {
        // Fixed studio lighting gradient on the stationary tabletop
        vec4 clipFixed = uStill * vec4(vWorld, 1.0);
        vec2 frame = clipFixed.xy / clipFixed.w * vec2(1.0, -1.0);
        float u = clamp(frame.x, -1.0, 1.0), v = clamp(frame.y, 0.18, 1.0);
        float tone = 0.9608 - 0.0586*v - 0.0193*v*v - 0.0350*v*v*v
          - 0.0483*u - 0.0120*u*v + 0.0151*u*v*v - 0.0117*u*v*v*v
          + 0.0003*u*u - 0.0722*u*u*v + 0.0797*u*u*v*v
          - 0.0257*u*u*u + 0.0355*u*u*u*v - 0.0142*u*u*u*u;

        vec2 px = (frame * 0.5 + 0.5) * vec2(${FRAME.x}.0, ${FRAME.y}.0);
        vec2 light = texture2D(uFloorLight, vec2(px.x / ${FRAME.x}.0, 1.0 - (px.y - 430.0) / 200.0)).rg;
        light *= step(430.0, px.y) * uBakedMix;

        vec3 col = tone + mix(vec3(0.0015, 0.0005, -0.0015), vec3(-0.0015, 0.0, 0.0015), smoothstep(-0.6, 0.9, u));
        col -= light.r * vec3(0.152, 0.148, 0.160);
        col += light.g * vec3(0.088, 0.087, 0.080);
        gl_FragColor = vec4(col + (hash(gl_FragCoord.xy) - 0.5) / 200.0, 1.0);
      }
    `,
  });
}

/** Anodised terracotta: dark upper edge, bright ridge, shaded underside + fixed-light turntable shading. */
function createRodMaterial() {
  return new THREE.ShaderMaterial({
    vertexShader: WORLD_VERTEX,
    fragmentShader: /* glsl */ `
      varying vec3 vWorld;
      centroid varying vec3 vNormal;
      centroid varying vec3 vRestNormal;
      const vec3 FIXED_KEY = vec3(-0.56, 0.74, 0.37);
      float studioDiff(vec3 N) {
        return 0.45 + 0.55 * max((dot(N, normalize(FIXED_KEY)) + 0.6) / 1.6, 0.0);
      }
      void main() {
        vec3 N = normalize(vNormal);
        vec3 Nrest = normalize(vRestNormal);
        vec3 V = normalize(cameraPosition - vWorld);
        float h = clamp(N.y, -1.0, 1.0); // -1 underside .. +1 top
        vec3 col = mix(vec3(0.64, 0.29, 0.24), vec3(0.70, 0.28, 0.225), smoothstep(-0.9, 0.1, h));
        col = mix(col, vec3(0.44, 0.115, 0.085), smoothstep(0.35, 0.95, h));
        col += vec3(0.16, 0.19, 0.18) * exp(-pow((h - 0.18) / 0.26, 2.0));
        col += vec3(0.10, 0.08, 0.07) * pow(1.0 - max(dot(N, V), 0.0), 4.0);
        col *= clamp(studioDiff(N) / max(studioDiff(Nrest), 0.25), 0.80, 1.22);
        // the dark glass rims reflect in the metal where the rod passes them
        float rims = exp(-pow((vWorld.x - 0.558) / 0.022, 2.0)) + 0.55 * exp(-pow((vWorld.x + 0.545) / 0.03, 2.0));
        gl_FragColor = vec4(col * (1.0 - 0.6 * rims), 1.0);
      }
    `,
  });
}

/**
 * Sandblasted glass band with polished rims. The mesh carries which surface a fragment is on
 * (face, near rim, far rim, cut end) and the studio tone at that point of the ribbon.
 */
function createGlassMaterial(rodStart: THREE.Vector3, rodEnd: THREE.Vector3) {
  return new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    uniforms: {
      uRodStart: { value: rodStart },
      uRodDir: { value: rodEnd.clone().sub(rodStart).normalize() },
      uRestEye: { value: CAMERA_POSITION },
    },
    vertexShader: /* glsl */ `
      varying vec2 vSurface;
      varying vec2 vTone;
      varying vec3 vWorld;
      centroid varying vec3 vNormal;
      centroid varying vec3 vRestNormal;
      varying vec3 vLocal;
      void main() {
        vSurface = uv;
        vTone = uv1;
        vLocal = position;
        vRestNormal = normal;
        vec4 world = modelMatrix * vec4(position, 1.0);
        vWorld = world.xyz;
        vNormal = mat3(modelMatrix) * normal;
        gl_Position = projectionMatrix * viewMatrix * world;
      }
    `,
    fragmentShader: /* glsl */ `
      uniform vec3 uRodStart;
      uniform vec3 uRodDir;
      uniform vec3 uRestEye;
      varying vec2 vSurface;
      varying vec2 vTone;
      varying vec3 vWorld;
      centroid varying vec3 vNormal;
      centroid varying vec3 vRestNormal;
      varying vec3 vLocal;
      ${GRAIN}

      const vec3 FIXED_KEY = vec3(-0.56, 0.74, 0.37);
      const vec3 FIXED_RIM = vec3(0.68, 0.48, -0.28);

      float fixedStudioSpec(vec3 N, vec3 view, float power) {
        vec3 H1 = normalize(view + normalize(FIXED_KEY));
        vec3 H2 = normalize(view + normalize(FIXED_RIM));
        return pow(max(abs(dot(N, H1)), 0.0), power) + 0.55 * pow(max(abs(dot(N, H2)), 0.0), power * 0.75);
      }

      float studioDiff(vec3 N) {
        return 0.48 + 0.52 * max((abs(dot(N, normalize(FIXED_KEY))) + 0.4) / 1.4, 0.0);
      }

      vec3 glassTint(float tone) {
        // slate in the rims, cool silver in the mids, warm ivory in the lights
        vec3 tint = mix(vec3(0.006, 0.002, -0.010), vec3(-0.001, 0.0, 0.001), smoothstep(0.3, 0.8, tone));
        return tone + mix(tint, vec3(0.0015, 0.0005, -0.002), smoothstep(0.86, 0.95, tone));
      }

      void main() {
        vec3 N = normalize(vNormal);
        vec3 ray = normalize(vWorld - cameraPosition);
        float facing = abs(dot(N, ray));
        float across = vSurface.x;
        float rimTone = vTone.x;

        vec3 col;
        float alpha;
        if (vSurface.y > 2.5) {
          // cut end: pale green, the colour of glass seen through its length
          col = mix(vec3(0.60, 0.66, 0.64), vec3(0.76, 0.80, 0.785), smoothstep(0.1, 0.8, across));
          alpha = 0.97;
        } else if (vSurface.y > 0.5) {
          // polished rim: dark core of total internal reflection easing into lighter bevels,
          // with a white glint along the outside of the band
          vec3 thickness = dFdx(across) * dFdx(vWorld) + dFdy(across) * dFdy(vWorld);
          float side = smoothstep(-0.35, 0.35, dot(normalize(thickness), ray));
          float outer = mix(1.0 - across, across, side);
          float bevel = smoothstep(0.35, 1.0, abs(across - 0.5) * 2.0);
          float tone = min(rimTone + 0.13 + 0.30 * bevel * smoothstep(0.45, 0.8, facing), 0.88);
          tone = mix(tone, 0.975, 0.8 * smoothstep(0.80, 0.96, outer));
          // World-fixed softbox glint sweeping along the polished glass rim as the sculpture turns (0 at rest)
          vec3 Nrest = normalize(vRestNormal);
          vec3 restView = normalize(uRestEye - vLocal);
          float rimSpec = fixedStudioSpec(N, -ray, 48.0) - fixedStudioSpec(Nrest, restView, 48.0);
          tone = clamp(tone + 0.24 * rimSpec, 0.0, 0.99);
          col = glassTint(tone);
          alpha = 0.97;
        } else {
          float edge = min(across, 1.0 - across);
          float aa = fwidth(across);

          // satin face: studio tone, falling off as the band rolls away, plus sandblast grain
          float tone = vTone.y;
          tone += 0.030 * (0.5 - across); // light falls off across the band
          tone -= 0.05 * pow(1.0 - facing, 3.0);
          tone -= 0.040 * exp(-pow((across - 0.82) / 0.030, 2.0)); // the back edge seen through the band
          // World-fixed studio softboxes: diffuse wrap + specular sweep as the ribbon turns (0 at rest)
          vec3 Nrest = normalize(vRestNormal);
          vec3 restView = normalize(uRestEye - vLocal);
          float diffRatio = clamp(studioDiff(N) / max(studioDiff(Nrest), 0.25), 0.84, 1.16);
          tone *= mix(1.0, diffRatio, 0.65);
          float faceSpec = fixedStudioSpec(N, -ray, 16.0) - fixedStudioSpec(Nrest, restView, 16.0);
          tone += 0.18 * faceSpec;
          float grain = hash(floor(vLocal.xy * 230.0) + floor(vLocal.z * 230.0) * 17.0) - 0.5;
          tone += grain * 0.018;

          // light trapped behind the bevel, then the rim itself refracted into the face
          tone += 0.05 * smoothstep(0.03, 0.06, edge) * (1.0 - smoothstep(0.06, 0.20, edge));
          // the far rim refracts into the face as a thin line; the near one only where its own
          // surface is foreshortened
          vec3 width = normalize(dFdx(across) * dFdx(vWorld) + dFdy(across) * dFdy(vWorld));
          float hidden = 1.0 - smoothstep(0.35, 0.85, abs(dot(width, ray)));
          float line = 1.0 - smoothstep(0.022, 0.022 + max(aa, 0.03), 1.0 - across);
          line = max(line, hidden * (1.0 - smoothstep(0.025, 0.025 + max(aa, 0.03), across)));
          col = glassTint(mix(min(tone, 0.985), min(rimTone + 0.13, 0.84), line));
          // the front bands diffuse what is behind them completely, the back ones only partly
          alpha = mix(mix(0.86, 0.975, smoothstep(-0.35, 0.15, vLocal.z)), 0.97, line);

          // the rod behind frosted glass: the further behind, the wider and fainter it spreads
          vec3 toRod = vWorld - uRodStart;
          vec3 side = cross(ray, uRodDir);
          float sideLen = length(side);
          float miss = abs(dot(toRod, side)) / sideLen;
          vec3 gap = cross(toRod, uRodDir);
          float behind = -dot(gap, side) / (sideLen * sideLen);
          if (behind > 0.0) {
            float radius = 0.011;
            float spread = radius + behind * 0.13;
            float stain = radius / spread * exp(-pow(miss / spread, 2.0) - behind * 4.0);
            alpha = mix(alpha, 1.0, 1.0 - smoothstep(radius, radius * 3.0, miss));
            col = mix(col, vec3(0.80, 0.42, 0.37), 0.85 * stain * (1.0 - line));
          }
        }
        gl_FragColor = vec4(col, alpha);
      }
    `,
  });
}

/** Draws the ribbon back to front by reordering its triangles for the current view. */
function createDepthSorter(mesh: THREE.Mesh) {
  const geometry = mesh.geometry;
  const position = geometry.getAttribute('position');
  const index = geometry.getIndex() as THREE.BufferAttribute;
  const source = index.array.slice();
  const count = source.length / 3;
  const centers = new Float32Array(source.length);
  for (let i = 0; i < source.length; i++) {
    const t = Math.floor(i / 3) * 3;
    centers[t] += position.getX(source[i]) / 3;
    centers[t + 1] += position.getY(source[i]) / 3;
    centers[t + 2] += position.getZ(source[i]) / 3;
  }
  const depth = new Float32Array(count);
  const order = Uint32Array.from({ length: count }, (_, i) => i);
  const eye = new THREE.Vector3();

  return (camera: THREE.Camera) => {
    mesh.updateWorldMatrix(true, false);
    mesh.worldToLocal(eye.copy(camera.position));
    for (let t = 0; t < count; t++) {
      depth[t] = Math.hypot(
        centers[t * 3] - eye.x,
        centers[t * 3 + 1] - eye.y,
        centers[t * 3 + 2] - eye.z
      );
    }
    order.sort((a, b) => depth[b] - depth[a]);
    for (let i = 0; i < count; i++) {
      index.array[i * 3] = source[order[i] * 3];
      index.array[i * 3 + 1] = source[order[i] * 3 + 1];
      index.array[i * 3 + 2] = source[order[i] * 3 + 2];
    }
    index.needsUpdate = true;
  };
}

/**
 * Real-time version of the "Steering Along a Curve" still: an entangled frosted-glass ribbon
 * around a terracotta rod. Geometry and floor light come from build_steering.py (Blender),
 * which works in the pixel space of the still, so the rest pose lines up with it.
 */
export function createBlenderSteeringPlate(
  _renderer: THREE.WebGLRenderer,
  assets: BlenderSteeringAssets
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
  const stillViewProjection = camera.projectionMatrix.clone().multiply(camera.matrixWorldInverse);

  const wall = createWall();
  scene.add(wall.mesh);

  const model = assets.gltfScene.clone(true);
  scene.add(model);
  model.updateMatrixWorld(true);
  const ribbon = model.getObjectByName('HelixRibbon') as THREE.Mesh;
  const rod = model.getObjectByName('SteeringRod') as THREE.Mesh;
  const table = model.getObjectByName('StudioTabletop') as THREE.Mesh;

  // The rod is straight, rising to the right and away, so its end points are box corners.
  const { min, max } = new THREE.Box3().setFromObject(rod);
  const restRodStart = new THREE.Vector3(min.x, min.y, max.z);
  const restRodDir = new THREE.Vector3(max.x, max.y, min.z).sub(restRodStart).normalize();

  ribbon.geometry = ribbon.geometry.clone(); // the sorter rewrites the index
  const glassMat = createGlassMaterial(restRodStart.clone(), new THREE.Vector3(max.x, max.y, min.z));
  ribbon.material = glassMat;
  ribbon.castShadow = true;
  ribbon.renderOrder = 2;
  rod.material = createRodMaterial();
  rod.castShadow = true;
  rod.renderOrder = 1;
  const tableMat = createTableMaterial(assets.floorLight, stillViewProjection);
  table.material = tableMat;
  table.renderOrder = -1;

  // Fixed upper-left studio softbox casting a silky Gaussian-blurred VSM shadow onto the stationary table
  const keyLight = new THREE.DirectionalLight(0xffffff, 1.0);
  keyLight.position.set(-5.6, 5.4, 1.2);
  keyLight.castShadow = true;
  keyLight.shadow.mapSize.set(1024, 1024);
  keyLight.shadow.camera.near = 2;
  keyLight.shadow.camera.far = 16;
  keyLight.shadow.camera.left = -3.2;
  keyLight.shadow.camera.right = 3.2;
  keyLight.shadow.camera.top = 3.2;
  keyLight.shadow.camera.bottom = -3.2;
  keyLight.shadow.radius = 11;
  keyLight.shadow.blurSamples = 20;
  keyLight.shadow.bias = -0.0008;
  scene.add(keyLight);

  const liveShadowMat = new THREE.ShadowMaterial({
    opacity: 0.0,
    depthWrite: false,
    depthTest: true,
    polygonOffset: true,
    polygonOffsetFactor: -1,
    polygonOffsetUnits: -1,
  });
  const liveShadowTable = new THREE.Mesh(table.geometry, liveShadowMat);
  liveShadowTable.position.copy(table.position);
  liveShadowTable.rotation.copy(table.rotation);
  liveShadowTable.scale.copy(table.scale);
  liveShadowTable.receiveShadow = true;
  liveShadowTable.renderOrder = 0;
  table.parent?.add(liveShadowTable);

  // Mount ribbon + rod on a turntable pivot so the sculpture physically turns under fixed studio lights
  const turntable = new THREE.Group();
  model.add(turntable);
  turntable.add(ribbon);
  turntable.add(rod);

  const sortRibbon = createDepthSorter(ribbon);
  const yAxis = new THREE.Vector3(0, 1, 0);

  return {
    scene,
    camera,
    update({ pointerX, pointerY, hover }) {
      const turnY = pointerX * 0.28;
      turntable.rotation.y = turnY;
      ribbon.rotation.set(pointerY * 0.05, 0, 0);

      // Keep camera horizontally fixed (stationary table & horizon!), gentle vertical tilt + dolly
      const radius = CAMERA_POSITION.z - hover * 0.55;
      camera.position.set(0, CAMERA_POSITION.y + pointerY * 0.24, radius);
      camera.lookAt(LOOK_TARGET);

      // Keep refracted terracotta rod stain locked to the turning sculpture
      (glassMat.uniforms.uRodStart.value as THREE.Vector3).copy(restRodStart).applyAxisAngle(yAxis, turnY);
      (glassMat.uniforms.uRodDir.value as THREE.Vector3).copy(restRodDir).applyAxisAngle(yAxis, turnY);

      // Crossfade from exact baked rest shadow -> true live VSM cast shadow from the fixed light
      const turnBlend = THREE.MathUtils.smoothstep(Math.abs(turnY) + Math.abs(pointerY) * 0.05, 0.0, 0.06);
      tableMat.uniforms.uBakedMix.value = 1.0 - turnBlend;
      liveShadowMat.opacity = 0.16 * turnBlend;

      sortRibbon(camera);
    },
    resize(aspect) {
      setFrame(aspect);
      wall.material.uniforms.uCover.value.set(
        Math.min(1, aspect / FRAME_ASPECT),
        Math.min(1, FRAME_ASPECT / aspect)
      );
    },
    dispose() {
      liveShadowMat.dispose();
      disposeSceneResources(scene);
    },
  };
}
