"""Blender 5.3. Weathered rock clusters for the outer regions.
Run from the project root with Blender -b --factory-startup -P blender/formations/build.py
Each cluster keeps the pillar centres and widths of the first procedural
version, because the solids that stop the player are sized from them. Z up."""
from pathlib import Path
import bpy,bmesh,math
from math import sin,cos,tau
from mathutils import Vector
root=Path(__file__).resolve().parents[2]
bpy.ops.wm.read_factory_settings(use_empty=True)

def stream(seed):
    # The same generator as frontiers.js, so centres match the old clusters.
    while True:
        seed=(1664525*seed+1013904223)&0xffffffff
        yield seed/4294967296
def pillars(kind):
    r=stream(912);rng=lambda:next(r)
    ice=kind=='ice';size=.136 if ice else .187;n=8 if kind=='ash' else 5
    for k in range(n):
        centre=tau*(k-1)/(n-1)
        span=0 if k==0 else (1.38+rng()*.56)*size
        h=1 if k==0 else .28+.56*rng()
        width=size if k==0 else size*(.43+.29*rng())
        tilt=.06 if k==0 else (.214*rng() if ice else .08*rng())
        offset=.26 if k==0 else rng()*tau
        yield k,centre,span,h,width,tilt,offset

def column(bm,uv,kind,near,seed,k,centre,span,h,width,tilt,offset):
    r=stream(seed*977+k*131);rng=lambda:next(r)
    ice=kind=='ice'
    sides=(5 if ice else 6) if near or k==0 else 4
    corner=[1+(rng()-.5)*(.2 if ice else .13) for _ in range(sides)]
    chip=[rng() for _ in range(sides)]
    top=h*(.66 if ice else .9)
    # Bedding planes. Each block sits a little proud of, or behind, the last.
    levels=[(-.52,1.3,0,0),(.0,1.08,0,0)]
    blocks=(3 if k==0 else 2) if near else (2 if k==0 else 1)
    slip=Vector((0,0))
    for b in range(blocks):
        a=(b+.15+.7*rng())/blocks if blocks>1 else .3+.4*rng()
        y=.08+(top-.08)*a
        if ice:
            levels.append((y,1-.1*a+.05*(rng()-.5),slip.x,slip.y));continue
        out=1.02-.07*a+.06*rng()
        levels.append((y,out,slip.x,slip.y))
        step=.8+.1*rng()
        slip+=Vector((rng()-.5,rng()-.5))*(.17 if kind=='north' else .1)
        levels.append((y+.012+.01*rng(),out*step,slip.x,slip.y))
    levels.append((top,.95 if not ice else .84,slip.x,slip.y))
    rows=[]
    for j,(y,out,sx,sy) in enumerate(levels):
        ring=[]
        for i in range(sides):
            a=tau*i/sides+offset
            lean=(.043*sin(a*2+.44)+.02*(rng()-.5) if j==len(levels)-1 else .01*(rng()-.5) if j>1 else 0)
            spread=span+tilt*y
            # Beds dip the same way across a cluster and break unevenly at
            # each corner, so the joints never read as level rings.
            if not ice and 1<j<len(levels)-1:
                lean+=.34*width*sin(a+1.1)+.16*width*(chip[(i+(j//2)*2)%sides]-.5)
                if j%2:out_i=out-.2*chip[(i*2+j)%sides]**2
                else:out_i=out
            else:out_i=out
            rad=out_i*width*corner[i]
            # Never reach past the original ring. The camera and the player
            # collide with a cylinder fitted to it.
            q=Vector((sin(a)*rad+sx*width,cos(a)*rad+sy*width))
            limit=width*(1.3-.3*(y+.52)/.62 if y<.1 else 1-.04*min(1,(y-.1)/max(.05,h*.9-.1)))
            if q.length>limit:q*=limit/q.length
            x=spread*sin(centre)+q.x
            z=spread*cos(centre)+q.y
            ring.append(bm.verts.new((x,-z,y+lean)))
        rows.append((ring,y))
    # Glass tapers to an off-centre point. Stone ends in a broken, tilted cap.
    def tv(y):
        if y<=.1:return .25*(y+.52)/.62
        return .25+.27*min(1,(y-.1)/max(.05,top-.1))
    def face(vs,coords):
        f=bm.faces.new(vs)
        for loop,(u,v) in zip(f.loops,coords):loop[uv].uv=(u,1-v) # glTF flips V
    for j in range(1,len(rows)):
        (a,ya),(b,yb)=rows[j-1],rows[j]
        for i in range(sides):
            n=(i+1)%sides
            face((a[i],a[n],b[n],b[i]),((i/sides,tv(ya)),((i+1)/sides,tv(ya)),((i+1)/sides,tv(yb)),(i/sides,tv(yb))))
    ring=rows[-1][0]
    mid=sum((v.co for v in ring),Vector())/sides
    ang=rng()*tau
    if ice:peak=mid+Vector((.45*width*sin(ang),.45*width*cos(ang),h+.06-mid.z))
    else:peak=mid+Vector((.42*width*sin(ang),.42*width*cos(ang),h+.05+.05*rng()-mid.z))
    if not ice:
        inner=[]
        for i,v in enumerate(ring):
            q=v.co.lerp(peak,.3+.2*rng())
            q.z=mid.z+(peak.z-mid.z)*(.62+.34*cos(tau*i/sides+offset-ang))
            inner.append(bm.verts.new(q))
        for i in range(sides):
            n=(i+1)%sides
            face((ring[i],ring[n],inner[n],inner[i]),((i/sides,.52),((i+1)/sides,.52),((i+1)/sides,.77),(i/sides,.77)))
        ring=inner
        peak=sum((v.co for v in ring),Vector())/sides+Vector((0,0,.012))
    tip=bm.verts.new(peak)
    for i in range(sides):
        n=(i+1)%sides
        face((ring[i],ring[n],tip),((i/sides,.8),((i+1)/sides,.8),((i+.5)/sides,1)))

def cluster(kind,near):
    bm=bmesh.new();uv=bm.loops.layers.uv.new('UVMap')
    for args in pillars(kind):column(bm,uv,kind,near,{'ash':3,'ice':5,'north':7}[kind],*args)
    if near:
        # Worn arrises pick up the low sun. Leave the buried ends alone.
        edges=[e for e in bm.edges if e.is_manifold and min(v.co.z for v in e.verts)>-.1 and e.calc_face_angle(0)>.5]
        bmesh.ops.bevel(bm,geom=edges,offset=.0065 if kind!='ice' else .004,segments=1,affect='EDGES',clamp_overlap=True)
    bmesh.ops.recalc_face_normals(bm,faces=bm.faces)
    bmesh.ops.triangulate(bm,faces=bm.faces)
    name=kind+('' if near else '-far')
    mesh=bpy.data.meshes.new(name);bm.to_mesh(mesh);bm.free()
    assert not mesh.validate(),name
    paint=mesh.color_attributes.new(name='Paint',type='BYTE_COLOR',domain='POINT')
    for v,c in zip(mesh.vertices,paint.data):
        t=min(1,max(0,(v.co.z+.05)/.8))
        shade=(.24+.76*t**.72) if kind!='ice' else (.3+.7*t**.8)
        c.color=(shade,shade,shade,1)
    mesh.color_attributes.active_color=paint
    obj=bpy.data.objects.new(name,mesh);bpy.context.collection.objects.link(obj)
    print(name,len(mesh.polygons),'tris',[round(max(v.co[i] for v in mesh.vertices),2) for i in range(3)])
    return obj

objects=[cluster(k,n) for k in ('ash','ice','north') for n in (True,False)]
bpy.ops.export_scene.gltf(filepath=str(root/'art/world/formations.glb'),export_format='GLB',export_yup=True,
    export_normals=False,export_texcoords=True,export_vertex_color='ACTIVE',export_materials='NONE',export_animations=False)

# Contact sheet, near and distant versions side by side.
colours={'ash':(.09,.06,.06),'ice':(.3,.6,.8),'north':(.17,.17,.18)}
for i,o in enumerate(objects):
    kind=o.name.split('-')[0]
    m=bpy.data.materials.get(kind) or bpy.data.materials.new(kind)
    m.use_nodes=True;b=m.node_tree.nodes['Principled BSDF']
    b.inputs['Base Color'].default_value=(*colours[kind],1);b.inputs['Roughness'].default_value=.3 if kind=='ice' else .8
    o.data.materials.append(m);o.location.x=(i-2.5)*1.05
s=bpy.context.scene;s.render.engine='CYCLES';s.cycles.samples=16;s.cycles.device='CPU'
s.render.resolution_x=1500;s.render.resolution_y=520;s.render.resolution_percentage=100
s.world=bpy.data.worlds.new('Sky');s.world.color=(.4,.47,.58)
bpy.ops.object.camera_add(location=(0,-8,2.1),rotation=(math.radians(79),0,0));s.camera=c=bpy.context.object
c.data.type='ORTHO';c.data.ortho_scale=6.5
bpy.ops.object.light_add(type='SUN',rotation=(.9,-.6,.2));bpy.context.object.data.energy=4.2
s.render.image_settings.file_format='JPEG';s.render.filepath=str(root/'previews/world/formations.jpg')
bpy.ops.render.render(write_still=True)
