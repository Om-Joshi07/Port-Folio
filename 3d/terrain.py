"""Volcano for the hero: eroded heightfield, two baked moonlights, lava paths.

Writes to public/terrain:
  height.bin     uint16, GRID x GRID, row 0 = far edge
  moon-a/b.webp  the land lit from the left / right
  lava.png       LAVA_SIZE units around the vent; R = lava, G = when the front
                 arrives (0..1), B = the light it throws on nearby rock
Keep SIZE, GRID, VENT and LAVA_SIZE in step with src/components/Hero/scene.js.
"""
import os
import numpy as np
from scipy.ndimage import gaussian_filter, map_coordinates, zoom
from PIL import Image

N, GRID, SIZE, TOP = 1536, 448, 40.0, 6.4
VENT = (0.476, 0.40)  # in the gap between the two words of the name
CONE, CRATER, LAVA_SIZE = 0.150, 0.0185, 12.0
rng = np.random.default_rng(11)


def noise(x, y, seed):
    """Gradient noise."""
    r = np.random.default_rng(seed)
    a = r.uniform(0, 2 * np.pi, (256, 256))
    gx, gy = np.cos(a), np.sin(a)
    xi, yi = np.floor(x).astype(int), np.floor(y).astype(int)
    xf, yf = x - xi, y - yi
    u, v = (t * t * t * (t * (t * 6 - 15) + 10) for t in (xf, yf))

    def g(i, j):
        p, q = (xi + i) & 255, (yi + j) & 255
        return gx[p, q] * (xf - i) + gy[p, q] * (yf - j)

    return (g(0, 0) * (1 - u) + g(1, 0) * u) * (1 - v) + (g(0, 1) * (1 - u) + g(1, 1) * u) * v


yy, xx = np.mgrid[0:N, 0:N] / (N - 1.0)  # y: 0 far .. 1 near
xx = xx + 0.125  # slide the summit into the gap between the two words
wx = xx + 0.07 * noise(xx * 3, yy * 3, 1) + 0.02 * noise(xx * 9, yy * 9, 2)
wy = yy + 0.07 * noise(xx * 3 + 9, yy * 3, 3) + 0.02 * noise(xx * 9, yy * 9 + 5, 4)

h, amp, freq, weight = np.zeros((N, N)), 0.5, 4.4, 1.0
for o in range(9):
    r = 1 - np.abs(noise(wx * freq + o * 7.3, wy * freq + o * 3.1, 20 + o)) * 1.9
    r = np.clip(r, 0, 1) ** 2 * weight
    weight = np.clip(r * 1.9, 0, 1)
    h += r * amp
    amp *= 0.47
    freq *= 2.07
h = (h - h.min()) / (h.max() - h.min())


def peak(cx, cy, sx, sy, a):
    return a * np.exp(-(((wx - cx) / sx) ** 2 + ((wy - cy) / sy) ** 2))


# Summits sit mid-field; the near ground stays low so the camera sees them.
mask = 0.16 + peak(0.33, 0.44, 0.12, 0.12, 0.42)
mask += peak(0.84, 0.46, 0.13, 0.14, 0.46) + peak(0.10, 0.40, 0.14, 0.14, 0.46) + peak(0.47, 0.2, 0.4, 0.1, 0.35)
h = h * mask + 0.42 * (mask - 0.16) ** 1.5
h *= 1 - 0.75 * np.clip((yy - 0.62) / 0.3, 0, 1)

# The volcano: a concave cone with radial gullies, blended over the range.
vx, vy = (xx - 0.125) - VENT[0], yy - VENT[1]
wob = noise(xx * 14, yy * 14, 80) * 0.010 + noise(xx * 34, yy * 34, 81) * 0.004
rad = np.hypot(vx, vy) + wob
ang = np.arctan2(vy, vx)
gully = 1 - np.abs(noise(np.cos(ang) * 4.5 + 30 + rad * 7, np.sin(ang) * 4.5 + 30, 82)) * 2.4
gully += 0.5 * (1 - np.abs(noise(np.cos(ang) * 11 + 60 + rad * 12, np.sin(ang) * 11 + 60, 83)) * 2.4)
t = np.clip(1 - rad / CONE, 0, 1)
cone = 0.96 * (0.42 * t + 0.58 * t**2.5)
cone += (gully - 0.8) * 0.045 * np.clip(rad / 0.03, 0, 1) * np.clip(t * 2.2, 0, 1)
h = np.maximum(h * np.clip(rad / CONE - 0.1, 0.15, 1), cone) + 0.10 * np.minimum(h, cone)

# Droplet erosion, vectorised, on a half-resolution grid.
M = N // 2
e = zoom(h, 0.5, order=1) * M * 0.2
base = e.copy()
for _ in range(34):
    k = 30000
    px, py = rng.uniform(2, M - 3, k), rng.uniform(2, M - 3, k)
    dx, dy = np.zeros(k), np.zeros(k)
    water, sed, speed = np.ones(k), np.zeros(k), np.ones(k)
    for _ in range(48):
        ix, iy = px.astype(int), py.astype(int)
        fx, fy = px - ix, py - iy
        a, b, c, d = e[iy, ix], e[iy, ix + 1], e[iy + 1, ix], e[iy + 1, ix + 1]
        z = (a * (1 - fx) + b * fx) * (1 - fy) + (c * (1 - fx) + d * fx) * fy
        gx = (b - a) * (1 - fy) + (d - c) * fy
        gy = (c - a) * (1 - fx) + (d - b) * fx
        dx, dy = dx * 0.1 - gx * 0.9, dy * 0.1 - gy * 0.9
        ln = np.hypot(dx, dy) + 1e-9
        dx, dy = dx / ln, dy / ln
        px, py = np.clip(px + dx, 2, M - 3), np.clip(py + dy, 2, M - 3)
        z2 = map_coordinates(e, [py, px], order=1)
        dz = z2 - z
        cap = np.maximum(-dz, 0.01) * speed * water * 5
        amt = np.where((sed > cap) | (dz > 0),
                       np.where(dz > 0, np.minimum(dz, sed), (sed - cap) * 0.25),
                       -np.minimum((cap - sed) * 0.25, np.maximum(-dz, 0)))
        sed -= amt
        for oy in (0, 1):
            for ox in (0, 1):
                w = (fx if ox else 1 - fx) * (fy if oy else 1 - fy)
                np.add.at(e, (iy + oy, ix + ox), amt * w * 0.28)
        speed = np.sqrt(np.maximum(speed**2 - dz, 0.01))
        water *= 0.975
delta = gaussian_filter(e - base, 0.7)
h = h + zoom(delta, 2, order=1) / (M * 0.2)
h = gaussian_filter(h, 0.6)
# Open the crater after erosion; the rim sags towards the camera.
rim = np.median(h[np.abs(rad - CRATER) < 0.0015])
sag = 0.030 * np.clip(np.sin(ang + 0.35), 0, 1) ** 3 + 0.010 * noise(np.cos(ang) * 3 + 9, np.sin(ang) * 3, 85)
h = np.minimum(h, rim - sag + np.clip(rad - CRATER, 0, 1) * 0.6)
bowl = rim - sag - 0.105 * (1 - np.clip(rad / CRATER, 0, 1) ** 3)
h = np.where(rad < CRATER, np.minimum(h, np.maximum(bowl, rim - 0.085)), h)
h = gaussian_filter(h, 0.7)
h = (h - h.min()) / (h.max() - h.min())

H = h * TOP
cell = SIZE / N
gy, gx = np.gradient(H, cell)
nrm = np.dstack([-gx, np.ones_like(gx), -gy])  # x right, y up, z near
nrm /= np.linalg.norm(nrm, axis=2, keepdims=True)


def march(dirx, dirz, rise, steps=170, soft=0.10):
    """Soft visibility towards a light."""
    vis = np.ones_like(H)
    jj, ii = np.mgrid[0:N, 0:N].astype(np.float32)
    for s in np.geomspace(1.5, 420, steps):
        z = map_coordinates(H, [jj + dirz * s, ii + dirx * s], order=1, mode="nearest")
        clear = (H + rise * s * cell - z) / (soft * s * cell + 0.02)
        vis = np.minimum(vis, np.clip(clear * 0.5 + 0.5, 0, 1))
    return vis


ao = np.zeros_like(H)
for a in np.linspace(0, 2 * np.pi, 10, endpoint=False):
    ao += march(np.cos(a), np.sin(a), 0.35, steps=16, soft=0.7)
ao = (ao / 10) ** 1.3

# Snow settles on gentler, higher ground; steep faces show rock.
grain = noise(xx * 90, yy * 90, 60) * 0.5 + noise(xx * 260, yy * 260, 61) * 0.35
snow = np.clip((nrm[..., 1] - 0.50 + grain * 0.22 + (h - 0.35) * 0.35) / 0.16, 0, 1)
snow *= np.clip((h - 0.10 + grain * 0.06) / 0.14, 0, 1)
# Warm ground near the vent keeps snow off; it lingers in streaks lower down.
snow *= np.clip((rad - 0.030 + grain * 0.022) / 0.035, 0, 1) * np.where(rad < CONE * 0.8, 0.75, 1)
albedo = 0.13 + grain * 0.06 + snow * 0.75

os.makedirs("public/terrain", exist_ok=True)
for name, (lx, ly, lz) in {"moon-a": (-0.80, 0.42, 0.12), "moon-b": (0.80, 0.42, 0.12)}.items():
    l = np.array([lx, ly, lz]) / np.linalg.norm([lx, ly, lz])
    flat = np.hypot(lx, lz)
    vis = march(lx / flat, lz / flat, ly / flat)
    lit = np.clip(nrm @ l, 0, 1) * vis
    img = albedo * (lit * 1.25 + 0.13 * ao)
    img = np.clip(img / (img + 0.22) * 1.22, 0, 1) ** (1 / 1.5)
    Image.fromarray((img * 255).astype(np.uint8)).save(f"public/terrain/{name}.webp", quality=84, method=6)

idx = np.linspace(0, N - 1, GRID)
small = map_coordinates(gaussian_filter(h, 1.2), np.meshgrid(idx, idx, indexing="ij"), order=1)
(np.clip(small, 0, 1) * 65535).astype("<u2").tofile("public/terrain/height.bin")

# Lava: drop tracers on the crater lip and let them run downhill.
K = 1024
half = LAVA_SIZE / SIZE / 2
c = np.linspace(-half, half, K)
crop = map_coordinates(h, np.meshgrid((VENT[1] + c) * (N - 1), (VENT[0] + c) * (N - 1), indexing="ij"), order=3)
crop = gaussian_filter(crop, 2.2)
sy, sx = np.gradient(crop)
hits, when = np.zeros((K, K)), np.zeros((K, K))
per = K / (2 * half)
REACH = 330
for a, reach, k in [(0.45, 0.62, 500), (1.05, 0.95, 900), (1.45, 0.74, 600), (1.95, 1.0, 900),
                    (2.6, 0.7, 500), (3.15, 0.5, 300), (-0.1, 0.45, 300)]:
    aa = a + rng.normal(0, 0.055, k)
    px = K / 2 + np.cos(aa) * CRATER * 0.95 * per
    py = K / 2 + np.sin(aa) * CRATER * 0.95 * per
    dx, dy = np.cos(aa), np.sin(aa)
    life = reach * REACH * rng.uniform(0.55, 1.0, k)
    for step in range(REACH):
        gx = map_coordinates(sx, [py, px], order=1)
        gy = map_coordinates(sy, [py, px], order=1)
        ln = np.hypot(gx, gy) + 1e-9
        dx, dy = dx * 0.72 - gx / ln * 0.4 + rng.normal(0, 0.05, k), dy * 0.72 - gy / ln * 0.4 + rng.normal(0, 0.05, k)
        ln = np.hypot(dx, dy) + 1e-9
        px, py = np.clip(px + dx / ln, 2, K - 3), np.clip(py + dy / ln, 2, K - 3)
        on = life > step
        at = (py[on].astype(int), px[on].astype(int))
        np.add.at(hits, at, 1.0)
        np.add.at(when, at, step / REACH)
wide = gaussian_filter(hits, 1.6)
lava = 1 - np.exp(-wide * 0.16)
far = gaussian_filter(hits, 7) + 1e-6
arrive = gaussian_filter(when, 7) / far
light = np.clip(gaussian_filter(lava, 16) * 2.1 + gaussian_filter(lava, 40) * 1.6, 0, 1)
rgb = np.dstack([lava, np.clip(arrive, 0, 1), light])
Image.fromarray((rgb * 255).astype(np.uint8)).save("public/terrain/lava.png", optimize=True)
print("summit", round(float(h[np.abs(rad - CRATER) < 0.002].mean() * TOP), 2), "max", float(h.max()))
