"""A shallow corneal dome with a pigmented iris, dark limbus and slit pupil."""
import bpy, math
from mathutils import Vector as V

def eyes(key,eye,accent,surface,world):
    mat=bpy.data.materials.new('Dragon eyes')
    mat.use_nodes=True
    nodes=mat.node_tree.nodes
    tint=nodes.new('ShaderNodeVertexColor');tint.layer_name='Iris'
    bs=nodes.get('Principled BSDF')
    mat.node_tree.links.new(tint.outputs[0],bs.inputs['Base Color'])
    mat.node_tree.links.new(tint.outputs[0],bs.inputs['Emission Color'])
    bs.inputs['Emission Strength'].default_value=1.15
    bs.inputs['Roughness'].default_value=.24
    points=[];faces=[];colors=[];groups={}
    for s in (-1,1):
        first=len(points)
        center=surface(s,*eye)
        outward=V((s,.48,0)).normalized()
        along=V((-s*outward.y,abs(outward.x),0))
        up=V((0,0,1))
        def vertex(u,v,h,c):
            points.append(world(center+along*u+up*(v-.18*u)+outward*h))
            colors.append((*c,1))
        def disc(u,v,w,h,rings,almond=False):
            N=40
            for j,(r,height,c) in enumerate(rings):
                begin=len(points)
                for k in range(N):
                    a=k*math.tau/N
                    x=math.cos(a);z=math.sin(a)
                    shade=(.62-.38*z+.06*math.sin(k*13)) if almond else 1
                    vertex(u+w*r*x,v+h*r*z*(1-.36*x*x if almond else 1),height,tuple(b*shade for b in c))
                if j:
                    for k in range(N):
                        a=begin+k;b=begin+(k+1)%N
                        face=(a-N,a,b,b-N)
                        faces.append(face if s>0 else face[::-1])
        rim=(.004,.007,.009)
        outer={'dark':(.027,.21,.04),'ice':(.017,.25,.64),'fire':(.65,.043,.003)}[key]
        hot={'dark':(.68,1,.11),'ice':(.58,1,1),'fire':(1,.71,.055)}[key]
        disc(0,0,10,5.35,[(0,4.9,hot),(.38,4.65,hot),(.68,4,accent),(.82,3.5,outer),(.87,3.16,rim),(1,2.1,rim),(1.12,-2,rim)],True)
        disc(1.1,.2,1.6,4.45,[(0,5.26,rim),(.55,5.06,rim),(1,4.62,rim)])
        disc(2.62,1.97,.94,.89,[(0,5.34,(1,1,1)),(1,5.19,(.92,1,1))])
        groups['Lid'+str(s)]=list(range(first,len(points)))
    data=bpy.data.meshes.new('Cornea')
    data.from_pydata(points,[],faces)
    data.materials.append(mat)
    attr=data.color_attributes.new(name='Iris',type='FLOAT_COLOR',domain='POINT')
    for item,c in zip(attr.data,colors):item.color=c
    for p in data.polygons:p.use_smooth=True
    obj=bpy.data.objects.new('Eyes',data)
    bpy.context.scene.collection.objects.link(obj)
    for name,ids in groups.items():obj.vertex_groups.new(name=name).add(ids,1,'REPLACE')
    return obj
