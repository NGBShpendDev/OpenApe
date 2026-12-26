"""Mudtopia tailoring patterns. Run in a fresh Blender process, see README.md.
Work in metres, Y up, Z towards the face. The imported skin stays untouched.
"""
import bpy, sys, math
from pathlib import Path
from math import sin, cos, pi, tau, sqrt
from mathutils import Vector

root = Path(__file__).resolve().parents[2]
work = Path(sys.argv[sys.argv.index('--')+1])
bpy.ops.wm.read_factory_settings(use_empty=True)
bpy.ops.import_scene.gltf(filepath=str(root/'art/hero/ape.glb'), bone_heuristic='BLENDER')
scene = bpy.context.scene
arm = next(o for o in scene.objects if o.type=='ARMATURE')
assert len(arm.data.bones)==89
for o in scene.objects:
    if o.type=='MESH':
        o.hide_render = not o.vertex_groups or any(n in o.name for n in ['Vest','FlipFlop','Hat'])
        if o.vertex_groups:
            assert all(any(g.weight>.001 for g in v.groups) for v in o.data.vertices)
print('Imported bind pose:',len(arm.data.bones),'bones,',len(bpy.data.actions),'baked actions')

# Hem height, sweep radius, number of darts, shoulder layers, bell radius,
# collar rise, back stole half-angle, embroidery cell. Cut names also drive the pleats.
patterns = {
    'wanderer': (.42,.334, 8,1,.092,.095,.70,0),
    'reed':     (.38,.365,10,2,.101,.084,.58,1),
    'silk':     (.30,.409, 8,2,.139,.115,.82,2),
    'ash':      (.29,.397,12,3,.114,.146,.63,3),
    'snow':     (.23,.422,10,2,.125,.148,.79,4),
    'dusk':     (.32,.404, 8,3,.134,.132,.70,5),
    'bloom':    (.33,.424, 6,2,.143,.102,.79,6),
    'pyre':     (.27,.428, 8,3,.111,.141,.62,7),
    'rime':     (.235,.415,12,3,.126,.152,.74,8),
    'eclipse':  (.208,.466,10,3,.147,.159,.82,9),
    'vesper':   (.37,.377,10,2,.128,.124,.75,10),
    'briar':    (.28,.435, 8,3,.141,.138,.67,11),
    'meridian': (.185,.473, 8,3,.156,.163,.84,12)
}
# Shader dye slots. The green channel carries baked occlusion.
ink, ground, silk, lining, welt, gold, light, stone, hide, thread = range(10)
robes=[]
def clamp(x):return min(1,max(0,x))
def ease(x):
    x=clamp(x)
    return x*x*(3-2*x)
def mix(a,b,t):return a+(b-a)*t
def radial(a,r,h,d,offset=0):return (r*sin(a),h,d*cos(a)+offset)
def torso(p):
    x,y,z=p
    levels=[(1.04,'pelvis'),(1.15,'spine_01'),(1.28,'spine_03'),(1.43,'spine_05')]
    for (a,l),(b,h) in zip(levels,levels[1:]):
        if y<=b:
            t=clamp((y-a)/(b-a))
            return {l:1-t,h:t}
    return {'spine_05':1}
def lower(p):
    x,y,z=p
    if y>=1.04:return torso(p)
    # Keep the centre of the back freer than the front, and ease across
    # the inseam so each side follows the leading leg without a hard join.
    w=ease((1.055-y)/.18)*(.40+.48*ease((z+.092)/.173))
    l=ease(.5+x/.182)
    return {'pelvis':1-w,'thigh_l':w*l,'thigh_r':w*(1-l)}
def sleeve(p):
    x,y,z=p
    s='l' if x>0 else 'r'
    f=ease((abs(x)-.135)/.099)
    e=ease((abs(x)-.443)/.14)
    return {'clavicle_'+s:1-f,'upperarm_'+s:f*(1-e),'lowerarm_'+s:e}

def grid(cols,rows,shape,paint,bind=torso,reverse=False,flat=False):
    start=len(points)
    for j in range(rows+1):
        v=j/rows
        for i in range(cols+1):
            u=i/cols
            p=shape(u,v)
            points.append((p[0],-p[2],p[1]))
            weights.append(bind(p))
            role,ao,*uv=paint(u,v) if callable(paint) else (paint,1)
            codes.append((role/10,min(1,ao),int(bind==lower),1))
            # Last 3 cells hold border repeats and a blank field.
            index,s,t=uv or (15,.5,.5)
            uvmap.append(((index%4+.012+.976*s)/4,1-(index//4+.012+.976*t)/4))
            if i*j:
                k=start+j*(cols+1)+i
                face=(k-cols-2,k-cols-1,k,k-1)
                faces.append(face[::-1] if reverse else face)
                smooth.append(not flat)

def jewel(x,y,z,w,h,front=1,n=8):
    # Bevel, recessed dark setting and a separately faceted stone.
    for k,(r0,r1,d0,d1,m) in enumerate([(1,.87,0,.009,gold),(.87,.70,.009,.011,light),
        (.70,.61,.011,.009,ink),(.61,.45,.009,.019,stone),(.45,.001,.019,.024,stone)]):
        def cut(u,v):
            r=mix(r0,r1,v)
            return (x+w*r*sin(tau*u),y+h*r*cos(tau*u),z+front*mix(d0,d1,v))
        grid(n,1,cut,m,reverse=front>0,flat=True)

def tailor(name,cut):
    hem,radius,darts,layers,bell,rise,spread,cell=cut
    winter=name in ['snow','rime']
    flower=name in ['silk','bloom','briar']
    bird=name in ['vesper','dusk']
    fire=name in ['pyre','ash']
    high=layers==3
    def edge(a):
        c=cos(darts*a)
        if name=='wanderer':return .06*sin(a)+.022*cos(4*a)
        if name=='reed':return .085*abs(sin(3*a))+.035*sin(a)
        if name=='dusk':return .16*abs(sin(a))+.09*abs(sin(6*a))
        if name=='silk':return .158*(.5-.5*cos(4*a))**2
        if name=='ash':return .155*abs(sin(5*a))+.043*cos(7*a)
        if name=='snow':return .075*(1-cos(2*a))+.026*cos(8*a)
        if name=='bloom':return .173*(.5-.5*c)**2
        if name=='pyre':return .168*abs(sin(4*a))+.062*sin(4*a)
        if name=='rime':return .186*abs(sin(6*a))
        if name=='eclipse':return .106*(1-cos(2*a))+.07*abs(sin(5*a))
        if name=='vesper':return .105*(1-cos(2*a))+.063*(1-c)
        if name=='briar':return .142*(.5-.5*c)+.075*sin(3*a)
        return .108*abs(sin(4*a))+.055*abs(sin(8*a))
    # Wrapped foundation, lined overskirt opening at the front, then the
    # embroidered dorsal stole. All three share the same pleat phase.
    def skirt(a,y,extra):
        f=clamp((1.155-y)/.94)
        lift=sin(darts*a+.43*f)*.011+cos(darts*2*a-.62*f)*.007
        r=.16+.045*ease(f*4)+(radius-.203)*f**1.36+lift*(.45+f)+extra
        return radial(a,r,y,.81*r+.022*f,-.067*f*f)
    for layer in range(3):
        end=[hem-.015,hem+.045,hem-.051][layer]
        cols=[48,72,24][layer]
        def location(u,v):
            if layer==0:a=tau*u
            if layer==1:
                slit=.095+v**1.4*(.26 if name=='wanderer' else .51 if bird else .41)
                a=mix(slit,tau-slit,u)+(.048*sin(pi*v) if fire else 0)
            if layer==2:
                taper=1-.31*sin(pi*v)
                if name in ['reed','pyre','dusk']:taper=1-.46*v
                if name=='meridian':taper=1-.24*sin(2*pi*v)
                a=pi+(2*u-1)*spread*taper
            tip=abs(2*u-1)
            if layer==2:
                delta=(.065 if name=='wanderer' else .17)*tip**(2 if flower else 1)
                if bird or winter:delta+=.09*abs(sin(tip*2*pi))
                if name=='eclipse':delta+=.065*sin(tip*pi)
            else:delta=edge(a)*(.22 if layer==0 else 1)+max(0,cos(a))**4*.105
            y=mix(1.15,end+delta,v)
            return a,y
        def fabric(u,v):
            a,y=location(u,v)
            return skirt(a,y,[-.012,.009,.032][layer])
        def dye(u,v):
            a,y=location(u,v)
            shade=.83+.11*sin(darts*a+.4*v)+.045*cos(darts*2*a)-.24*(1-ease(v*6))
            if layer==0:return lining,shade*.58
            if layer==2:return ground,shade,cell,u,v
            return (silk if cos(darts*a)>.951 and high else ground),shade*.86,13,u,v
        grid(cols,15,fabric,dye,lower,True)
        # The binding is a rolled edge with a shadow and a fine inner rail.
        for k,(start,width,m) in enumerate([(0,.011,gold),(.011,.032,ink),(.043,.005,light)]):
            if layer==0 and k>0:continue
            def band(u,v):
                a,y=location(u,1-start-width*v)
                return skirt(a,y,[-.012,.009,.032][layer]+.003+.003*sin(pi*v))
            grid(cols,2,band,m,lower)
        if layer==1:
            for side in [0,1]:
                def seam(u,v):
                    a,y=location(abs(side-u*.014),v)
                    return skirt(a,y,.013+.004*sin(u*pi))
                grid(4,15,seam,lambda u,v:(gold if u<.45 else welt,.91),lower,not side)

    # Fitted breeches bridge the boot shaft and the knee when mounted.
    # These follow the leg directly, independent of the free skirt.
    for s,side in [(1,'l'),(-1,'r')]:
        def hose(u,v):
            y=.22+.746*v
            r=.056+.009*sin(pi*v)+.016*v**7
            return (.101*s+r*sin(tau*u),y,.014-.043*(1-ease(v*2))+.006*sin(pi*v)+r*cos(tau*u))
        def leg(p):
            t=ease((p[1]-.512)/.166)
            return {'thigh_'+side:t,'calf_'+side:1-t}
        grid(16,10,hose,lambda u,v:(ink,.69+.2*cos(6*pi*v)),leg)
    # Double-breasted body with crossed, piped lapels.
    def body(a,y,pad=0):
        f=clamp((y-1.14)/.396)
        r=.156+.071*ease(f)+.007*sin(a*9+f*3)+pad
        return radial(a,r,y,r*.804,-.016*f)
    grid(36,8,lambda u,v:body(u*tau,1.116+.423*v),lambda u,v:(ground,.66+.25*sin(pi*v)))
    for sign in [-1,1]:
        def lapel(u,v):
            y=1.54-.42*v
            return body(sign*(.88-1.39*v+.39*(u-.5)),y,.014+.006*sign+.005*sin(pi*u))
        grid(6,15,lapel,lambda u,v: (gold if u<.22 or u>.78 else silk,.96),reverse=sign>0)
    # Multiple sash wraps and a leather belt, raised metal rails, cut stones.
    for h,w,tilt,r,m in [(1.144,.109,.032,.188,ink),(1.144,.067,-.055,.194,silk),
                          (1.117,.052,.016,.203,hide),(1.142,.009,.016,.207,gold),
                          (1.091,.008,.016,.207,light)]:
        grid(32,3,lambda u,v:radial(tau*u,r+.004*sin(v*pi),h+(v-.5)*w+tilt*sin(tau*u),r*.835),m)
    for s in [-1,1]:
        jewel(0,1.12,.177*s,.076,.082,s,4 if not flower else 8)
        for i in [-1,1]:jewel(.094*i,1.12+i*.008,.155*s,.021,.029,s,4)
    # Sleeves follow the clavicles, upper arms and elbows. Cut the outside
    # of the bell longer and draw its lining back towards the forearm.
    for s in [-1,1]:
        def armhole(u,v,ret=0):
            a=u*tau
            f=clamp(v)
            fl=cos(a*darts/2+v)*.006
            r=.091+.017*cos(2*pi*v)+fl+(.018 if high else 0)*sin(pi*v)
            r=mix(r,bell+fl,ease((f-.58)/.42))-.035*ret
            x=.145+.394*f+(.046 if flower or bird else .018)*cos(a)*f**4-.019*ret
            return (s*x,1.506+cos(a)*r,-.031+sin(a)*r)
        grid(28,12,armhole,lambda u,v:(ground,.79+.17*sin(7*u*tau+v)),sleeve,s<0)
        grid(28,2,lambda u,v:armhole(u,1,v),lining,sleeve,s<0)
        for f,w,m in [(.82,.146,ink),(.802,.023,gold),(.959,.041,gold)]:
            def cuff(u,v):
                x,y,z=armhole(u,f+w*v)
                return (x,y+.005*cos(tau*u),z+.005*sin(tau*u))
            grid(28,2,cuff,lambda u,v:(m,1,14,u,v) if m==ink else (m,1),sleeve,s<0)
    # An arched, enamelled leaf with two facets and a raised centre vein.
    # Sweep in the plane of the back with the tip curving away from the body.
    def vane(base,tip,width,material,curve=0,point=1,edge=gold):
        x,y,z=base
        dx,dy,dz=(tip[i]-base[i] for i in range(3))
        scale=math.hypot(dx,dy)
        def silhouette(u,v):
            t=u*2-1
            bulge=sin(v*pi)
            breadth=width*(.035+bulge**point)
            offset=breadth*t+curve*bulge
            return (x+dx*v+dy/scale*offset,y+dy*v-dx/scale*offset,
                    z+dz*v+math.copysign((.019+.014*(1-abs(t)))*bulge,z))
        def enamel(u,v):
            if u in (0,1):return edge,1
            if u==.5:return light if material in (gold,light) else silk,1
            return material,.56+.39*v
        grid(6,8,silhouette,enamel,flat=True)
    # Overlapping shoulder leaves and the folded neckline.
    for k in range(layers):
        d=k/layers
        def yoke(u,v,extra=0):
            a=u*tau
            scallop=cos(darts*a+k*pi)
            drop=.026*(1-scallop)
            if flower or bird:drop=.049*(1-scallop)
            if winter or fire:drop=.065*abs(sin(darts*a/2+k*pi/2))
            if name=='snow':drop=.011*sin(a*9)
            if name in ['eclipse','meridian']:drop=.075*abs(cos(a))**6
            depth=.089+.062*abs(cos(a))**3+drop+.046*(1-d)
            if name=='wanderer':depth=.105+.077*abs(cos(a))+.055*sin(a)
            if name=='reed':depth=.077+.126*abs(cos(a))**4
            if name=='ash':depth=.082+.031*k+.06*(1+sin(a))
            if name=='dusk':depth=.107+.081*abs(sin(a))+.085*sin(a)
            if name=='bloom':depth+=.066*abs(cos(a))
            r=mix(.115,.288+layers*.02-.04*d,sin(v*pi*.52))+extra
            h=1.58+.017*k-.049*v-(depth-.129*d)*v**2+.018*sin(pi*v)
            return radial(a,r,h,(.12+(.106-.017*d)*sin(v*pi*.52))+extra,-.012)
        def yoke_dye(u,v):
            m=[ground,ink,ground][k]
            if k==1 and (winter or flower or bird):m=silk
            shade=.54+.34*v+.1*cos(u*tau*darts)
            if name=='reed' and k==0:return m,shade,14,u,v
            return m,shade
        grid(56,7,yoke,yoke_dye,reverse=True)
        for f,w,m in [(.935,.032,ink),(.967,.033,gold)]:
            grid(56,1,lambda u,v:yoke(u,f+w*v,.003),m,reverse=True)
    def collar(u,v):
        a=tau*u
        r=.124+.046*v+.016*sin(2*pi*v)
        y=1.514+(.065+rise)*v-.077*cos(a)*v+.013*cos(3*a+4*v)
        if name in ['wanderer','briar','bloom','reed']:y-=.073*v
        if name in ['ash','pyre','dusk']:y+=.044*v*sin(a*3)
        if name=='meridian':r+=.074*v*v
        return radial(a,r,y,.86*r,-.02)
    grid(48,9,collar,lambda u,v:(silk if winter else ground,.62+.35*v))
    for n in range(2):
        def fold(u,v):
            a=tau*u
            x,y,z=collar(u,1-.18*n)
            rr=(.021 if winter else .009)*(1-.25*n)
            return x+sin(a)*cos(tau*v)*rr,y+sin(tau*v)*rr,z+cos(a)*cos(tau*v)*rr
        grid(48,6,fold,light if winter else gold if not n else ink)
    for front in [-1,1]:
        def pin(x,y,w,h,n=4):
            jewel(x,y,-.012+front*(.238-.33*x*x),w,h,front,n)
        pin(0,1.429,.051,.066,8 if flower else 4)
        for s in [-1,1]:
            def leaf(x,y,tx,ty,w,m,c=0,p=1,depth=.211):
                vane((s*x,y,front*depth-.012),(s*tx,ty,front*(depth-.14*tx)-.012),w,m,s*c,p)
            if name=='wanderer':
                # Stitched lapel and narrow asymmetric riding scarf.
                if s==front:leaf(.037,1.412,.201,1.539,.03,silk,-.028,1)
            elif name=='reed':
                for j in range(3):
                    leaf(.04+j*.043,1.42,.196+j*.043,1.566+j*.042,.036,silk,.022,.9)
            elif name=='silk':
                leaf(.047,1.448,.395,1.642,.082,ground,.07,.53)
                leaf(.054,1.431,.327,1.303,.057,silk,.043,.62)
                pin(s*.19,1.496,.019,.035)
            elif name=='bloom':
                for j in range(4):
                    leaf(.064+.055*j,1.586,.051+.113*j,1.323+.056*j,.062,silk if j%2 else ground,.032,.65,.232-.01*j)
            elif name=='briar':
                for j in range(5):
                    leaf(.045+.039*j,1.435,.089+.077*j,1.714-.047*j,.038,silk if j%2 else ground,.023,.81)
                for j in range(5):
                    a=tau*j/5
                    leaf(.222,1.494,.222+.082*sin(a),1.494+.082*cos(a),.032,lining,.008,.59,.214)
                pin(.222*s,1.494,.031,.035,8)
            elif bird:
                for j in range(5):
                    x=.044+j*.042
                    if name=='dusk':
                        leaf(x,1.532,.2+.074*j,1.188+.117*j,.039,ground if j%2 else silk,.026,.89)
                    else:
                        leaf(x,1.506,.115+.057*j,1.268+.051*j,.046,silk if j%2 else ground,.02,.66)
                if name=='vesper':pin(s*.106,1.493,.04,.046,8)
            elif name=='snow':
                for j in range(7):
                    leaf(.038+.037*j,1.57,.046+.051*j,1.395+.02*j,.046,light,.018,.62,.214-.009*j)
            elif name=='rime':
                for j in range(4):
                    leaf(.055+.047*j,1.47,.094+.106*j,1.237+.093*j,.044,silk,0,1.05)
                for j in range(3):
                    leaf(.168+.057*j,1.483,.212+.088*j,1.759-.054*j,.037,light,0,1.35,.135)
            elif name=='ash':
                for j in range(4):
                    leaf(.03+.044*j,1.4,.101+.091*j,1.596+.045*sin(j*2),.041,silk if j%2 else ground,.04,.84)
            elif name=='pyre':
                for j in range(3):
                    leaf(.034+.036*j,1.368+.046*j,.446-.052*j,1.422+.119*j,.047,ink,.031,.54)
                leaf(.241,1.516,.339,1.728,.051,gold,-.042,.96,.138)
            elif name=='eclipse':
                leaf(.049,1.403,.434,1.709,.069,ink,-.102,.68)
                leaf(.041,1.42,.319,1.702,.032,gold,-.116,.96)
                leaf(.068,1.406,.37,1.321,.034,silk,.032,.83)
                pin(.161*s,1.43,.029,.045)
            else:
                for j in range(4):
                    leaf(.032,1.466,.41-.054*j,1.373+.091*j,.025,gold if j%2 else silk,.014,1)
                pin(.24*s,1.492,.026,.055)
        if name=='meridian':
            for r in [.091,.112]:
                grid(36,4,lambda u,v:((r+.004*cos(tau*v))*sin(tau*u),1.455+(r+.004*cos(tau*v))*cos(tau*u),-.012+front*(.247+.004*sin(tau*v))),gold)
    # A short, crested forepanel and its two hanging gold-edged ribbons.
    if name!='wanderer':
        for side in [-1,0,1]:
            def sash(u,v):
                length=(.38 if not high else .516) if side==0 else (.247 if not high else .44)
                a=side*(.46+.21*v)+(u-.5)*(.129 if side else .66-.22*v)
                y=1.105-v*(length-.081*abs(u*2-1))
                return skirt(a,y,(.034 if not side else .025)+.006*sin(pi*u)+.007*v)
            def sash_dye(u,v):
                if side:return (gold if u==0 or u==1 else silk),.93
                return ink,.89,cell,u,v
            grid(4 if side else 12,11,sash,sash_dye,lower,True)

    mesh=bpy.data.meshes.new(name)
    mesh.from_pydata(points,[],faces)
    mesh.update()
    assert not mesh.validate()
    assert min(f.area for f in mesh.polygons)>1e-11
    for poly,value in zip(mesh.polygons,smooth):poly.use_smooth=value
    color=mesh.color_attributes.new(name='Dye',type='FLOAT_COLOR',domain='POINT')
    color.data.foreach_set('color',[x for c in codes for x in c])
    uv=mesh.uv_layers.new(name='Brocade')
    uv.data.foreach_set('uv',[x for loop in mesh.loops for x in uvmap[loop.vertex_index]])
    piece=bpy.data.objects.new('Robe_'+name,mesh)
    scene.collection.objects.link(piece)
    groups={b.name:piece.vertex_groups.new(name=b.name) for b in arm.data.bones}
    for i,w in enumerate(weights):
        assert abs(sum(w.values())-1)<1e-6
        for bone,amt in w.items():
            if amt>0:groups[bone].add([i],amt,'REPLACE')
    piece.modifiers.new('Original rig','ARMATURE').object=arm
    piece.parent=arm
    piece.matrix_parent_inverse=arm.matrix_world.inverted()
    robes.append(piece)
    print(name,len(points),'verts',len(faces)*2,'triangles')
for name,cut in patterns.items():
    points,weights,faces,uvmap,codes,smooth=[],[],[],[],[],[]
    tailor(name,cut)
bpy.ops.object.select_all(action='DESELECT')
for o in [arm,*robes]:o.select_set(True)
bpy.context.view_layer.objects.active=arm
bpy.ops.export_scene.gltf(filepath=str(work/'cuts.glb'),use_selection=True,export_animations=False,
    export_materials='NONE',export_vertex_color='ACTIVE',export_all_vertex_colors=True,export_skins=True,
    export_normals=True,export_texcoords=True,export_yup=True)
if '--proof' in sys.argv:
    exec((root/'blender/robes/proof.py').read_text())
