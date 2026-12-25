"""Wayfarer's heron armor. Author and export six joint-local meshes.

Run Blender -b --factory-startup --disable-autoexec --python-exit-code 1 -P blender/heron.py -- --render-fit
Coordinates below are metres in the game's +Z forward rest pose.
"""
from pathlib import Path
from math import pi,sin,cos
from mathutils import Vector
import bpy,bmesh,sys
root=Path(__file__).resolve().parents[1]
bpy.ops.wm.read_factory_settings(use_empty=True)
scene=bpy.context.scene
bpy.ops.import_scene.gltf(filepath=str(root/'art/hero/ape.glb'))
arm=next(o for o in scene.objects if o.type=='ARMATURE')
for o in scene.objects:
    o.hide_render=True
def joint(name):
    p=arm.matrix_world @ arm.data.bones[name].head_local
    return (p.x,p.z,-p.y)
def frame(p):
    return Vector((p[0],-p[2],p[1]))
# Encoded alloy, cloth and stone channels. The fourth is reserved for leather.
gold,bronze,cloth,velvet,gem,hide,welt=range(7)
code=[(1,0,0,1),(.38,0,0,1),(0,1,0,1),(0,.36,0,1),(0,0,1,1),(0,0,0,1),(.105,0,0,1)]
colors=[(.83,.5,.19),(.36,.16,.034),(.029,.125,.125),(.017,.047,.048),(.12,.86,.72),(.09,.043,.025),(.05,.018,.007)]
mats=[]
for i,c in enumerate(colors):
    m=bpy.data.materials.new(str(i))
    m.diffuse_color=(*c,1)
    m.metallic=.63 if i<2 else .21
    m.roughness=.35 if i<2 else .65
    m.use_nodes=True
    bsdf=m.node_tree.nodes.get('Principled BSDF')
    bsdf.inputs['Base Color'].default_value=m.diffuse_color
    bsdf.inputs['Metallic'].default_value=m.metallic
    bsdf.inputs['Roughness'].default_value=m.roughness
    mats.append(m)
parts=[]
def begin():
    parts.clear()
def solid(vertices,faces,mat,rounding=0,smooth=False):
    data=bpy.data.meshes.new('Plate')
    data.from_pydata([frame(v) for v in vertices],[],faces)
    data.update()
    bm=bmesh.new()
    bm.from_mesh(data)
    bmesh.ops.recalc_face_normals(bm,faces=list(bm.faces))
    bm.to_mesh(data)
    bm.free()
    if smooth:
        for f in data.polygons:f.use_smooth=True
    ob=bpy.data.objects.new('Chased detail',data)
    scene.collection.objects.link(ob)
    data.materials.append(mats[mat])
    if rounding:
        bevel=ob.modifiers.new('Hammered edge','BEVEL')
        bevel.width=rounding
        bevel.segments=2
        bevel.harden_normals=True
    parts.append((ob,mat))
def strip(path,profile,n,mat,close=True,smooth=True):
    vertices=[profile(u,i/n*2*pi) for u in path for i in range(n)]
    faces=[(j*n+i,j*n+(i+1)%n,(j+1)*n+(i+1)%n,(j+1)*n+i) for j in range(len(path)-1) for i in range(n)]
    if close:
        off=n*(len(path)-1)
        faces.extend([tuple(range(n)),tuple(range(off,off+n))])
    solid(vertices,faces,mat,0,smooth)
def box(x,y,z,w,h,d,m,r=.002):
    pts=[(x+i*w/2,y+j*h/2,z+k*d/2) for k in (-1,1) for i,j in ((-1,-1),(1,-1),(1,1),(-1,1))]
    solid(pts,[(0,1,2,3),(4,5,6,7)]+[(i,(i+1)%4,(i+1)%4+4,i+4) for i in range(4)],m,r)
def cable(path,w,m,sides=6):
    rings=[]
    for i,p in enumerate(path):
        tangent=(Vector(path[min(len(path)-1,i+1)])-Vector(path[max(0,i-1)])).normalized()
        axis=tangent.cross(Vector((0,0,1))).normalized()
        if not axis.length:axis=Vector((1,0,0))
        cross=tangent.cross(axis)
        rings.append((Vector(p),axis,cross))
    strip(rings,lambda u,a:u[0]+w*(u[1]*cos(a)+u[2]*sin(a)),sides,m,False)
def cut(x,y,z,w,h,m,n=8):
    strip([(-.004,.82),(.003,1),(.009,.58)],lambda u,a:(x+w*u[1]*sin(a),y+h*u[1]*cos(a),z+u[0]),n,m,True,False)
def diamond(x,y,z,w,h):
    cut(x,y,z,w,h,gold,4)
    cut(x,y,z+.008,.72*w,.71*h,velvet,4)
    cut(x,y,z+.015,.52*w,.54*h,gem,6)
def piece(name,bone):
    origin=frame(joint(bone))
    graph=bpy.context.evaluated_depsgraph_get()
    vertices=[];faces=[];tints=[]
    for ob,index in parts:
        ev=ob.evaluated_get(graph)
        data=ev.to_mesh()
        offset=len(vertices)
        vertices.extend(ev.matrix_world@v.co-origin for v in data.vertices)
        tints.extend([code[index]]*len(data.vertices))
        faces.extend([tuple(i+offset for i in face.vertices) for face in data.polygons])
        ev.to_mesh_clear()
    data=bpy.data.meshes.new(name)
    data.from_pydata(vertices,[],faces)
    data.update()
    uv=data.uv_layers.new()
    for face in data.polygons:
        axis=max(range(3),key=lambda i:abs(face.normal[i]))
        for l in face.loop_indices:
            x,y,z=vertices[data.loops[l].vertex_index]
            uv.data[l].uv=(.53+1.17*(x if axis!=0 else y),.46+1.17*(z if axis!=2 else y))
    attr=data.color_attributes.new(name='Finish',type='FLOAT_COLOR',domain='POINT')
    for i,c in enumerate(tints):attr.data[i].color=c
    ob=bpy.data.objects.new(name,data)
    scene.collection.objects.link(ob)
    ob.hide_render=True
    exports.append(ob)
    print(name,bone,len(vertices),len(faces))
exports=[]
# Layered spaulders wrap the deltoid from front to back. Each lamella
# has one scalloped tip and a separate narrow chased border.
for side in [-1,1]:
    begin()
    def padded(u,a):
        h,r=u
        return (side*(.175+.018*(1.56-h)*6+r*.115*sin(a)),h+.026*abs(sin(a)),r*.119*cos(a)-.017)
    strip([(1.408,.94),(1.488,1.04),(1.534,.99),(1.558,.77),(1.565,.38)],padded,20,velvet)
    strip([(1.414,.97),(1.421,.98)],padded,20,bronze,False)
    for row in range(3):
        def curve(a,u,extra=0):
            f=sin(a)
            x=.172+.065*f+.022*row+u*(.055+.043*f)+extra*.45
            y=1.531+.039*f-.056*row-u*(.044-.056*f)+.019*sin(pi*u)+extra
            z=-.02+(.125+.03*u-.008*row)*cos(a)
            return (side*x,y,z)
        count=20
        def plate(steps,material,lip):
            pts=[curve(i*pi/count,u,lip) for u in steps for i in range(count+1)]
            n=count+1
            fs=[(j*n+i,j*n+i+1,j*n+n+i+1,j*n+n+i) for i in range(count) for j in range(len(steps)-1)]
            solid(pts,fs,material)
        plate([0,.25,.48,.69,.84,1],cloth if row==0 else velvet,0)
        plate([.87,.93,1],gold,.002)
        plate([.70,.74],bronze,.002)
        cable([curve(i*pi/count,1) for i in range(count+1)],.0045,gold)
        for a in (.16,.55,1.09,pi-.16,pi-.55,pi-1.09):
            cable([curve(a,u,.002) for u in (.03,.28,.5,.72,.88)],.0018,bronze,4)
        for i in (0,count):
            cable([curve(i*pi/count,u) for u in (0,.25,.5,.75,1)],.004,gold)
        cut(side*(.208+.023*row),1.506-.056*row,.123-.008*row,.009,.009,gold)
    piece('GorgetL' if side>0 else 'GorgetR','clavicle_l' if side>0 else 'clavicle_r')
# Cuirass and nested bib beneath the high collar.
begin()
def torso(u,a):
    y,w,d=u
    return (w*sin(a),y-.031*cos(a)**4,d*cos(a)-.012)
strip([(1.213,.165,.152),(1.295,.176,.156),(1.383,.193,.16),(1.478,.193,.155),(1.561,.162,.138)],torso,32,cloth)
for i in range(3):
    y=1.269+i*.083
    strip([(y-.023,.183+.008*i,.166),(y-.009,.184+.008*i,.166),(y+.068,.175+.008*i,.16)],torso,32,velvet)
    strip([(y-.022,.185+.008*i,.168),(y-.01,.186+.008*i,.168)],torso,32,gold,False)
for side in [-1,1]:
    cable([(side*.138,1.543,.078),(side*.119,1.479,.139),(side*.088,1.424,.14),(side*.042,1.391,.157),(0,1.373,.172)],.009,gold)
    for i in range(5):
        cut(side*(.054+.016*i),1.391+.016*i,.15-.005*i,.007,.007,bronze)
diamond(0,1.377,.167,.052,.076)
diamond(0,1.295,.159,.019,.031)
piece('KeeledBreast','spine_05')
# Girdle with overlapping jerkin, leather dispatch pouch and stoppered flasks.
begin()
strip([(1.042,.174,.149),(1.189,.165,.144),(1.284,.17,.151)],torso,28,velvet)
strip([(1.021,.185,.154),(1.111,.186,.155)],torso,32,hide)
for y in [1.024,1.105]:
    strip([(y,.19,.157),(y+.009,.19,.157)],torso,32,bronze,False)
box(0,1.04,.153,.098,.077,.021,gold,.006)
box(0,1.04,.164,.083,.062,.015,velvet)
diamond(0,1.04,.18,.03,.039)
box(.168,1.012,.063,.127,.16,.11,hide,.016)
box(.168,1.043,.115,.132,.085,.022,welt,.01)
box(.168,1.022,.13,.023,.117,.011,hide)
cut(.168,1.003,.141,.013,.013,gold)
for i in range(2):
    x=-.112-.069*i
    def phial(u,a):return (x+sin(a)*u[1],u[0],.123+cos(a)*u[1]-.034*i)
    box(x,1.014,.086-.034*i,.048,.123,.037,hide,.004)
    strip([(.936,.018),(.948,.032),(1.017,.032),(1.041,.016),(1.065,.016)],phial,12,gem)
    for y,r in [(1.042,.021),(.967,.034),(.939,.026)]:
        strip([(y,r),(y+.012,r)],phial,12,gold)
    strip([(1.062,.014),(1.081,.016)],phial,10,hide)
    strip([(.986,.034),(.997,.034)],phial,12,hide,False)
for side in [-1,1]:
    for i in range(3):
        y=1.11+i*.032
        cable([(side*.127,y+.016,.092),(side*.048,y+.002,.134),(0,y,.139)],.004,bronze)
        cut(side*.036,y,.14,.005,.005,gold)
piece('ApothecaryBelt','pelvis')
for s in [-1,1]:
    begin()
    # Split tassets travel with each femur. Leave the hip fold and knees clear.
    def tasset(u,a):
        y,w,d=u
        return (s*(.096+.014*(.98-y)+w*sin(a)),y-.038*max(0,cos(a))**4,d*cos(a))
    strip([(.776,.077,.081),(.849,.083,.096),(.927,.084,.115),(.977,.077,.105)],tasset,20,velvet)
    for y,w,d in [(.777,.079,.085),(.8,.081,.091),(.871,.086,.107)]:
        strip([(y,w,d),(y+.009,w,d+.001)],tasset,20,gold if y!=.8 else bronze,False)
    diamond(.098*s,.82,.097,.025,.041)
    for j in [-1,1]:
        cut(.098*s+j*.046,.849,.084,.006,.006,gold)
    piece('TassetL' if s>0 else 'TassetR','thigh_l' if s>0 else 'thigh_r')
assert len(exports)==6
assert all(max(v.co.length for v in ob.data.vertices)<.48 for ob in exports)
assert sum(len(face.vertices)-2 for ob in exports for face in ob.data.polygons)<12000
for ob in exports:
    assert len(ob.data.color_attributes['Finish'].data)==len(ob.data.vertices)
    assert len(ob.data.uv_layers.active.data)==len(ob.data.loops)
bpy.ops.object.select_all(action='DESELECT')
for ob in exports:ob.select_set(True)
bpy.context.view_layer.objects.active=exports[0]
bpy.ops.export_scene.gltf(filepath=str(root/'art/hero/heron.glb'),use_selection=True,
    export_format='GLB',export_materials='NONE',export_vertex_color='ACTIVE',export_yup=True,
    export_meshopt_compression_enable=True,export_meshopt_extension='EXT_meshopt_compression')

if '--render-fit' in sys.argv:
    scene.render.engine='CYCLES'
    scene.cycles.samples=8
    scene.cycles.max_bounces=4
    scene.render.resolution_x=1152
    scene.render.resolution_y=840
    scene.render.resolution_percentage=100
    scene.render.filepath=str(root/'previews/heron-armor.png')
    scene.world=bpy.data.worlds.new('Marsh dusk')
    scene.world.color=(.024,.042,.051)
    dest=Vector((0,0,1.163))
    for color,pos,energy,size in [
        ((1,.77,.56),(1,-2,3),100,1.65),
        ((.43,.96,1),(-1,.5,2),74,.83),
        ((.73,.89,1),(-1,-1,1),14,1.1)]:
        bpy.ops.object.light_add(type='AREA',location=pos)
        o=bpy.context.object
        o.rotation_euler=(dest-o.location).to_track_quat('-Z','Y').to_euler()
        o.data.color=color
        o.data.energy=energy
        o.data.size=size
    bpy.ops.object.camera_add(location=(.87,-2.63,1.91))
    scene.camera=bpy.context.object
    scene.camera.rotation_euler=(dest-scene.camera.location).to_track_quat('-Z','Y').to_euler()
    scene.camera.data.type='ORTHO'
    scene.camera.data.ortho_scale=1.41
    bpy.ops.render.render(write_still=True)
