"""Inside Blender, reopen one saved scene and check loop keys and portability."""
import bpy, json
from pathlib import Path
s=bpy.context.scene
name=Path(bpy.data.filepath).stem
n={'iris':144,'helix':120}[name]
assert s.render.filepath.startswith('//') and not bpy.data.libraries and not bpy.data.texts
assert (s.frame_start,s.frame_end,s.render.fps)==(1,n,24)
assert s.camera and s.render.engine=='CYCLES'
def pose(i):
    s.frame_set(i)
    return [a for obj in s.objects for row in obj.matrix_world for a in row]+[s.camera.data.ortho_scale]
a=pose(1)
b=pose(n//2)
c=pose(n+1)
gap=lambda x,y:max(abs(u-v) for u,v in zip(x,y))
assert gap(a,b)>.1 and gap(a,c)<.0001
print('SCENE_CHECK '+json.dumps(dict(name=name,objects=len(s.objects),keys=len(bpy.data.actions),frames=n,closure=gap(a,c),change=gap(a,b),output=s.render.filepath,version=bpy.app.version_string,denoise=s.cycles.use_denoising)))
