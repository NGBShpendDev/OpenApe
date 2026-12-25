"""Build the Mudtopia undercroft modules with Blender 5.3 in background mode."""
from pathlib import Path
from math import pi,sin,cos
from mathutils import Matrix,Vector
import random,bpy,bmesh
root=Path(__file__).resolve().parents[1]
bpy.ops.wm.read_factory_settings(use_empty=True)
sc=bpy.context.scene
sc.unit_settings.system='METRIC'
sc.unit_settings.scale_length=1
rng=random.Random(1938)
def material(name,tint,rough,metal=0):
    mat=bpy.data.materials.new(name)
    mat.use_nodes=True
    nodes=mat.node_tree.nodes
    p=nodes.get('Principled BSDF')
    p.inputs['Roughness'].default_value=rough
    p.inputs['Metallic'].default_value=metal
    p.inputs['Base Color'].default_value=(*tint,1)
    if name=='Basalt':
        a=nodes.new('ShaderNodeVertexColor')
        a.layer_name='Patina'
        mat.node_tree.links.new(a.outputs['Color'],p.inputs['Base Color'])
    if name=='Enamel':
        p.inputs['Emission Color'].default_value=(1,.36,.062,1)
        p.inputs['Emission Strength'].default_value=2.6
    return mat
mats=[material('Basalt',(.25,.23,.20),.74),material('Hammered',(.58,.29,.068),.38,.64),material('Enamel',(.67,.3,.1),.38),material('BlackIron',(.038,.046,.055),.46,.6)]
def begin():
    global bm,attr
    bm=bmesh.new()
    attr=bm.verts.layers.float_color.new('Patina')
def block(x,y,z,w,d,h,i=0,b=.024,a=0,plane='Y',cone=0):
    transform=Matrix.Translation((x,y,z))@Matrix.Rotation(a,4,plane)@Matrix.Diagonal((w,d,h,1))
    if cone:
        verts=bmesh.ops.create_cone(bm,cap_ends=True,cap_tris=False,segments=8,radius1=.5,radius2=.5*cone,depth=1,matrix=transform)['verts']
    else:
        verts=bmesh.ops.create_cube(bm,size=1,matrix=transform)['verts']
    if b:
        edges={e for v in verts for e in v.link_edges}
        bevel=bmesh.ops.bevel(bm,geom=verts+list(edges),offset=min(b,.32*min(w,d,h)),segments=1,affect='EDGES')
        verts={v for f in bevel['faces'] for v in f.verts}
    shade=rng.uniform(.15,.26)
    for v in verts:
        n=shade*(.73 if v.co.z<z and h>.38 else 1)*rng.uniform(.91,1.09)
        v[attr]=(n*.88,n*.91,n,1) if i==0 else (1,1,1,1)
        for f in v.link_faces:f.material_index=i
def ring(y,z,r,t,i=1,n=24):
    for j in range(n):
        a=j*2*pi/n
        block(r*sin(a),y,z+r*cos(a),2*r*sin(pi/n)*1.04,t,t,i,0,a)
def end(name):
    mesh=bpy.data.meshes.new(name)
    bm.normal_update();bm.to_mesh(mesh);bm.free()
    for m in mats:mesh.materials.append(m)
    mesh.validate();mesh.update()
    obj=bpy.data.objects.new(name,mesh)
    bpy.context.collection.objects.link(obj)
    bpy.context.view_layer.objects.active=obj
    obj.select_set(True)
    bpy.ops.object.mode_set(mode='EDIT')
    bpy.ops.mesh.select_all(action='SELECT')
    bpy.ops.mesh.normals_make_consistent(inside=False)
    bpy.ops.uv.smart_project(angle_limit=1.1,island_margin=.002,area_weight=.5)
    bpy.ops.object.mode_set(mode='OBJECT')
    obj.select_set(False)
    print('Module',name,sum(len(p.vertices)-2 for p in mesh.polygons),'tris')
    return obj

begin()
for row in range(4):
    ends=[-2,-.83,1.1,2] if row%2 else [-2,.27,2]
    for l,r in zip(ends,ends[1:]):
        block((l+r)/2,row-1.5,-.14,r-l-.009,.991,.28,b=.034)
tile=end('Flagstone')
begin()
block(0,.18,3,6,.46,6,3,0)
for j in range(9):
    n=4 if j%2 else 3
    for k in range(n):
        block(6*((k+.5)/n-.5),rng.uniform(-.04,.04),(j+.5)*2/3,6/n-.018,.86,.66,b=.048,a=rng.uniform(-.009,.009))
for z in [.24,5.78]:
    block(0,-.19,z,6,.95,.43)
    block(0,-.627,z,.0+5.96,.13,.055,1,.012)
for x in (-2.76,2.76):
    block(x,-.41,3,.4,.46,5.48)
    block(x,-.65,3,.12,.075,5,1,.014)
for side in [-1,1]:
    for j in range(4):
        u=.17*(j+.5)
        block(side*(-1.89+4*cos(u)),-.51,3.18+4*sin(u),.26,.24,.723,0,.026,-side*u)
    block(side*2.12,-.49,1.8,.29,.26,2.89)
ring(-.55,3.49,.82,.102);ring(-.61,3.49,.59,.046,3)
for j in range(8):
    a=j*pi/4
    block(.6*sin(a),-.64,3.49+.6*cos(a),.09,.12,.81,1,.016,a)
block(0,-.67,3.49,.31,.15,.31,2,.026,pi/4)
panel=end('Reliquary')
begin()
for j in range(-8,9):
    x=j*.63
    block(x,0,5.25,.14,.19,9.1,3,.024)
    block(x,0,.48,.33,.36,1.12,1,.008,pi,cone=.02)
    for z in [2.43,6.4]:
        block(x,-.11,z,.26,.19,.26,1,.015,pi*.25)
for z in [1.2,2.43,6.4,8.95]:
    block(0,0,z,11.96,.31,.27,3)
    block(0,-.17,z,11.96,.07,.055,1,.009)
ring(-.21,4.43,1.97,.21,1,32);ring(-.33,4.43,1.75,.059,2,32)
for j in range(12):
    a=j*pi/6
    block(1.33*sin(a),-.27,4.43+1.33*cos(a),.18,.14,1,1,.017,a)
block(0,-.23,4.43,1.5,.22,1.5,1,.03,pi/4)
block(0,-.38,4.43,1.18,.16,1.18,3,.03,pi/4)
block(0,-.47,4.43,.7,.1,.7,2,.02,pi/4)
grille=end('Sungrate')
begin()
for j,(w,z,h,i,t) in enumerate([(2.3,.13,.26,0,1),(2.05,.34,.18,1,.86),(1.73,.53,.26,0,.68),(1.07,1,.8,3,.92),(1.08,1.34,.14,1,1),(1.17,1.57,.39,0,1.55),(1.94,1.78,.13,1,1),(1.85,1.9,.16,3,.94),(1.54,1.99,.05,2,1)]):
    block(0,0,z,w,w,h,i,.022,cone=t)
for k in range(8):
    a=k*pi*.25
    block(.53*sin(a),.53*cos(a),.98,.106,.13,.71,1,.019,-a,'Z')
    block(.84*sin(a),.84*cos(a),2.13,.14,.14,.55,1,.01,cone=.04)
altar=end('Font')
begin()
for j in range(8):
    a=j*pi*.25
    block(.29*sin(a),.29*cos(a),0,.067,.066,1.44,3,.01,-a,'Z')
for z in [-.74,.74]:
    block(0,0,z,.91,.91,.18,1,.015,cone=1)
block(0,0,0,.51,.51,1.38,2,.02,cone=1)
block(0,0,.96,.93,.93,.45,3,.016,cone=.29)
block(0,0,-1.09,.47,.47,.6,1,.009,pi,cone=.04)
block(0,0,3.55,.046,.046,4.86,1,.005)
lantern=end('Thurible')
out=root/'art/ruins/Underkeep.glb'
bpy.ops.export_scene.gltf(filepath=str(out),export_format='GLB',export_yup=True,export_animations=False,export_extras=True)
print('GLB',out.stat().st_size)
# Arrange the kit only after exporting its modules with clean local pivots.
panel.location=(-8,.5,0)
grille.location=(0,0,0)
altar.location=(0,-3,0)
lantern.location=(3.6,-1,4)
for i in range(-3,2):
    for j in range(-2,1):
        o=tile.copy();sc.collection.objects.link(o);o.location=(4*i,4*j,0)
tile.hide_render=True
def point(obj,xyz):
    obj.rotation_euler=(Vector(xyz)-obj.location).to_track_quat('-Z','Y').to_euler()
for xyz,watts,col in [((-5,-6,9),2200,(1,.65,.38)),((6,-4,7),1100,(.32,.78,1)),((-2,4,7),1300,(.55,.68,1))]:
    bpy.ops.object.light_add(type='AREA',location=xyz)
    a=bpy.context.object;a.data.energy=watts;a.data.color=col;a.data.size=5;point(a,(-2,0,3))
bpy.ops.object.camera_add(location=(6,-20,8.7))
sc.camera=bpy.context.object;point(sc.camera,(-2.4,0,3.3))
sc.camera.data.lens=35
sc.render.engine='CYCLES';sc.cycles.samples=5;sc.cycles.use_denoising=True
sc.render.resolution_x=1000;sc.render.resolution_y=560;sc.render.resolution_percentage=100
sc.render.filepath=str(root/'previews/underkeep-kit.png')
bpy.ops.render.render(write_still=True)
