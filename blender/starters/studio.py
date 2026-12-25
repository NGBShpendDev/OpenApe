"""Studio for elemental dragon portraits and joint checks. Blender +Y forward."""
import bpy, math
from mathutils import Vector
from pathlib import Path
folder=Path(__file__).resolve().parent
def setup():
    scene=bpy.context.scene
    scene.render.engine='CYCLES'
    scene.cycles.device='CPU'
    scene.cycles.samples=5
    scene.cycles.max_bounces=3
    scene.cycles.use_denoising=True
    scene.world=bpy.data.worlds.new('Skylight')
    scene.world.color=(.42,.52,.64)
    scene.view_settings.view_transform='AgX'
    scene.view_settings.look='AgX - Medium High Contrast'
    scene.render.film_transparent=True
    scene.render.image_settings.file_format='PNG'
    for name,pos,power,col in [('Pearl',(-3,4,5),3.8,(1,.86,.68)),('Ice',(4,2,1),1.8,(.55,.76,1)),('Rim',(1,-4,3),6,(.74,.89,1))]:
        data=bpy.data.lights.new(name,'SUN')
        data.energy=power;data.color=col;data.angle=.32
        o=bpy.data.objects.new(name,data);scene.collection.objects.link(o)
        o.location=pos;o.rotation_euler=(-o.location).to_track_quat('-Z','Y').to_euler()
    cam=bpy.data.cameras.new('Portrait')
    scene.camera=bpy.data.objects.new('Camera',cam)
    scene.collection.objects.link(scene.camera)
    cam.type='ORTHO'
    return scene
def render(path,focus,view,span,w,h):
    scene=bpy.context.scene
    camera=scene.camera
    camera.location=Vector(focus)+Vector(view).normalized()*12
    camera.rotation_euler=(-Vector(view)).to_track_quat('-Z','Y').to_euler()
    camera.data.ortho_scale=span
    scene.render.resolution_x=w;scene.render.resolution_y=h;scene.render.resolution_percentage=100
    scene.render.filepath=str(path)
    bpy.ops.render.render(write_still=True)
if __name__=='__main__':
    for name in ['fire','ice','dark']:
        bpy.ops.wm.read_factory_settings(use_empty=True)
        bpy.ops.import_scene.gltf(filepath=str(folder/'source'/(name+'.glb')),merge_vertices=True)
        o=next(o for o in bpy.context.scene.objects if o.type=='MESH')
        o.rotation_euler.z=math.pi
        scene=setup()
        render('/tmp/'+name+'-side.png',(0,0,0),(1,0,.07),1.06,850,550)
        render('/tmp/'+name+'-front.png',(0,.1,0),(-.41,1,.59),1.13,820,585)
