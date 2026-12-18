import * as THREE from "three";

const GRID = 384; // matches 3d/terrain.py
const SIZE = 40;
const TOP = 5.9; // low enough that the summit never hides a letter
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
  uniform sampler2D uMoonA, uMoonB;
  uniform float uMoon, uRise, uTime;
  uniform vec3 uFog;
  varying vec2 vUv;
  varying vec3 vWorld;

  float hash(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
  float noise(vec2 p) {
    vec2 i = floor(p), f = fract(p);
    f = f * f * (3.0 - 2.0 * f);
    return mix(mix(hash(i), hash(i + vec2(1, 0)), f.x),
               mix(hash(i + vec2(0, 1)), hash(i + vec2(1, 1)), f.x), f.y);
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
    gl_FragColor = vec4(color, 1.0);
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
  const [buffer, moonA, moonB] = await Promise.all([
    fetch(`${base}height.bin`).then((r) => {
      if (!r.ok) throw new Error(`terrain: ${r.status}`);
      return r.arrayBuffer();
    }),
    textures.loadAsync(`${base}moon-a.webp`),
    textures.loadAsync(`${base}moon-b.webp`),
  ]);
  [moonA, moonB].forEach((t) => {
    t.anisotropy = 8;
  });
  uniforms.uMoonA.value = moonA;
  uniforms.uMoonB.value = moonB;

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

/**
 * Moonlit range. `getProgress` gives hero scroll progress (0..1).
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

  let disposed = false;
  let visible = true;
  let ready = false;
  let raf = 0;
  const pointer = { x: 0, y: 0, seen: false };
  const eased = { x: 0, y: 0, scroll: getProgress() };
  const timer = new THREE.Timer();
  const target = new THREE.Vector3();

  const place = () => {
    const p = eased.scroll;
    camera.position.set(
      eased.x * 0.7,
      THREE.MathUtils.lerp(2.5, 6.6, p) - eased.y * 0.18,
      THREE.MathUtils.lerp(15.5, 5.5, p),
    );
    target.set(eased.x * 0.2, THREE.MathUtils.lerp(4.05, 3.6, p), -4);
    camera.lookAt(target);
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
    scene.traverse((o) => {
      o.geometry?.dispose();
      o.material?.dispose();
    });
    renderer.dispose();
  };
}
