"""Bake the Meshy owl finial to our three material channels. Run with -- path/to/finial.glb."""
import bpy, sys, gzip, json
from pathlib import Path
from array import array

bpy.ops.wm.read_factory_settings(use_empty=True)
bpy.ops.import_scene.gltf(filepath=sys.argv[sys.argv.index('--')+1])
obj=next(o for o in bpy.context.scene.objects if o.type=='MESH')
mesh=obj.data
img=next(n.image for n in obj.active_material.node_tree.nodes if n.type=='TEX_IMAGE' and n.image.colorspace_settings.name=='sRGB')
w,h=img.size
pixels=array('f',[0])*len(img.pixels)
img.pixels.foreach_get(pixels)
# Keep the GLB UV splits through sampling. Pigment intensity is linear in the game.
verts=[]
indices={}
faces=[]
for face in mesh.polygons:
    corners=[]
    for li in face.loop_indices:
        ix=mesh.loops[li].vertex_index
        u,v=mesh.uv_layers.active.data[li].uv
        if ix not in indices:
            i=(int(v*h)%h*w+int(u*w)%w)*4
            r,g,b=pixels[i:i+3]
            x,y,z=obj.matrix_world@mesh.vertices[ix].co
            c=(0,0,max(.24,g*g*.77)) if g>r*1.16 and b>r*1.13 else (max(.045,r**2),0,0)
            indices[ix]=len(verts)
            verts.append([round(a,5) for a in (x,z,-y,*c)])
        corners.append(indices[ix])
    faces.append(corners)
out=Path(__file__).with_name('vesper-owl.json.gz')
out.write_bytes(gzip.compress(json.dumps([verts,faces],separators=(',',':')).encode(),mtime=0))
print(len(verts),'vertices,',len(faces),'triangles,',sum(v[5]>0 for v in verts),'crystal vertices')

