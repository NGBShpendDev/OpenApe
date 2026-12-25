import bpy,bmesh
from pathlib import Path
from math import pi,sin,cos,tau
from mathutils import Vector
root=Path(__file__).resolve().parents[1]
bpy.ops.wm.read_factory_settings(use_empty=True)
bpy.ops.import_scene.gltf(filepath=str(root/'art/hero/ape.glb'))
arm=next(o for o in bpy.context.scene.objects if o.type=='ARMATURE')
def joint(name):
    p=arm.matrix_world@arm.data.bones[name].head_local
    return Vector((p.x,p.z,-p.y))
def frame(p):return (p[0],-p[2],p[1])
for ob in bpy.context.scene.objects:ob.select_set(False)
# Per-vertex alloy, enamel, gemstone. Each attachment is one draw.
gold,brass,cloth,ink,gem=range(5)
palette=[(1,0,0,1),(.37,0,0,1),(0,1,0,1),(0,.2,0,1),(0,0,1,1)]
verts=[];faces=[];colors=[];kit=[]
def solid(v,f,c):
    start=len(verts)
    verts.extend([Vector(p) for p in v])
    colors.extend([palette[c]]*len(v))
    faces.extend([tuple(i+start for i in face) for face in f])
def rows(path,n,c):
    v=sum(path,[]);k=len(v)-n
    solid(v,[(i+j,i+(j+1)%n,i+n+(j+1)%n,i+n+j) for i in range(0,k,n) for j in range(n)]+[tuple(range(n)),tuple(range(k,k+n))],c)
def pipe(p,q,r,s,c,n=8):
    p,q=Vector(p),Vector(q);v=(q-p).normalized();u=v.orthogonal().normalized();w=u.cross(v)
    rows([[center+rad*(cos(i*tau/n)*u+sin(i*tau/n)*w) for i in range(n)] for center,rad in ((p,r),(q,max(.0002,s)))],n,c)
def plate(x,y,z,w,h,d,c,tilt=0):
    solid([(x-w,y,z),(x+tilt,y+h,z),(x+w,y,z),(x-tilt,y-h,z),(x,y,z+d),(x,y,z-d)],[(j,(j+1)%4,k) for j in range(4) for k in (4,5)],c)
def cut(x,y,z,w,h):
    plate(x,y,z,w,h,w*.52,gold)
    plate(x,y,z+w*.34,w*.74,h*.78,w*.54,gem)
def band(x,y,z,w,d,h,c,n=20,fall=0):
    rows([[(x+sin(a)*w,y+t-fall*abs(cos(a)),z+cos(a)*d) for a in [i*tau/n for i in range(n)]] for t in (0,h)],n,c)
def finish(name,bone=None):
    origin=joint(bone) if bone else Vector()
    mesh=bpy.data.meshes.new(name);mesh.from_pydata([frame(v-origin) for v in verts],[],faces)
    bm=bmesh.new();bm.from_mesh(mesh);bmesh.ops.recalc_face_normals(bm,faces=list(bm.faces));bm.to_mesh(mesh);bm.free()
    a=mesh.color_attributes.new(name='Pigment',type='BYTE_COLOR',domain='POINT')
    for vert,rgba in zip(a.data,colors):vert.color=rgba
    ob=bpy.data.objects.new(name,mesh);bpy.context.scene.collection.objects.link(ob)
    kit.append(ob);verts.clear();faces.clear();colors.clear()
