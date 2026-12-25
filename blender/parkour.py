"""Build the three training obstacles. Origins are at the centre of the coping.
Run in Blender background mode with factory settings and --python blender/parkour.py.
"""
import bpy, bmesh, math, random
from pathlib import Path
from mathutils import Matrix, Vector
from mathutils.noise import fractal

root=Path(__file__).resolve().parents[1]
bpy.ops.wm.read_factory_settings(use_empty=True)
rand=random.Random(852)
stone=bpy.data.materials.new('Lichen sandstone')
stone.use_nodes=True
nodes=stone.node_tree.nodes
bs=nodes.get('Principled BSDF')
bs.inputs['Roughness'].default_value=.9
attr=nodes.new('ShaderNodeVertexColor')
attr.layer_name='Pigment'
stone.node_tree.links.new(attr.outputs['Color'],bs.inputs['Base Color'])
inlay=bpy.data.materials.new('River glass')
inlay.use_nodes=True
bs=inlay.node_tree.nodes.get('Principled BSDF')
bs.inputs['Base Color'].default_value=(.09,.62,.54,1)
bs.inputs['Emission Color'].default_value=(.04,.85,.65,1)
bs.inputs['Emission Strength'].default_value=1.15

def build(name,width,depth,height):
    bm=bmesh.new()
    layer=bm.verts.layers.float_color.new('Pigment')
    def block(x,y,z,w,d,h,tint,bevel=.018,angle=0,light=False):
        pivot=Matrix.Translation((x,y,z))@Matrix.Rotation(angle,4,'Y')
        vs=bmesh.ops.create_cube(bm,size=1,matrix=pivot@Matrix.Diagonal((w,d,h,1)))['verts']
        edges=list({edge for v in vs for edge in v.link_edges})
        if bevel:
            result=bmesh.ops.bevel(bm,geom=vs+edges,offset=bevel,segments=1,affect='EDGES')
            vs=list({v for f in result['faces'] for v in f.verts})
        for v in vs:
            grain=.90+.17*fractal(v.co*3.5,1,2,3)+rand.random()*.19
            v[layer]=(*[x*grain for x in tint],1)
            for face in v.link_faces:face.material_index=int(light)
    trim=(.29,.245,.153)
    gold=(.72,.385,.075)
    long=depth>width
    rows=round((height-.18)/.42)
    step=(height-.18)/rows
    length=depth if long else width
    cross=width if long else depth
    for j in range(rows+1):
        cap=j==rows
        n=round(length/1.14)+j%2
        ends=[-length/2]+[(i/n-.5)*length+rand.uniform(-.11,.11) for i in range(1,n)]+[length/2]
        for l,r in zip(ends,ends[1:]):
            mid=(l+r)/2
            size=r-l-.008
            thickness=cross+(.038 if cap else rand.uniform(-.04,0))
            color=rand.choice([(.093,.097,.072),(.119,.122,.10),(.133,.122,.091),(.081,.098,.086)])
            block(0 if long else mid,mid if long else 0,-.09 if cap else -height+(j+.5)*step,
                  thickness if long else size,size if long else thickness,.18 if cap else step-.007,
                  trim if cap else color,.023 if cap else .033)
    for side in (-1,1):
        if long:
            for i in (-1,0,1):
                y=i*1.31
                z=-2.2-.18*i
                block(side*(width/2+.007),y,z,.035,1.04,.105,gold,.008)
                block(side*(width/2+.032),y,z,.021,.86,.046,trim,.004,light=True)
                block(side*(width/2+.014),y+.51,z,.035,.061,.235,gold,.006)
        else:
            block(0,side*(depth/2+.009),-.232,width*.92,.042,.037,gold,.007)
            for k in (-1,1):
                block(k*.137,side*(depth/2+.014),-.43,.34,.049,.061,trim,.006,k*.51,True)
                block(k*(width/2-.24),0,.004,.059,depth,.014,gold,.003)
    mesh=bpy.data.meshes.new(name)
    bm.to_mesh(mesh);bm.free()
    mesh.materials.append(stone);mesh.materials.append(inlay)
    uv=mesh.uv_layers.new(name='Stone')
    for face in mesh.polygons:
        axis=max(range(3),key=lambda i:abs(face.normal[i]))
        for i in face.loop_indices:
            p=mesh.vertices[mesh.loops[i].vertex_index].co
            uv.data[i].uv=(p[(axis+1)%3],p[(axis+2)%3])
    obj=bpy.data.objects.new(name,mesh)
    bpy.context.collection.objects.link(obj)
    print(name,len(mesh.vertices),'vertices',tuple(round(x,3) for x in obj.dimensions))

build('Sill',3.44,.68,1.53)
build('Rampart',1,4.6,5.65)
build('Landing',3.3,2.26,3.58)
out=root/'art/ruins/Parkour.glb'
bpy.ops.export_scene.gltf(filepath=str(out),export_format='GLB',export_yup=True,export_animations=False)
print(out,out.stat().st_size)
