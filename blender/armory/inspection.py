"""Editable scale, silhouette and grip study from capture.mjs."""
import bpy,sys,json,math
from pathlib import Path
from mathutils import Vector
folder=Path(__file__).resolve().parent
root=folder.parents[1]
stage=Path(sys.argv[-1])
models=json.loads((stage/'armory.json').read_text())
riders='duskstormbell' in models
bpy.ops.wm.read_factory_settings(use_empty=True)
scene=bpy.context.scene
scene.render.engine='CYCLES'
scene.cycles.samples=6
scene.cycles.use_denoising=True
scene.cycles.max_bounces=3
scene.render.resolution_percentage=100
scene.render.image_settings.file_format='PNG'
scene.world=bpy.data.worlds.new('Cool skylight')
scene.world.color=(.18,.23,.31)
scene.view_settings.view_transform='AgX'
scene.view_settings.look='AgX - Medium High Contrast'
def convert(p):
    return Vector((p[0],-p[2],p[1]))
def aim(ob,target):
    ob.rotation_euler=(Vector(target)-ob.location).to_track_quat('-Z','Y').to_euler()
def lamp(name,pos,target,power,size,col):
    l=bpy.data.lights.new(name,'AREA')
    l.energy=power;l.shape='DISK';l.size=size;l.color=col
    o=bpy.data.objects.new(name,l)
    scene.collection.objects.link(o);o.location=pos
    aim(o,target)
def camera(name,pos,target,scale):
    c=bpy.data.cameras.new(name)
    c.type='ORTHO';c.ortho_scale=scale
    o=bpy.data.objects.new(name,c)
    scene.collection.objects.link(o);o.location=pos
    aim(o,target)
    return o
materials={}
def finish(part):
    image=part['map']
    key=str([part['base'],part['metal'],part['rough'],part['emission'],image,bool(part['rgb'])])
    if key in materials:return materials[key]
    mat=bpy.data.materials.new(image or part['name'])
    mat.use_nodes=True;nodes=mat.node_tree.nodes;link=mat.node_tree.links.new
    p=nodes.get('Principled BSDF').inputs
    p['Metallic'].default_value=part['metal']
    p['Roughness'].default_value=part['rough']
    p['Base Color'].default_value=(*part['base'],1)
    if part['emission']:
        p['Emission Color'].default_value=(*part['emission'],1)
        p['Emission Strength'].default_value=1.2
    if part['rgb']:
        attr=nodes.new('ShaderNodeVertexColor');attr.layer_name='Tint';attr.location=(-400,200)
        link(attr.outputs[0],p['Base Color'])
    elif image:
        tex=nodes.new('ShaderNodeTexImage')
        tex.image=bpy.data.images.load(str((stage if image.startswith('BAYC') else root/'art/armory')/(image+'.webp')),check_existing=True)
        tex.location=(-780,200)
        if image=='patina':
            tex.image.colorspace_settings.name='Non-Color'
            patina=nodes.new('ShaderNodeMixRGB');patina.blend_type='MULTIPLY';patina.location=(-380,200)
            patina.inputs[0].default_value=1
            patina.inputs[1].default_value=(*part['base'],1)
            link(tex.outputs[0],patina.inputs[2]);link(patina.outputs[0],p['Base Color'])
            bump=nodes.new('ShaderNodeBump');bump.location=(-330,-140)
            bump.inputs['Distance'].default_value=.00042
            link(tex.outputs[0],bump.inputs['Height']);link(bump.outputs[0],p['Normal'])
        else:link(tex.outputs[0],p['Base Color'])
    materials[key]=mat
    return mat

def empty(name,collection,position,parent=None):
    o=bpy.data.objects.new(name,None);collection.objects.link(o)
    o.parent=parent;o.location=position;o.empty_display_size=.04
    return o
for idx,(name,model) in enumerate(models.items()):
    collection=bpy.data.collections.new(model.get('name',name))
    scene.collection.children.link(collection)
    player='origin' in model
    x=([-1.38,-.42,1.02,3.48] if riders else [-3.45,-2.67,-1.89,-1.11,-.33,.73,3.87,5.63])[idx]
    group=empty(model.get('name',name),collection,(x,0,0 if player else 1.02))
    if player:
        group.rotation_euler.z={'silk':.27,'ash':-1.72,'snow':-.34,'duskstormbell':.21,'dusktideglass':-2.82}[name]
        grip=empty('Hand socket',collection,convert(model['origin']),group)
        grip.rotation_euler=convert(model['axis']).to_track_quat('Z','Y').to_euler()
        for j,v in model['joints'].items():empty(j,collection,convert(v),group)
    else:
        empty('Casting focus',collection,(0,0,model['focus']),group)
        group.rotation_euler.z=(-.09 if idx%2 else .12)
    for part in model['meshes']:
        m=bpy.data.meshes.new(part['name'])
        m.from_pydata([convert(v) for v in part['pos']],[],part['faces'])
        m.update()
        if part['rgb']:
            attr=m.color_attributes.new(name='Tint',type='FLOAT_COLOR',domain='POINT')
            attr.data.foreach_set('color',[v for rgb in part['rgb'] for v in (*rgb,1)])
        if part['uv']:
            uv=m.uv_layers.new()
            flip=(part['map'] or '').startswith('BAYC')
            points=[(u,1-v if flip else v) for u,v in part['uv']]
            uv.uv.foreach_set('vector',[f for loop in m.loops for f in points[loop.vertex_index]])
        for poly in m.polygons:poly.use_smooth=part['name']!='WingClasps'
        m.materials.append(finish(part))
        ob=bpy.data.objects.new(part['name'],m);collection.objects.link(ob)
        ob.parent=group
    bpy.context.view_layer.update()
    if name in ('silk','duskstormbell'):
        grip_pos=grip.matrix_world.translation
        close=camera('Grip check',grip_pos+Vector((-1.2,-.83,.3)),grip_pos,.55)
        back=camera('Clasp check',(x+1.08,4,1.82),(x,0,1.54),1.02)
bpy.ops.mesh.primitive_plane_add(size=200,location=(0,0,-.008))
floor=bpy.context.object
mat=bpy.data.materials.new('Blue slate');mat.use_nodes=True
surface=mat.node_tree.nodes.get('Principled BSDF').inputs
surface['Base Color'].default_value=(.014,.035,.047,1)
surface['Roughness'].default_value=.69
floor.data.materials.append(mat)
lamp('Key',(-4,4,5.5),(0,0,1.4),730,4,(1,.78,.56))
lamp('Fill',(4.5,3,4),(2,0,1.4),460,3,(.66,.88,1))
lamp('Rim',(0,-2.5,3.8),(0,0,1.2),860,4,(.77,.92,1))
lineup=camera('Scale lineup',(1.15,18,4.3),(1.15,0,1.32),7.1 if riders else 10.8)
scene.camera=lineup
scene.render.resolution_x=2160
scene.render.resolution_y=880
scene.render.filepath=str(stage/'lineup.png')
bpy.context.preferences.filepaths.save_version=0
bpy.ops.file.pack_all()
bpy.ops.wm.save_as_mainfile(filepath=str(folder/('Riders.blend' if riders else 'Armory.blend')),compress=True)
for cam,name in [(close,'hand'),(back,'clasp'),(lineup,'lineup')]:
    scene.camera=cam
    scene.render.resolution_x=2160 if name=='lineup' else 840
    scene.render.resolution_y=880 if name=='lineup' else 620
    scene.render.filepath=str(stage/(name+'.png'))
    bpy.ops.render.render(write_still=True)
