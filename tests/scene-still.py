"""Render an HD still from a saved gallery scene. Run with Blender as in QA.md."""
import bpy, json
from pathlib import Path
s=bpy.context.scene
name=Path(bpy.data.filepath).stem
w,h,n,frame={'iris':(1080,1920,72,70),'helix':(1920,1080,48,39)}[name]
s.render.resolution_x=w
s.render.resolution_y=h
s.render.resolution_percentage=100
s.cycles.samples=n
s.frame_set(frame)
s.render.image_settings.file_format='PNG'
s.render.filepath=str(Path.cwd()/'out'/(name+'-hd.png'))
bpy.ops.render.render(write_still=True,scene=s.name)
print('STILL_CHECK '+json.dumps(dict(name=name,width=w,height=h,samples=n,scene_frame=frame)))
