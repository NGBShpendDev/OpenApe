"""Blender 5.3. The Drowned Ring, the arena of the Endless Mire, and the hoop
used by the dragon sky races. Run from the project root with
Blender -b --factory-startup -P blender/endless/build.py
The deck is level with the origin and safe to stand on out to 18.6 m. Z up."""
from pathlib import Path
import bpy,bmesh,math,random
from math import sin,cos,tau,pi
from mathutils import Vector,Matrix
root=Path(__file__).resolve().parents[2]
bpy.ops.wm.read_factory_settings(use_empty=True)
rng=random.Random(41)
STONE,MOSS,DARK=(.36,.39,.37),(.13,.27,.13),(.15,.18,.19)
def mix(a,b,t):return tuple(x+(y-x)*t for x,y in zip(a,b))

class Part:
    def __init__(s,name):s.name=name;s.bm=bmesh.new();s.col=s.bm.loops.layers.float_color.new('Paint')
    def prism(s,ring,z0,z1,colour,inset=.05,side=None):
        """A bevelled slab over a polygon, dark at its foot."""
        mid=sum((Vector(q) for q in ring),Vector((0,0)))/len(ring)
        def loop(z,k):
            out=[]
            for q in ring:
                d=Vector(q)-mid;L=max(.001,d.length);d*=max(0,(L-k)/L)
                out.append(s.bm.verts.new((mid.x+d.x,mid.y+d.y,z)))
            return out
        rows=[loop(z0,0),loop(z1-inset*.8,0),loop(z1,inset)]
        low=side or mix(colour,DARK,.7)
        for (a,b),c in zip(zip(rows,rows[1:]),((low,colour),(colour,mix(colour,(1,1,1),.16)))):
            for i in range(len(a)):
                n=(i+1)%len(a)
                f=s.bm.faces.new((a[i],a[n],b[n],b[i]))
                for l,k in zip(f.loops,(0,0,1,1)):l[s.col]=(*c[k],1)
        f=s.bm.faces.new(rows[-1])
        for l in f.loops:l[s.col]=(*mix(colour,(1,1,1),.05*rng.random()),1)
    def move(s,start,m):
        s.bm.verts.ensure_lookup_table()
        for v in s.bm.verts[start:]:v.co=m@v.co
    def torus(s,R,r,z,colour,seg=64,tube=6,m=None,square=False):
        start=len(s.bm.verts);rows=[]
        for i in range(seg):
            a=tau*i/seg
            rows.append([s.bm.verts.new((cos(a)*(R+r*cos(b)),sin(a)*(R+r*cos(b)),z+r*sin(b))) for b in (tau*(j+.5)/tube for j in range(tube))])
        for i in range(seg):
            for j in range(tube):
                n,k=(i+1)%seg,(j+1)%tube
                f=s.bm.faces.new((rows[i][j],rows[n][j],rows[n][k],rows[i][k]));f.smooth=not square
                for l in f.loops:l[s.col]=(*colour,1)
        if m:s.move(start,m)
    def done(s):
        bmesh.ops.recalc_face_normals(s.bm,faces=s.bm.faces)
        bmesh.ops.triangulate(s.bm,faces=s.bm.faces)
        mesh=bpy.data.meshes.new(s.name);s.bm.to_mesh(mesh);s.bm.free();assert not mesh.validate(),s.name
        mesh.color_attributes.active_color=mesh.color_attributes['Paint']
        o=bpy.data.objects.new(s.name,mesh);bpy.context.collection.objects.link(o)
        print(s.name,len(mesh.polygons),'tris');return o

def wedge(a0,a1,r0,r1,steps=1):
    return [(cos(a0+(a1-a0)*i/steps)*r1,sin(a0+(a1-a0)*i/steps)*r1) for i in range(steps+1)]+\
           [(cos(a1+(a0-a1)*i/steps)*r0,sin(a1+(a0-a1)*i/steps)*r0) for i in range(steps+1)]

stone=Part('Stone')
# Paving in rings. Joints stagger, and every top lies within 2 cm of level.
rings=[(2.6,5.2,10),(5.2,7.9,16),(8.35,11.1,22),(11.1,14.0,28),(14.45,17.2,34)]
stone.prism([(cos(tau*i/24)*2.55,sin(tau*i/24)*2.55) for i in range(24)],-.6,.0,mix(STONE,DARK,.35),.08)
for k,(r0,r1,n) in enumerate(rings):
    shift=rng.random()
    for i in range(n):
        a0,a1=tau*(i+shift)/n,tau*(i+1+shift)/n;gap=.035/r1
        damp=max(0,sin(a0*2+k)*.55+(r0-7)/22+rng.random()*.35-.2)
        stone.prism(wedge(a0+gap,a1-gap,r0+.04,r1-.04,2),-.6,-.02*rng.random(),mix(mix(STONE,(.46,.44,.38),rng.random()*.5),MOSS,min(.85,damp)),.055)
for r0,r1 in ((7.9,8.35),(14.0,14.45)):
    for i in range(24):stone.prism(wedge(tau*i/24+.004,tau*(i+1)/24-.004,r0,r1,2),-.6,-.012,DARK,.03)
# A broken kerb that marks the edge without hiding a foe's feet.
for i in range(40):
    if rng.random()<.16:continue
    a=tau*i/40;h=.16+.13*rng.random()
    stone.prism(wedge(a+.01,a+tau/40-.01,17.25,18.7+.25*rng.random(),2),-1.1,h,mix(STONE,MOSS,.25+.5*rng.random()),.07)
# Foundation running down into the water.
stone.prism([(cos(tau*i/40)*18.4,sin(tau*i/40)*18.4) for i in range(40)],-3.4,-.62,DARK,.2)
gold=Part('Gold');glow=Part('Glow')
gold.torus(2.62,.075,.0,(.8,.56,.22),48,4);gold.torus(8.12,.07,.0,(.8,.56,.22),72,4);gold.torus(14.22,.07,.0,(.8,.56,.22),96,4)
# Twelve piers. Four stand whole and carry bells, the others have fallen short.
for i in range(12):
    a=tau*(i+.5)/12;whole=i%3==0;top=8.2 if whole else 1.6+4.2*rng.random();z=-3
    base=Vector((cos(a)*21.2,sin(a)*21.2,0));w=1.12;start=len(stone.bm.verts)
    while z<top:
        h=min(top-z,1.1+.7*rng.random());turn=.05*(rng.random()-.5);k=w*(1.12 if z<-.5 else 1-.012*z)*(1+.05*(rng.random()-.5))
        ring=[(cos(turn+tau*(j+.5)/6)*k,sin(turn+tau*(j+.5)/6)*k) for j in range(6)]
        stone.prism(ring,z,z+h-.03,mix(STONE,MOSS,max(0,.72-.1*(z+3))*(.5+.5*rng.random())),.09);z+=h
    if whole:
        stone.prism([(cos(tau*(j+.5)/6)*1.5,sin(tau*(j+.5)/6)*1.5) for j in range(6)],top,top+.5,mix(STONE,(.5,.47,.38),.5),.1)
        beam=len(stone.bm.verts);stone.prism([(-3.1,-.22),(.4,-.22),(.4,.22),(-3.1,.22)],top+.5,top+.95,(.17,.11,.07),.05)
    stone.move(start,Matrix.Translation(base)@Matrix.Rotation(a+(0 if whole else .04),4,'Z')@Matrix.Rotation(0 if whole else .05*(rng.random()-.5),4,'X'))
    if whole:
        m=Matrix.Translation(base)@Matrix.Rotation(a,4,'Z')@Matrix.Translation((-2.6,0,top-1.1))
        # The bell, turned from a profile.
        profile=[(.06,1.35),(.3,1.3),(.46,1.05),(.52,.55),(.66,.18),(.86,.0),(.78,-.04),(.5,.2)];start=len(gold.bm.verts);rows=[]
        for r,z in profile:rows.append([gold.bm.verts.new((cos(tau*j/16)*r,sin(tau*j/16)*r,z)) for j in range(16)])
        for x,y in zip(rows,rows[1:]):
            for j in range(16):
                f=gold.bm.faces.new((x[j],x[(j+1)%16],y[(j+1)%16],y[j]));f.smooth=True
                for l in f.loops:l[gold.col]=(.62,.42,.17,1)
        gold.move(start,m)
        start=len(glow.bm.verts);glow.prism([(cos(tau*j/6)*.17,sin(tau*j/6)*.17) for j in range(6)],-.02,.34,(.45,1,.8),.05,(.45,1,.8));glow.move(start,m)
# Drowned lamps at the foot of the fallen piers.
for i in range(12):
    if i%3==0:continue
    a=tau*(i+.5)/12+.16;start=len(glow.bm.verts)
    glow.prism([(cos(tau*j/6)*.2,sin(tau*j/6)*.2) for j in range(6)],.05,.6,(.45,1,.8),.08,(.2,.6,.5))
    glow.move(start,Matrix.Translation((cos(a)*19.5,sin(a)*19.5,0)))
# Race hoop, radius 6, facing along Y, with four winged studs.
hoop=Part('Hoop');halo=Part('Halo');up=Matrix.Rotation(pi/2,4,'X')
hoop.torus(6,.3,0,(.78,.55,.24),56,6,up);halo.torus(5.58,.07,0,(1,1,1),56,4,up)
for i in range(8):
    a=tau*i/8;big=i%2==0;start=len(hoop.bm.verts)
    hoop.prism([(-.34,-.4),(.34,-.4),(.5,.1),(0,1.35 if big else .7),(-.5,.1)],-.36,.36,(.86,.66,.33),.12,(.4,.24,.1))
    hoop.move(start,Matrix.Rotation(pi/2,4,'X')@Matrix.Rotation(a-pi/2,4,'Z')@Matrix.Translation((0,6.2,0)))
arena=[stone.done(),gold.done(),glow.done()];race=[hoop.done(),halo.done()]
def export(objects,name):
    bpy.ops.object.select_all(action='DESELECT')
    for o in objects:o.select_set(True)
    bpy.ops.export_scene.gltf(filepath=str(root/'art/world'/name),export_format='GLB',use_selection=True,export_yup=True,
        export_normals=True,export_texcoords=False,export_vertex_color='ACTIVE',export_materials='NONE',export_animations=False)
export(arena,'drowned-ring.glb');export(race,'sky-hoop.glb')
# Preview.
for o in arena+race:
    m=bpy.data.materials.new(o.name);m.use_nodes=True;n=m.node_tree;b=n.nodes['Principled BSDF']
    c=n.nodes.new('ShaderNodeVertexColor');c.layer_name='Paint';n.links.new(c.outputs[0],b.inputs['Base Color'])
    b.inputs['Roughness'].default_value=.35 if o.name in('Gold','Hoop') else .85;b.inputs['Metallic'].default_value=.7 if o.name in('Gold','Hoop') else 0
    if o.name in('Glow','Halo'):n.links.new(c.outputs[0],b.inputs['Emission Color']);b.inputs['Emission Strength'].default_value=4
    o.data.materials.append(m)
for o in race:o.location=(0,30,9)
s=bpy.context.scene;s.render.engine='CYCLES';s.cycles.samples=16;s.cycles.device='CPU'
s.render.resolution_x=1400;s.render.resolution_y=700
s.world=bpy.data.worlds.new('Sky');s.world.color=(.25,.32,.42)
bpy.ops.object.camera_add(location=(0,-42,17),rotation=(math.radians(69),0,0));s.camera=bpy.context.object;s.camera.data.lens=30
bpy.ops.object.light_add(type='SUN',rotation=(.8,-.5,.2));bpy.context.object.data.energy=3.6
s.render.image_settings.file_format='JPEG';s.render.filepath=str(root/'previews/world/drowned-ring.jpg')
bpy.ops.render.render(write_still=True)
