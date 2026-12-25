"""Firefly arcade. Metres, centered on the Glowcap bell. Run with Blender in background mode."""
from pathlib import Path
from math import sin,cos,pi,tau,atan2,hypot
from mathutils import Vector,Matrix,Euler
import random,bpy,bmesh
root=Path(__file__).resolve().parents[1]
bpy.ops.wm.read_factory_settings(use_empty=True)
scene=bpy.context.scene
rng=random.Random(924)
def paint(name,roughness,metal=0):
    m=bpy.data.materials.new(name);m.use_nodes=True
    p=m.node_tree.nodes['Principled BSDF'].inputs
    p['Base Color'].default_value=(1,1,1,1)
    p['Metallic'].default_value=metal
    p['Roughness'].default_value=roughness
    if name=='LanternGlass':
        p['Emission Color'].default_value=(1,.4,.09,1)
        p['Emission Strength'].default_value=1
    return m
surfaces=[paint('Masonry',.83),paint('Gilt',.39,.54),paint('LanternGlass',.32)]
oak=(.104,.052,.031);iron=(.052,.047,.054);gold=(.71,.39,.12);bronze=(.53,.184,.058)
brick=(.238,.099,.061);slate=(.129,.132,.154);lead=(.127,.086,.228);teal=(.086,.243,.24)
snow=(.8,.9,.98);lime=(.64,.5,.29);violet=(.256,.087,.36);leaf=(.05,.295,.174)
glass=(.96,.78,.52)
def start():
    global bm,shade
    bm=bmesh.new()
    shade=bm.verts.layers.float_color.new('Tint')
def end(name):
    me=bpy.data.meshes.new(name)
    bm.normal_update();bm.to_mesh(me);bm.free()
    me.color_attributes.active_color=me.color_attributes.get('Tint')
    for m in surfaces:me.materials.append(m)
    me.validate();me.update()
    o=bpy.data.objects.new(name,me)
    bpy.context.collection.objects.link(o)
    bpy.context.view_layer.objects.active=o;o.select_set(True)
    bpy.ops.object.mode_set(mode='EDIT');bpy.ops.mesh.select_all(action='SELECT')
    bpy.ops.mesh.normals_make_consistent(inside=False)
    bpy.ops.uv.smart_project(angle_limit=1.19,island_margin=.002)
    bpy.ops.object.mode_set(mode='OBJECT');o.select_set(False)
    print(name,tuple(round(x,3) for x in o.dimensions),sum(len(p.vertices)-2 for p in me.polygons),'tris')
    return o
def tint(verts,col,i,b):
    if b>0:
        edges={e for v in verts for e in v.link_edges}
        bevel=bmesh.ops.bevel(bm,geom=list(verts)+list(edges),offset=b,segments=1,affect='EDGES')
        verts={v for f in bevel['faces'] for v in f.verts}
    tone=rng.uniform(.82,1.11) if i!=2 else 1.
    a=min(v.co.z for v in verts);h=max(.1,max(v.co.z for v in verts)-a)
    for v in verts:
        k=tone*(.77+.23*(v.co.z-a)/h) if i==0 else tone
        v[shade]=(*[x*k for x in col],1)
        for f in v.link_faces:f.material_index=i
def block(col,x,y,z,w,d,h,i=0,b=0,angle=0,pitch=0):
    tx=Matrix.Translation((x,y,z)) @ Euler((0,pitch,angle)).to_matrix().to_4x4() @ Matrix.Diagonal((w,d,h,1))
    vs=bmesh.ops.create_cube(bm,size=1,matrix=tx)['verts']
    tint(vs,col,i,min(b,.31*min(w,d,h)))
def cone(col,x,y,z,r,t,h,i=0,n=12,a=0):
    tx=Matrix.Translation((x,y,z)) @ Matrix.Rotation(a,4,'Z')
    vs=bmesh.ops.create_cone(bm,segments=n,radius1=r,radius2=t,depth=h,matrix=tx,cap_ends=True)['verts']
    tint(vs,col,i,0)
def profile(lines,x=0,y=0,n=12):
    for (z,r,*_),(u,s,c,i) in zip(lines,lines[1:]):
        cone(c,x,y,(z+u)/2,r,s,u-z,i,n,pi/n)
def rod(a,b,r,c=oak,i=0,t=None):
    p=Vector(a);d=Vector(b)-p
    tx=Matrix.Translation(p+d*.5)@d.to_track_quat('Z','Y').to_matrix().to_4x4()
    vs=bmesh.ops.create_cone(bm,segments=7,radius1=r,radius2=t or r,depth=d.length,matrix=tx,cap_ends=True)['verts']
    tint(vs,c,i,0)
# Hollow brass ribs fan out from cast iron lotus capitals. One bay repeats
# three times along the processional axis. Persist only the reusable modules.
surfaces.append(paint('Opal',.25))
iron=(.086,.091,.076);brass=(.67,.303,.062);verdigris=(.047,.17,.143)
def trace(points,r,c,i=1):
    for a,b in zip(points,points[1:]):rod(a,b,r,c,i)
def loop(x,y,z,r,t,c,i=1):
    trace([(x+r*sin(tau*j/32),y+r*cos(tau*j/32),z) for j in range(33)],t,c,i)
def flower(x,y,z,k):
    profile([(z-.72*k,.012),(z-.46*k,.14*k,brass,1),(z-.34*k,.09*k,iron,1),
      (z-.14*k,.25*k,glass,2),(z+.15*k,.21*k,glass,2),(z+.23*k,.31*k,gold,1),
      (z+.43*k,.092*k,verdigris,1),(z+.54*k,.02*k,gold,1)],x,y,n=8)
    for j in range(4):
        a=tau*j/4
        rod((x+.22*k*sin(a),y+.22*k*cos(a),z+.2*k),(x+.11*k*sin(a),y+.11*k*cos(a),z-.32*k),.019*k,brass,1)
def rib(a,y=0,offset=0):return (6.94*sin(a),y,4.41+4.94*cos(a)+offset)
start()
for s in [-1,1]:
    x=s*6.94
    profile([(-.14,.55),(.16,.55,iron,0),(.26,.48,brass,1),(.38,.38,iron,1),
        (.98,.28,verdigris,1),(1.07,.36,gold,1),(1.26,.18,iron,1),(3.78,.142,verdigris,1),
        (3.84,.232,gold,1),(4.16,.32,iron,1),(4.24,.38,brass,1),(4.41,.33,iron,1)],x,0)
    for j in range(6):
        a=tau*j/6
        rod((x+.17*sin(a),.17*cos(a),1.19),(x+.146*sin(a),.146*cos(a),3.84),.024,brass,1)
    for j in range(4):
        a=tau*j/4
        rod((x,0,4.36),(x+.49*sin(a),.49*cos(a),5.49),.076,brass,1,.027)
    trace([(x,0,3.06),(x-.33*s,0,3.48),(x-.96*s,0,3.5),(x-1.29*s,0,3.32)],.055,gold)
    flower(x-1.11*s,0,2.93,1.09)
    for j in range(11):
        a=(j+.5)*pi/22
        px,_,z=rib(s*a,0,-.32)
        trace([(px,0,z+.31),(px-s*.22,0,z),(px,0,z-.31),(px+s*.22,0,z),(px,0,z+.31)],.034,brass)
        if j%2==0:cone(glass,px,0,z,.073,.042,.16,2,5)
for k,r,c in [(0,.15,iron),(-.58,.068,brass),(.14,.042,gold)]:
    trace([rib(j*pi/32,0,k) for j in range(-16,17)],r,c)
for z,r,c,i in [(5.86,2.09,brass,1),(5.97,2.13,glass,2),(6.07,2.09,brass,1)]:
    loop(0,0,z,r,.044,c,i)
for j in range(8):
    a=tau*j/8;x=2.09*sin(a);y=2.09*cos(a)
    if j%2==0:rod((x,y,6),(0,0,8.82),.021,brass,1)
    flower(x,y,5.66,.57)
arch=end('OrchidRib')
start()
for j in range(-8,9):
    a=j*pi/16
    rod(rib(a,-4),rib(a,4),.076 if j%4==0 else .037,brass if j%4==0 else iron,1)
    if j%4==0:continue
    vs=[bm.verts.new(rib((j+k)*pi/16,y)) for k,y in [(0,-4),(1,-4),(1,4),(0,4)]]
    bm.faces.new(vs)
    tint(vs,(.43,.82,.74) if j%2 else (.3,.48,.67),3,0)
for y in [-2,0,2]:
    trace([rib(j*pi/16,y) for j in range(-8,9)],.037,iron)
for s in (-1,1):
    for k in (0,1):
        trace([(s*6.94,y,4.38+.25*k+2.02*cos(y*pi/8)) for y in range(-4,5)],.085 if k==0 else .049,brass)
    for j in range(-6,7):
        y=j*.56;z=4.38+2.02*cos(y*pi/8)
        drop=.8+sin(j*3.8)**2
        rod((s*6.94,y,z),(s*6.94,y,z-drop),.018,gold,1)
        if j%3==0:flower(s*6.94,y,z-drop,.81)
        for k in range(5):
            q=(-1)**(k+j)
            rod((s*6.94,y,z-.2*k),(s*6.94+.24*q,y+.21*q,z-.2*k-.28),.126,leaf if k%3 else verdigris,0,.012)
bay=end('OrchidBay')
out=root/'art/world/arcade.glb'
bpy.ops.export_scene.gltf(filepath=str(out),export_format='GLB',export_meshopt_compression_enable=True,export_vertex_color='NAME',export_vertex_color_name='Tint',export_all_vertex_colors=False,export_animations=False)
for m in surfaces:
    n=m.node_tree.nodes.new('ShaderNodeVertexColor');n.layer_name='Tint'
    m.node_tree.links.new(n.outputs['Color'],m.node_tree.nodes['Principled BSDF'].inputs['Base Color'])
surfaces[-1].node_tree.nodes['Principled BSDF'].inputs['Alpha'].default_value=.25
for o,ys in [(arch,(-12,-4,4,12)),(bay,(-8,0,8))]:
    for y in ys:
        if y==0:continue
        copy=o.copy();copy.location.y=y;scene.collection.objects.link(copy)
arch.hide_render=True
scene.world=bpy.data.worlds.new('Moonglass');scene.world.color=(.21,.26,.33)
for pos in [(-3,-14,5),(4,3,9)]:
    bpy.ops.object.light_add(type='AREA',location=pos)
    l=bpy.context.object;l.data.energy=2200;l.data.color=(1,.64,.32);l.data.size=6
    l.rotation_euler=(Vector((0,0,4))-l.location).to_track_quat('-Z','Y').to_euler()
bpy.ops.object.camera_add(location=(2,-23,2.2))
scene.camera=bpy.context.object
scene.camera.rotation_euler=(Vector((0,0,6))-scene.camera.location).to_track_quat('-Z','Y').to_euler()
scene.camera.data.lens=24
scene.render.engine='CYCLES';scene.cycles.samples=4;scene.cycles.use_denoising=True
scene.render.resolution_x=1080;scene.render.resolution_y=660;scene.render.resolution_percentage=100
scene.render.filepath=str(root/'previews/arcade-kit.png')
bpy.ops.render.render(write_still=True)
