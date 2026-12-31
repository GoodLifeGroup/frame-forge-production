"""An original 5-second studio loop for Blender 4.3+ / Cycles.
blender --background --factory-startup --python-exit-code 1 --python extras/helix.py -- proof
Use preview for 720p or film for 1080p. Optional tall, lacquer and save. Use a fresh output directory per variant.
"""
from pathlib import Path
from math import sin, cos, pi, tau
import sys
import bpy
try:
    import _cycles
except ImportError:
    _cycles = None
from mathutils import Vector

args = sys.argv[sys.argv.index('--')+1:] if '--' in sys.argv else ['proof']
if set(args)-{'proof','preview','film','save','tall','lacquer'} or len(set(args)&{'proof','preview','film'})>1:
    raise ValueError('Choose one render mode')
lacquer = 'lacquer' in args
preview = 'preview' in args
full = 'film' in args
tall = 'tall' in args
root = Path.cwd() / 'out' / ('helix-' + ('tall' if tall else 'wide') + ('-film' if full else '-preview' if preview else '-proof') + ('-lacquer' if lacquer else ''))
root.mkdir(exist_ok=True, parents=True)
import hashlib
stamp = hashlib.sha256(Path(__file__).read_bytes()+bpy.app.version_string.encode()).hexdigest()
ticket = root / 'configuration.sha256'
if any(root.glob('frame-*.png')) and (not ticket.exists() or ticket.read_text()!=stamp):
    raise RuntimeError('Move the previous frames aside before starting this version')
ticket.write_text(stamp)
s = bpy.data.scenes.new('HELiX')
if bpy.context.window:
    bpy.context.window.scene=s
s.world = bpy.data.worlds.new('Midnight')
s.world.use_nodes = True
sky = s.world.node_tree.nodes.get('Background')
sky.inputs['Color'].default_value = (.018,.027,.047,1)
sky.inputs['Strength'].default_value = .36
s.render.engine = 'CYCLES'
s.cycles.samples = 48 if full else 12
s.cycles.use_denoising = bool(getattr(_cycles,'with_openimagedenoise', False))
s.cycles.max_bounces = 4
s.cycles.use_adaptive_sampling = True
print('CPU denoiser enabled', s.cycles.use_denoising)
s.render.fps = 24
s.render.resolution_x,s.render.resolution_y = ((1080,1920) if tall else (1920,1080))
s.render.resolution_percentage = 100 if full else 50
if preview:
    s.render.resolution_x, s.render.resolution_y = (720,1280) if tall else (1280,720)
    s.render.resolution_percentage = 100
    s.cycles.samples = 10
s.render.image_settings.file_format = 'PNG'
s.render.image_settings.color_mode = 'RGB'
s.view_settings.view_transform = 'AgX'
s.frame_start, s.frame_end = 1, 120

def obj(name, data, xyz):
    o = bpy.data.objects.new(name, data)
    s.collection.objects.link(o)
    o.location = xyz
    return o

def aim(o, target=(0,0,0)):
    o.rotation_euler = (Vector(target)-o.location).to_track_quat('-Z','Y').to_euler()

def metal(name, color, rough):
    m = bpy.data.materials.new(name)
    m.use_nodes = True
    node = m.node_tree.nodes.get('Principled BSDF')
    node.inputs['Base Color'].default_value = (*color,1)
    node.inputs['Metallic'].default_value = .82
    node.inputs['Roughness'].default_value = rough
    return m

def softbox(name, pos, watts, color, width, height):
    lamp = bpy.data.lights.new(name, 'AREA')
    lamp.shape = 'RECTANGLE'
    lamp.energy, lamp.color = watts, color
    lamp.size, lamp.size_y = width, height
    aim(obj(name,lamp,pos))

softbox('Key', (-4,-3,5), 930, (1,.84,.72), 5,2)
softbox('Ice edge', (3,3,2), 1180, (.35,.65,1), .7,6)
softbox('Warm edge', (-3,2,-2), 690, (1,.37,.15), 1,5)
softbox('Fill', (1,-4,-1), 240, (.62,.79,1), 2,4)
silver = metal('Titanium',(.32,.41,.51),.23)
copper = metal('Copper',(.85,.31,.092),.21)
# Hollow, chamfered, three-lobed plates. Four loops in a rectangular section.
if lacquer:
    # A graphic, view-dependent shader. Let the bevels catch a fine contrasting contour.
    s.cycles.samples=4 if full else 3
    s.cycles.max_bounces=0
    s.cycles.use_denoising=False
    s.render.image_settings.compression=12
    s.view_settings.view_transform='Standard'
    sky.inputs['Color'].default_value=(.016,.009,.09,1)
    def coat(material,stops):
        nodes=material.node_tree.nodes
        links=material.node_tree.links
        nodes.clear()
        face=nodes.new('ShaderNodeLayerWeight')
        ink=nodes.new('ShaderNodeValToRGB')
        ink.location=(260,0)
        ramp=ink.color_ramp
        ramp.elements.remove(ramp.elements[1])
        for i,(at,color) in enumerate(stops):
            e=ramp.elements.new(at) if i else ramp.elements[0]
            e.position=at
            e.color=(*color,1)
        emit=nodes.new('ShaderNodeEmission')
        emit.location=(575,0)
        out=nodes.new('ShaderNodeOutputMaterial')
        out.location=(795,0)
        links.new(face.outputs['Facing'],ink.inputs['Fac'])
        links.new(ink.outputs['Color'],emit.inputs['Color'])
        links.new(emit.outputs[0],out.inputs['Surface'])
    coat(silver,[(0,(.63,1,.94)),(.15,(.13,.91,.96)),(.36,(.005,.21,.8)),(.63,(.07,.023,.44)),(.8,(.007,.006,.077)),(1,(.78,.25,1))])
    coat(copper,[(0,(1,.96,.53)),(.33,(1,.47,.09)),(.78,(.88,.01,.11)),(1,(1,.3,.48))])
sides = 240 if lacquer else 96
verts, faces = [], []
for rad,z in [(1.06,-.028),(1.06,.028),(.55,.028),(.55,-.028)]:
    for j in range(sides):
        a = tau*j/sides
        r = rad*(1+.115*cos(3*a))
        verts.append((r*cos(a),r*sin(a),z))
for k in range(4):
    for j in range(sides):
        h = (j+1)%sides
        a,b = k*sides, ((k+1)%4)*sides
        faces.append((a+j,a+h,b+h,b+j))
meshes = []
for m in [silver,copper]:
    data = bpy.data.meshes.new(m.name)
    data.from_pydata(verts,[],faces)
    data.update()
    data.materials.append(m)
    meshes.append(data)
plates = []
for i in range(33):
    o = obj('Fin %02d'%i, meshes[int(i in (0,14,15,16,32))], (0,0,(i-16)*.087))
    bevel = o.modifiers.new('Machined edge','BEVEL')
    bevel.width, bevel.segments = .009, 3
    plates.append(o)

cam = obj('Camera', bpy.data.cameras.new('Lens'), (0,-8,2))
cam.data.type = 'ORTHO'
cam.data.ortho_scale = 5.36 if tall else 7.42
s.camera = cam

def pose(n):
    t = tau*n/120
    for i,o in enumerate(plates):
        o.rotation_euler.z = i*.092 + .52*sin(t-i*.12)
    cam.location = (8*sin(.19*sin(t)), -8*cos(.19*sin(t)), 2.4+.76*cos(t))
    if lacquer:
        cam.location = (8*sin(.57*sin(t)), -8*cos(.57*sin(t)), 3.3+2.84*cos(t))
        cam.data.ortho_scale=(6.1 if tall else 7.65)+.39*sin(t)**2
    aim(cam)
    if lacquer:
        cam.rotation_euler.rotate_axis('Z',.34*sin(t))

# Save animation keys with a relative output path for editing on another computer.
if 'save' in args:
    for j in range(121):
        s.frame_set(j+1)
        pose(j)
        for o in plates+[cam]:
            o.keyframe_insert('rotation_euler',frame=j+1)
        cam.keyframe_insert('location',frame=j+1)
        cam.data.keyframe_insert('ortho_scale',frame=j+1)
    s.frame_set(1)
    s.render.filepath='//frames/frame-'
    bpy.ops.wm.save_as_mainfile(filepath=str(root/'helix.blend'))
for n in (range(120) if full or preview else [0,30,60,90]):
    dest = root / ('frame-%04d.png'%n)
    if dest.exists():
        if dest.read_bytes()[-8:] == b'IEND\xaeB\x60\x82':
            continue
        raise RuntimeError('Inspect incomplete frame before resuming: '+str(dest))
    s.frame_set(n+1)
    pose(n)
    s.render.filepath = str(dest)
    bpy.ops.render.render(write_still=True,scene=s.name)
print('Review PNGs at', root)
