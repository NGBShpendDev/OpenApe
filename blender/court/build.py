"""Blender background build, then run pack.cjs. Originals remain untouched."""
import bpy, os
from math import pi, sin, cos, radians as rad
from mathutils import Vector, Quaternion, Matrix
from pathlib import Path
dest=Path(os.environ.get('COURT_TEMP','/tmp/mudtopia-court'))
dest.mkdir(exist_ok=True,parents=True)
src=Path(os.environ.get('COURT_INPUT',Path.home()/'Downloads'))
X,Y,Z=(1,0,0),(0,1,0),(0,0,1)
def rot(axis,degrees):return Quaternion(axis,rad(degrees))
def material(name,metal):
    m=bpy.data.materials.new(name);m.use_nodes=True
    node=m.node_tree.nodes.get('Principled BSDF')
    node.inputs['Metallic'].default_value=metal
    node.inputs['Roughness'].default_value=.3
    return m

def regalia(arm,bot):
    # Turned shapes with rolled edges. All trim shares one skin, two draws.
    verts=[];faces=[];colors=[];bones={};slots=[]
    gold=(1,.52,.115);pale=(1,.84,.4);iron=(.034,.046,.093);blue=(.105,.155,.25)
    light=(1,.045,.24) if bot else (.1,1,.86)
    def lathe(bone,p,profile,c,axis=Z,n=16,stretch=1,tilt=0):
        q=rot(Y,tilt)@Vector(Z).rotation_difference(Vector(axis))
        start=len(verts)
        for h,r in profile:
            for j in range(n):
                a=j*2*pi/n
                bones.setdefault(bone,[]).append(len(verts))
                verts.append(Vector(p)+q@Vector((cos(a)*r,sin(a)*r*stretch,h)))
                colors.append((*c,1))
        for i in range(len(profile)-1):
            for j in range(n):
                a=start+i*n+j;b=start+i*n+(j+1)%n
                faces.append((a,b,b+n,a+n));slots.append(int(c==light))
        end=len(verts)-n
        faces.extend([tuple(reversed(range(start,start+n))),tuple(range(end,end+n))])
        slots.extend([int(c==light)]*2)
    def band(b,p,r,w,c,axis=Z,stretch=1,n=16):
        lathe(b,p,[(-w,r*.92),(-w*.7,r),(w*.7,r),(w,r*.92)],c,axis,n,stretch)
    def jewel(b,p,r,c,stretch=1,tilt=0):
        lathe(b,p,[(-r*stretch,.0005),(0,r),(r*stretch,.0005)],c,Z,6,.74,tilt)
    if not bot:
        # Diadem, eleven leaves with pearls and a luminous centre stone
        for z,r,w,c in [(2.004,.133,.012,gold),(2.017,.137,.005,pale),(1.989,.13,.005,pale)]:
            band('Head',(0,-.031,z),r,w,c,Z,1.04,32)
        for i in range(11):
            a=i*2*pi/11;x,y=.133*sin(a),-.031-.142*cos(a)
            h=.103 if not i else .046 if i in (1,10) else .068
            jewel('Head',(x,y,2.026),.039,gold,h/.039,sin(a)*17)
            jewel('Head',(x*1.09,y-.019*cos(a),2.029),.022,light if not i else pale,h* .56/.022,sin(a)*17)
            jewel('Head',(x*1.13,y,2.029+h),.009,light,1.2)
        for k,d in [('Left',1),('Right',-1)]:
            for x in [.772,.725]:
                band(k+'ForeArm',(x*d,.02,1.495),.063,.012,gold,X)
            jewel(k+'ForeArm',(.75*d,-.042,1.495),.021,light,1.25)
            band('Head',(.171*d,-.07,1.812),.004,.048,gold,n=8)
            jewel('Head',(.171*d,-.07,1.803),.019,pale,1.75)
            jewel('Head',(.171*d,-.07,1.755),.014,light,1.8)
        for z,r in [(1.55,.105),(1.53,.111)]:band('Neck',(0,.008,z),r,.006,gold,Z,.95)
        jewel('Spine2',(0,-.124,1.506),.036,gold,1.42)
        jewel('Spine2',(0,-.148,1.506),.023,light,1.38)
    else:
        # Lamellar gorget and a reactor behind a hexagonal glass lens
        for z,r,w,c in [(1.41,.173,.086,iron),(1.486,.175,.016,gold),(1.34,.167,.018,blue),(1.321,.158,.008,light)]:
            band('spine_05',(0,0,z),r,w,c,Z,.85)
        for y,r,c in [(-.14,.096,gold),(-.155,.082,iron),(-.171,.066,light),(-.183,.047,iron),(-.194,.029,light)]:
            band('spine_05',(0,y,1.423),r,.013,c,Y,n=8)
        for z,r,w,c in [(1.268,.151,.056,blue),(1.187,.147,.061,iron),(1.226,.149,.006,gold)]:
            band('spine_02',(0,0,z),r,w,c,Z,.93)
        for z,r,w,c in [(1.09,.156,.055,iron),(1.14,.154,.012,gold),(1.044,.155,.011,gold)]:
            band('pelvis',(0,0,z),r,w,c,Z,.82)
        jewel('pelvis',(0,-.14,1.09),.054,gold,1.15)
        jewel('pelvis',(0,-.166,1.09),.032,light,1.1)
        for k,d in [('l',1),('r',-1)]:
            up,lo='upperarm_'+k,'lowerarm_'+k
            for x,r,w,c in [(.222,.154,.105,iron),(.228,.16,.049,blue),(.179,.158,.014,gold),(.282,.155,.014,gold),(.323,.137,.024,iron),(.344,.129,.009,light),(.366,.116,.013,gold)]:
                band(up,(x*d,.026,1.505),r,w,c,X,n=12)
            for x,r,w,c in [(.688,.11,.127,iron),(.607,.119,.03,blue),(.58,.12,.012,gold),(.644,.117,.01,light),(.752,.117,.027,blue),(.788,.122,.012,light),(.813,.112,.016,gold)]:
                band(lo,(x*d,.023,1.501),r,w,c,X,n=10)
            for z,r,w,c in [(.34,.091,.163,iron),(.492,.097,.021,gold),(.445,.094,.012,light),(.258,.093,.023,blue),(.198,.088,.014,gold)]:
                band('calf_'+k,(d*.1,.005,z),r,w,c,Z,1.18,10)
            jewel('calf_'+k,(d*.1,-.086,.472),.055,blue,1.7)
            for x in [.66,.71,.76]:
                jewel(lo,(x*d,-.08,1.505),.03,gold,1.26)
    mesh=bpy.data.meshes.new('Ceremonial metalwork')
    mesh.from_pydata(verts,[],faces);mesh.update()
    attr=mesh.color_attributes.new(name='Tint',type='FLOAT_COLOR',domain='POINT')
    for v,c in zip(attr.data,colors):v.color=c
    mesh.materials.append(material('Burnished',.65))
    mesh.materials.append(material('Pulse',.12))
    for f,s in zip(mesh.polygons,slots):f.material_index=s
    ob=bpy.data.objects.new('Resonator' if bot else 'Regalia',mesh)
    bpy.context.collection.objects.link(ob);ob.parent=arm;ob.matrix_world=Matrix.Identity(4)
    for name,indices in bones.items():ob.vertex_groups.new(name=name).add(indices,1,'REPLACE')
    ob.modifiers.new(name='Binding',type='ARMATURE').object=arm

def animate(arm,bot):
    ad=arm.animation_data_create()
    bs=arm.pose.bones
    ws={b.name:(arm.matrix_world@b.bone.matrix_local).to_quaternion() for b in bs}
    def key(name,q):
        b=bs[name];r=ws[name]
        b.rotation_quaternion=r.inverted()@q@r
        b.keyframe_insert('rotation_quaternion',frame=f,group=name)
    clips={'idle':72,'walk':30,'attack':30,'special':30,'hit':15,'death':54,'taunt':75,'plead':96} if bot else {'idle':96,'greet':96,'bless':108,'bow':90,'reach':96}
    shoes=next(o for o in bpy.context.scene.objects if 'flipflops' in o.name or 'Shoewear' in o.name)
    ground=min((shoes.matrix_world@v.co).z for v in shoes.data.vertices)
    for name,length in clips.items():
        action=bpy.data.actions.new(name)
        ad.action=action
        for f in range(0,length+1,3):
            u=f/length;a=u*2*pi
            wave=sin(a);breath=cos(a)
            def smooth(t):
                t=min(1,max(0,t));return t*t*(3-2*t)
            def arc(start,end):return sin(pi*max(0,min(1,(u-start)/(end-start))))**2
            salute=arc(0,1) if name=='greet' else 0
            prayer=sin(pi*u)**2 if name=='bless' else 0
            bow=sin(pi*u)**2 if name=='bow' else 0
            step=wave if name=='walk' else 0
            fall=smooth(u*1.55) if name=='death' else 0
            recoil=arc(-.15,.75) if name=='hit' else 0
            load=arc(0,1) if name in ('attack','special') else 0
            punch=smooth((u-.65)/.31) if name in ('attack','special') else 0
            boast=sin(pi*u)**2 if name=='taunt' else 0
            hold=smooth(u/.28)*(1-smooth((u-.76)/.24))
            plea=hold if name=='plead' else 0
            hip='pelvis' if bot else 'Hips'
            drop=.04+.4*fall if bot else .003
            bs[hip].location=ws[hip].inverted()@Vector((0,0,-drop))
            bs[hip].keyframe_insert('location',frame=f)
            lean=(9+wave*2+14*punch-15*load-21*recoil+30*fall-8*boast+13*plea) if bot else 1.6*wave+19*bow-4*prayer
            twist=(5+5*wave+12*step-34*load+29*punch) if bot else -7+4*wave-10*salute
            for spine in (['spine_01','spine_03','spine_05'] if bot else ['Spine','Spine1','Spine2']):
                key(spine,rot(Z,twist/3)@rot(X,lean/3))
            key('head' if bot else 'Head',rot(Z,-twist*.75+6*wave)@rot(Y,(4 if bot else 5)*breath+8*salute)@rot(X,-lean*.65+18*bow+21*fall+plea*(15-24*smooth((u-.36)/.34))-8*prayer+5*boast*sin(3*a)))
            for d,k in [(1,'l'),(-1,'r')]:
                side='Left' if d==1 else 'Right'
                def limb(machine,royal):return machine+'_'+k if bot else side+royal
                thigh=-15 if bot else -4
                knee=24 if bot else 7
                if name=='walk':
                    lift=max(0,-breath*d)
                    thigh+=step*d*16-20*lift;knee+=36*lift
                thigh-=fall*35;knee+=fall*105
                key(limb('thigh','UpLeg'),rot(Y,-d*(8 if bot else 1))@rot(X,thigh))
                key(limb('calf','Leg'),rot(X,knee))
                key(limb('foot','Foot'),rot(X,-knee-thigh+fall*36)@rot(Y,d*(8 if bot else 1)))
                if bot:
                    drive=punch if d<0 or name=='special' else 0
                    wind=load if d<0 or name=='special' else 0
                    down=56+4*d*wave-40*wind-33*boast+13*fall+23*drive
                    forward=10+18*d*step-31*wind+78*drive+26*boast-20*recoil
                    flex=56-12*d*wave+31*wind-52*drive-42*fall
                    lift=14+45*wind+48*boast
                    if name=="special":
                        down-=25*load;forward+=60*load;lift+=24*load
                    # Open the palms as he looks up.
                    ask=plea*(.6 if d>0 else 1)
                    down+=18*ask;forward+=35*ask;lift+=27*ask;flex-=29*ask
                    curl=64-53*ask
                else:
                    s=salute if d<0 else 0
                    down=69+3*wave*d-43*s-31*prayer
                    forward=2+4*breath*d+16*prayer
                    flex=21+5*d*wave+54*s+29*prayer
                    lift=5+103*s+40*prayer
                    curl=13+6*d-11*s
                    if name=='reach' and d<0:
                        down+=13*hold;forward+=61*hold;lift+=25*hold;curl-=5*hold
                    key(side+'Strand2',rot(X,4*wave+lean*.42)@rot(Y,d*3*breath))
                key(limb('upperarm','Arm'),rot(X,-forward)@rot(Y,d*down))
                key(limb('lowerarm','ForeArm'),rot(X,-lift)@rot(Z,-d*flex))
                key(limb('hand','Hand'),rot(Z,d*(4 if bot else 8))@rot(Y,d*(15 if bot else 4+salute*16*sin(a*4))))
                for digit in ('index','middle','ring','pinky'):
                    for j in (1,2,3):
                        key(f'{digit}_0{j}_{k}' if bot else side+'Hand'+digit.title()+str(j),rot(Y,d*curl))
            if not bot:
                for j in range(2,6):key('HairBack'+str(j),rot(X,-2+1.7*sin(a-j*.45))@rot(Y,2*wave))
        # Solve the pelvis against the actual deformed soles, including the
        # raised heel in the kneel. The runtime supplies horizontal travel.
        for f in range(0,length+1,3):
            bpy.context.scene.frame_set(f)
            shoe=shoes.evaluated_get(bpy.context.evaluated_depsgraph_get())
            sole=min((shoe.matrix_world@v.co).z for v in shoe.data.vertices)
            bs[hip].location+=ws[hip].inverted()@Vector((0,0,ground-sole))
            bs[hip].keyframe_insert('location',frame=f)
        track=ad.nla_tracks.new();track.name=name;track.mute=True
        track.strips.new(name,0,action)
        ad.action=None
    for track in ad.nla_tracks:track.mute=False

for bot,key,name in [(False,'432','sage'),(True,'553253e6e6763141495ea65c7c11e55b','razz')]:
    bpy.ops.wm.read_factory_settings(use_empty=True)
    bpy.ops.import_scene.gltf(filepath=str(src/(key+'.glb')))
    arm=next(o for o in bpy.context.scene.objects if o.type=='ARMATURE')
    for o in bpy.context.scene.objects:
        if o.type=='MESH' and o.find_armature():
            assert o.data.uv_layers
            print(o.name,'unweighted',sum(1 for v in o.data.vertices if sum(g.weight for g in v.groups)<.99))
    for b in arm.data.bones:
        if b.name in ['hand_l','LeftHand','LeftHandIndex1','index_01_l']:print(b.name,arm.matrix_world@b.head_local)
    regalia(arm,bot)
    scene=bpy.context.scene;scene.render.fps=30
    animate(arm,bot)
    bpy.ops.export_scene.gltf(filepath=str(dest/(name+'.glb')),export_format='GLB',export_animation_mode='NLA_TRACKS',export_frame_step=3,export_tangents=True,export_image_format='NONE',export_vertex_color='ACTIVE',export_optimize_animation_size=True)
