import * as THREE from 'three';

/**
 * High-key architectural studio PMREM environment map (~2ms bake, 0 network bytes).
 * Bright white cyclorama softboxes + calibrated dark negative-fill strips so
 * glass and machined metal pick up crisp photographic contrast without turning muddy grey.
 */
export function createStudioEnvironment(renderer: THREE.WebGLRenderer): THREE.Texture {
  const pmrem = new THREE.PMREMGenerator(renderer);
  pmrem.compileEquirectangularShader();

  const envScene = new THREE.Scene();
  envScene.background = new THREE.Color(0xfbfbfa);

  const addPanel = (
    color: number,
    intensity: number,
    pos: [number, number, number],
    rot: [number, number, number],
    scale: [number, number, number]
  ) => {
    const geo = new THREE.PlaneGeometry(1, 1);
    const mat = new THREE.MeshBasicMaterial({
      color: new THREE.Color(color).multiplyScalar(intensity),
      side: THREE.DoubleSide,
    });
    const mesh = new THREE.Mesh(geo, mat);
    mesh.position.set(...pos);
    mesh.rotation.set(...rot);
    mesh.scale.set(...scale);
    envScene.add(mesh);
  };

  // Broad luminous overhead softbox
  addPanel(0xffffff, 2.6, [0, 9, 1], [Math.PI / 2, 0, 0], [18, 14, 1]);
  // Left-top warm key softbox
  addPanel(0xfffefb, 2.2, [-10, 6, 4], [0, Math.PI / 2.5, 0], [10, 12, 1]);
  // Right fill strip
  addPanel(0xf7f9fc, 1.8, [10, 5, 2], [0, -Math.PI / 2.5, 0], [9, 12, 1]);
  // Subtle negative-fill edge flags for crisp metallic/glass highlights
  addPanel(0x282b30, 1.0, [-9, -1, -7], [0, Math.PI / 4, 0], [5, 8, 1]);
  addPanel(0x30343a, 1.0, [9, -1, -6], [0, -Math.PI / 4, 0], [5, 8, 1]);
  // Pure white floor bounce
  addPanel(0xffffff, 1.6, [0, -7, 0], [-Math.PI / 2, 0, 0], [28, 28, 1]);

  const rt = pmrem.fromScene(envScene, 0.035);

  envScene.traverse((obj) => {
    if (obj instanceof THREE.Mesh) {
      obj.geometry.dispose();
      if (Array.isArray(obj.material)) {
        obj.material.forEach((m) => m.dispose());
      } else {
        obj.material.dispose();
      }
    }
  });
  pmrem.dispose();

  return rt.texture;
}

const STUDIO_GLASS_VERTEX = /* glsl */ `
  varying vec3 vWorldPos;
  varying vec3 vWorldNormal;
  varying vec3 vViewNormal;

  void main() {
    vec4 wp = modelMatrix * vec4(position, 1.0);
    vWorldPos = wp.xyz;
    vWorldNormal = normalize(mat3(modelMatrix) * normal);
    vViewNormal = normalize(normalMatrix * normal);
    gl_Position = projectionMatrix * viewMatrix * wp;
  }
`;

const STUDIO_GLASS_FRAGMENT = /* glsl */ `
  uniform vec3 uBodyColor;
  uniform vec3 uEdgeColor;
  uniform vec3 uKeyDir;
  uniform vec3 uRimDir;
  uniform float uCenterAlpha;
  uniform float uEdgeAlpha;
  uniform float uEdgePower;
  uniform float uFrost;
  uniform float uSpecStrength;
  uniform float uQuality;
  uniform float uIsBackFace;

  varying vec3 vWorldPos;
  varying vec3 vWorldNormal;
  varying vec3 vViewNormal;

  void main() {
    vec3 N = normalize(vWorldNormal);
    if (!gl_FrontFacing) N = -N;
    vec3 V = normalize(cameraPosition - vWorldPos);
    float ndotv = clamp(dot(N, V), 0.0, 1.0);

    // Grazing Fresnel rim — gives white-on-white glass its crisp architectural silhouette
    float rim = pow(1.0 - ndotv, uEdgePower);
    float thinRim = pow(1.0 - ndotv, 4.5);

    // Soft top-to-bottom studio gradient (bright overhead softbox, gently shaded underside)
    float hemi = N.y * 0.5 + 0.5;
    vec3 keyL = normalize(uKeyDir);
    vec3 rimL = normalize(uRimDir);
    float ndotl = max(dot(N, keyL), 0.0);

    // Luminous satin-frosted alabaster body
    vec3 base = uBodyColor * mix(0.89, 1.02, hemi) * (0.91 + 0.09 * ndotl);

    // Silvery-cool architectural glass edge darkening (refraction + internal reflection)
    vec3 col = mix(base, uEdgeColor, rim * mix(0.88, 0.65, uFrost));

    // Crisp studio softbox specular reflections
    vec3 H1 = normalize(keyL + V);
    vec3 H2 = normalize(rimL + V);
    float specExp = mix(110.0, 22.0, uFrost);
    float spec1 = pow(max(dot(N, H1), 0.0), specExp) * uSpecStrength;
    float spec2 = pow(max(dot(N, H2), 0.0), specExp * 0.65) * (uSpecStrength * 0.55);

    // Bright hairline outer grazing highlight (characteristic of bevelled glass edges)
    float bevelGlint = thinRim * smoothstep(0.1, 0.9, hemi) * 0.28 * uQuality;

    col += vec3(1.0, 0.998, 0.995) * (spec1 + spec2 + bevelGlint);

    // Back-face pass is slightly softer/more translucent so overlapping glass coils read cleanly
    float alpha = mix(uCenterAlpha, uEdgeAlpha, pow(1.0 - ndotv, mix(1.35, 1.85, uFrost)));
    if (uIsBackFace > 0.5) {
      col = mix(col, uEdgeColor * 1.06, 0.18);
      alpha *= 0.52;
    }

    // Gentle highlight rolloff to prevent harsh clipping
    col = min(col, vec3(0.995));
    gl_FragColor = vec4(col, clamp(alpha, 0.0, 0.97));
  }
`;

export function createStudioGlassMaterial(opts: {
  bodyColor?: THREE.ColorRepresentation;
  edgeColor?: THREE.ColorRepresentation;
  centerAlpha: number;
  edgeAlpha: number;
  edgePower?: number;
  frost: number;
  specStrength?: number;
  side?: THREE.Side;
  depthWrite?: boolean;
}): THREE.ShaderMaterial {
  const isBack = opts.side === THREE.BackSide;
  return new THREE.ShaderMaterial({
    vertexShader: STUDIO_GLASS_VERTEX,
    fragmentShader: STUDIO_GLASS_FRAGMENT,
    transparent: true,
    depthWrite: opts.depthWrite ?? false,
    side: opts.side ?? THREE.FrontSide,
    uniforms: {
      uBodyColor: { value: new THREE.Color(opts.bodyColor ?? 0xf7f8f9) },
      uEdgeColor: { value: new THREE.Color(opts.edgeColor ?? 0x8f949a) },
      uKeyDir: { value: new THREE.Vector3(-0.45, 0.85, 0.45).normalize() },
      uRimDir: { value: new THREE.Vector3(0.65, 0.58, 0.35).normalize() },
      uCenterAlpha: { value: opts.centerAlpha },
      uEdgeAlpha: { value: opts.edgeAlpha },
      uEdgePower: { value: opts.edgePower ?? 2.1 },
      uFrost: { value: opts.frost },
      uSpecStrength: { value: opts.specStrength ?? 0.52 },
      uQuality: { value: 1.0 },
      uIsBackFace: { value: isBack ? 1.0 : 0.0 },
    },
  });
}

/**
 * Generates a subtle warm-veined white Carrara marble canvas texture (~2ms, 0 network bytes).
 */
export function createCarraraMarbleTexture(): THREE.CanvasTexture {
  const size = 512;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    const img = ctx.createImageData(size, size);
    const d = img.data;

    const hash = (x: number, y: number) => {
      const n = Math.sin(x * 127.1 + y * 311.7) * 43758.5453123;
      return n - Math.floor(n);
    };
    const noise = (x: number, y: number) => {
      const ix = Math.floor(x);
      const iy = Math.floor(y);
      const fx = x - ix;
      const fy = y - iy;
      const ux = fx * fx * (3 - 2 * fx);
      const uy = fy * fy * (3 - 2 * fy);
      const a = hash(ix, iy);
      const b = hash(ix + 1, iy);
      const c = hash(ix, iy + 1);
      const e = hash(ix + 1, iy + 1);
      return a + (b - a) * ux + (c - a) * uy + (a - b - c + e) * ux * uy;
    };
    const fbm = (x: number, y: number) => {
      let v = 0;
      let amp = 0.5;
      for (let i = 0; i < 4; i++) {
        v += amp * noise(x, y);
        x = x * 2.02 + 13.7;
        y = y * 2.02 + 5.9;
        amp *= 0.5;
      }
      return v;
    };

    for (let y = 0; y < size; y++) {
      for (let x = 0; x < size; x++) {
        const u = (x / size) * 2.6;
        const v = (y / size) * 2.6;
        const warp = fbm(u * 1.2, v * 1.2) * 2.4;
        const n = fbm(u + warp, v + warp * 0.75);
        const vein1 = Math.pow(1 - Math.abs(Math.sin(u * 1.5 + v * 1.1 + n * 3.6)), 8);
        const vein2 = Math.pow(1 - Math.abs(Math.sin(u * 2.8 - v * 2.0 + n * 4.8)), 12) * 0.4;
        const vein = Math.min(1, vein1 * 0.36 + vein2 * 0.22);

        const idx = (y * size + x) * 4;
        // Bright warm alabaster marble with delicate warm-taupe veining
        d[idx] = Math.round(244 - vein * 56);
        d[idx + 1] = Math.round(242 - vein * 60);
        d[idx + 2] = Math.round(238 - vein * 66);
        d[idx + 3] = 255;
      }
    }
    ctx.putImageData(img, 0, 0);
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.anisotropy = 4;
  return tex;
}

const KNURLED_TRACK_VERTEX = /* glsl */ `
  varying vec2 vUv;
  varying vec3 vWorldNormal;
  varying vec3 vWorldPos;

  void main() {
    vUv = uv;
    vec4 wp = modelMatrix * vec4(position, 1.0);
    vWorldPos = wp.xyz;
    vWorldNormal = normalize(mat3(modelMatrix) * normal);
    gl_Position = projectionMatrix * viewMatrix * wp;
  }
`;

const KNURLED_TRACK_FRAGMENT = /* glsl */ `
  varying vec2 vUv;
  varying vec3 vWorldNormal;
  varying vec3 vWorldPos;

  void main() {
    vec3 N = normalize(vWorldNormal);
    vec3 V = normalize(cameraPosition - vWorldPos);
    vec3 L = normalize(vec3(-0.35, 0.85, 0.5));

    // Crisp fine-toothed machined radial knurling along the ring circumference
    float tooth = sin(vUv.x * 6.2831853 * 135.0);
    float ridge = smoothstep(-0.35, 0.45, tooth);

    // Subtle recessed rail borders on the outer edges of the metal band
    float edgeRail = smoothstep(0.0, 0.16, vUv.y) * smoothstep(1.0, 0.84, vUv.y);
    float pattern = mix(0.72, ridge, edgeRail);

    vec3 darkGroove = vec3(0.24, 0.25, 0.27);
    vec3 brightTooth = vec3(0.76, 0.78, 0.81);
    vec3 col = mix(darkGroove, brightTooth, pattern);

    vec3 H = normalize(L + V);
    float spec = pow(max(dot(N, H), 0.0), 32.0) * (0.18 + 0.32 * pattern);
    float ndotl = max(dot(N, L), 0.0) * 0.4 + 0.65;

    col = col * ndotl + vec3(spec);
    gl_FragColor = vec4(clamp(col, 0.0, 1.0), 1.0);
  }
`;

export function createKnurledTrackMaterial(): THREE.ShaderMaterial {
  return new THREE.ShaderMaterial({
    vertexShader: KNURLED_TRACK_VERTEX,
    fragmentShader: KNURLED_TRACK_FRAGMENT,
  });
}

const CYCLORAMA_FLOOR_VERTEX = /* glsl */ `
  varying vec2 vUv;
  varying vec3 vWorldPos;

  void main() {
    vUv = uv;
    vec4 wp = modelMatrix * vec4(position, 1.0);
    vWorldPos = wp.xyz;
    gl_Position = projectionMatrix * viewMatrix * wp;
  }
`;

const STEERING_TABLE_FRAGMENT = /* glsl */ `
  uniform float uTime;
  uniform vec2 uTilt;
  uniform float uQuality;

  varying vec2 vUv;
  varying vec3 vWorldPos;

  void main() {
    // Pure white bright studio infinity backdrop blending gently into a curved tabletop
    vec2 p = vWorldPos.xz;

    // Gentle studio tabletop luminance gradient (slightly warmer/softer grey in foreground)
    float distZ = clamp((vWorldPos.z + 3.0) / 7.2, 0.0, 1.0);
    float radial = smoothstep(3.0, 10.0, length(p));
    vec3 tableBase = mix(vec3(0.968, 0.968, 0.965), vec3(0.875, 0.875, 0.872), distZ * 0.88);
    vec3 col = mix(tableBase, vec3(0.985, 0.985, 0.983), radial * 0.65);

    // 1. Multi-ring elliptical shadow cast by the glass helix (shifted slightly right-of-center)
    vec2 sp = (p - vec2(0.55, 0.15) - uTilt * vec2(0.18, 0.1)) / vec2(1.55, 0.56);
    float r = length(sp);
    float shadowEnv = exp(-r * r * 1.35);

    // Concentric coiled ribbon shadow bands matching the overhead glass coils
    float ring1 = exp(-pow(r - 0.52, 2.0) * 18.0);
    float ring2 = exp(-pow(r - 0.82, 2.0) * 14.0);
    float ring3 = exp(-pow(r - 0.24, 2.0) * 16.0);
    float ringShadow = (ring1 * 0.52 + ring2 * 0.46 + ring3 * 0.38 + shadowEnv * 0.5) * smoothstep(1.5, 0.2, r);

    // 2. Luminous caustic light arcs focused through the glass coils onto the left/center table
    vec2 cp = (p - vec2(-0.15, 0.12) - uTilt * vec2(0.22, 0.12)) / vec2(1.3, 0.52);
    float cr = length(cp);
    float ca = atan(cp.y, cp.x);
    float phase = uTime * 0.4 + uTilt.x * 0.9;
    float arc1 = pow(sin(cr * 11.0 - ca * 2.0 + phase) * 0.5 + 0.5, 4.0);
    float arc2 = pow(sin(cr * 8.5 + ca * 3.0 - phase * 0.6) * 0.5 + 0.5, 4.0);
    float causticEnv = exp(-cr * cr * 1.55) * smoothstep(1.35, 0.1, cr);
    float caustic = (arc1 * 0.72 + arc2 * 0.6) * causticEnv;

    // Bright caustic rim inside the main shadow too (refracted light passing through glass)
    float innerCaustic = pow(sin(r * 13.0 + atan(sp.y, sp.x) * 2.0 + phase) * 0.5 + 0.5, 4.5) * shadowEnv;

    col -= vec3(ringShadow * 0.22);
    col += vec3(1.0, 0.998, 0.992) * (caustic * 0.14 + innerCaustic * 0.11) * mix(0.7, 1.0, uQuality);

    gl_FragColor = vec4(clamp(col, 0.0, 1.0), 1.0);
  }
`;

export function createSteeringTableMaterial(): THREE.ShaderMaterial {
  return new THREE.ShaderMaterial({
    vertexShader: CYCLORAMA_FLOOR_VERTEX,
    fragmentShader: STEERING_TABLE_FRAGMENT,
    uniforms: {
      uTime: { value: 0 },
      uTilt: { value: new THREE.Vector2(0, 0) },
      uQuality: { value: 1.0 },
    },
  });
}

const SOFT_CONTACT_SHADOW_VERTEX = /* glsl */ `
  varying vec2 vUv;
  void main() {
    vUv = uv;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  }
`;

const SOFT_CONTACT_SHADOW_FRAGMENT = /* glsl */ `
  uniform float uOpacity;
  uniform float uFalloff;
  varying vec2 vUv;

  void main() {
    vec2 p = (vUv - 0.5) * 2.0;
    // Soft diamond / rounded-box contact shadow under the rotated marble plinth
    vec2 q = abs(p) - vec2(0.62, 0.62);
    float d = length(max(q, 0.0)) + min(max(q.x, q.y), 0.0);
    float alpha = exp(-max(d, 0.0) * uFalloff) * smoothstep(0.45, -0.05, d) * uOpacity;
    gl_FragColor = vec4(vec3(0.28, 0.27, 0.26), clamp(alpha, 0.0, 0.55));
  }
`;

export function createDiamondContactShadowMaterial(opacity = 0.26, falloff = 5.5): THREE.ShaderMaterial {
  return new THREE.ShaderMaterial({
    vertexShader: SOFT_CONTACT_SHADOW_VERTEX,
    fragmentShader: SOFT_CONTACT_SHADOW_FRAGMENT,
    transparent: true,
    depthWrite: false,
    uniforms: {
      uOpacity: { value: opacity },
      uFalloff: { value: falloff },
    },
  });
}

const RING_AO_FRAGMENT = /* glsl */ `
  uniform float uOpacity;
  varying vec2 vUv;

  void main() {
    vec2 p = (vUv - 0.5) * 2.0;
    // Soft twin-lobed ambient occlusion directly under the two bottom glass rings on the marble
    float l1 = length((p - vec2(-0.34, 0.05)) * vec2(1.4, 2.2));
    float l2 = length((p - vec2(0.34, 0.05)) * vec2(1.4, 2.2));
    float center = length((p - vec2(0.0, -0.06)) * vec2(1.3, 1.8));
    float ao = (exp(-l1 * l1 * 2.6) + exp(-l2 * l2 * 2.6) + exp(-center * center * 2.4) * 0.65);
    gl_FragColor = vec4(vec3(0.32, 0.31, 0.30), clamp(ao * uOpacity, 0.0, 0.35));
  }
`;

export function createRingMarbleAOMaterial(opacity = 0.19): THREE.ShaderMaterial {
  return new THREE.ShaderMaterial({
    vertexShader: SOFT_CONTACT_SHADOW_VERTEX,
    fragmentShader: RING_AO_FRAGMENT,
    transparent: true,
    depthWrite: false,
    uniforms: {
      uOpacity: { value: opacity },
    },
  });
}

export function disposeSceneResources(scene: THREE.Scene): void {
  const geometries = new Set<THREE.BufferGeometry>();
  const materials = new Set<THREE.Material>();
  const textures = new Set<THREE.Texture>();

  scene.traverse((object) => {
    if (object instanceof THREE.Mesh) {
      geometries.add(object.geometry);
      const mats = Array.isArray(object.material) ? object.material : [object.material];
      for (const mat of mats) {
        materials.add(mat);
        for (const value of Object.values(mat)) {
          if (value instanceof THREE.Texture && value !== scene.environment) {
            textures.add(value);
          }
        }
      }
    }
    if (object instanceof THREE.DirectionalLight) {
      object.shadow.dispose();
    }
  });

  geometries.forEach((g) => g.dispose());
  materials.forEach((m) => m.dispose());
  textures.forEach((t) => t.dispose());
  scene.clear();
}
