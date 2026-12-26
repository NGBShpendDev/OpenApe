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
camera.ortho_scale=2.66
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
for r in robes:r.hide_render=True
for index,(name,phase) in enumerate([('wanderer','idle'),('bloom','sprint'),('meridian','cast')]):
    r=bpy.data.objects['Robe_'+name]
    r.hide_render=False
    c=[(.01,.065,.076),(.24,.033,.119),(.05,.024,.23)][index]
    for j,rgb in enumerate([(.01,.01,.02),c,tuple(x*2.7 for x in c),(.08,.065,.099),(.23,.095,.032),(.77,.42,.08),(1,.77,.41),(.16,.97,.84),(.075,.03,.02)]):
        m=bpy.data.materials.new('Fit')
        m.diffuse_color=(*rgb,1)
        m.metallic=.6 if j in (5,6) else 0
        r.data.materials.append(m)
    attr=r.data.color_attributes['Dye']
    for f in r.data.polygons:f.material_index=round(attr.data[f.vertices[0]].color[0]*10)
    frame=samples[phase]
    for part,local in staff.items():part.matrix_world=matrix(frame['shaft'])@swap.inverted()@Matrix.Translation((-.026,0,.052))@local
    desired={name:arm.matrix_world.inverted()@matrix(frame['bones'][name])@off for name,off in offsets.items()}
    for b in arm.pose.bones:
        kw={'parent_matrix':desired[b.parent.name],'parent_matrix_local':b.parent.bone.matrix_local} if b.parent else {}
        b.matrix_basis=b.bone.convert_local_to_pose(desired[b.name],b.bone.matrix_local,invert=True,**kw)
    bpy.context.view_layer.update()
    error=max((b.matrix.translation-desired[b.name].translation).length for b in arm.pose.bones)
    print('Checking',phase,'max joint error',error)
    assert error<.001
    center=Vector((0,0,1.19))
    obj.location=center+Vector([(2.5,-6,.9),(-6,-2,.6),(2,6,.65)][index])
    obj.rotation_euler=(center-obj.location).to_track_quat('-Z','Y').to_euler()
    scene.render.filepath=str(work/(phase+'.png'))
    bpy.ops.render.render(write_still=True)
    r.hide_render=True
