"""Himalayan range for the hero: eroded heightfield plus two baked moonlights.

Writes public/terrain/height.bin (uint16, GRID x GRID, row 0 = far edge) and
moon-a.webp / moon-b.webp (lit from the left / right).
"""
import os
import numpy as np
from scipy.ndimage import gaussian_filter, map_coordinates, zoom
from PIL import Image

N, GRID, SIZE, TOP = 1536, 384, 40.0, 8.0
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
mask = 0.16 + peak(0.60, 0.40, 0.13, 0.13, 0.95) + peak(0.33, 0.44, 0.12, 0.12, 0.66)
mask += peak(0.84, 0.46, 0.13, 0.14, 0.62) + peak(0.10, 0.40, 0.14, 0.14, 0.60) + peak(0.47, 0.2, 0.4, 0.1, 0.35)
h = h * mask + 0.42 * (mask - 0.16) ** 1.5
h *= 1 - 0.75 * np.clip((yy - 0.62) / 0.3, 0, 1)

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
