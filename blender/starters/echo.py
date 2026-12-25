"""Build art/dragon/echo.glb from Meshy 01a2ae95-c05c-71ef-ba20-1e376aa09a42.
blender -b --factory-startup -P blender/starters/echo.py -- path/to/download.glb
"""
from pathlib import Path
import bpy,sys,math
from mathutils import Vector
bpy.ops.wm.read_factory_settings(use_empty=True)
bpy.ops.import_scene.gltf(filepath=sys.argv[-1])
head=bpy.context.object
head.name='Echo'
mesh=head.data
mesh.materials.clear()
for layer in list(mesh.uv_layers):mesh.uv_layers.remove(layer)
if mesh.has_custom_normals:bpy.ops.mesh.customdata_custom_splitnormals_clear()
import bmesh
bm=bmesh.new()
bm.from_mesh(mesh)
bmesh.ops.remove_doubles(bm,verts=bm.verts[:],dist=.00002)
bm.to_mesh(mesh)
bm.free()
for f in mesh.polygons:f.use_smooth=True
center=sum((Vector(c) for c in head.bound_box),Vector())/8
for v in mesh.vertices:v.co-=center
mesh.update()
print('Echo',head.dimensions[:],len(mesh.vertices),sum(len(f.vertices)-2 for f in mesh.polygons),'triangles')
# Root at zero, +Z length. A fluted spine and tapered leading edge pick
# up a different glint on each side as a plume opens or a fang falls.
for name,bend,width in [('Plume',.42,.17),('Fang',.07,.14),('Hook',.88,.105)]:
    verts=[];faces=[]
    for j in range(13):
        t=j/12
        a=bend*t*2
        w=width*max(.003,math.sin(math.pi*t)**.63)*(1.35-.88*t)
        x=(1-math.cos(a))/(2*bend)
        z=math.sin(a)/(2*bend)
        for edge,depth in [(-1,0),(-.28,-.42),(0,-.75),(1,0),(0,.75),(-.28,.42)]:
            verts.append((x+edge*w*math.cos(a),depth*w,z-edge*w*math.sin(a)))
        if j:
            for k in range(6):
                b=j*6+k;c=j*6+(k+1)%6
                faces.append((b-6,c-6,c,b))
    data=bpy.data.meshes.new(name)
    data.from_pydata(verts,[],faces)
    bpy.context.scene.collection.objects.link(bpy.data.objects.new(name,data))
dst=Path(__file__).resolve().parents[2]/'art/dragon/echo.glb'
bpy.ops.export_scene.gltf(filepath=str(dst),export_format='GLB',export_materials='NONE',export_texcoords=False)
