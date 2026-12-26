# Evaluated on the disposable copy after export. Flat dye proof without runtime shading.
from mathutils import Matrix
import json
samples=json.loads((work/'poses.json').read_text())
before=set(scene.objects)
bpy.ops.import_scene.gltf(filepath=str(root/'art/hero/staff.glb'))
staff={o:o.matrix_world.copy() for o in set(scene.objects)-before if not o.parent}
swap=Matrix.Rotation(pi/2,4,'X')
def matrix(data):return swap@Matrix([data[i:i+4] for i in range(0,16,4)]).transposed()
offsets={b.name:matrix(samples['rest']['bones'][b.name]).inverted()@arm.matrix_world@b.matrix_local for b in arm.data.bones}
camera=bpy.data.cameras.new('Fit')
camera.type='ORTHO'
camera.ortho_scale=3.02
obj=bpy.data.objects.new('Camera',camera)
scene.collection.objects.link(obj)
scene.camera=obj
scene.render.engine='CYCLES'
scene.cycles.samples=4
scene.cycles.max_bounces=2
scene.world=bpy.data.worlds.new('Fitting room')
scene.world.color=(.29,.32,.37)
scene.render.resolution_x=560
scene.render.resolution_y=640
scene.render.resolution_percentage=100
light=bpy.data.lights.new('Key',type='SUN')
light.energy=3
key=bpy.data.objects.new('Key',light)
scene.collection.objects.link(key)
key.rotation_euler=(.6,-.7,0)

for o in scene.objects:
    if o.type=='MESH' and o.name!='moonwood_stave':
        o.hide_render=not o.vertex_groups or any(x in o.name for x in ['FlipFlop','Vest','Hat'])
for ob in pieces:
    for j,rgb in enumerate([(.01,.01,.02),(.022,.107,.146),(.09,.46,.5),(.49,.033,.084),(.19,.061,.022),(.84,.41,.089),(1,.79,.49),(.22,.86,1),(.085,.027,.012)]):
        m=bpy.data.materials.new('Fit')
        m.diffuse_color=(*rgb,1)
        m.metallic=.58 if j in (5,6) else 0
        m.use_nodes=True
        m.node_tree.nodes['Principled BSDF'].inputs['Base Color'].default_value=m.diffuse_color
        ob.data.materials.append(m)
    attr=ob.data.color_attributes['Finish']
    for f in ob.data.polygons:f.material_index=round(attr.data[f.vertices[0]].color[0]*10)
for index,(name,phase) in enumerate([('vesper','idle'),('silk','sprint'),('meridian','cast')]):
    frame=samples[phase]
    clones=[]
    for piece in pieces:
        if not piece.name.startswith(name+'-'):continue
        bone=piece['socket']
        for sign in ([1] if bone=='head' else [1,-1]):
            b=bone if sign==1 else bone.replace('_l','_r')
            local=matrix(frame['bones'][b])@matrix(samples['rest']['bones'][b]).inverted()
            copy=piece.copy()
            scene.collection.objects.link(copy)
            clones.append(copy)
            copy.matrix_world=local@Matrix.Translation(xyz(joint(b)))@Matrix.Diagonal((sign,1,1,1))
            copy.hide_render=False
    for part,local in staff.items():part.matrix_world=matrix(frame['shaft'])@swap.inverted()@Matrix.Translation((-.026,0,.052))@local
    desired={name:arm.matrix_world.inverted()@matrix(frame['bones'][name])@off for name,off in offsets.items()}
    for b in arm.pose.bones:
        kw={'parent_matrix':desired[b.parent.name],'parent_matrix_local':b.parent.bone.matrix_local} if b.parent else {}
        b.matrix_basis=b.bone.convert_local_to_pose(desired[b.name],b.bone.matrix_local,invert=True,**kw)
    bpy.context.view_layer.update()
    error=max((b.matrix.translation-desired[b.name].translation).length for b in arm.pose.bones)
    print('Checking',phase,'max joint error',error)
    assert error<.001
    center=Vector((0,0,1.387))
    obj.location=center+Vector([(2.5,-6,.9),(-6,-2,.6),(2,6,.65)][index])
    obj.rotation_euler=(center-obj.location).to_track_quat('-Z','Y').to_euler()
    scene.render.filepath=str(work/(phase+'.png'))
    bpy.ops.render.render(write_still=True)
    for copy in clones:bpy.data.objects.remove(copy,do_unlink=True)
