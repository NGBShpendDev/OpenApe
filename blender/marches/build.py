"""Blender 5.3 • one Meshopt kit per high-road settlement. Units m, forward -Y.
Paint baked to vertices, game supplies the shared object-space grain tile."""
from pathlib import Path
import sys
root=Path(__file__).resolve().parents[2]
sys.path.insert(0,str(root/'blender/islanders'))
sys.path.insert(0,str(Path(__file__).parent))
from metal import *
from workshops import workshop
out=root/'art/marches'
preview=root/'previews/marches'
out.mkdir(exist_ok=True)
preview.mkdir(exist_ok=True)
bpy.ops.wm.read_factory_settings(use_empty=True)
def lance(a,b,r,c):
    axis=Vector(b)-Vector(a)
    h=axis.length
    tube(a,[(0,r*.53,metal),(.26*h,r,c),(.73*h,r*.54,tone(c,1.37)),(h,.002,shine)],7,axis)
def jewel(x,y,z,r,c):
    tube((x,y,z),[(0,r,wood),(.04,r,gold),(.08,.86*r,ink),(.12,.71*r,c),(.185,.3*r,shine)],16,(0,-1,0))
def canopy(i,r,h):
    # The silhouette is repeated on signposts, shrine roofs and the guild caps.
    profiles=[
      [(0,1),(.08,1),(.11,.92),(.35,.65),(.71,.26),(1,.04)],
      [(0,1),(.055,1),(.11,.85),(.19,.78),(.2,.84),(.59,.43),(.6,.5),(1,.03)],
      [(.22,1),(.28,1),(.22,.82),(.34,.5),(.53,.32),(.54,.66),(.6,.66),(.57,.54),(.75,.32),(1,.06)],
      [(0,1),(.08,1),(.16,.84),(.37,.91),(.61,.78),(.82,.4),(1,.09)],
      [(0,.8),(.13,1),(.36,.95),(.55,.85),(.78,.63),(.95,.31),(1,.035)],
      [(0,1),(.16,1),(.21,.84),(.58,.64),(.64,.6),(.74,.33),(.95,.33),(1,.42)],
      [(0,.93),(.08,1),(.16,.62),(.48,.45),(.6,.65),(.66,.66),(.71,.52),(1,.04)],
      [(0,1),(.07,1),(.29,.76),(.34,.81),(.58,.52),(.63,.57),(.92,.2),(1,.045)]]
    n=[10,8,6,22,24,12,8,9][i]
    tube((0,0,0),[(z*h,w*r,gold if j==1 else ink if j==0 else tone(roof,1 if j%2 else .77)) for j,(z,w) in enumerate(profiles[i])],n)
    return profiles[i]
def house(i,near):
    slab((0,0,.11),(6,5.9,.93),slate,.09)
    slab((0,0,2.5),(5.48,5.48,4.14),wall,.14)
    for z,w,c in [(.6,5.88,trim),(.81,5.8,gold),(3.98,5.8,trim),(4.26,6.3,wood),(4.48,6.52,trim)]:
        slab((0,0,z),(w,w,.23),c,.045)
    for x in [-2.68,2.68]:
        for y in [-2.68,2.68]:
            tube((x,y,.55),[(0,.37,ink),(.54,.37,metal),(.61,.31,gold),(.7,.25,trim),(3.14,.25,trim),(3.41,.4,gold),(3.77,.38,wood)],8)
    for n in range(4):
        start=len(V)
        for x in ([-1.72,1.72] if not n else [-1.28,1.28]):
            slab((x,-2.78,2.48),(1.16,.16,1.89),wood,.048)
            slab((x,-2.89,2.5),(.94,.11,1.53),glass,.05)
            if near:
                for z in [1.6,2.58,3.39]:slab((x,-3,z),(1.22,.17,.12),trim)
                slab((x,-3,2.48),(.084,.14,1.7),wood)
                for s in [-1,1]:
                    bar((x,-3,3.71),(x+.72*s,-3,3.38),.08,trim)
                    slab((x+.51*s,-2.96,2.47),(.094,.12,1.61),metal)
        if near:
            for s in [-1,1]:bar((s*2.59,-2.94,3.08),(s*1.65,-2.94,4.18),.115,trim,gold)
        q=Matrix.Rotation(n*pi/2,3,'Z')
        for j in range(start,len(V)):V[j]=tuple(q@Vector(V[j]))
    slab((0,-2.82,1.66),(1.87,.26,3.02),wood,.1)
    for j in range(3):slab((0,-3.43+j*.23,.09+j*.16),(2.7-j*.31,1.22,.19),stone,.04)
    if near:
        for j in range(7):slab(((j-3)*.21,-3,1.64),(.201,.1,2.24),tone(trim,.78+j%3*.14))
        for s in [-1,1]:
            for z in [.88,2.4]:slab((s*.51,-3.1,z),(.54,.14,.12),gold)
            orb((s*.15,-3.17,1.48),.087,gold)
            bar((s*.89,-3.13,2.76),(0,-3.13,3.4),.11,trim,gold)
            for j in range(5):orb((s*(.15+j*.46),-3.31,3.97-.47*sin(j*pi/4)),.092,accent,8)
        jewel(0,-3.24,3.49,.39,accent)
    z0=4.55
    h=[4.75,5.46,4.92,3.82,3,2.16,5.25,4.4][i]
    start=len(V)
    profile=canopy(i,4.39,h)
    for j in range(start,len(V)):V[j]=(V[j][0],V[j][1],V[j][2]+z0)
    if near:
        for j in range([10,8,6,11,12,12,8,9][i]):
            a=tau*j/[10,8,6,11,12,12,8,9][i]
            def at(r,z):return (r*cos(a),r*sin(a),z)
            if i==4:
                for r,z,w in [(4.27,.3,.174),(3.48,.61,.31),(1.94,.89,.26)]:orb(at(r,z0+h*z),w,milk,10)
            else:
                for (z,r),(u,v) in zip(profile[1:],profile[2:]):
                    bar(at(4.42*r,z0+h*z),at(4.42*v,z0+h*u),.062,trim if i%2 else gold,n=6)
            if i==1:lance(at(4.15,z0+.37),at(4.15,z0-.72-j%3*.34),.16,aqua)
            if i in (2,6):
                tip=z0+profile[0][0]*h
                bar(at(4.23,tip),at(4.23,tip-.89),.048,gold)
                orb(at(4.23,tip-.95),.25,glass)
    top=z0+h
    if i==5:
        for x in [-1.28,0,1.28]:
            tube((x,0,top-.63),[(0,.51,wood),(.8,.43,metal),(1,.49,gold),(2.8-abs(x),.45,slate),(3-abs(x),.59,metal),(3.25-abs(x),.61,gold)],10)
    elif i==0:
        for tilt in [1.57,.54]:hoop((0,0,top+1),1.36,.083,gold,28,tilt)
        orb((0,0,top+1),.58,accent)
    elif i==7:
        for s in [-1,1]:
            for j in range(4):lance((s*j*.45,0,top+j*.24),(s*(.48+j*.53),0,top+j*.58+1),.2,honey)
            bar((0,0,top-.14),(s*2,0,top+1.19),.18,oak)
    else:
        orb((0,0,top),.37,gold)
        lance((0,0,top),(0,0,top+1.44),.26,accent)
    return finish('House' if near else 'Far')
def beast(i):
    # Eyes with raised brows and catchlights. The separate limbs pivot at the shoulder.
    orb((0,0,0),.63,roof,24)
    tube((0,0,-.19),[(0,.61,ink),(.06,.66,gold),(.12,.65,metal)],24)
    for s in [-1,1]:
        x=.228*s
        orb((x,-.52,.054),.197,trim,16)
        orb((x,-.61,.054),.144,shine,16)
        orb((x,-.73,.054),.074,ink,12)
        orb((x-.027,-.796,.088),.022,milk,8)
        lance((x*.34,-.7,.19),(s*.57,-.48,.35),.087,gold)
    if i in (0,7):
        lance((0,-.56,0),(0,-.92,-.23),.132,honey)
        for s in [-1,1]:
            for j in range(4):lance((.2*s,.07,.21),((.56+.12*j)*s,.18,.97-.18*j),.14,accent if j%2 else gold)
            if i==7:
                for j in range(3):lance((s*.4,0,.48),(s*(.55+j*.32),.06,1.38-.26*j),.113,honey)
        for j in range(7):lance(((j-3)*.105,.06,-.27),((j-3)*.24,.48,-1.09+abs(j-3)*.14),.15,trim if j%2 else accent)
    if i==1:
        for s in [-1,1]:
            lance((s*.3,0,.21),(s*.55,.08,1.17),.24,accent)
            orb((s*.124,-.6,-.16),.16,milk)
            for j in range(3):lance((s*.44,0,.17),(s*(.87-j*.07),.09,-.53+.15*j),.137,stone)
        orb((0,-.762,-.117),.088,ink)
        for j in range(5):lance((0,.23,-.28),((j-2)*.49,1.56,-.83+abs(j-2)*.33),.24,aqua)
    if i in (2,4,6):
        if i==2:
            orb((0,.29,.52),.73,milk,20)
            for j in range(13):
                a=tau*j/13
                bar((0,.34,.58),(.79*cos(a),.32,.58+.79*sin(a)),.077,metal,accent)
        elif i==4:tube((0,0,.22),[(0,.99,shine),(.11,1.07,milk),(.39,.9,red),(.71,.55,roof),(.82,.13,accent)],24)
        else:tube((0,0,.33),[(0,.73,gold),(.13,.66,metal),(.58,.31,roof),(.73,.12,accent)],12)
        for j in range(8):
            a=tau*j/8
            x,y=cos(a),sin(a)
            bar((.38*x,.38*y,-.32),(.51*x,.51*y,-.65),.087,roof,accent)
            bar((.51*x,.51*y,-.65),(.64*x,.64*y,-1-j%3*.086),.072,accent,gold,.027)
            orb((.64*x,.64*y,-1-j%3*.086),.07,shine,8)
            if i==4:orb((x*.897,y*.897,.6),.105,milk,8)
    if i in (3,5):
        if i==3:lance((0,-.44,.17),(0,-.79,1.29),.21,gold)
        for s in [-1,1]:
            for j in range(3):
                a=(s*(.61+.08*j),.36*j-.4,-.41)
                bar((s*.38,.31*j-.32,-.19),a,.092,metal)
                lance(a,(s*.59,.51*j-.51,-.83),.109,gold)
            if i==5:tube((s*.32,0,.31),[(0,.184,ink),(.72,.162,metal),(.81,.19,gold),(.86,.13,red)],10,(s*.26,0,1))
    jewel(0,-.56,-.31,.124,accent)
    body=finish('Spirit')
    for j in range(7):
        length=[1.34,.75,.93,1.25,.71,1.56,1.26,1.45][i]*(1-.085*j)
        a=j*.159-.36
        base=(.12,j*.085-.12,.02)
        tip=(length*cos(a),length*sin(a)*1.37,.39-.12*j)
        lance(base,tip,.149 if i%2 else .122,accent if j%3 else gold)
        if i in (3,5):bar((0,0,0),tip,.035,ink,gold)
    bar((0,0,0),(.38,.11,.08),.147,trim,gold)
    fin=finish('Fin')
    return body,fin
def relic(i):
    hoop((0,0,0),.42,.047,gold,32,pi/2)
    hoop((0,0,0),.34,.024,metal,32,pi/2)
    jewel(0,0,0,.236,accent)
    for j in range(3+i):
        a=tau*j/(3+i)
        def at(r):return (r*sin(a),0,r*cos(a))
        lance(at(.25),at(.78 if j%2==0 else .63),.103,accent)
        orb(at(.44),.072,shine,8)
    return finish('Charm')
def cap(i,j):
    r=.347 if j else .269
    tube((0,0,0),[(-.071,.19,wood),(-.04,r,trim),(-.019,r,gold),(.019,.224,roof),(.083,.211,roof),(.11,.209,gold),(.19,.134,trim),(.21,.04,trim)],24)
    jewel(0,-.173,.056,.068,accent)
    for k in range(3+i%4):
        a=tau*k/(3+i%4)
        lance((.17*cos(a),.17*sin(a),.11),(.22*cos(a),.22*sin(a),.38-j*.14),.052,accent if j else gold)
    return finish('Hat'+str(j))
def lantern():
    tube((0,0,0),[(-.25,.38,slate),(.41,.29,metal),(.48,.24,gold),(2.35,.102,trim),(2.44,.35,metal),(2.53,.32,gold),(3.28,.27,shine),(3.34,.4,trim),(3.42,.39,gold),(3.93,.037,roof)],8)
    for k in range(6):
        x,y=.31*cos(k*pi/3),.31*sin(k*pi/3)
        bar((x,y,2.5),(x,y,3.3),.03,trim)
    finish('Beacon')
mat=bpy.data.materials.new('Marquetry');mat.use_nodes=True
mat.node_tree.links.new(mat.node_tree.nodes.new('ShaderNodeVertexColor').outputs[0],mat.node_tree.nodes.get('Principled BSDF').inputs[0])
def move(obj,x,z,scale):
    obj.location=(x,0,z);obj.scale=(scale,)*3;obj.data.materials.append(mat)
    obj.hide_render=False
sets=[]
for i,palette in enumerate([
 (0x465598,0x9281a5,0x392e63,0xbeabff),(0x79adcb,0xc3dee0,0x395576,0x69ffff),
 (0x218589,0xe8bd92,0x984034,0x5bf7de),(0xb54228,0xe7a750,0x863d20,0xffc636),
 (0xb53560,0xcce098,0x456536,0x9dea56),(0x5b4954,0xb55337,0x492f30,0xff762e),
 (0x684287,0x9298c4,0x303654,0xeb88ff),(0x30755b,0xdda35d,0x763525,0x70ffb1)]):
    roof,wall,trim,accent=map(dye,palette)
    before=set(bpy.context.scene.objects)
    home=house(i,True);house(i,False)
    body,fin=beast(i)
    bench,part=workshop(i,roof,trim,accent)
    token=relic(i);cap(i,0);cap(i,1);lantern()
    bpy.ops.object.select_all(action='DESELECT')
    for obj in set(bpy.context.scene.objects)-before:
        obj.select_set(True);obj.hide_render=True
    bpy.ops.export_scene.gltf(filepath=str(out/(str(i)+'.glb')),export_format='GLB',use_selection=True,export_texcoords=False,export_vertex_color='ACTIVE',export_materials='NONE',export_meshopt_compression_enable=True,export_meshopt_extension='EXT_meshopt_compression')
    for obj in set(bpy.context.scene.objects)-before:obj.name=str(i)+'_'+obj.name
    sets.append((home,body,fin,token,bench,part))
s=bpy.context.scene;s.render.engine='CYCLES';s.cycles.samples=5;s.cycles.device='CPU'
s.render.resolution_percentage=100
s.world=bpy.data.worlds.new('Sky');s.world.color=(.47,.55,.74)
bpy.ops.object.camera_add(location=(0,-60,15));s.camera=cam=bpy.context.object
cam.rotation_euler=(math.radians(76),0,0);cam.data.type='ORTHO'
bpy.ops.object.light_add(type='SUN',rotation=(.78,-.56,-.1));bpy.context.object.data.energy=4.2
s.render.film_transparent=True;s.render.image_settings.file_format='WEBP'
s.render.image_settings.color_mode='RGBA';s.render.image_settings.quality=94
s.render.resolution_x=s.render.resolution_y=144
cam.data.ortho_scale=1.72;cam.location=(0,-60,0);cam.rotation_euler.x=pi/2
for i,(_,_,_,token,_,_) in enumerate(sets):
    move(token,0,0,1);s.render.filepath=str(out/(str(i)+'.webp'));bpy.ops.render.render(write_still=True)
    token.hide_render=True
s.render.film_transparent=False;s.render.image_settings.file_format='JPEG'
s.render.resolution_x=1680;s.render.resolution_y=816
cam.data.ortho_scale=73;cam.location=(0,-60,15);cam.rotation_euler.x=math.radians(76)
for i,(home,body,fin,token,bench,part) in enumerate(sets):
    x=(i%4-1.5)*18;z=8-17*(i//4)
    move(home,x-3.8,z-5.7,1);home.rotation_euler.z=.34
    move(body,x+4.4,z,2.18)
    move(fin,x+5.32,z,2.18)
    other=fin.copy();bpy.context.collection.objects.link(other);other.scale.x*=-1;other.location.x=x+3.48
    move(token,x+4.4,z-4,1.72)
    move(bench,x+4.4,z+3,.98);move(part,x+4.4,z+3+.98*2.6,.98)
s.render.filepath=str(preview/'craft.jpg');bpy.ops.render.render(write_still=True)
