"""Paired wing clasps in the spine_05 attachment frame. Blender Z up, +Y aft."""
from math import sin,cos,pi
from pathlib import Path
import bpy, bmesh
from mathutils import Vector
root=Path(__file__).resolve().parents[2]
bpy.ops.wm.read_factory_settings(use_empty=True)
scene=bpy.context.scene
# Store palette weights as vertex colours for one tintable draw per pair.
palette=[(1,0,0,1),(.17,0,0,1),(0,1,0,1),(0,0,1,1),(.43,.4,0,1)]
preview=[(.98,.65,.21,1),(.25,.08,.02,1),(.016,.15,.145,1),(.14,1,.76,1),(.45,.27,.10,1)]
mats=[]
for i,c in enumerate(preview):
    m=bpy.data.materials.new(['Fire gilt','Burnished edge','Enamel','Jade','Old brass'][i])
    m.diffuse_color=c
    m.metallic=.66 if i!=3 else .25
    m.roughness=.31
    mats.append(m)
parts=[]
def sculpt(name,pts,faces,index,bevel=0):
    mesh=bpy.data.meshes.new(name)
    mesh.from_pydata(pts,[],faces)
    mesh.update()
    bm=bmesh.new()
    bm.from_mesh(mesh)
    bmesh.ops.recalc_face_normals(bm,faces=list(bm.faces))
    bm.to_mesh(mesh)
    bm.free()
    ob=bpy.data.objects.new(name,mesh)
    scene.collection.objects.link(ob)
    ob.data.materials.append(mats[index])
    if bevel:
        mod=ob.modifiers.new('Rounded lip','BEVEL')
        mod.width=bevel
        mod.segments=2
        mod.limit_method='ANGLE'
        mod.harden_normals=True
    # The pin tilts around the collar, keeping the outer vanes close to the wool.
    ob.location=(s*.191,.178,.123)
    ob.rotation_euler.z=-s*.43
    parts.append((ob,index))
def plate(name,path,y,depth,i,b=.001):
    n=len(path)
    pts=[(s*x,y+d,z) for d in (0,depth) for x,z in path]
    sides=[(k,(k+1)%n,n+(k+1)%n,k+n) for k in range(n)]
    sculpt(name,pts,[tuple(range(n)),tuple(range(n,2*n)),*sides],i,b)
def cab(name,x,z,r,w,depth,i,steps=12):
    layers=[(-.011,.7),(0,1),(.005,.95),(.012,.54)]
    points=[(s*(x+w*scale*sin(k*2*pi/steps)),depth+d,z+r*scale*cos(k*2*pi/steps))
        for d,scale in layers for k in range(steps)]
    faces=[tuple(range(steps)),tuple(range(3*steps,4*steps))]
    for l in range(3):
        for k in range(steps):
            a=l*steps+k
            b=l*steps+(k+1)%steps
            faces.append((a,b,b+steps,a+steps))
    sculpt(name,points,faces,i)
for s in [-1,1]:
    cab('Backplate',0,0,.059,.052,0,1)
    for j in range(3):
        end=.121-.013*j
        z=.078-.046*j
        path=[(.01,-.042+.025*(2-j)),(.067,z-.036),(end-.017,z-.015),(end,z),
              (.066,z-.012),(.01,.034-.027*j)]
        plate('Wing %d'%(j+1),path,-.01,.019,0,.0023)
        plate('Inlaid vane',[(.044,z-.026),(.065,z-.031),(end-.02,z-.009),(.066,z-.017)],.008,.0025,2,.00065)
    cab('Fluted rim',0,0,.055,.048,.012,0)
    cab('Recess',0,0,.046,.039,.019,2)
    plate('Sunburst',[(scl*.036*sin(k*pi/8),scl*.046*cos(k*pi/8))
          for k in range(16) for scl in [1 if k%2==0 else .53]],.029,.005,0)
    cab('Stone seat',0,0,.029,.021,.031,1,8)
    cab('Cut jewel',0,0,.023,.016,.039,3,6)
    cab('Chain anchor',-.039,-.03,.012,.012,.011,0,8)
    cab('Pin drop',0,-.059,.019,.009,.014,0,6)
scene.render.engine='CYCLES'
scene.render.film_transparent=True
# Keep modifiers editable in the .blend and bake only the game copy.
bpy.context.preferences.filepaths.save_version=0
bpy.ops.wm.save_as_mainfile(filepath=str(Path(__file__).with_name('WingClasps.blend')),compress=True)
deps=bpy.context.evaluated_depsgraph_get()
verts=[];faces=[];colors=[]
for ob,index in parts:
    ev=ob.evaluated_get(deps)
    data=ev.to_mesh()
    offset=len(verts)
    verts.extend(ev.matrix_world@v.co for v in data.vertices)
    colors.extend([palette[index]]*len(data.vertices))
    faces.extend([tuple(i+offset for i in face.vertices) for face in data.polygons])
    ev.to_mesh_clear()
m=bpy.data.meshes.new('Twin wing')
m.from_pydata(verts,[],faces)
m.update()
attr=m.color_attributes.new(name='Tints',type='FLOAT_COLOR',domain='POINT')
for i,rgba in enumerate(colors):attr.data[i].color=rgba
obj=bpy.data.objects.new('WingClasps',m)
scene.collection.objects.link(obj)
bpy.ops.object.select_all(action='DESELECT')
obj.select_set(True)
bpy.context.view_layer.objects.active=obj
bpy.ops.export_scene.gltf(filepath=str(root/'art/armory/clasps.glb'),use_selection=True,
    export_format='GLB',export_materials='NONE',export_vertex_color='ACTIVE',export_yup=True)
