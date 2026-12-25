"""Render the River Guild mint and explorer's pack. Run with Blender -b -P."""
from math import sin, cos, pi, tau
from pathlib import Path
import bpy
from mathutils import Vector
bpy.ops.wm.read_factory_settings(use_empty=True)
s=bpy.context.scene
s.render.engine='CYCLES'
s.cycles.samples=15
s.cycles.use_denoising=True
s.render.film_transparent=True
s.render.image_settings.file_format='WEBP'
s.render.image_settings.color_mode='RGBA'
s.render.image_settings.quality=95
s.world=bpy.data.worlds.new('Softbox')
s.world.color=(.32,.36,.43)
s.view_settings.view_transform='AgX'
s.view_settings.look='AgX - Medium High Contrast'
out=Path(__file__).resolve().parents[1]/'art/hud'
def mat(name,c,metal=0,rough=.4):
    m=bpy.data.materials.new(name)
    m.use_nodes=True
    shader=m.node_tree.nodes.get('Principled BSDF')
    shader.inputs['Base Color'].default_value=(*c,1)
    shader.inputs['Metallic'].default_value=metal
    shader.inputs['Roughness'].default_value=rough
    return m
gold=mat('Mint edge',(1,.48,.065),.8,.25)
high=mat('Polished gold',(1,.68,.182),.73,.24)
shade=mat('Oxide',(.27,.076,.008),.64)
inlay=mat('Recess',(.52,.169,.012),.76)
sea=mat('Pine',(.018,.134,.136))
hide=mat('Oiled leather',(.154,.043,.017))
cuff=mat('Ox blood',(.31,.088,.022))
ink=mat('Deep indigo',(.009,.025,.046))
jade=mat('Jade',(.02,.67,.53),.36,.16)
linen=mat('Linen',(.74,.52,.23))
def finish(m,b=0):
    o=bpy.context.object
    o.data.materials.append(m)
    if b:
        e=o.modifiers.new('Cut edges','BEVEL')
        e.width=b
        e.segments=3
        e.harden_normals=True
        o.modifiers.new('Planar highlights','WEIGHTED_NORMAL')
    return o
def box(pos,dim,m,b=.04,rot=(0,0,0)):
    bpy.ops.mesh.primitive_cube_add(size=1,location=pos)
    o=bpy.context.object
    o.scale=dim
    bpy.ops.object.transform_apply(location=False,rotation=False,scale=True)
    o.rotation_euler=rot
    return finish(m,b)
def cyl(pos,r,d,m,axis='y',n=64,b=.018):
    bpy.ops.mesh.primitive_cylinder_add(vertices=n,radius=r,depth=d,location=pos,rotation={'y':(pi/2,0,0),'x':(0,pi/2,0),'z':(0,0,0)}[axis])
    return finish(m,b)
def ring(pos,r,d,m):
    bpy.ops.mesh.primitive_torus_add(location=pos,major_radius=r,minor_radius=d,major_segments=64,minor_segments=10,rotation=(pi/2,0,0))
    return finish(m)
def render(name,w,h,scale,target=(0,0,0),eye=(3,-9,3)):
    s.camera.location=Vector(eye)+Vector(target)
    s.camera.rotation_euler=(-Vector(eye)).to_track_quat('-Z','Y').to_euler()
    s.camera.data.ortho_scale=scale
    s.render.resolution_x=w
    s.render.resolution_y=h
    s.render.filepath=str(out/(name+'.webp'))
    bpy.ops.render.render(write_still=True)
def clear():
    for o in list(s.objects):
        if o.type=='MESH':bpy.data.objects.remove(o,do_unlink=True)
bpy.ops.object.camera_add()
s.camera=bpy.context.object
s.camera.data.type='ORTHO'
for p,w,c,size in [((-3,-5,6),870,(1,.84,.57),4),((4,-3,1),430,(.76,.9,1),3),((1,3,5),1200,(1,.62,.31),3),((-5,1,1),550,(.32,.72,1),2)]:
    bpy.ops.object.light_add(type='AREA',location=p)
    l=bpy.context.object
    l.rotation_euler=(-Vector(p)).to_track_quat('-Z','Y').to_euler()
    l.data.energy=w
    l.data.color=c
    l.data.size=size
def coin():
    cyl((0,0,0),1,.21,gold,b=.044)
    cyl((0,-.107,0),.88,.035,shade)
    cyl((0,-.129,0),.77,.017,inlay)
    ring((0,-.114,0),.937,.048,high)
    ring((0,-.13,0),.769,.023,high)
    for i in range(40):
        a=tau*i/40
        box((.844*sin(a),-.132,.844*cos(a)),(.06,.035,.067),gold,.011,(0,a,0))
    # The three points form both an M and the crown over the river.
    poly=[(-.64,.42),(-.28,.13),(0,.59),(.28,.13),(.64,.42),(.49,-.26),(.31,-.22),(.36,-.087),(.24,-.17),(0,.18),(-.24,-.17),(-.36,-.087),(-.31,-.22),(-.49,-.26)]
    def relief(path):
        mesh=bpy.data.meshes.new('Minted relief')
        mesh.from_pydata([(x,-.155,z) for x,z in reversed(path)],[],[list(range(len(path)))])
        o=bpy.data.objects.new('Mudwater',mesh)
        s.collection.objects.link(o)
        o.data.materials.append(high)
        o.modifiers.new('Strike','SOLIDIFY').thickness=.098
        bevel=o.modifiers.new('Bright cut','BEVEL')
        bevel.width=.018
        bevel.segments=2
    relief(poly)
    relief([(-.52,-.36),(-.27,-.3),(.22,-.395),(.52,-.32),(.26,-.55),(-.19,-.45)])
    box((0,-.184,-.125),(.14,.076,.14),high,.015,(0,pi/4,0))
coin()
render('mudmark',224,224,2.09,eye=(2.3,-9,1.5))
clear()
# Travel case, rolled blanket, straps, enameled fastener and map tubes.
box((0,0,1.08),(2.27,1.26,1.96),hide,.24)
box((0,0,1.19),(2.22,1.34,1.74),sea,.2)
box((0,0,.21),(2.3,1.32,.36),cuff,.15)
box((0,-.67,.72),(1.82,.33,.89),hide,.135)
box((0,-.79,.8),(1.73,.19,.48),cuff,.091)
box((0,-.77,1.63),(2.2,.21,.97),gold,.115)
box((0,-.805,1.68),(2.19,.22,.96),sea,.1)
for i in range(-8,9):
    box((i*.114,-.925,1.296),(.063,.014,.021),linen,.006)
for d in [-1,1]:
    x=.749*d
    box((x,-.923,1.11),(.223,.095,1.91),cuff,.046)
    for z in [.35,.5,1.72,1.88]:
        cyl((x,-.977,z),.035,.028,high,n=12)
    for z in [.94,1.24]:
        box((x,-1,z),(.36,.084,.058),gold,.018)
    for side in [-1,1]:
        box((x+.15*side,-1,1.09),(.06,.084,.32),gold,.018)
    box((x,-1.036,1.14),(.056,.052,.21),high,.012)
    box((d*1.17,0,.78),(.49,1.12,1.14),cuff,.14)
    box((d*1.21,0,1.12),(.52,1.16,.47),hide,.1)
    box((d*1.48,0,1),(.055,.31,.31),gold,.03,(pi/4,0,0))
    cyl((d*1.19,.19,1.68),.174,1.26,linen,'z')
    cyl((d*1.19,.19,2.29),.178,.074,gold,'z')
    cyl((d*1.19,.19,2.34),.092,.02,hide,'z')
cyl((0,0,2.195),.402,2.69,sea,'x',32)
for d in [-1,1]:
    for r,m in [(.35,ink),(.29,sea),(.22,ink),(.17,sea),(.08,ink)]:
        cyl((d*(1.388-.09*r),0,2.195),r,.042,m,'x',32,.006)
    for a,r,m,w in [(.75,.44,cuff,.2),(.65,.445,gold,.033),(.85,.445,gold,.033),(1.25,.412,linen,.034)]:
        cyl((a*d,0,2.195),r,w,m,'x',32,.009)
for size,y,m in [(.62,-.94,gold),(.49,-.992,ink),(.31,-1.052,high),(.23,-1.1,jade)]:
    box((0,y,1.54),(size,.096,size),m,.035,(0,pi/4,0))
render('satchel',384,384,3.99,(0,0,1.29),eye=(4,-9,3.7))
for name,color in [('sack',(.057,.23,.036)),('crate',(.32,.042,.021)),('rucksack',(.072,.04,.34))]:
    sea.node_tree.nodes.get('Principled BSDF').inputs['Base Color'].default_value=(*color,1)
    render(name,192,192,3.99,(0,0,1.29),eye=(4,-9,3.7))
sea.node_tree.nodes.get('Principled BSDF').inputs['Base Color'].default_value=(.018,.134,.136,1)
for x,y,h in [(1.62,-.61,6),(1.16,-1.19,3),(.58,-1.31,1),(-1.1,-1.13,2)]:
    for i in range(h):
        cyl((x+.023*sin(i),y,.068+i*.108),.311,.115,gold,'z',32)
        cyl((x+.023*sin(i),y,.13+i*.108),.205,.008,shade,'z',32,.002)
        cyl((x+.023*sin(i),y,.14+i*.108),.136,.018,high,'z',6,.004)
render('expedition',640,432,5.27,(.09,0,1.14),eye=(4,-9,3.7))
clear()
coin()
face=list(o for o in s.objects if o.type=='MESH')
bpy.ops.object.empty_add()
pivot=bpy.context.object
for o in face:o.parent=pivot
pivot.scale=(.83,)*3
pivot.location=(.51,-.84,.824)
pivot.rotation_euler=(-.25,-.22,.11)
for x,y,h in [(-.99,-.45,5),(-.38,.84,10),(.82,.73,6),(-1.15,1.08,3),(1.42,-.3,2)]:
    for i in range(h):
        pos=x+.036*sin(i),y+.03*cos(i)
        cyl((*pos,.08+.147*i),.546,.152,gold,'z',48,.022)
        cyl((*pos,.162+.147*i),.419,.018,shade,'z',48,.002)
        cyl((*pos,.173+.147*i),.34,.009,high,'z',8,.003)
render('treasury',520,330,4.65,(.1,0,.86),eye=(1.4,-9,4.4))

# Collection portraits use the same metal and studio lighting as the currency.
clear()
def gem(pos,scale,m,n=1):
    bpy.ops.mesh.primitive_ico_sphere_add(subdivisions=n,radius=1,location=pos)
    o=finish(m)
    o.scale=scale
    return o
def portrait(name,size=2.3):
    render(name,192,192,size,eye=(3,-9,2))
    clear()
cyl((0,0,0),1,.18,hide,n=24)
cyl((0,-.09,0),.94,.12,sea,n=24)
ring((0,-.143,0),.92,.085,gold)
ring((0,-.151,0),.71,.023,high)
for i in range(8):
    a=i*tau/8
    gem((.81*sin(a),-.187,.81*cos(a)),(.067,)*3,high)
for a in (0,pi/2):
    box((0,-.215,0),(.16,.12,1.36),gold,.033,(0,a,0))
box((0,-.285,0),(.72,.15,.72),high,.04,(0,pi/4,0))
gem((0,-.353,0),(.38,.21,.38),jade,2)
portrait('buckler')
violet=mat('Warden amethyst',(.35,.045,.7),.48,.17)
cyl((0,0,0),.936,.19,gold,n=8)
cyl((0,-.114,0),.824,.15,ink,n=8)
for i in range(4):
    a=i*pi/2
    box((.8*sin(a),-.13,.8*cos(a)),(.32,.31,.32),high,.022,(0,a+pi/4,0))
ring((0,-.21,0),.55,.072,high)
gem((0,-.24,0),(.49,.3,.49),violet,2)
portrait('token')
blue=mat('Nacre',(.21,.43,.66),.42,.18)
white=mat('Pearl',(.72,.92,1),.38,.17)
gem((0,0,0),(.82,)*3,blue,3)
gem((-.41,-.55,.37),(.22,)*3,white,2)
ring((0,0,0),.87,.048,gold)
portrait('pearls')
for i in [-1,1,0]:
    x=i*.5
    for y,r,m in [(0,1,gold),(-.06,.89,sea),(-.1,.69,jade)]:
        o=gem((x,y-abs(i)*-.31,abs(i)*.21-.15),(.48*r,.17,.88*r),m)
        o.rotation_euler.y=i*.52
portrait('scale',2.83)
ruby=mat('Sunset elixir',(.84,.067,.013),.28,.18)
gem((0,0,-.22),(.72,.72,.74),ruby,2)
cyl((0,0,.44),.30,.58,ruby,'z',16)
cyl((0,0,.87),.235,.29,hide,'z',12)
for z,r,h in [(.69,.43,.17),(.46,.335,.075),(-.22,.763,.19),(-.86,.467,.14)]:
    cyl((0,0,z),r,h,gold,'z',24)
box((0,-.756,-.22),(.42,.09,.42),high,.025,(0,pi/4,0))
gem((0,-.836,-.22),(.165,.12,.165),jade,2)
portrait('tonic',2.58)
