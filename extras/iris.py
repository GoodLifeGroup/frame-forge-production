"""Iris 07 | Original exploded-view product study, Blender 4.3+
blender --background --factory-startup --python-exit-code 1 --python extras/iris.py -- proof
Options after -- include preview (720p), film, tall, and save (save the keyed scene). No downloaded assets.
"""
from pathlib import Path
from math import sin, cos, tau, radians
from time import perf_counter
from datetime import datetime
import sys
import bpy
try:
    import _cycles
except ImportError:
    _cycles = None
from mathutils import Vector

opts = set(sys.argv[sys.argv.index('--') + 1:]) if '--' in sys.argv else set()
if len(opts & {'preview','film','proof'})>1 or opts - {'proof', 'film', 'tall', 'save', 'preview'} or {'film', 'proof'} <= opts:
    raise ValueError('Choose proof or film, optionally with tall and save')
preview = 'preview' in opts
film, tall = 'film' in opts, 'tall' in opts
root = Path.cwd() / 'out' / ('iris-' + datetime.now().strftime('%Y%m%d-%H%M%S-%f'))
root.mkdir(exist_ok=False, parents=True)
sc = bpy.data.scenes.new('Iris 07')
if bpy.context.window:
    bpy.context.window.scene = sc
sc.render.engine = 'CYCLES'
sc.cycles.samples = 10 if film else 4
sc.render.image_settings.compression = 12
sc.cycles.sample_clamp_indirect = 2
sc.cycles.seed = 76
sc.cycles.use_denoising = bool(getattr(_cycles,'with_openimagedenoise', False))
sc.cycles.max_bounces = 3
sc.cycles.use_adaptive_sampling = True
print('CPU denoiser enabled', sc.cycles.use_denoising)
sc.render.fps = 24
sc.frame_start, sc.frame_end = 1, 144
sc.render.resolution_x, sc.render.resolution_y = (1080,1920) if tall else (1920,1080)
sc.render.resolution_percentage = 100 if film else 50
if preview:
    sc.render.resolution_x, sc.render.resolution_y = (720,1280) if tall else (1280,720)
    sc.render.resolution_percentage = 100
    sc.cycles.samples = 16
sc.render.image_settings.file_format = 'PNG'
sc.view_settings.view_transform = 'AgX'
sc.world = bpy.data.worlds.new('Stage')
sc.world.use_nodes = True
bg = sc.world.node_tree.nodes.get('Background')
bg.inputs['Color'].default_value = (.022,.030,.054,1)
bg.inputs['Strength'].default_value = .38

def obj(label, data, loc=(0,0,0)):
    o = bpy.data.objects.new(label, data)
    sc.collection.objects.link(o)
    o.location = loc
    return o

def material(name, col, metal, rough):
    m = bpy.data.materials.new(name)
    m.use_nodes = True
    node = m.node_tree.nodes.get('Principled BSDF')
    node.inputs['Base Color'].default_value = (*col,1)
    node.inputs['Metallic'].default_value = metal
    node.inputs['Roughness'].default_value = rough
    return m

def aim(o):
    o.rotation_euler = (Vector((0,0,0)) - o.location).to_track_quat('-Z','Y').to_euler()

def panel(label, xyz, power, w, h, color):
    d = bpy.data.lights.new(label, 'AREA')
    d.energy, d.shape, d.size, d.size_y, d.color = power,'RECTANGLE',w,h,color
    aim(obj(label, d, xyz))

panel('Softbox', (-4,-3,6), 740, 6, 2.5, (1,.91,.78))
panel('Strip', (3,2.1,2.5), 910, 1, 5, (.45,.70,1))
panel('Bounce', (-3,2,-2), 530, 3, 4, (.96,.55,.31))
panel('Face', (3,-5,-2), 280, 2, 5, (.66,.83,1))

slate = material('Gunmetal', (.058,.073,.105), .86,.25)
nickel = material('Nickel', (.46,.54,.64), .94,.20)
gold = material('Amber', (.78,.23,.041), .86,.22)
optic = material('Sapphire', (.014,.145,.25), .7,.19)
rubber = material('Grip', (.019,.025,.038), .08,.46)

def mesh(label, verts, faces, mat, width):
    data = bpy.data.meshes.new(label)
    data.from_pydata(verts, [], faces)
    data.update()
    data.materials.append(mat)
    part = obj(label,data)
    if width > 0:
        bevel = part.modifiers.new('Highlight','BEVEL')
        bevel.width, bevel.segments = width,3
    return part

# Define the radial profile counterclockwise in radius and elevation.
def turn(label, profile, mat, groove=0, edge=.016):
    v, faces = [], []
    N = 576 if groove else 288
    for radius,z in profile:
        for j in range(N):
            a = tau*j/N
            r = radius + (groove*cos(96*a) if radius>1.08 else 0)
            v.append((r*cos(a),r*sin(a),z))
    for k in range(len(profile)):
        a, b = k*N, ((k+1)%len(profile))*N
        for j in range(N):
            h = (j+1)%N
            faces.append((a+j,a+h,b+h,b+j))
    return mesh(label,v,faces,mat,edge)

def annulus(name, inside, outside, h, mat, groove=0):
    z = h/2
    return turn(name, [(inside,-z),(outside,-z),(outside,z),(inside,z)],mat,groove,min(.014,z*.24))

parts = [
    annulus('Mount', .55,1.08,.26,nickel),
    annulus('Lower barrel', .71,1.195,.33,slate),
    annulus('Shim', .69,1.16,.054,gold),
    annulus('Control', .74,1.20,.365,rubber,.024),
    annulus('Shoulder', .72,1.19,.155,nickel),
    turn('Optic',[(.001,-.098),(.705,-.098),(.705,.033),(.59,.083),(.35,.136),(.001,.156)],optic,edge=.004),
    annulus('Seal', .74,1.12,.07,gold),
    annulus('Front', .72,1.085,.148,slate),
]
# White engraved markers follow the top ring.
verts,faces = [],[]
for i in range(60):
    a = tau*i/60
    for z in (.075,.082):
        for radius,off in [(.88 if i%5==0 else .95,-.009),(1.03,-.009),(1.03,.009),(.88 if i%5==0 else .95,.009)]:
            verts.append((radius*cos(a+off),radius*sin(a+off),z))
    for face in [(0,3,2,1),(4,5,6,7),(0,1,5,4),(1,2,6,5),(2,3,7,6),(3,0,4,7)]:
        faces.append(tuple(8*i+n for n in face))
mesh('Index',verts,faces,nickel,0).parent = parts[-1]

cam = obj('Camera',bpy.data.cameras.new('Studio camera'))
cam.data.type = 'ORTHO'
cam.data.ortho_scale = 6.9 if tall else 10.9
sc.camera = cam
rest = [-.760,-.447,-.244,-.022,.25,.34,.38,.505]
def ease(t):
    q = max(0,min(1,t))
    return q*q*(3-2*q)

# Frame 145 closes the mathematical loop and is omitted from the movie.
for i in range(145):
    t = tau*i/144
    sc.frame_set(i+1)
    open_amount = ease((i-18)/42) * (1-ease((i-92)/31))
    for j,o in enumerate(parts):
        o.location.z = rest[j] + (j-3.5)*.51*open_amount
        o.rotation_euler.z = .5*sin(t) + (j-3.5)*.33*open_amount + (tau*ease((i-86)/40) if j==7 else 0)
        o.keyframe_insert('location',frame=i+1)
        o.keyframe_insert('rotation_euler',frame=i+1)
    # Four setups. The return to the opener is keyed across the edit seam.
    target = Vector((0,0,0))
    if i < 24 or i >= 118:
        a = .45+.62*sin(t)
        height = 8.8+2.5*sin(t)
        span = 5.22-.56*sin(t)
    elif i < 44:
        q=(i-24)/20
        a=-.68+.53*q
        height=3.7+q*2.2
        target=Vector((.38,-.59,parts[-1].location.z-.11))
        span=2.55+.7*q
    elif i < 91:
        q=(i-44)/47
        a=.27+1.06*q
        height=3.8-1.95*sin(q*3.14159)
        span=5.5+1.32*ease(q*2.5)+.25*q
    else:
        q=(i-91)/27
        height=25-13*q
        a=1.8-1.5*q
        target=Vector((0,0,parts[-1].location.z*.75))
        span=4.55-1.26*sin(q*3.14159)
    cam.location = target+Vector((9*sin(a),-9*cos(a),height))
    cam.rotation_euler = (target-cam.location).to_track_quat('-Z','Y').to_euler()
    cam.data.ortho_scale = span if tall else span*(1.7 if 44<=i<91 else 1.12)
    cam.keyframe_insert('location',frame=i+1)
    cam.keyframe_insert('rotation_euler',frame=i+1)
    cam.data.keyframe_insert('ortho_scale',frame=i+1)

sc.frame_set(1)
sc.render.filepath = '//frames/frame-'
if 'save' in opts:
    bpy.ops.wm.save_as_mainfile(filepath=str(root / 'iris.blend'))
frames = range(144) if film or preview else (0,23,25,39,44,73,96,108,118,143)
for i in frames:
    start = perf_counter()
    sc.frame_set(i+1)
    sc.render.filepath = str(root / ('frame-%04d.png'%i))
    bpy.ops.render.render(write_still=True,scene=sc.name)
    with (root / 'times.csv').open('a', encoding='utf8') as out:
        out.write(f'{i},{perf_counter()-start:.3f}\n')
print('Inspect',root)
