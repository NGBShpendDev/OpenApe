"""Build the regional frontage kit. Blender -b --factory-startup -P blender/street_spires.py
All origins are ground level in metres, with local -Y facing the viewer.
Only the assembled kit is offset for the inspection render after export.
"""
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
def radial(a,r,t=0):
    return r*sin(a)+t*cos(a),-r*cos(a)+t*sin(a)
def panel(col,a,r,z,w,d,h,i=0,b=0,t=0,pitch=0):
    block(col,*radial(a,r,t),z,w,d,h,i,b,a,pitch)
def drum(col,z,r,rows,n,h):
    for k in range(rows):
        for j in range(n):
            a=(j+(k%2)*.5)*tau/n
            panel(col,a,r-.16,z+h*(k+.5),2*(r-.02)*sin(pi/n),.33,h-.012,0,.033)
def taper(col,a,r,z,w,h,i=2):
    for s in (-1,1):
        start=(*radial(a,r,.5*w*s),z)
        end=(*radial(a,r),z+h)
        rod(start,end,.065,col,i)
def finial(x,y,z,s):
    cone(gold,x,y,z+.26*s,.27*s,.09*s,.54*s,1,8)
    cone(glass,x,y,z+.68*s,.14*s,.025*s,.41*s,2,6)
    cone(gold,x,y,z+1.24*s,.093*s,.005*s,1.1*s,1,7)
def bay(a,r,z,w,h):
    panel(iron,a,r,z,w+.16,.18,h+.12,0,.025)
    panel(glass,a,r+.09,z,w,.055,h,2)
    for t in [-.48,0,.48]:
        panel(gold,a,r+.16,z,.057,.086,h+.08,1,.007,t*w)
    for t in [-.5,0,.5]:
        panel(iron,a,r+.155,z+h*t,w+.13,.14,.079,1,.009)
    taper(gold,a,r+.13,z+h*.5,w,w*.52,1)

# Bellfounders' stack with radial fireboxes, patinated drum, copper fire tubes,
# clinker-brick shaft and open crenellated cap.
start()
drum(brick,-.24,1.83,8,12,.44)
profile([(-.26,1.76),(.18,1.96,slate,0),(.43,1.96,slate,0),(.53,1.87,iron,1),(.63,1.86,bronze,1),(3.12,1.76,brick,0),(3.27,1.94,iron,1),(3.48,1.99,bronze,1),(3.66,1.82,iron,1),(4.51,1.37,bronze,1),(4.66,1.44,teal,1),(5.24,1.38,teal,1),(5.38,1.34,bronze,1),(5.56,1.08,brick,0),(9.61,.84,brick,0),(9.84,1.17,bronze,1),(10.02,1.27,teal,1),(10.22,1.19,iron,1),(10.31,1.15,glass,2)])
for j in range(6):
    a=j*tau/6
    bay(a,1.86,1.65,.92,1.38)
    for q in [-.32,-.16,.16,.32]:
        panel(iron,a,2.045,1.6,.066,.115,1.32,1,.008,t=q)
    for q in range(-4,5):
        t=q*.327
        panel(brick,a,1.967,2.2+.64*cos(t),.237,.33,.32,0,.022,.64*sin(t),t)
    b=a+pi/6
    x,y=radial(b,1.91)
    rod((x,y,.39),(x,y,3.57),.167,bronze,1)
    rod((x,y,3.57),(*radial(b,1.16),4.94),.17,bronze,1)
    for z in [.71,1.08,2.92,3.52]:
        cone(iron,x,y,z,.217,.217,.12,1)
    if j%2:
        x,y=radial(b,1.44)
        profile([(3.81,.29),(5.23,.27,teal,1),(5.32,.34,gold,1),(6.55,.29,bronze,1),(6.74,.41,iron,1),(6.89,.41,bronze,1),(6.98,.37,glass,2)],x,y,9)
for j in range(12):
    a=tau*j/12
    panel(brick,a,1.04,10.67,.39,.34,.88,0,.026)
    panel(bronze,a,1.04,11.08,.45,.43,.143,1,.022)
    panel(glass,a,1.03,7.46,.102,.104,3.44,2)
for z in [5.73,7.34,8.76,9.32]:
    r=1.23-.061*(z-5.73)
    cone(iron,0,0,z,r,r,.24,1)
    cone(bronze,0,0,z+.09,r+.03,r+.03,.066,1)
smelter=end('Kiln')

# Violet watchtower with lantern gallery, lancet tracery, flying buttresses,
# copper eaves, floral finials and a faceted ogival spire.
start()
drum(slate,-.1,1.84,5,12,.38)
profile([(-.24,2.04),(.16,2.04,slate,0),(.44,1.86,slate,0),(1.63,1.75,slate,0),(1.81,1.89,gold,1),(2.13,1.68,iron,0),(5.69,1.56,slate,0),(5.89,1.92,lead,0),(6.36,2.34,lead,0),(6.57,2.38,gold,1),(6.72,2.22,slate,0),(7.14,1.61,iron,0),(8.78,1.51,lead,0),(8.93,2.33,gold,1),(9.12,2.43,lead,0),(9.82,1.39,lead,0),(10.86,.84,lead,0),(12.6,.12,lead,0)],n=8)
for j in range(8):
    a=tau*j/8
    bay(a,1.53,3.55,.58,1.93)
    taper(gold,a,1.65,4.49,.77,.96,1)
    bay(a,1.52,7.87,.96,1.43)
    b=a+pi/8
    panel(iron,b,1.73,3.57,.36,.44,4.61,0,.036)
    for z in [1.43,1.63,4.89,5.21]:
        panel(gold,b,1.79,z,.42,.53,.116,1,.02)
    p=radial(b,2.17)
    rod((*radial(b,1.79),4.13),(*p,6.51),.17,slate,0,.23)
    rod((*p,6.4),(*p,7.23),.12,iron,1)
    rod((*p,7.16),(*radial(b+pi/4,2.17),7.16),.067,gold,1)
    finial(*p,7.16,.74)
    for z,r,h,s in [(9.11,2.43,9.84,1.4),(9.84,1.4,10.88,.84),(10.88,.84,12.57,.15)]:
        rod((*radial(b,r),z),(*radial(b,s),h),.061,gold,1)
finial(0,0,12.45,1.1)
spire=end('Watch')

# Projecting bay on the long side of the Snowbell inn. The anchor is 2.68 m
# from the wayhouse centre and its roof intersects the existing pitched roof.
start()
block(oak,0,-.09,4.6,2.04,1.29,1.42,b=.017)
block(lime,0,-.19,4.68,1.87,1.19,1.28)
bay(0,.819,4.76,1.22,1.09)
for j in range(7):
    block(lime,0,-.02,5.31+j*.145,2.12-j*.274,1.69,.157)
for s in [-1,1]:
    block(oak,s*.92,-.85,4.73,.15,.2,1.52,b=.019)
    block(oak,.61*s,-.09,5.79,1.91,2.29,.16,b=.018,pitch=s*.75)
    for j in range(5):
        for k in range(5):
            x=.093+.266*j
            block(snow,x*s,(k-2)*.473-.093,6.557-.91*x,.474,.468,.176,b=.025,pitch=s*.8)
    rod((0,-1.27,6.44),(s*1.36,-1.27,5.16),.091,oak)
    rod((0,-1.29,6.27),(s*1.36,-1.29,5.02),.043,gold,1)
    rod((s*.86,.14,3.07),(s*.86,-.95,4.11),.093,oak)
    for j in range(5):
        t=j*.44
        cone(snow,s*1.27,t-1,5.14,.011,.07,rng.uniform(.29,.63),0,6)
    # Ornamental shutters on existing windows.
    for u in (-1,1):
        x=s*1.74+u*.74
        block(teal,x,-.14,2.05,.37,.109,1.36,b=.021)
        for k in range(5):
            block(oak,x,-.224,1.54+.25*k,.39,.074,.04)
    block(oak,s*1.74,-.3,1.24,1.47,.51,.26,b=.022)
    block(snow,s*1.74,-.38,1.398,1.52,.48,.116,b=.017)
for z,d,w in [(3.91,1.29,2.41),(4.1,1.45,2.56)]:
    block(oak,0,-.42,z,w,d,.149,b=.015)
for x in [-1.05,-.7,-.35,0,.35,.7,1.05]:
    block(teal,x,-1.13,4.34,.12,.106,.61,b=.017)
block(oak,0,-1.13,4.67,2.42,.16,.12,b=.017)
block(snow,0,-1.13,4.76,2.43,.17,.079,b=.011)
finial(0,-1.18,6.39,.56)
dormer=end('SnowGable')

# A living porch. Lantern buds hang from alternating split petal tips.
start()
for s in (-1,1):
    path=[(s*1.39,.49,.66),(s*1.37,-.41,1.58),(s*1.44,-1.23,2.43),(s*.86,-1.31,3.24),(0,-1.22,3.48)]
    for j in range(4):rod(path[j],path[j+1],.194-j*.034,oak,0,.163-j*.034)
    for j in range(4):
        x=s*(1.41+.164*j)
        rod((s*1.39,-.38,1.56),(x,-.7,2.87+j*.17),.095,leaf,0,.02)
for j in range(13):
    a=(j-6)*.237
    r=2.28+.22*cos(j*pi)
    p=radial(a,r)
    rod((0,.41,4.32),(*p,3.18),.127,oak,0,.055)
    for k in range(5):
        u=(k+.5)/5
        w=(.15+u*.56)*(1.2 if k<4 else .78)
        x,y=radial(a,u*r)
        z=4.45-.34*u-1.02*u*u
        # Rounded, overlapping leaf scales with jewel edging.
        cone(leaf if j%2 else violet,x,y,z,w*.66,w*.35,.24,0,9)
        cone(glass,x,y,z-.119,w*.51,w*.65,.053,2,9)
    if j%2==0:
        z=2.87+.24*cos(j*2.3)
        rod((*p,3.23),(*p,z),.028,bronze,1)
        profile([(z-.43,.012),(z-.24,.154,glass,2),(z-.11,.159,glass,2),(z,.051,gold,1)],*p,n=7)
        cone(gold,*p,z-.24,.169,.168,.027,1,7)
porch=end('Orchid')
out=root/'art/world/streets.glb'
bpy.ops.export_scene.gltf(filepath=str(out),export_format='GLB',export_meshopt_compression_enable=True,
    export_vertex_color='NAME',export_vertex_color_name='Tint',export_all_vertex_colors=False,export_animations=False)
print('Exported',out.stat().st_size,'bytes')
for m in surfaces:
    n=m.node_tree.nodes.new('ShaderNodeVertexColor');n.layer_name='Tint'
    m.node_tree.links.new(n.outputs['Color'],m.node_tree.nodes['Principled BSDF'].inputs['Base Color'])
for o,x in zip([smelter,spire,dormer,porch],[-8,-2,4,10]):o.location.x=x
scene.world=bpy.data.worlds.new('Dusk');scene.world.color=(.17,.19,.24)
for pos,watts,c in [((-8,-9,10),2460,(1,.64,.36)),((7,-4,11),2050,(.74,.89,1)),((0,5,6),1780,(.97,.66,.34))]:
    bpy.ops.object.light_add(type='AREA',location=pos)
    l=bpy.context.object;l.data.energy=watts;l.data.color=c;l.data.shape='DISK';l.data.size=6
    l.rotation_euler=(Vector((0,0,4))-l.location).to_track_quat('-Z','Y').to_euler()
bpy.ops.object.camera_add(location=(8,-31,9))
scene.camera=bpy.context.object
scene.camera.rotation_euler=(Vector((1,0,6.55))-scene.camera.location).to_track_quat('-Z','Y').to_euler()
scene.camera.data.lens=40
scene.render.engine='CYCLES';scene.cycles.samples=5;scene.cycles.use_denoising=True
scene.render.resolution_x=1280;scene.render.resolution_y=740;scene.render.resolution_percentage=100
scene.render.filepath=str(root/'previews/street-spires.png')
bpy.ops.render.render(write_still=True)
