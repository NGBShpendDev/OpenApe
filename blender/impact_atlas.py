"""Blender --background --factory-startup --python blender/impact_atlas.py -- /path/to/higgsfield.png
Higgsfield job 18be12a1-f87e-4b0e-8cb8-9f0c70355920. Top row fire and ice, bottom fog and lightning.
The Meshy sources and axes are defined in starters/build.py. Reuse the loaded GLB.
"""
import bpy, sys
from pathlib import Path

art=Path(__file__).resolve().parents[1]/'art'
bpy.ops.wm.read_factory_settings(use_empty=True)
bpy.ops.import_scene.gltf(filepath=str(art/'dragon/starters/breath.glb'))
for name,axis in [('glacier',2),('inferno',1)]:
    o=bpy.data.objects[name]
    assert abs(o.dimensions[axis]-1)<.01, 'Check impact scale and pivot'
    print(name,len(o.data.polygons),'faces',tuple(o.dimensions))
    if name=='glacier':
        assert min(v.co.z for v in o.data.vertices)<-.49
        assert sum(v.co.z<-.25 for v in o.data.vertices)>len(o.data.vertices)*.5
src=Path(sys.argv[sys.argv.index('--')+1]).resolve()
image=bpy.data.images.load(str(src))
assert image.size[0]==image.size[1]>=1024
scene=bpy.context.scene
scene.view_settings.view_transform='Standard'
settings=scene.render.image_settings
settings.file_format='WEBP'
settings.color_mode='RGB'
settings.quality=91
image.scale(1024,1024)
image.save_render(str(art/'impact-atlas.webp'),scene=scene)
