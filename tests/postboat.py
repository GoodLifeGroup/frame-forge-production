"""Inspect the one-way camera move, scene integrity and continuous propeller."""
import bpy,json,math
s=bpy.context.scene
assert s.render.filepath.startswith('//') and not bpy.data.libraries and not bpy.data.texts
assert (s.frame_start,s.frame_end,s.render.fps,s.render.resolution_percentage)==(1,96,24,100)
assert (s.render.resolution_x,s.render.resolution_y)==(1920,1080)
assert s.camera and s.render.engine=='CYCLES'
obs=[]
for f in range(1,97):
    s.frame_set(f)
    obs.append((s.camera.location.x,s.objects['Propeller'].rotation_euler.x,s.objects['Periscope swivel'].rotation_euler.z))
assert all(b[0]<a[0] and abs(b[1]-a[1]-math.pi/8)<.0001 for a,b in zip(obs,obs[1:]))
# The periscope is keyed every 16 frames. Its extrema are at a sampled
# sin(pi/3) rather than the unsampled maximum of a continuous sine wave.
for i in range(0,96,16):
    assert abs(obs[i][2]-(-.65-.79*math.sin(i*math.pi/48)))<.0001
assert abs((max(o[2] for o in obs)-min(o[2] for o in obs)) - 1.58*math.sin(math.pi/3))<.0001
print("SCENE_CHECK "+json.dumps(dict(name='postboat',objects=len(s.objects),frames=len(obs),version=bpy.app.version_string,move='one-way',relative=s.render.filepath,propeller_radians_per_frame=math.pi/8)))
