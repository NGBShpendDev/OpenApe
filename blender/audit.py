"""Run on the saved .blend to verify UVs, sharing, units and packed images."""
import bpy as b
scene=b.context.scene
lib=next(c for c in scene.collection.children if c.name.startswith('01'))
isle=next(c for c in scene.collection.children if c.name.startswith('02'))
assert len({o.data for o in isle.objects})==len(lib.objects)
assert all(o.scale[:]==(1,1,1) for o in isle.objects)
assert all(o.data==next(k.data for k in lib.objects if o['module']==k['module']) for o in isle.objects)
assert all(all(abs(v/2-round(v/2))<.0001 for v in o.location) for o in isle.objects)
assert len([i for i in b.data.images if i.packed_file])>=6
lib.hide_viewport=False
b.context.view_layer.update()
for o in lib.objects:
 b.ops.object.select_all(action='DESELECT')
 o.select_set(True);b.context.view_layer.objects.active=o
 scene.tool_settings.use_uv_select_sync=True
 b.ops.object.mode_set(mode='EDIT');b.ops.mesh.select_mode(type='FACE');b.ops.mesh.select_all(action='DESELECT')
 b.ops.uv.select_overlap(extend=False)
 b.ops.object.mode_set(mode='OBJECT')
 uv=o.data.uv_layers.active
 assert not any(p.select for p in o.data.polygons),o.name
 print(o.name, o['triangles'], 'overlaps',sum(p.select for p in o.data.polygons), 'out of range',sum(any(v<-.00001 or v>1.00001 for v in p.uv) for p in uv.data))
print('Linked',len(isle.objects),'instances with',len(lib.objects),'meshes.')
for o in lib.objects:
 assert not any(p.select for p in o.data.polygons), o.name
 assert all(0<=v<=1 for p in o.data.uv_layers.active.data for v in p.uv),o.name
