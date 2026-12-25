"""Rebuild the shared surface tile and close-up marsh star.
Run from the game directory with Blender -b --factory-startup -P blender/marsh_detail.py
"""
from math import sin, cos, pi, tau
from pathlib import Path
import bpy
import numpy as np

output = Path(__file__).resolve().parents[1] / "art" / "world"
bpy.ops.wm.read_factory_settings(use_empty=True)

# Tileable height fields in linear space. One lookup covers pitted castings,
# flowing steel and fine stippling. Keep every layer periodic across the wrap.
n = 384
y, x = np.indices((n, n)) / n
rng = np.random.default_rng(181)
def noise(size):
    grid = rng.standard_normal((size, size))
    u, v = x * size, y * size
    i, j = u.astype(int), v.astype(int)
    def mix(a, b, t):
        return a + (b - a) * t*t*(3 - 2*t)
    return mix(*[mix(grid[k, i], grid[k, (i+1)%size], u-i) for k in (j, (j+1)%size)], v-j)

warp = noise(6)*.28 + noise(14)*.13 + noise(36)*.04
hammer = .075*noise(8) + .086*noise(22) + .063*noise(67) + .047*noise(176)
grain = rng.standard_normal(x.shape)
for _ in range(860):
    i, j = rng.integers(n, size=2)
    r = rng.choice([1,1,1,2,3,4])
    b, a = np.mgrid[-r:r+1, -r:r+1]
    d = np.hypot(a, b) / r
    hammer[(j+b)%n, (i+a)%n] += .11*np.exp(-35*(d-.8)**2) - .32*np.exp(-5*d*d)
phase = tau * (9*x + 3*y + warp + .11*noise(3))
fold = .095*np.sin(phase) + .072*np.cos(phase*2) + .044*np.sin(phase*5) + .055*grain
fields = [.5 + hammer + grain*.045, .5 + fold, .5 + .11*noise(113) + grain*.11, np.ones_like(x)]
tile = bpy.data.images.new("Cast, folded and stippled relief", n, n, float_buffer=True)
tile.colorspace_settings.name = 'Non-Color'
tile.pixels.foreach_set(np.clip(np.stack(fields, axis=-1),0,1).astype('f').ravel())
tile.file_format = 'WEBP'
tile.filepath_raw = str(output / "relief.webp")
tile.save()

# Cupped, overlapping petals, dark veins, warm pollen and a tapering stalk.
# Vertex tints multiply the game's per-instance region colours.
points, faces, colors = [], [], []
def vertex(a,r,w,h,rgb):
    points.append((r*cos(a) - w*sin(a), r*sin(a) + w*cos(a), h))
    colors.append((*rgb, 1))
    return len(points)-1

for k in range(8):
    a = k*tau/8
    for row in range(5):
        t = row/4
        for col in range(-2,3):
            u = col*.5
            r = .08 + t*(.94-.13*(k%2)) - .13*u*u*t*t
            w = (.035+.31*sin(pi*t*.83))*u
            h = .39*t*t + .135*t*(k%2) + .135*u*u*t + .05*sin(a*3)*t
            l = (.44+.55*t) * (.85 if not col else 1)
            i = vertex(a,r,w,h,(l,l*(.65+.35*t),l*(.22+.77*t)))
            if row and col>-2:
                faces.append((i-6,i-1,i,i-5))

for j,(r,h,c) in enumerate([(.028,-10,(.09,.19,.04)),(.054,-.08,(.11,.22,.05)),
                             (.25,.04,(.48,.18,.02)),(.19,.21,(1,.6,.06)),(.001,.26,(1,.88,.41))]):
    for k in range(10):
        i = vertex(tau*k/10, r, 0, h+.021*(k%2), c)
        if j:
            prev = i-1 if k else i+9
            faces.append((prev-10,i-10,i,prev))
mesh = bpy.data.meshes.new("Marsh star")
mesh.from_pydata(points,[],faces)
mesh.update()
attr = mesh.color_attributes.new(name="Petal gradient", type='BYTE_COLOR', domain='POINT')
for entry, rgb in zip(attr.data,colors):
    entry.color = rgb
mesh.color_attributes.active_color = attr
for face in mesh.polygons:
    face.use_smooth=True
flower = bpy.data.objects.new(mesh.name, mesh)
bpy.context.collection.objects.link(flower)
bpy.ops.export_scene.gltf(filepath=str(output / "marsh-star.glb"),export_format='GLB',
                          export_vertex_color='ACTIVE',export_materials='NONE',export_texcoords=False)
