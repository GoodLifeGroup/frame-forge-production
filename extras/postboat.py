"""A pocket mail submarine, modelled in metres. Render with Blender 4.3+.
blender -b --factory-startup --python-exit-code 1 -P extras/postboat.py -- proof
Options: proof (three views), still (1080p hero), film (96 frames), build (scene only).
"""
import sys,math,random,bpy
from mathutils import Vector
from pathlib import Path
from tempfile import mkdtemp
from math import sin,cos,pi
mode=sys.argv[sys.argv.index('--')+1] if '--' in sys.argv else 'proof'
if mode not in {'proof','still','film','build'}:raise ValueError(mode)
Path('out').mkdir(exist_ok=True)
out=Path(mkdtemp(dir='out',prefix='postboat-')).resolve()
print('OUTPUT',out,flush=True)
sc=bpy.data.scenes.new('Whale Mail')
bpy.context.window.scene=sc
sc.render.engine='CYCLES'
sc.cycles.samples=64 if '--physical' in sys.argv else {'proof':3,'still':16}.get(mode,5)
sc.cycles.use_denoising=False
sc.cycles.max_bounces=3
sc.cycles.sample_clamp_indirect=3
sc.cycles.seed=14
sc.render.image_settings.file_format='PNG'
sc.render.image_settings.color_mode='RGB'
sc.render.image_settings.compression=14
sc.render.resolution_x=1920
sc.render.resolution_y=1080
sc.render.resolution_percentage=37 if mode=='proof' else 100
sc.render.fps=24
sc.frame_start,sc.frame_end=1,96
sc.view_settings.view_transform='AgX'
sc.view_settings.look='AgX - Medium High Contrast'
sc.world=bpy.data.worlds.new('Blue hour')
sc.world.color=(.16,.25,.41)
def paint(name,c,metal=.08,rough=.29,light=0):
    m=bpy.data.materials.new(name);m.use_nodes=True;m.diffuse_color=(*c,1)
    b=m.node_tree.nodes.get('Principled BSDF')
    for i,v in [('Base Color',(*c,1)),('Metallic',metal),('Roughness',rough),('Coat Weight',.28),('Emission Color',(*c,1)),('Emission Strength',light)]:
        b.inputs[i].default_value=v
    # A view-dependent painted finish. Key, underwater bounce and long strip
    # reflections on the actual surface normals. No sampled-light noise.
    if '--physical' in sys.argv:return m
    n=m.node_tree.nodes;l=m.node_tree.links
    normal=n.new('ShaderNodeNewGeometry')
    def vec(action,u,v):
        q=n.new('ShaderNodeVectorMath');q.operation=action;l.new(u,q.inputs[0])
        if isinstance(v,bpy.types.NodeSocket):l.new(v,q.inputs[1])
        else:q.inputs[1].default_value=v
        return q.outputs[1 if action=='DOT_PRODUCT' else 0]
    def mathnode(action,u,v):
        q=n.new('ShaderNodeMath');q.operation=action;l.new(u,q.inputs[0]);q.inputs[1].default_value=v;return q.outputs[0]
    N=normal.outputs['Normal'];V=normal.outputs['Incoming']
    R=vec('REFLECT',vec('MULTIPLY',V,(-1,-1,-1)),N)
    def lob(x,d,pow):
        s=vec('DOT_PRODUCT',x,Vector(d).normalized())
        return mathnode('POWER',mathnode('MAXIMUM',s,0),pow)
    temp=n.new('ShaderNodeRGB');temp.outputs[0].default_value=tuple(k*fac+k*light for k,fac in zip(c,(.27,.36,.49)))+(1,)
    final=temp.outputs[0]
    def illum(weight,color):
        nonlocal final
        node=n.new('ShaderNodeMixRGB');node.blend_type='ADD';node.inputs[2].default_value=(*color,1)
        l.new(weight,node.inputs[0]);l.new(final,node.inputs[1]);final=node.outputs[0]
    illum(lob(N,(.24,-.46,.95),1.1),[k*(1.7+metal)*t for k,t in zip(c,(1,.88,.72))])
    illum(lob(N,(.05,-.5,-.96),3),(.013,.05,.098))
    illum(lob(N,(-.55,.58,.76),4),(.24,1.0,1.26))
    tint=[(.25+metal*.37+k*metal) for k in c]
    illum(lob(R,(.23,-.26,.97),30/rough),[k*3 for k in tint])
    illum(lob(R,(-.93,-.14,.41),8/rough),[k*t*2 for k,t in zip(tint,(.73,.93,1.18))])
    illum(lob(R,(1,.24,.07),6/rough),[k*t for k,t in zip(tint,(1.2,.72,.47))])
    rim=mathnode('POWER',mathnode('ADD',mathnode('MULTIPLY',vec('DOT_PRODUCT',N,V),-1),1),4)
    illum(rim,(.23,.69,.79))
    e=n.new('ShaderNodeEmission');l.new(final,e.inputs[0]);l.new(e.outputs[0],n.get('Material Output').inputs[0])
    n.remove(b)
    # Arrange shader nodes by depth for direct editing.
    levels={}
    def visit(node,level):
        if levels.get(node,-1)>=level:return
        levels[node]=level
        for inp in node.inputs:
            for edge in inp.links:visit(edge.from_node,level+1)
    visit(n.get('Material Output'),0)
    lanes={}
    for node,level in levels.items():
        y=lanes.get(level,0);node.location=(520-level*235,-y*352);lanes[level]=y+1
    return m
red=paint('Mandarin enamel',(.93,.067,.018),.24)
orange=paint('Signal orange',(1,.235,.035),.17)
blue=paint('Petrol blue',(.013,.064,.087),.51)
gold=paint('Brass',(1,.46,.076),.79)
ivory=paint('Porcelain',(1,.87,.6))
lamp=paint('Pilot light',(1,.56,.115),.04,.21,4)
glass=paint('Oxide lens',(.009,.167,.234),.66,.1)
pupil=paint('Pupil',(.002,.015,.028),.45,.15)
pearl=paint('Pearl',(.51,.99,1),0,.18,1.4)
def empty(name,x,parent=None):
    o=bpy.data.objects.new(name,None);sc.collection.objects.link(o);o.parent=parent;o.location=x;o.empty_display_size=.1;return o
ship=empty('Boat rig',(0,0,0))
def finish(label,pos,mat,parent):
    o=bpy.context.object;o.parent=parent;o.location=pos;o.name=label
    o.data.materials.append(mat)
    return o
def ball(name,x,r,m,p=ship):
    bpy.ops.mesh.primitive_uv_sphere_add(segments=48,ring_count=28)
    o=finish(name,x,m,p);o.scale=r
    for f in o.data.polygons:f.use_smooth=True
    return o
def disk(x,r,h,m,axis='Z',p=ship):
    bpy.ops.mesh.primitive_cylinder_add(vertices=64,radius=r,depth=h)
    o=finish('Spun fitting',x,m,p)
    o.rotation_euler={'X':(0,pi/2,0),'Y':(pi/2,0,0),'Z':(0,0,0)}[axis]
    mod=o.modifiers.new('Edge break','BEVEL');mod.width=min(r*.15,h*.2,.045);mod.segments=3
    for f in o.data.polygons:f.use_smooth=abs(f.normal.z)<.1
    return o
def ring(x,r,h,m,p=ship):
    bpy.ops.mesh.primitive_torus_add(major_segments=64,minor_segments=12,major_radius=r,minor_radius=h)
    o=finish('Bezel',x,m,p);o.rotation_euler.x=pi/2
    for f in o.data.polygons:f.use_smooth=True
    return o
def box(name,x,size,m,bevel=.04,p=ship):
    bpy.ops.mesh.primitive_cube_add(size=1)
    o=finish(name,x,m,p);o.dimensions=size;bpy.ops.object.transform_apply(location=False,rotation=False,scale=True)
    b=o.modifiers.new('Soft corners','BEVEL');b.width=bevel;b.segments=5
    o.modifiers.new('Weighted normals','WEIGHTED_NORMAL')
    return o
def rail(name,points,m,r=.015,p=ship):
    cr=bpy.data.curves.new(name,'CURVE');cr.dimensions='3D';cr.bevel_depth=r;cr.bevel_resolution=3
    s=cr.splines.new('POLY');s.points.add(len(points)-1)
    for point,xyz in zip(s.points,points):point.co=(*xyz,1)
    o=bpy.data.objects.new(name,cr);o.parent=p;sc.collection.objects.link(o);o.data.materials.append(m);return o
# Hull, profile and appendages
ball('Pressure hull',(0,0,0),(1.69,.96,1.04),red)
ball('Keel',(-.1,0,-.45),(1.44,.823,.644),blue)
for i in (-1,1):
    ball('Tail fin',(-1.42,0,i*.47),(.35,.087,.47),orange).rotation_euler.y=-i*.49
    ball('Hydroplane',(-.86,i*.72,-.48),(.69,.35,.073),gold).rotation_euler.y=.17
    disk((.44,.887*i,.1),.674,.34,blue,'Y')
    ring((.44,1.06*i,.1),.578,.089,gold)
    ball('Glass',(.44,i*1.057,.1),(.523,.192,.523),glass)
    ball('Iris',(.528,i*1.148,.104),(.362,.153,.362),pupil)
    ball('Glint',(.437,i*1.293,.251),(.092,.025,.09),pearl)
    ball('Glint',(.636,i*1.30,.087),(.035,.032,.035),ivory)
    for j in range(12):
        ang=j*pi/6
        ball('Bezel rivet',(.44+.59*cos(ang),i*1.14,.1+.59*sin(ang)),(.032,.021,.032),blue)
    for k in range(3):
        disk((-.99-.115*k,i*(.81-.07*k),.07),.056,.14,blue,'Y')
    # A physical letter on a carrier bolted to each flank.
    plate=empty('Pannier',(-.55,.914*i,.12),ship);plate.rotation_euler.z=.209*i
    box('Mail pouch',(0,0,0),(.65,.135,.475),gold,.055,plate)
    box('Letter',(0,i*.06,0),(.598,.075,.394),ivory,.03,plate)
    rail('Envelope fold',[(-.28,.102*i,.169),(0,.105*i,-.035),(.28,.102*i,.169)],blue,.012,plate)
    disk((0,.119*i,-.021),.065,.034,red,'Y',plate)
    for j in range(11):
        x=(j-5)*.235
        ball('Waterline rivet',(x,i*.96*math.sqrt(1-(x/1.69)**2-.58**2),-.605),(.027,)*3,gold)
# Stack and optics
for z,r,h,m in [(.93,.44,.22,blue),(1.045,.411,.079,gold),(1.13,.326,.147,red),(1.237,.32,.079,blue),(1.31,.143,.28,gold)]:
    disk((-.31,0,z),r,h,m)
scope=empty('Periscope swivel',(-.31,0,1.453),ship)
disk((.066,0,0),.18,.418,blue,'X',scope)
disk((.269,0,0),.188,.066,gold,'X',scope)
ball('Signal',(.303,0,0),(.057,.135,.135),lamp,scope)
disk((1.592,0,-.05),.248,.255,blue,'X');disk((1.737,0,-.05),.21,.087,gold,'X')
ball('Headlight',(1.775,0,-.05),(.083,.157,.157),lamp)
disk((-1.663,0,0),.184,.5,blue,'X');disk((-1.9,0,0),.126,.35,gold,'X')
hub=empty('Propeller',(-2,0,0),ship)
ball('Spinner',(0,0,0),(.158,.16,.16),gold,hub)
for j in range(4):
    axis=empty('Blade angle',(0,0,0),hub);axis.rotation_euler.x=pi*j/2
    ball('Blade',(0,0,.34),(.047,.143,.30),gold,axis).rotation_euler.y=.15
# Lights and backdrop
def aim(o,xyz):o.rotation_euler=(Vector(xyz)-o.location).to_track_quat('-Z','Y').to_euler()
def soft(x,c,w,r):
    light=bpy.data.lights.new('Softbox','AREA');light.energy=w;light.color=c;light.shape='DISK';light.size=r
    o=bpy.data.objects.new('Softbox',light);sc.collection.objects.link(o);o.location=x;aim(o,(0,0,0))
soft((3,-4,6),(1,.77,.56),830,5)
soft((-3,3,5),(.23,.96,1),1650,4)
soft((-4,-4,1),(1,.33,.19),383,3)
soft((1,-4,-3),(.25,.67,1),173,4)
m=bpy.data.materials.new('Daylight falls off with depth');m.use_nodes=True
n=m.node_tree.nodes;l=m.node_tree.links
a=n.new('ShaderNodeTexCoord');b=n.new('ShaderNodeSeparateXYZ');r=n.new('ShaderNodeValToRGB');e=n.new('ShaderNodeEmission')
r.color_ramp.elements[0].position=.26;r.color_ramp.elements[0].color=(.002,.012,.044,1)
r.color_ramp.elements[1].position=.695;r.color_ramp.elements[1].color=(.037,.56,.56,1)
r.color_ramp.elements.new(.5).color=(.005,.082,.17,1)
for u,v in [(a.outputs['Generated'],b.inputs[0]),(b.outputs['Z'],r.inputs[0]),(r.outputs[0],e.inputs[0]),(e.outputs[0],n.get('Material Output').inputs[0])]:l.new(u,v)
slab=box('Sea', (0,6,0),(45,.06,21),m,.005,None)
slab.visible_diffuse=False
rnd=random.Random(814)
for j in range(56):
    size=rnd.uniform(.008,.032)
    o=ball('Marine snow',(rnd.uniform(-8,8),rnd.uniform(2,5),rnd.uniform(-5,5)),(size,)*3,pearl,None)
    o.keyframe_insert('location',frame=1);o.location.x-=1.7;o.location.z+=1.1;o.keyframe_insert('location',frame=97)
cam=bpy.data.objects.new('Camera',bpy.data.cameras.new('Swim alongside'));sc.collection.objects.link(cam);sc.camera=cam
for f in [1,17,33,49,65,81,97]:
    u=(f-1)/96;angle=u*pi*2
    cam.location=(4.6-6*u,-8.4+.65*cos(angle),.73+1.47*cos(pi*u))
    aim(cam,(-.07,0,.255));cam.data.lens=45+2*sin(angle)
    cam.keyframe_insert('location',frame=f);cam.keyframe_insert('rotation_euler',frame=f);cam.data.keyframe_insert('lens',frame=f)
    ship.location=(.12*sin(angle),0,.15*sin(angle));ship.rotation_euler=(.1*sin(angle),.103*sin(angle-.59),.06*sin(2*angle))
    ship.keyframe_insert('location',frame=f);ship.keyframe_insert('rotation_euler',frame=f)
    scope.rotation_euler.z=-.65-.79*sin(angle);scope.keyframe_insert('rotation_euler',frame=f)
for f in [1,97]:
    hub.rotation_euler.x=(f-1)*pi/8;hub.keyframe_insert('rotation_euler',frame=f)
for curve in hub.animation_data.action.fcurves:
    for k in curve.keyframe_points:k.interpolation='LINEAR'
sc.render.filepath='//frames/postboat-'
sc.frame_set(1)
if mode in ('build','film'):
    for old in list(bpy.data.scenes):
        if old!=sc:bpy.data.scenes.remove(old)
    bpy.ops.wm.save_as_mainfile(filepath=str(out/'postboat.blend'),compress=True,relative_remap=False)
if mode!='build':
    for i in (range(1,97) if mode=='film' else [15] if mode=='still' else [1,40,96]):
        sc.frame_set(i);sc.render.filepath=str(out/f'frame-{i:04}.png');bpy.ops.render.render(write_still=True)
