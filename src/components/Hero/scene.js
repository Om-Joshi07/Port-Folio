import * as THREE from "three";
import { climbAt, eruptionAt } from "./timeline";

// Keep in step with 3d/terrain.py.
const GRID = 448;
const SIZE = 40;
const LAVA_SIZE = 12;
const VENT = new THREE.Vector2((0.476 - 0.5) * SIZE, (0.4 - 0.5) * SIZE);

const TOP = 5.35; // height scale; puts the crater just under the name
const SUMMIT = 5.1;
const FOG = new THREE.Color("#4b545f").convertLinearToSRGB();

const terrainVertex = /* glsl */ `
  varying vec2 vUv;
  varying vec3 vWorld;
  void main() {
    vUv = uv;
    vWorld = position;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  }
`;

// Light is baked into two maps (moon left / moon right); blending them moves
// the moon. Colours are authored in display space, so nothing is converted.
const terrainFragment = /* glsl */ `
  uniform sampler2D uMoonA, uMoonB, uLava;
  uniform float uMoon, uRise, uTime, uErupt;
  uniform vec3 uFog;
  uniform vec2 uVent;
  varying vec2 vUv;
  varying vec3 vWorld;

  float hash(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
  float noise(vec2 p) {
    vec2 i = floor(p), f = fract(p);
    f = f * f * (3.0 - 2.0 * f);
    return mix(mix(hash(i), hash(i + vec2(1, 0)), f.x),
               mix(hash(i + vec2(0, 1)), hash(i + vec2(1, 1)), f.x), f.y);
  }

  // Temperature to colour: crust, deep red, orange-red, yellow-white.
  vec3 molten(float t) {
    vec3 c = mix(vec3(0.05, 0.02, 0.02), vec3(0.62, 0.07, 0.02), smoothstep(0.05, 0.35, t));
    c = mix(c, vec3(1.0, 0.31, 0.08), smoothstep(0.3, 0.62, t));
    return mix(c, vec3(1.0, 0.83, 0.5), smoothstep(0.68, 1.05, t));
  }

  void main() {
    float a = texture2D(uMoonA, vUv).r;
    float b = texture2D(uMoonB, vUv).r;
    float lit = mix(a, b, uMoon) * mix(0.25, 1.0, uRise);
    vec3 color = mix(vec3(0.03, 0.038, 0.05), vec3(0.93, 0.95, 0.97), smoothstep(0.12, 0.98, lit));

    float dist = distance(vWorld, cameraPosition);
    float haze = 1.0 - exp(-pow(dist * 0.030, 2.4));
    color = mix(color, uFog * mix(0.45, 1.0, uRise), haze);

    // Mist pooled in the valleys, drifting slowly.
    vec2 p = vWorld.xz * 0.32 + vec2(uTime * 0.05, uTime * 0.018);
    float drift = noise(p) * 0.6 + noise(p * 2.3 - uTime * 0.03) * 0.4;
    float mist = smoothstep(2.1 + drift * 1.3, 0.1, vWorld.y) * smoothstep(5.0, 15.0, dist);
    color = mix(color, uFog * 1.12 * mix(0.45, 1.0, uRise), mist * (0.35 + 0.5 * drift));

    // Lava runs down baked channels behind an advancing front.
    vec2 fromVent = vWorld.xz - uVent;
    vec2 lavaUv = vec2(fromVent.x, -fromVent.y) / ${LAVA_SIZE.toFixed(1)} + 0.5;
    if (all(greaterThan(lavaUv, vec2(0.0))) && all(lessThan(lavaUv, vec2(1.0)))) {
      vec3 flow = texture2D(uLava, lavaUv).rgb;
      float front = uErupt * 1.12;
      float reached = smoothstep(front, front - 0.12, flow.g) * step(0.002, uErupt);
      float r = length(fromVent);

      float grain = noise(vWorld.xz * 7.0 - normalize(fromVent + 1e-4) * uTime * 0.75);
      float fine = noise(vWorld.xz * 19.0 - normalize(fromVent + 1e-4) * uTime * 1.3);
      float heat = (0.55 + 0.45 * grain + 0.22 * fine) * mix(1.02, 0.7, flow.g);
      heat *= mix(0.45, 1.0, smoothstep(0.3, 0.95, flow.r)); // crusted edges
      float body = smoothstep(0.25, 0.7, flow.r + (grain - 0.5) * 0.25) * reached;
      color = mix(color, molten(heat), body * smoothstep(0.35, 0.6, r));

      // Light thrown on the rock around it.
      float wake = 0.16 + 0.84 * uErupt;
      float flicker = 0.9 + 0.1 * sin(uTime * 5.1) * sin(uTime * 3.3 + 1.0);
      color += vec3(1.0, 0.26, 0.06) * flow.b * (0.06 + lit * 0.85) * reached * flicker * 0.75;
      color += vec3(1.0, 0.28, 0.07) * smoothstep(1.15, 0.35, r) * wake * flicker * 0.42;

      // The lake: dark plates drifting over bright seams.
      float crack = noise(vWorld.xz * 5.0 + vec2(uTime * 0.13, -uTime * 0.09)) * 0.6
                  + noise(vWorld.xz * 11.0 - uTime * 0.16) * 0.4;
      float seam = 1.0 - smoothstep(0.0, 0.2, abs(crack - 0.5));
      float lake = smoothstep(0.66, 0.46, r);
      color = mix(color, molten(mix(0.3, 0.62, uErupt) + seam * 0.5 * wake), lake);
    }
    gl_FragColor = vec4(min(color, 1.0), 1.0);
  }
`;

// Embers: each follows its own arc out of the crater, over and over.
const emberVertex = /* glsl */ `
  uniform float uTime, uScale, uErupt;
  uniform vec3 uCrater;
  attribute vec3 aSeed;
  attribute vec3 aThrow;
  varying float vHeat;
  varying float vAlpha;
  void main() {
    float life = mix(1.6, 3.6, aSeed.y);
    float t = fract(uTime / life + aSeed.x) * life;
    float power = mix(0.4, 1.0, uErupt);
    vec3 p = uCrater + vec3(aThrow.x, aThrow.y * power, aThrow.z) * t;
    p.y -= 0.62 * t * t;
    p.x += sin(t * 3.0 + aSeed.z * 20.0) * 0.06 * t;
    float age = t / life;
    vHeat = 1.0 - age;
    // More of them are alight the harder it erupts.
    vAlpha = step(aSeed.z, 0.05 + uErupt * 0.95) * smoothstep(0.0, 0.05, age) * smoothstep(1.0, 0.55, age);
    vec4 mv = modelViewMatrix * vec4(p, 1.0);
    gl_PointSize = uScale * mix(0.02, 0.055, aSeed.y * aSeed.y) / -mv.z;
    gl_Position = projectionMatrix * mv;
  }
`;
const emberFragment = /* glsl */ `
  varying float vHeat;
  varying float vAlpha;
  void main() {
    float d = length(gl_PointCoord - 0.5);
    vec3 c = mix(vec3(0.95, 0.16, 0.03), vec3(1.0, 0.78, 0.42), vHeat * vHeat);
    gl_FragColor = vec4(c, smoothstep(0.5, 0.12, d) * vAlpha);
  }
`;

// Smoke: one card behind the rim, lit from below by the crater.
const smokeVertex = /* glsl */ `
  varying vec2 vUv;
  void main() {
    vUv = uv;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  }
`;
const smokeFragment = /* glsl */ `
  uniform float uTime, uErupt, uRise;
  varying vec2 vUv;
  float hash(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
  float noise(vec2 p) {
    vec2 i = floor(p), f = fract(p);
    f = f * f * (3.0 - 2.0 * f);
    return mix(mix(hash(i), hash(i + vec2(1, 0)), f.x),
               mix(hash(i + vec2(0, 1)), hash(i + vec2(1, 1)), f.x), f.y);
  }
  float fbm(vec2 p) {
    float v = 0.0, a = 0.5;
    for (int i = 0; i < 5; i++) { v += a * noise(p); p = p * 2.03 + 7.1; a *= 0.5; }
    return v;
  }
  void main() {
    float y = vUv.y;
    float speed = mix(0.10, 0.22, uErupt);
    vec2 p = vec2((vUv.x - 0.5) * 5.0, y * 4.0 - uTime * speed * 2.0);
    float billow = fbm(p + fbm(p * 1.3 + uTime * 0.05) * 1.1);
    float lean = (vUv.x - 0.5) - y * y * 0.16 - (billow - 0.5) * 0.22 * y;
    float width = mix(0.035, 0.05, uErupt) + y * mix(0.07, 0.17, uErupt);
    float column = exp(-pow(lean / width, 2.0));
    float density = column * smoothstep(0.22, 0.75, billow + 0.14);
    density *= smoothstep(1.0, 0.35, y) * smoothstep(0.0, 0.05, y);
    vec3 ash = mix(vec3(0.16, 0.18, 0.21), vec3(0.42, 0.45, 0.5), billow);
    float under = exp(-y * mix(9.0, 3.6, uErupt)) * mix(0.35, 1.0, uErupt);
    vec3 color = mix(ash, vec3(1.0, 0.33, 0.1), clamp(under * (0.5 + billow), 0.0, 1.0));
    gl_FragColor = vec4(color, density * mix(0.38, 0.5, uErupt) * uRise);
  }
`;

const snowVertex = /* glsl */ `
  uniform float uTime, uScale;
  attribute vec3 aSeed;
  varying float vAlpha;
  void main() {
    vec3 p = position;
    p.y = mod(p.y - uTime * (0.16 + aSeed.x * 0.22), 9.0);
    p.x += sin(uTime * 0.35 + aSeed.y * 6.3) * 0.5;
    vec4 mv = modelViewMatrix * vec4(p, 1.0);
    vAlpha = smoothstep(0.4, 2.5, -mv.z) * (0.25 + 0.5 * aSeed.z);
    gl_PointSize = uScale * (0.018 + 0.026 * aSeed.z) / -mv.z;
    gl_Position = projectionMatrix * mv;
  }
`;
const snowFragment = /* glsl */ `
  varying float vAlpha;
  void main() {
    float d = length(gl_PointCoord - 0.5);
    gl_FragColor = vec4(vec3(0.92, 0.94, 0.97), smoothstep(0.5, 0.1, d) * vAlpha);
  }
`;

async function loadTerrain(uniforms) {
  const base = `${import.meta.env.BASE_URL}terrain/`;
  const textures = new THREE.TextureLoader();
  const [buffer, moonA, moonB, lava] = await Promise.all([
    fetch(`${base}height.bin`).then((r) => {
      if (!r.ok) throw new Error(`terrain: ${r.status}`);
      return r.arrayBuffer();
    }),
    textures.loadAsync(`${base}moon-a.webp`),
    textures.loadAsync(`${base}moon-b.webp`),
    textures.loadAsync(`${base}lava.png`),
  ]);
  [moonA, moonB].forEach((t) => {
    t.anisotropy = 8;
  });
  uniforms.uMoonA.value = moonA;
  uniforms.uMoonB.value = moonB;
  uniforms.uLava.value = lava;

  const heights = new Uint16Array(buffer);
  const geometry = new THREE.PlaneGeometry(SIZE, SIZE, GRID - 1, GRID - 1);
  geometry.rotateX(-Math.PI / 2);
  const position = geometry.attributes.position;
  for (let i = 0; i < heights.length; i++)
    position.setY(i, (heights[i] / 65535) * TOP);
  return new THREE.Mesh(
    geometry,
    new THREE.ShaderMaterial({
      uniforms,
      vertexShader: terrainVertex,
      fragmentShader: terrainFragment,
    }),
  );
}

function makeEmbers(uniforms) {
  const count = 520;
  const seed = new Float32Array(count * 3);
  const toss = new Float32Array(count * 3);
  for (let i = 0; i < count; i++) {
    const angle = Math.random() * Math.PI * 2;
    const spread = Math.random() ** 1.6 * 0.95;
    seed.set([Math.random(), Math.random(), Math.random()], i * 3);
    toss.set(
      [Math.cos(angle) * spread, 1.1 + Math.random() * 1.9, Math.sin(angle) * spread],
      i * 3,
    );
  }
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute("position", new THREE.BufferAttribute(new Float32Array(count * 3), 3));
  geometry.setAttribute("aSeed", new THREE.BufferAttribute(seed, 3));
  geometry.setAttribute("aThrow", new THREE.BufferAttribute(toss, 3));
  const embers = new THREE.Points(
    geometry,
    new THREE.ShaderMaterial({
      uniforms,
      vertexShader: emberVertex,
      fragmentShader: emberFragment,
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    }),
  );
  embers.frustumCulled = false;
  embers.renderOrder = 2;
  return embers;
}

function makeSmoke(uniforms) {
  const smoke = new THREE.Mesh(
    new THREE.PlaneGeometry(13, 7),
    new THREE.ShaderMaterial({
      uniforms,
      vertexShader: smokeVertex,
      fragmentShader: smokeFragment,
      transparent: true,
      depthWrite: false,
    }),
  );
  smoke.position.set(VENT.x, SUMMIT + 2.75, VENT.y - 0.15);
  return smoke;
}

/**
 * Moonlit volcano. `getProgress` gives hero scroll progress (0..1).
 * Scrolling wakes it, then climbs to look into the crater (see timeline.js).
 * Returns a dispose function; `onReady` fires with the first lit frame.
 */
export function createScene({ canvas, getProgress, reduced, onReady, onError }) {
  const renderer = new THREE.WebGLRenderer({ canvas, alpha: true, antialias: true });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 1.75));

  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(34, 1, 0.1, 80);
  const uniforms = {
    uMoonA: { value: null },
    uMoonB: { value: null },
    uMoon: { value: 0.12 },
    uRise: { value: reduced ? 1 : 0 },
    uTime: { value: 0 },
    uFog: { value: FOG },
    uScale: { value: 1 },
    uLava: { value: null },
    uErupt: { value: 0 },
    uVent: { value: VENT },
    uCrater: { value: new THREE.Vector3(VENT.x, SUMMIT - 0.25, VENT.y) },
  };

  const count = 700;
  const flakes = new Float32Array(count * 3);
  const seeds = new Float32Array(count * 3);
  for (let i = 0; i < count; i++) {
    flakes.set([(Math.random() - 0.5) * 18, Math.random() * 9, Math.random() * 17 - 1], i * 3);
    seeds.set([Math.random(), Math.random(), Math.random()], i * 3);
  }
  const snowGeometry = new THREE.BufferGeometry();
  snowGeometry.setAttribute("position", new THREE.BufferAttribute(flakes, 3));
  snowGeometry.setAttribute("aSeed", new THREE.BufferAttribute(seeds, 3));
  const snow = new THREE.Points(
    snowGeometry,
    new THREE.ShaderMaterial({
      uniforms,
      vertexShader: snowVertex,
      fragmentShader: snowFragment,
      transparent: true,
      depthWrite: false,
    }),
  );
  snow.frustumCulled = false;
  snow.visible = !reduced;
  scene.add(snow);

  const smoke = makeSmoke(uniforms);
  scene.add(smoke, makeEmbers(uniforms));

  let disposed = false;
  let visible = true;
  let ready = false;
  let raf = 0;
  const pointer = { x: 0, y: 0, seen: false };
  const eased = { x: 0, y: 0, scroll: getProgress() };
  const timer = new THREE.Timer();
  const target = new THREE.Vector3();

  const below = new THREE.Vector3();
  const over = new THREE.Vector3();
  const place = () => {
    const climb = climbAt(eased.scroll);
    const wake = eruptionAt(eased.scroll);
    uniforms.uErupt.value = wake;
    // Narrow screens centre the volcano; wide ones keep it in the name's gap.
    const centre = VENT.x * THREE.MathUtils.smoothstep(1.35 - camera.aspect, 0, 0.6);
    below.set(centre + eased.x * 0.7, 2.5 - eased.y * 0.18, 15.5 - wake * 0.5);
    over.set(VENT.x + eased.x * 0.25, SUMMIT + 3.3, VENT.y + 3.1);
    camera.position.lerpVectors(below, over, climb);
    camera.position.y += Math.sin(climb * Math.PI) * 0.9;
    // A low rumble while it erupts.
    if (!reduced) {
      const shake = wake * (1 - wake) * 4 * 0.012;
      camera.position.x += Math.sin(uniforms.uTime.value * 47) * shake;
      camera.position.y += Math.sin(uniforms.uTime.value * 61) * shake;
    }
    target.set(
      THREE.MathUtils.lerp(centre + eased.x * 0.2, VENT.x, climb),
      THREE.MathUtils.lerp(4.05, SUMMIT - 0.5, climb),
      VENT.y,
    );
    camera.lookAt(target);
    // The smoke card is flat, so it clears before we look down on it.
    smoke.visible = climb < 0.55;
  };

  const frame = () => {
    raf = 0;
    if (disposed || !visible || !ready) return;
    timer.update();
    const dt = Math.min(timer.getDelta(), 0.05);
    const time = timer.getElapsed();
    const ease = (rate) => (reduced ? 1 : 1 - Math.exp(-rate * dt));

    if (!reduced) {
      eased.x += (pointer.x - eased.x) * ease(2);
      eased.y += (pointer.y - eased.y) * ease(2);
      uniforms.uTime.value = time;
      uniforms.uRise.value += (1 - uniforms.uRise.value) * ease(0.9);
      // Without a mouse the moon crosses on its own.
      const moon = pointer.seen ? pointer.x * 0.5 + 0.5 : 0.5 - 0.42 * Math.cos(time * 0.16);
      uniforms.uMoon.value += (moon - uniforms.uMoon.value) * ease(1.6);
    }
    eased.scroll += (getProgress() - eased.scroll) * ease(7);
    place();
    renderer.render(scene, camera);
    raf = requestAnimationFrame(frame);
  };
  const start = () => {
    if (!raf && visible && ready && !disposed) raf = requestAnimationFrame(frame);
  };

  const resize = new ResizeObserver(() => {
    const { clientWidth: w, clientHeight: h } = canvas;
    if (!w || !h) return;
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
    uniforms.uScale.value = h * renderer.getPixelRatio() * 1.6;
  });
  resize.observe(canvas);
  const inView = new IntersectionObserver(([entry]) => {
    visible = entry.isIntersecting;
    start();
  });
  inView.observe(canvas);

  const onMove = (e) => {
    if (e.pointerType !== "mouse") return;
    pointer.seen = true;
    pointer.x = (e.clientX / window.innerWidth) * 2 - 1;
    pointer.y = (e.clientY / window.innerHeight) * 2 - 1;
  };
  window.addEventListener("pointermove", onMove, { passive: true });

  loadTerrain(uniforms)
    .then((mesh) => {
      if (disposed) {
        mesh.geometry.dispose();
        mesh.material.dispose();
        return;
      }
      scene.add(mesh);
      ready = true;
      onReady();
      start();
    })
    .catch((error) => {
      if (!disposed) onError(error);
    });

  return () => {
    disposed = true;
    cancelAnimationFrame(raf);
    resize.disconnect();
    inView.disconnect();
    window.removeEventListener("pointermove", onMove);
    uniforms.uMoonA.value?.dispose();
    uniforms.uMoonB.value?.dispose();
    uniforms.uLava.value?.dispose();
    scene.traverse((o) => {
      o.geometry?.dispose();
      o.material?.dispose();
    });
    renderer.dispose();
  };
}
