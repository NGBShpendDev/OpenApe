"""Run from Blender in background mode. Only writes the elemental assets.
Meshy sources are glTF Y up. Work in millimetre coordinates with +Y forward,
then fit to the existing drake's unit system and local animation axes.
"""
import sys, math, bpy, bmesh, random
from mathutils import Vector as V, Matrix
from pathlib import Path
import numpy as np
folder=Path(__file__).resolve().parent
sys.path.insert(0,str(folder))
from studio import setup,render
from membrane import membranes, bind
sys.path.insert(0,str(folder.parent/'stride'))
from muscles import soften, relax, chest_fold
out=folder.parents[1]/'art/dragon/starters'
out.mkdir(parents=True,exist_ok=True)

def model(key):
    bpy.ops.import_scene.gltf(filepath=str(folder/'source'/(key+'.glb')),merge_vertices=True)
    o=bpy.context.selected_objects[0]
    o.name=key
    return o
def export(name,**kw):
    bpy.ops.export_scene.gltf(filepath=str(out/(name+'.glb')),export_format='GLB',export_yup=True,
       export_animations=False,export_cameras=False,export_lights=False,**kw)
def effects():
    bpy.ops.wm.read_factory_settings(use_empty=True)
    for name in ['inferno','glacier','eclipse']:
        o=model(name);m=o.data
        m.materials.clear()
        if name=='inferno':
            # Align the elongated flame and the flat vortex to local +Z in Three.
            m.transform(Matrix.Rotation(math.pi/2,4,'Z'))
        center=sum((V(c) for c in o.bound_box),V())/8
        for v in m.vertices:v.co-=center
        for p in m.polygons:p.use_smooth=name!='glacier'
        m.update()
    export('breath',export_materials='NONE',export_texcoords=False)

def smooth(x):
    x=max(0,min(x,1));return x*x*(3-2*x)
def fit(key):
    bpy.ops.wm.read_factory_settings(use_empty=True)
    o=model(key);mesh=o.data
    mesh.transform(Matrix.Diagonal((-1000,-1000,1000,1)))
    if key=='fire':
        # Trim the spurious curled second tail at the outside of the hind leg.
        bm=bmesh.new();bm.from_mesh(mesh)
        def extra_tail(p):
            if p.z>=-79 or p.y<=-151:return False
            if p.y>=80:return p.x>141
            return p.x>81+max(0,-p.z-145)*.34
        trim=[v for v in bm.verts if extra_tail(v.co)]
        bmesh.ops.delete(bm,geom=trim,context='VERTS')
        rim=[e for e in bm.edges if e.is_boundary and all(v.co.x>44 and v.co.z<-60 for v in e.verts)]
        if rim:
            caps=bmesh.ops.holes_fill(bm,edges=rim,sides=0)['faces']
            # Project the repair into a contiguous patch of charcoal scales.
            layer=bm.loops.layers.uv.active
            swatches=[f for f in bm.faces if abs(f.calc_center_median().y-100)<48 and f.calc_center_median().z>-53 and abs(f.calc_center_median().x)<54]
            patch=max(swatches,key=lambda f:f.calc_area())
            uv=sum((l[layer].uv for l in patch.loops),V((0,0)))/len(patch.loops)
            for f in caps:
                for l in f.loops:
                    l[layer].uv=uv+V((l.vert.co.y*.00020,(l.vert.co.z+160)*.00020))
                f.smooth=True
            bmesh.ops.triangulate(bm,faces=caps)
            border=list({v for e in rim for v in e.verts})
            for _ in range(3):bmesh.ops.smooth_vert(bm,verts=border,factor=.5,use_axis_x=True,use_axis_y=True,use_axis_z=True)
        bm.to_mesh(mesh);bm.free()
    mesh.update()
    # Per sculpt landmarks: seat, wing root, neck, jaw hinge and true muzzle.
    seat,wing,neck,jaw,mouth,scale,eye,accent={
      'fire':((21,24),(103,-12),(191,47),(365,17),(444,-33),.0069,(412,44),(1,.21,.012)),
      'ice':((67,14),(127,-8),(251,2),(388,54),(464,31),.0061,(428,76),(.06,.86,1)),
      'dark':((60,-27),(127,3),(235,36),(375,107),(443,75),.0061,(404,124),(.23,1,.022))
    }[key]
    floor=min(v.co.z for v in mesh.vertices)
    def world(p):return (V(p)-V((0,seat[0],floor)))*scale
    bones={}
    def bone(k,p,parent='Root'):
        bones[k]=world(p),parent
    bone('Root',(0,seat[0],-85),None)
    bone('Rider',(0,*seat))
    bone('Withers',(0,seat[0],-69))
    bone('Neck',(0,*neck),'Withers')
    bone('Nape',(0,neck[0]*.48+jaw[0]*.52,neck[1]*.4+jaw[1]*.6),'Neck')
    bone('Skull',(0,jaw[0]-25,jaw[1]+23),'Nape')
    bone('Mandible',(0,*jaw),'Skull')
    bone('Breath',(0,*mouth),'Skull')
    # Find actual skin surface on each cheek so the eyes follow asymmetry.
    from mathutils.bvhtree import BVHTree
    tree=BVHTree.FromPolygons([v.co for v in mesh.vertices],[p.vertices[:] for p in mesh.polygons])
    def surface(s,y,z):
        hit=tree.ray_cast((s*120,y,z),(-s,0,0))[0]
        return hit if hit is not None else V((s*28,y,z))
    for s,side in [(1,'L'),(-1,'R')]:
        bone('Lid'+str(s),surface(s,*eye),'Skull')
        bone('Wing'+side,(s*49,*wing),'Withers')
        bone('Carpus'+side,(s*160,wing[0],102),'Wing'+side)
        bone('Fan'+side,(s*247,wing[0],151),'Carpus'+side)
        for front in [True,False]:
            name=('Fore' if front else 'Hind')+side
            y=(114 if key=='fire' else 174) if front else -13
            bone(name,(s*69,y,-73),'Withers' if front else 'Root')
            bone(name+'Shin',(s*80,y-12,floor*.61),name)
            bone(name+'Paw',(s*79,y+(94 if front else 16),floor*.88),name+'Shin')
    for i in range(7):
        y=-79-i*59
        part=[v.co for v in mesh.vertices if abs(v.co.y-y)<10 and v.co.z<-65 and (i>=2 or abs(v.co.x)<65)]
        bone('Tail'+str(i),sum(part,V())/len(part) if part else (0,y,-180),'Tail'+str(i-1) if i else 'Root')
    # Blend neighbouring skin regions over triangle adjacency. This also keeps
    # the wing membrane independent of the legs where they overlap in profile.
    web=membranes(mesh,key)
    lookup=list(bones)
    weights=np.zeros((len(mesh.vertices),len(bones)),np.float32)
    for v in mesh.vertices:
        x,y,z=v.co;a=abs(x);side='L' if x>0 else 'R'
        def put(k,f):weights[v.index,lookup.index(k)]+=f
        def split(k,l,f):put(k,1-smooth(f));put(l,smooth(f))
        if web[v.index]:
            put('Wing'+side if a>68 else 'Withers',1)
        elif y< -93 and (y< -175 or z< -72) and not (key=='dark' and a>155 and z>-162):
            i=max(0,min(5.999,(-y-87)/59));j=int(i)
            split('Tail'+str(j),'Tail'+str(j+1),i-j)
        elif y>jaw[0]-30 and z>-80 or y>neck[0]+30 and z>117:
            cutoff=jaw[1]-max(0,y-jaw[0])*dict(fire=.43,ice=.30,dark=.56)[key]
            put('Mandible' if y>jaw[0] and z<cutoff else 'Skull',1)
        elif key=='dark' and z>215 and y>215:
            put('Skull',1)
        elif z< -83 and (a>52 or z<floor*.71) and y> -90:
            name=('Fore' if y>(74 if key=='fire' else 109) else 'Hind')+side
            if z>floor*.74:split(name,name+'Shin',(z/floor-.53)/.18)
            else:split(name+'Shin',name+'Paw',(z/floor-.81)/.12)
        elif y>neck[0]:split('Neck','Nape',(y-neck[0])/(jaw[0]-neck[0]-30))
        elif y>seat[0]+65:split('Withers','Neck',(y-neck[0]+67)/68)
        elif y<-53:split('Root','Tail0',(-y-53)/51)
        else:split('Root','Withers',(y-seat[0]+20)/85)
    edges=np.array([e.vertices[:] for e in mesh.edges])
    src,dst=np.vstack([edges,edges[:,::-1]]).T
    degree=np.maximum(1,np.bincount(src,minlength=len(weights)))[:,None]
    soften(weights,lookup,mesh,web,key)
    for i in range(7):
        avg=np.zeros_like(weights)
        np.add.at(avg,src,weights[dst])
        weights=.49*weights+.51*avg/degree
    relax(weights,mesh,web,src,dst)
    bind(weights,lookup,mesh,web,key)
    chest_fold(weights,lookup,mesh,key)
    bones4=np.argsort(weights,axis=1)[:,-4:]
    groups={k:o.vertex_groups.new(name=k) for k in bones}
    for v,row,ids in zip(mesh.vertices,weights,bones4):
        total=sum(row[ids]);assert total>.01
        for k in ids:
            if row[k]>.0001:groups[lookup[k]].add([v.index],float(row[k]/total),'REPLACE')
        v.co=world(v.co)
    mesh.update()
    # Hand-built accents are a second skinned mesh with per-vertex pigment.
    verts=[];faces=[];colors=[];joints=[]
    def ring(point,axis,r,width,c,joint,n=9):
        start=len(verts)
        u=axis.cross(V((0,0,1)))
        if u.length<.001:u=V((1,0,0))
        u.normalize();v=axis.cross(u).normalized()
        for i in range(n):
            angle=i*math.tau/n
            verts.append(world(point+r*(math.cos(angle)*u+width*math.sin(angle)*v)))
            colors.append((*c,1));joints.append(joint)
        return start
    def blade(p,q,r,c,d,joint,curve=0,width=1):
        p=V(p);q=V(q);axis=(q-p).normalized()
        for i,(t,f) in enumerate([(0,.028),(.19,1),(.47,.71),(.78,.33),(1,.012)]):
            color=tuple((1-t)*a+t*b for a,b in zip(c,d))
            j=ring(p.lerp(q,t)+V((0,0,curve*4*t*(1-t))),axis,r*f,width,color,joint)
            if i:
                for k in range(9):
                    a=j+k;b=j+(k+1)%9
                    faces.append((a-9,b-9,b,a))
    rand=random.Random(133)
    for s in [-1,1]:
        # Follow the cheekbone from the inner corner to a swept temple ridge.
        brow,edge={'fire':((.026,.007,.004),(.20,.061,.023)),
                   'ice':((.057,.28,.46),(.82,.96,1)),
                   'dark':((.012,.014,.023),(.11,.14,.16))}[key]
        for j in range(3):
            p=surface(s,eye[0]+9-j*9,eye[1]+2+j*3)
            p.x-=s*2
            q=p+V((s*(9+j*3),-23-j*4,9+j*3))
            blade(p,q,3.6+j*.6,brow,edge,'Skull',1.4,.68)
        if key=='ice':
            # A layered winter ruff, swept down and outward from the neck.
            for row in range(7):
                y=341-row*15;z=74-row*17
                for j in range(12):
                    a=math.tau*j/12+row*.23+s*.12
                    p=V((s*(25+row*3)*math.sin(a),y+math.cos(a)*26,z-math.cos(a)*32))
                    q=p+V((s*math.sin(a)*rand.uniform(37,53),-rand.uniform(39,78),-rand.uniform(16,39)-math.cos(a)*16))
                    blade(p,q,rand.uniform(12,17),(.21,.47,.66),(.92,1,1),'Nape' if row<3 else 'Neck',10,.58)
        elif key=='fire':
            for j in range(6):
                p=surface(s,388-j*6,22+j*10);p.x-=s*17
                blade(p,p+V((s*(45+j*3),-63-j*6,4+j*7)),13,(.045,.012,.009),(.32,.111,.042),'Skull',-6)
            for j in range(3):
                p=V((s*(15+j*4)+8,451-j*17,6+j*4))
                blade(p,p+V((s*2,7,-25+j*4)),4,(.49,.31,.18),(.96,.81,.53),'Skull')
        else:
            for j in range(11):
                y=320-j*17;z=110-j*11
                p=V((s*13,y,z))
                blade(p,p+V((s*(13+j),-39,93-j*2)),10,(.018,.021,.042),(.061,.24,.105),'Nape' if j<3 else 'Neck' if j<7 else 'Withers',10,.48)
    extras=bpy.data.meshes.new('Crest');extras.from_pydata(verts,[],faces)
    for p in extras.polygons:p.use_smooth=True
    pigment=extras.color_attributes.new(name='Pigment',type='FLOAT_COLOR',domain='POINT')
    pigment.data.foreach_set('color',np.array(colors,dtype=np.float32).flatten())
    extra=bpy.data.objects.new('Crest',extras);bpy.context.scene.collection.objects.link(extra)
    for joint in set(joints):extra.vertex_groups.new(name=joint).add([i for i,k in enumerate(joints) if k==joint],1,'REPLACE')
    mat=bpy.data.materials.new('Crest');mat.use_nodes=True
    color=mat.node_tree.nodes.new('ShaderNodeVertexColor');color.layer_name='Pigment'
    mat.node_tree.links.new(color.outputs[0],mat.node_tree.nodes.get('Principled BSDF').inputs['Base Color'])
    extras.materials.append(mat)
    skin=o.active_material;skin.name='Drake skin'
    bs=skin.node_tree.nodes.get('Principled BSDF')
    for channel,value in [('Metallic',.055),('Roughness',.58)]:
        socket=bs.inputs[channel]
        for link in list(socket.links):skin.node_tree.links.remove(link)
        socket.default_value=value
    if key=='dark':
        # Remove the painted eye from the cheek under each blinkable iris.
        base=bs.inputs['Base Color'].links[0].from_node.image
        base.scale(2048,2048)
        pixels=np.empty((2048,2048,4),dtype=np.float32)
        base.pixels.foreach_get(pixels.ravel())
        for i,l in enumerate(mesh.loops):
            x,y,z=mesh.vertices[l.vertex_index].co/scale+V((0,seat[0],floor))
            if y<355 or abs(z-125)>37:continue
            u,v=mesh.uv_layers.active.data[i].uv
            patch=pixels[max(0,int(2048*v)-26):int(2048*v)+26,max(0,int(2048*u)-26):int(2048*u)+26,:3]
            mask=patch[:,:,1]>1.25*np.maximum(patch[:,:,0],patch[:,:,2])
            patch[mask]=(.009,.011,.016)
        base.pixels.foreach_set(pixels.ravel());base.update()
    # Layer fine scute relief over the Meshy tangent normals.
    if key!='ice':
        normal=bs.inputs['Normal'].links[0].from_node.inputs['Color'].links[0].from_node.image
        normal.scale(2048,2048)
        tile=bpy.data.images.load(str(folder.parent/'dragon'/'Scute relief.png'))
        tile.colorspace_settings.name='Non-Color'
        tile.scale(256,256)
        def read(image):
            a=np.empty((image.size[1],image.size[0],4),np.float32)
            image.pixels.foreach_get(a.ravel())
            return a
        data=read(normal)
        xyz=data[:,:,:3]*2-1
        xyz[:,:,:2]+=.85*(np.tile(read(tile)[:,:,:2],(8,8,1))*2-1)
        data[:,:,:3]=.5+.5*xyz/np.maximum(.001,np.linalg.norm(xyz,axis=2,keepdims=True))
        normal.pixels.foreach_set(data.ravel());normal.update()
        bpy.data.images.remove(tile)
    from eyes import eyes
    cornea=eyes(key,eye,accent,surface,world)
    arm=bpy.data.armatures.new('Dragon');rig=bpy.data.objects.new(key.title()+'Rig',arm)
    bpy.context.scene.collection.objects.link(rig)
    bpy.ops.object.select_all(action='DESELECT');rig.select_set(True);bpy.context.view_layer.objects.active=rig
    bpy.ops.object.mode_set(mode='EDIT')
    for k,(p,parent) in bones.items():
        b=arm.edit_bones.new(k);b.head=p;b.tail=p+V((0,.12,0))
        if parent:b.parent=arm.edit_bones[parent]
    bpy.ops.object.mode_set(mode='OBJECT')
    for part in [o,extra,cornea]:
        part.parent=rig
        part.modifiers.new('Flight','ARMATURE').object=rig
    print(key,'Rider',bones['Rider'],'Breath',bones['Breath'],'verts',len(mesh.vertices),flush=True)
    # Portraits retain the original high resolution textures.
    scene=setup();scene.cycles.samples=9
    center=world((0,jaw[0]-34,jaw[1]+35))
    render('/tmp/'+key+'-rear.png',world((0,0,-105)),(1,-1,.2),5.5,680,460)
    rig.pose.bones['Mandible'].rotation_mode='XYZ'
    rig.pose.bones['Mandible'].rotation_euler.x=dict(ice=.27,fire=.16,dark=.02)[key]
    render(out/(key+'.png'),center,(-.98,1,.28),2.86,820,690)
    for s,side in [(1,'L'),(-1,'R')]:
        wingbone=rig.pose.bones['Wing'+side];wingbone.rotation_mode='XYZ';wingbone.rotation_euler.y=-s*.28
    render('/tmp/'+key+'-flight.png',world((0,0,0)),(-.56,1,.48),7.6,840,560)
    for b in rig.pose.bones:b.matrix_basis=Matrix.Identity(4)
    # Keep the full sources. Resize the game copies only.
    # glTF cannot multiply emission by vertex colour. Keep the iris pigment
    # in COLOR_0, with unlit shading supplied by the runtime.
    cornea.active_material.node_tree.nodes.get('Principled BSDF').inputs['Emission Strength'].default_value=0
    for img in bpy.data.images:
        if img.size[0]<2048: continue
        size=2048
        if img.size[0]!=size:img.scale(size,size)
    export(key,export_skins=True,export_image_format='JPEG',export_jpeg_quality=93,
           export_meshopt_compression_enable=True,export_vertex_color='ACTIVE')
if __name__=='__main__':
    if '--' not in sys.argv:effects()
    for key in (sys.argv[sys.argv.index('--')+1:] if '--' in sys.argv else ['fire','ice','dark']):fit(key)
