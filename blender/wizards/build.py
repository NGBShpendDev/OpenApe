"""The milliner, the glover and the cobbler. Dimensions in metres, Y up, Z forward."""
import bpy,sys,math
from math import sin,cos,pi,tau,sqrt
from mathutils import Vector
from pathlib import Path
root=Path(__file__).resolve().parents[2]
work=Path(sys.argv[sys.argv.index('--')+1])
bpy.ops.wm.read_factory_settings(use_empty=True)
bpy.ops.import_scene.gltf(filepath=str(root/'art/hero/ape.glb'),bone_heuristic='BLENDER')
scene=bpy.context.scene
arm=next(o for o in scene.objects if o.type=='ARMATURE')
skin=bpy.data.objects['BAYC_Fur_Cheetah_GEO']
assert len(arm.data.bones)==89
def joint(name):
    p=arm.matrix_world@arm.data.bones[name].head_local
    return Vector((p.x,p.z,-p.y))
def xyz(p):return (p[0],-p[2],p[1])
ink,cloth,silk,lining,welt,gold,ivory,gem,hide=range(9)
# Rank, brocade cell, brim radius, roll, shaft, upturned toe and crown spine.
# Crown control knots carry height, lateral displacement and the felt radius.
patterns={
 'wanderer':(0,0,.372,.028,.246,.011,[(.16,0,.16),(.29,-.025,.103),(.38,-.058,.063),(.418,-.141,.031),(.392,-.203,.004)]),
 'reed':(1,1,.334,.054,.273,.024,[(.15,.022,.171),(.28,.04,.115),(.384,.015,.075),(.49,-.064,.004)]),
 'vesper':(2,10,.394,.025,.238,.044,[(.18,-.02,.158),(.326,.02,.127),(.437,.10,.08),(.463,.205,.039),(.383,.278,.004)]),
 'silk':(2,2,.406,.035,.258,.052,[(.162,-.023,.151),(.303,-.073,.103),(.45,-.045,.069),(.54,.074,.004)]),
 'bloom':(2,6,.392,.044,.231,.028,[(.158,.036,.17),(.23,.058,.136),(.354,.038,.092),(.419,-.058,.046),(.402,-.141,.004)]),
 'snow':(2,4,.349,.022,.302,.019,[(.175,.002,.17),(.296,.04,.112),(.36,.129,.084),(.317,.24,.052),(.208,.271,.004)]),
 'ash':(3,3,.386,.045,.284,.046,[(.16,-.018,.172),(.293,-.074,.141),(.392,-.081,.102),(.493,-.022,.062),(.582,-.044,.004)]),
 'dusk':(3,5,.434,.068,.259,.062,[(.18,.045,.157),(.293,.12,.116),(.351,.202,.076),(.34,.295,.044),(.274,.373,.004)]),
 'pyre':(3,7,.391,.049,.307,.041,[(.162,0,.17),(.258,-.04,.143),(.382,-.091,.106),(.497,-.084,.057),(.61,.033,.004)]),
 'rime':(3,8,.375,.039,.316,.031,[(.161,.008,.169),(.279,-.014,.132),(.39,.014,.093),(.547,0,.048),(.647,.037,.004)]),
 'briar':(3,11,.411,.057,.286,.038,[(.162,.014,.166),(.278,.056,.115),(.406,.022,.089),(.49,-.056,.058),(.539,-.174,.004)]),
 'eclipse':(4,9,.449,.067,.314,.079,[(.177,-.036,.157),(.309,-.11,.113),(.414,-.187,.079),(.434,-.284,.042),(.364,-.375,.004)]),
 'meridian':(4,12,.422,.042,.331,.058,[(.16,.0,.168),(.309,.02,.113),(.475,.0,.089),(.58,-.04,.041),(.684,0,.004)])
}
pieces=[]
def start():
    global verts,faces,tints,uv,smooth
    verts,faces,tints,uv,smooth=[],[],[],[],[]
def vertex(p,m,ao=1,tile=15,u=.5,v=.5,rank=0):
    verts.append(xyz(p))
    tints.append((m/10,min(1,ao),rank/3,1))
    uv.append(((tile%4+.014+.972*u)/4,1-(tile//4+.014+.972*v)/4))
def grid(n,k,shape,mat,flip=False,flat=False,tile=15,rank=0):
    for j in range(k+1):
        for i in range(n+1):
            u,v=i/n,j/k
            role,ao=mat(u,v) if callable(mat) else (mat,1)
            vertex(shape(u,v),role,ao,tile,u,v,rank)
            if i*j:
                a=len(verts)-1
                f=(a-n-2,a-n-1,a,a-1)
                faces.append(f[::-1] if flip else f)
                smooth.append(not flat)
def finish(name,bone=None):
    data=bpy.data.meshes.new(name)
    data.from_pydata(verts,[],faces)
    data.update()
    assert not data.validate(),name
    assert all(f.area>1e-12 for f in data.polygons),(name,[list(f.vertices) for f in data.polygons if f.area<=1e-12][:3])
    for f,s in zip(data.polygons,smooth):f.use_smooth=s
    tint=data.color_attributes.new(name='Finish',type='FLOAT_COLOR',domain='POINT')
    tint.data.foreach_set('color',[x for c in tints for x in c])
    tex=data.uv_layers.new(name='Stitches')
    tex.data.foreach_set('uv',[x for l in data.loops for x in uv[l.vertex_index]])
    ob=bpy.data.objects.new(name,data)
    scene.collection.objects.link(ob)
    if bone:ob['socket']=bone
    pieces.append(ob)
    return ob

def pipe(path,r,m,n=6):
    path=list(map(Vector,path))
    axes=[]
    for i,p in enumerate(path):
        t=(path[min(i+1,len(path)-1)]-path[max(0,i-1)]).normalized()
        # Parallel transport avoids sudden half twists along the profile.
        b=axes[-1][0] if axes else t.cross(Vector((0,0,1)))
        b=b-t*b.dot(t)
        if b.length<.1:b=t.orthogonal()
        b.normalize()
        axes.append((b,t.cross(b)))
    def segment(u,v):
        i=round(v*(len(path)-1))
        a,b=axes[i]
        return path[i]+r*(a*cos(tau*u)+b*sin(tau*u))
    grid(n,len(path)-1,segment,m)

def lerp(a,b,t):return a+(b-a)*t
def leaf(frame,x,y,tx,ty,r,m,bow=0,z=0,steps=7):
    # Concave flutes, hammered spine and folded gold selvedge.
    dx,dy=tx-x,ty-y
    scale=math.hypot(dx,dy)
    def vane(u,v):
        l=sin(v*pi)
        t=u*2-1
        d=l*bow+r*t*(.04+l**.83)
        return frame(x+dx*v+d*dy/scale,y+dy*v-d*dx/scale,z+r*l*(.83-.57*abs(t)))
    grid(6,steps,vane,lambda u,v:(gold if u in (0,1) else m,.62+.29*v+.09*cos(4*pi*u)),flat=True)
def stone(frame,x,y,w,h,z=0,n=6,rank=0):
    # Three bevels keep the bezel distinct in the small inventory portraits.
    for a,b,d,e,m in [(1,.82,0,.19,gold),(.82,.69,.19,.18,ink),(.69,.47,.18,.39,gem),(.47,.024,.39,.48,gem)]:
        grid(n,1,lambda u,v:frame(x+w*lerp(a,b,v)*sin(u*tau),y+h*lerp(a,b,v)*cos(u*tau),z+w*lerp(d,e,v)),m,True,True,rank=rank)
def orbit(frame,x,y,r,z,m=gold,w=.004):
    pipe([frame(x+r*sin(tau*i/32),y+r*cos(tau*i/32),z) for i in range(33)],w,m)
def crest(frame,size,large=False):
    # These motifs recur at three physical scales on hats, boots and gloves.
    f=lambda x,y,z:frame(x*size,y*size,z*size)
    for s in [-1,1]:
        def blade(x,y,tx,ty,w,m,b=0,z=0):
            leaf(f,s*x,y,s*tx,ty,w,m,s*b,z,7 if large else 4)
        if key=='wanderer':
            blade(.07,0,.72,.32,.108,silk,.09)
        elif key=='reed':
            for j in range(3):blade(.12+j*.11,-.1,.55+j*.19,.74-j*.23,.108,silk,.11)
        elif key=='vesper':
            blade(.01,.07,.79,.59,.154,silk,.08)
            blade(.13,.01,.51,-.47,.183,cloth,-.08)
            stone(f,.35*s,.08,.173,.17,.082,8)
        elif key=='bloom':
            for j in range(3):blade(.06,-.08,.23+.29*j,.88-j*.37,.193,silk,.06)
        elif key=='silk':
            blade(.063,0,.987,.694,.255,silk,.103)
            blade(.1,.018,.756,-.33,.145,cloth,.069)
            stone(f,.572*s,.344,.103,.145,.21,4)
        elif key=='snow':
            for j in range(3):blade(.09+j*.15,-.12,.255+j*.29,.64-.224*j,.129,ivory,.052)
        elif key in ['ash','pyre']:
            for j in range(3):
                blade(.1+.067*j,-.154,.455+.29*j,.98-.349*j,.137,[silk,cloth,silk][j] if key=='ash' else [gold,ink,ink][j],.18 if key=='ash' else -.11,.017*j)
        elif key=='rime':
            for j in range(3):blade(.07,.02,.257+j*.325,.87-.39*j,.116,ivory if j!=1 else silk)
        elif key=='dusk':
            for j in range(4):blade(.09+j*.125,.08,.75+.15*j,-.361+.36*j,.114,silk if j%2 else cloth,.12)
        elif key=='briar':
            blade(.14,.0,.93,.54,.22,silk,-.105)
            blade(.1,.1,.9,-.13,.127,cloth,.052)
            for j in range(3):
                a=pi*(j+.48)/3
                blade(.02,0,.53*sin(a),.53*cos(a),.149,lining,.062,.12)
        elif key=='eclipse':
            blade(.057,-.11,1.079,.749,.18,ink,-.35)
            blade(.174,-.193,.768,.843,.096,gold,-.267)
            blade(.2,-.08,.947,-.32,.095,silk,.103)
        else:
            for j in range(3):blade(.13,0,1.03-.15*j,-.214+.413*j,.08,gold if j!=1 else silk)
    if key in ['meridian','ash','eclipse']:orbit(f,0,.085,.449,.084,w=.003 if large else .0016)
    stone(f,0,.043,.274,.4,.156,8 if key in ['bloom','briar'] else 4)
    for j in range(3):
        for s in [-1,1]:
            stone(f,s*(.76+j*.18 if large else .31+j*.175),-.232 if large else -.39,.077,.109,.092,4,j+1)

def hat():
    start()
    # Head pivot in the original bind frame. The brow is higher than the nape.
    def head(x,y,z):return (x,.252+y+.108*z,.066+z)
    def brim(u,v,offset=0):
        a=tau*u
        wave=roll*(.86*cos(a*2+.3)+.42*sin(3*a))
        ridge=0
        if key in ['bloom','silk','briar']:
            ridge=.042*(.5-.5*cos((8 if key=='bloom' else 6)*a))**1.7
            wave+=ridge
        if key in ['rime','pyre']:ridge=.05*abs(sin((6 if key=='rime' else 4)*a))
        if key in ['ash','dusk','eclipse']:wave+=.089*sin(a)+.036*cos(4*a)
        if key=='snow':wave-=.054
        r=lerp(.14,br-ridge,v)
        return head(r*sin(a),offset+.017-.038*sin(pi*v)+wave*v*v,r*cos(a)*.94)
    grid(64,5,lambda u,v:brim(u,v,-.019),ink,False)
    grid(64,5,brim,lambda u,v:(cloth,.54+.46*v),True,tile=13)
    grid(64,2,lambda u,v:brim(u,1,-.019*v),gold,True)
    for t,r,m in [(1,.006,ivory),(.89,.0035,gold)]:
        pipe([brim(i/64,t,.004) for i in range(65)],r,m,5)
    if tier>=2:
        grid(64,2,lambda u,v:brim(u,.69+.175*v,.003),silk,True,tile=14)
    # Sweep the crown perpendicular to its curved spine, including the folded tips.
    spine=[(-.029,0,.194),(.077,0,.186),*knots]
    def ring(u,v):
        i=min(len(spine)-2,int(v))
        t=v-i
        a,b,c,d=[Vector(spine[max(0,min(len(spine)-1,j))]) for j in (i-1,i,i+1,i+2)]
        h,x,r=.5*(2*b+(-a+c)*t+(2*a-5*b+4*c-d)*t*t+(-a+3*b-3*c+d)*t**3)
        tangent=.5*((-a+c)+2*t*(2*a-5*b+4*c-d)+3*t*t*(-a+3*b-3*c+d))
        tilt=math.atan2(tangent.y,tangent.x)
        a=tau*u
        r*=1+.038*cos(5*a+v)+.027*sin(10*v+3*a)
        return head(x+r*sin(a)*cos(tilt),h-r*sin(a)*sin(tilt),r*cos(a)-.016*v*v/9)
    grid(40,4*(len(spine)-1),lambda u,v:ring(u,v*(len(spine)-1)),lambda u,v:(cloth,.76+.172*cos(v*48+sin(tau*u)*2)+.065*cos(tau*6*u+v*11)),tile=13)
    def belt(u,v,offset=0):
        a=tau*u
        r=.207-.019*v+offset
        return head(r*sin(a),.019+.096*v+.016*sin(a),r*cos(a))
    grid(48,5,belt,ink if tier!=2 else silk,tile=14)
    for v in (0,1):pipe([belt(i/48,v,.002) for i in range(49)],.006,gold,6)
    for s in (-1,1):
        def front(x,y,z):return head(x,y+.082,s*(.207+z-1.58*x*x))
        crest(front,.123+.009*tier,True)
    if key=='meridian':
        h,x,r=knots[-1]
        def peak(dx,dy,dz):return head(x+dx,h+dy+.044,dz-.016*(len(spine)-1)**2/9)
        for i in range(4):
            a=i*pi/2
            leaf(peak,0,0,.056*sin(a),.079*cos(a),.011,gold)
        stone(peak,0,0,.024,.031,.004,6)
    if key in ['vesper','snow','dusk','eclipse']:
        h,x,r=knots[-1]
        p=head(x,h,-.016*(len(spine)-1)**2/9)
        q=(p[0],p[1]-.079,p[2])
        pipe([p,q],.0045,gold)
        stone(lambda x,y,z:(q[0]+x,q[1]+y,q[2]+z),0,-.014,.029,.047,0,6)
    if key in ['meridian','eclipse']:
        # The engraved rings climb the crown rather than hiding the face.
        for j in range(2 if key=='meridian' else 1):
            def tilt(x,y,z):return head(x-(.102 if key=='eclipse' else 0),.304+z+.16*(j*2-1)*x,y)
            radius=.25-j*.055
            orbit(tilt,0,0,radius,0,w=.006)
            for i in range(8):
                a=tau*i/8
                stone(tilt,radius*sin(a),radius*cos(a),.017,.024,-.005,4)
    if key in ['briar','rime','pyre','reed','dusk','ash','silk','bloom']:
        for s in [-1,1]:
            if key in ['reed','ash','briar'] and s<0:continue
            def side(x,y,z):return head(s*(.123+x),y+.07,z)
            for i in range(2+tier):
                a=i/(1+tier)
                leaf(side,.037,0,.068+.17*a,.36-.232*a,.037,[silk,cloth,ivory if key=='rime' else silk][i%3],.026 if key!='rime' else 0,.03-.02*i)
    finish(key+'-helmet','head')

def boot():
    start()
    # Horizontal lasts shift forwards at the instep. The sole stays flat at -0.106 m.
    def last(u,y,r,d,cz):
        a=u*tau
        z=cz+d*cos(a)
        x=.008+.108*z+r*sin(a)*(1+.042*cos(a))
        pointed=max(0,cos(a))**5
        return (x,y+toe*pointed,z+toe*pointed*.58)
    rows=[(-.105,.003,.003,.11),(-.105,.105,.182,.11),(-.096,.114,.198,.11),
          (-.071,.116,.205,.11),(-.061,.114,.205,.11),(-.054,.111,.199,.11),
          (-.046,.114,.196,.107),(-.006,.112,.19,.105),(.028,.101,.148,.074),(.055,.088,.106,.036)]
    for i,m in enumerate([ink,ink,hide,gold,ink,silk,cloth,cloth,cloth]):
        def vamp(u,v):return last(u,*(lerp(a,b,v) for a,b in zip(rows[i],rows[i+1])))
        grid(28,1,vamp,m)
    def shaft(u,v,extra=0):
        a=tau*u
        r=.085-.016*sin(pi*v)+.012*v**3+extra
        lift=.028*cos(a*2)*v**4
        if key in ['rime','bloom','briar','silk']:lift+=.023*cos(6*a)*v**5
        return (.008+r*sin(a),.015+(height-.121)*v+lift,.027-.027*v+1.17*r*cos(a))
    grid(28,7,shaft,cloth,tile=13)
    for h,w,m in [(.09,.17,ink),(.26,.042,gold),(.73,.252,silk),(.7,.033,gold),(.973,.036,ivory)]:
        grid(28,2,lambda u,v:shaft(u,h+w*v,.006+.003*sin(pi*v)),m,tile=14 if m==silk else 15)
    grid(28,2,lambda u,v:shaft(u,1-.105*v,.006-.018*v),lining,True)
    # Follow the actual last all the way to the lifted toe.
    lobes={'bloom':5,'briar':5,'silk':3,'rime':7,'reed':3,'pyre':3,'dusk':3}.get(key,1)
    def cap(u,v,offset=0):
        a=(u-.5)*.47
        t=1-abs(2*u-1)
        h=v*(.15+t*.54+.25*sin(t*pi*lobes/2)**2)
        i=min(2,int(h*3))
        r=rows[6:]
        y,w,d,z=[lerp(x,y,h*3-i) for x,y in zip(r[i],r[i+1])]
        return last(a,y+.004+offset,w+.003+offset,d+.004+offset,z)
    grid(36,9,cap,ink if key in ['ash','dusk','eclipse','meridian'] else silk,tile=14)
    for v in ([1,.77] if tier>1 else [1]):
        pipe([cap(i/36,v,.001) for i in range(37)],.0036,gold)
    if tier>1:
        x,y,z=cap(.5,.74)
        stone(lambda dx,dy,dz:(x+dx,y+.005+.63*dy+.77*dz,z-.77*dy+.63*dz),0,0,.022,.029,0,6)
    if key in ['vesper','meridian','eclipse']:
        x,y,z=last(0,-.03,.114,.196,.107)
        pipe([(x,y,z),(x,y+.046,z+.035),(x,y+.078,z+.024)],.007,gold)
        stone(lambda dx,dy,dz:(x+dx,y+dy+.08,z+.024+dz),0,0,.016,.022,0,6)
    for s in [-1,1]:
        def face(x,y,z):return (.008+x,height*.54-.057+y,.014+s*(.119+z-3*x*x))
        crest(face,.064+.005*tier)
    if key in ['rime','pyre','briar','bloom','dusk','silk','reed']:
        for i in range(1+tier):
            a=i/tier
            tip=(.063+.041*tier)*(.62+.38*a) if key!='silk' else .169-.052*a
            leaf(lambda x,y,z:(.089+z,x+.042,y+.005),.004,.013,tip,-.143+.153*a,.024,
                ivory if key=='rime' else silk if i%2 else gold,.024 if key!='rime' else -.004)
    elif key in ['meridian','eclipse','ash','vesper']:
        def side(x,y,z):return (.095+z,.083+y,.024+x)
        for j in range(tier-1):orbit(side,0,0,.044+j*.014,0,w=.004)
        stone(side,0,0,.03,.051,.006,6)
    elif key=='snow':
        for v in [.55,.85]:pipe([shaft(i/32,v,.009) for i in range(33)],.013,ivory,8)
    finish(key+'-boots','foot_l')

def glove():
    start()
    # Forearm local X points towards the hand. The bell opens toward the elbow.
    def tube(u,v,pad=0):
        a=tau*u
        r=.068+.023*(1-v)**3+.007*cos(v*7)+pad
        x=.059+.214*v+roll*.55*(1-v)**4*cos((3+tier)*a)
        return (x,.004+r*cos(a),.009+.016*v+r*1.07*sin(a))
    grid(28,9,tube,cloth,tile=13)
    grid(28,2,lambda u,v:tube(u,.086*v,.004-.018*v),lining,True)
    for h,w,m in [(0,.033,gold),(.033,.162,silk),(.195,.029,gold),(.783,.178,ink),(.96,.036,ivory)]:
        grid(28,2,lambda u,v:tube(u,h+w*v,.003+.004*sin(pi*v)),m,tile=14 if m==silk else 15)
    for s in [-1,1]:
        def face(x,y,z):return (.16-y,.004+x,.014+s*(.079+z-3*x*x))
        crest(face,.064+.004*tier)
    def wrist(x,y,z):return (.161-y,.083+z-2*x*x,x+.014)
    if key in ['meridian','eclipse','vesper']:
        for j in range(tier-1):orbit(wrist,0,.011,.041+j*.015,0,w=.003)
        stone(wrist,0,.011,.022,.044,.005,6)
    elif key=='snow':
        for h in [.035,.193]:pipe([tube(i/32,h,.008) for i in range(33)],.012,ivory,8)
    elif tier:
        for i in range(1+tier):
            x=(i/tier-.5)*.134
            leaf(wrist,x*.36,-.034,x,.126-.86*abs(x),.024,
                 ivory if key=='rime' else gold if key=='pyre' else silk,.018 if key!='rime' else 0)

    finish(key+'-gloves','lowerarm_l')
    start()
    def back(x,y,z):return (.075+y,.055+z-.98*x*x,x-.002)
    # Layer the order's relief over the reinforced knuckles.
    for i in range(2+tier):
        x=(i/(1+tier)-.5)*.099
        leaf(back,x*.35,-.064,x,.064,.017 if tier>1 else .024,cloth if i%2 else silk)
    crest(lambda x,y,z:back(x,y,z+.014),.049+.003*tier)
    finish(key+'-hand','hand_l')

def fingers(sign):
    # Preserve all knuckle, thumb and twist weights at the grip. Each fitted
    # leather glove is shared by all thirteen styles and hidden under its cuff.
    start()
    lookup={}
    for face in skin.data.polygons:
        if any(sign*(skin.matrix_world@skin.data.vertices[i].co).x<.662 for i in face.vertices):continue
        indices=[]
        for i in face.vertices:
            if i not in lookup:
                v=skin.data.vertices[i]
                p=skin.matrix_world@v.co
                n=(skin.matrix_world.to_3x3()@v.normal).normalized()
                w=p+.0024*n
                lookup[i]=len(verts)
                seam=abs(p.x)
                m=ink if seam<.786 or .972<seam<.993 else cloth
                vertex((w.x,w.z,-w.y),m,.64+.25*max(0,n.z),13,min(1,(seam-.64)*2),min(1,max(0,(p.y+.135)*4)))
            indices.append(lookup[i])
        faces.append(tuple(indices))
        smooth.append(True)
    ob=finish('Fingers_'+('l' if sign>0 else 'r'))
    groups=[ob.vertex_groups.new(name=g.name) for g in skin.vertex_groups]
    for i,j in lookup.items():
        for g in skin.data.vertices[i].groups:
            if g.weight>0:groups[g.group].add([j],g.weight,'REPLACE')
    ob.modifiers.new('Grip','ARMATURE').object=arm
    ob.parent=arm
    ob.matrix_parent_inverse=arm.matrix_world.inverted()
    print(ob.name,len(verts),'weighted vertices')

for key,(tier,cell,br,roll,height,toe,knots) in patterns.items():
    hat()
    boot()
    glove()
# Preserve the coronation reward as a band on the wizard hat.
start()
def circlet(u,v):
    a=tau*u
    r=.215+.005*sin(v*pi)
    return (r*sin(a),.31+.108*r*cos(a)+v*(.026+.054*cos(5*a)**8),.066+r*cos(a))
grid(100,4,circlet,gold)
for v in [0,1]:pipe([circlet(i/100,v) for i in range(101)],.004,ivory)
for i in range(10):
    a=tau*i/10
    def bezel(x,y,z):return ((.22+z)*sin(a)+x*cos(a),.354+y+.024*cos(a),.066+(.22+z)*cos(a)-x*sin(a))
    stone(bezel,0,0,.015,.026,.003,6)
finish('Coronation','head')
for sign in (1,-1):fingers(sign)
bpy.ops.object.select_all(action='DESELECT')
for ob in [arm,*pieces]:ob.select_set(True)
bpy.context.view_layer.objects.active=arm
bpy.ops.export_scene.gltf(filepath=str(work/'wizards.glb'),use_selection=True,export_animations=False,
    export_materials='NONE',export_vertex_color='ACTIVE',export_all_vertex_colors=True,export_skins=True,
    export_normals=True,export_texcoords=True,export_yup=True,export_extras=True)
if '--proof' in sys.argv:exec((root/'blender/wizards/proof.py').read_text())
