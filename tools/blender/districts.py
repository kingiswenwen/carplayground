"""Render the six destination signs and the shortcut to the creek, all offline."""
import bpy
import sys
from pathlib import Path
from math import sin, cos, pi

sys.path.insert(0,str(Path(__file__).resolve().parent))
from parts import Part, xyz
from village import (washhouse, house, windmill, furniture, IVORY, TEAL, LEAF,
    LIGHT, INK, BUTTER, CEDAR, DARK, HONEY, RED, CORAL, BLUE, ROSE, SKY, FIR, GLASS)

args=sys.argv[sys.argv.index('--')+1:]
out=Path(args[0])
places=['showroom','parking','workshop','wash','park','studio','creek']
bpy.ops.wm.read_factory_settings(use_empty=True)
scene=bpy.context.scene
scene.render.engine='CYCLES'
scene.cycles.samples=22
scene.cycles.use_denoising=True
scene.cycles.max_bounces=4
scene.render.resolution_x=864
scene.render.resolution_y=576
scene.render.resolution_percentage=100
scene.render.film_transparent=True
scene.view_settings.view_transform='AgX'
scene.view_settings.look='AgX - Medium High Contrast'
camera=bpy.data.cameras.new('Signs')
eye=bpy.data.objects.new('Signs',camera)
scene.collection.objects.link(eye)
eye.location=xyz(6.0,9.8,18)
eye.rotation_euler=(xyz(0,1.19,0)-eye.location).to_track_quat('-Z','Y').to_euler()
camera.type='ORTHO'
camera.ortho_scale=11.7
scene.camera=eye
world=bpy.data.worlds.new('Window')
if not world.use_nodes: world.use_nodes=True
world.node_tree.nodes.get('Background').inputs['Color'].default_value=(.75,.86,1,1)
world.node_tree.nodes.get('Background').inputs['Strength'].default_value=.53
scene.world=world
for i,(x,y,z,size,energy) in enumerate([(-6,10,6,4,1830),(5,7,-5,4,958),(4,4,7,6,320)]):
    lamp=bpy.data.lights.new('Softbox','AREA')
    lamp.energy=energy
    lamp.size=size
    lamp.color=(1,.88,.68) if not i else (.79,.92,1)
    sun=bpy.data.objects.new('Softbox',lamp)
    scene.collection.objects.link(sun)
    sun.location=xyz(x,y,z)
    sun.rotation_euler=(-sun.location).to_track_quat('-Z','Y').to_euler()

# A decorative wooden car on the destination plaques. It is never used for a
# registered vehicle, a catalogue preview or an interactive teaching object.
def car(body):
    a=Part('mini_car_'+str(body),'wood',7400)
    a.box(0,.63,0,3.03,.82,1.54,body,.27,steps=4)
    a.box(-.18,1.12,0,1.91,1.12,1.44,body,.3,steps=4)
    a.box(.053,.364,0,2.9,.21,1.42,INK,.1,steps=2)
    for s in [-1,1]:
        for x in [-.587,.222]:
            a.box(x,1.27,s*.717,.703,.506,.12,INK,.057,steps=2)
            a.box(x,1.28,s*.737,.6,.426,.124,SKY,.059,steps=2)
        for x in [-.96,.96]:
            a.tube(x,.41,s*.748,.423,.32,0x212C35,rx=pi/2,sides=24,bevel=.082)
            a.tube(x,.41,s*.933,.24,.067,IVORY,rx=pi/2,sides=20,bevel=.021)
            a.tube(x,.41,s*.976,.122,.05,0x6D8A94,rx=pi/2,sides=16)
        a.tube(1.488,.78,s*.442,.153,.141,LIGHT,rz=pi/2,sides=16)
        a.box(-1.48,.805,s*.466,.113,.178,.235,RED,.047)
    a.box(.768,1.28,0,.121,.49,1.23,GLASS,.058,rz=.092,steps=2)
    a.box(1.472,.51,0,.21,.138,1.34,IVORY,.063)
    a.box(1.516,.727,0,.057,.153,.43,INK,.043)
    return a


def studio():
    w=house('atelier',0xFCD1A3,0x9172B8)
    for i,c in enumerate([0x7652BD,TEAL,CORAL,BUTTER]):
        x=1.96+i*.44
        h=3.17-.36*(i%3)
        w.tube(x,h/2,.56,.225,h,c,sides=7)
        w.tube(x,h+.27,.56,.227,.54,IVORY,.081,sides=7)
        w.tube(x,h+.63,.56,.084,.21,c,.013,sides=7)
    w.ball(-1.95,2.64,1.98,2.11,1.61,.34,IVORY,rz=.42,detail=3)
    for i,c in enumerate([TEAL,CORAL,BUTTER,BLUE,LEAF,RED]):
        w.ball(-1.95+.697*cos(i*1.01),2.64+.492*sin(i*1.01),2.142,.35,.348,.159,c)
    return w


def parking():
    park=Part('parking','wood',9200)
    park.box(0,.066,-.2,7.9,.11,4.05,0x697C8B,.051)
    for i in [-3,-1,1,3]:
        park.box(i*1.131,.138,-.66,.086,.045,2.74,IVORY,.02)
    park.box(0,.138,-2.03,6.91,.037,.082,IVORY,.015)
    park.tube(.025,1.83,-2.19,.141,3.68,INK)
    park.box(0,3.27,-2.18,2.4,2.4,.39,IVORY,.185,steps=4)
    park.box(0,3.27,-1.976,2.17,2.17,.29,BLUE,.135,steps=3)
    park.box(-.37,3.207,-1.79,.31,1.676,.142,LIGHT,.041)
    park.tube(.019,3.535,-1.77,.528,.126,LIGHT,rx=pi/2,sides=32)
    park.tube(.017,3.544,-1.691,.237,.073,BLUE,rx=pi/2,sides=32)
    for x in [1.09,2.26]:
        park.box(x,.42,.74,.79,.613,.21,0xF3B529,.061)
        park.box(x,.42,.886,.21,.61,.105,INK,.035)
    park.box(3.71,.835,1.41,.53,1.58,.61,BUTTER,.15,steps=3)
    for i in range(8):
        park.box(3.63-i*.405,1.37+i*.181,1.71,.45,.235,.131,RED if i%2 else LIGHT,.042,rz=-.42)
    return park


def workshop():
    w=Part('workshop','wall',10000)
    w.box(0,1.47,0,5.53,2.92,3.19,HONEY,.2,steps=3)
    w.box(0,1.26,1.56,4.23,2.52,.38,IVORY,.17,steps=3)
    w.box(0,1.18,1.692,3.85,2.345,.23,INK,.108)
    for j in range(6):
        w.box(0,1.64+.12*j,1.85,3.93,.11,.105,STEEL_BLUE,.035)
    w.box(0,2.974,.15,5.89,.416,3.91,TEAL,.196,steps=3)
    for i in range(6):
        w.box(-2.237+i*.887,3.19,.013,.821,.16,3.54,0x218F9A,.071,steps=2)
    # A large spanner above the door.
    w.box(0,3.224,1.942,3.17,1.235,.28,INK,.137,steps=2)
    w.box(-.15,3.22,2.087,1.84,.231,.151,IVORY,.066,rz=.16)
    for sign in [-1,1]:
        w.box(.969,3.39+.213*sign,2.102,.57,.218,.142,IVORY,.062,rz=sign*.424+.16)
    w.tube(-.91,3.09,2.106,.278,.18,LIGHT,rx=pi/2)
    w.tube(-.91,3.09,2.21,.13,.045,INK,rx=pi/2)
    for i in range(3):
        w.tube(-2.89,.247+i*.44,1.71,.697,.47,INK,sides=24,bevel=.095)
        w.tube(-2.89,.48+i*.44,1.71,.346,.077,STEEL_BLUE,sides=20)
    return w


def bridge():
    b=Part('bridge','wood',5000)
    for i in range(15):
        x=(i-7)*.49
        y=1.021-.073*x*x
        b.box(x,y,0,.51,.23,2.5,[CORAL,HONEY,BUTTER,0x77BE56,TEAL,0x4F9AD2,0x9674C1][i//2%7],
              .045,rz=-x*.136)
        for s in [-1,1]:
            if i%2==0:
                b.tube(x,y+.41,s*1.124,.101,.85,CEDAR,sides=9)
                b.ball(x,y+.827,s*1.124,.265,.265,.265,RED)
            b.box(x,y+.681,s*1.124,.536,.125,.123,IVORY,.031,rz=-x*.136)
    for i in range(7):
        b.box(-2.57+i*.913,.048,1.92+.252*(i%2),.54,.04,.128,LIGHT,.018)
    return b

STEEL_BLUE=0x7E9DAC
tree,fir,lamp,bench,fence,hydrant,cone,sign,flowers=furniture()
yellow=car(BUTTER)
blue=car(TEAL)
berry=car(CORAL)
for key in places:
    if len(args)>1 and key not in args[1:]:
        continue
    for obj in list(scene.objects):
        if obj.type=='MESH':
            bpy.data.objects.remove(obj,do_unlink=True)
    plinth=Part('base_'+key,'wood',4500)
    plinth.box(0,-.481,0,9,.724,5.825,0xCA8443,.35,steps=5)
    plinth.box(0,-.218,0,9.098,.321,5.893,IVORY,.155,steps=4)
    plinth.box(0,-.104,0,9.047,.275,5.82,0x82BE58 if key!='creek' else 0x54BEC9,.134,steps=4)
    if key not in ('parking','creek','park'):
        plinth.box(0,.01,1.39,8.835,.098,2.59,0x849499,.048)
        for i in range(8):
            plinth.box(-3.91+i*1.13,.073,2.371,.616,.021,.088,LIGHT,.01)
    plinth.place()
    tree.place(-3.53,0,-1.54,-.662,1.12)
    fir.place(3.45,0,-1.69,.623,.946)
    fence.place(-3.51,.03,-.172,-pi/2,.93)
    flowers.place(-3.93,.066,.33,0,1.12)
    if key=='showroom':
        shop=house('showroom',0xFFE4A9,TEAL,True)
        shop.place(0,.026,-1.307,0,.906)
        yellow.place(.59,.083,1.80,-.18,1.12)
        lamp.place(-2.89,.046,.13)
        flowers.place(3.06,.055,.095)
    elif key=='workshop':
        workshop().place(0,.03,-1.09)
        cone.place(2.88,.064,1.84,0,1.17)
        cone.place(3.62,.063,1.39)
        berry.place(-.05,.077,1.597,-.214,1.14)
    elif key=='wash':
        washhouse().place(-.143,.02,.13,0,.856)
        blue.place(.53,.094,1.584,.78)
        bubbles=Part('foam','glass',3000)
        for i,(x,y,z,r) in enumerate([(-1.5,.26,1.8,.47),(-1,.31,1.61,.57),(2.01,.35,1.36,.47),
                      (1.57,.21,1.82,.34),(-1.84,1.58,1.36,.344),(1.96,1.3,1.6,.29),
                      (-.57,1.55,1.12,.311),(0,1.61,1.048,.44),(1.63,1.99,1.451,.21)]):
            bubbles.ball(x,y,z,r*2,r*2,r*2,0xA6EDFF if i%2 else LIGHT)
            bubbles.ball(x-.17*r,y+.63*r,z+.76*r,r*.496,r*.407,r*.31,LIGHT)
        bubbles.place()
    elif key=='park':
        tower,blades=windmill()
        tower.place(-.87,0,-1.099,.28,.885)
        blades.place(-.44,2.848,.307,0,.872)
        tree.place(2.278,0,-.947,0,.884)
        bench.place(2.281,0,.927,-.09)
        flowers.place(-2.493,.04,1.593)
        yellow.place(.024,.06,1.79,-.28,.727)
    elif key=='creek':
        bridge().place()
        flowerbank=Part('bank','leaf',1500)
        for s in [-1,1]:
            flowerbank.box(s*3.983,.018,0,1.16,.25,5.51,LEAF,.119,steps=2)
        flowerbank.place()
        berry.place(.02,1.15,0,.03,.621)
    elif key=='parking':
        parking().place()
        yellow.place(-.03,.143,-.424,-pi/2,.865)
        blue.place(-2.17,.143,-.42,-pi/2,.872)
        cone.place(-2.9,.074,1.79)
        cone.place(-2.01,.074,1.79)
    elif key=='studio':
        studio().place(.15,.02,-1.18,0,.825)
        blue.place(.618,.079,1.63,-.106)
        paints=Part('pigment','metal')
        for i,c in enumerate([TEAL,CORAL,BUTTER]):
            x=-3.42+i*.661
            paints.tube(x,.414,1.49,.32,.762,c,sides=20,bevel=.044)
            paints.tube(x,.762,1.49,.347,.139,IVORY,sides=20,bevel=.029)
            paints.tube(x,.833,1.49,.252,.052,c,sides=20)
        paints.place()
    # Fit the whole diorama, including antennae, chimney tips and the base.
    bpy.context.view_layer.update()
    inv=eye.matrix_world.inverted()
    vertices=[inv @ obj.matrix_world @ v.co for obj in scene.objects
              if obj.type=='MESH' for v in obj.data.vertices]
    xs=[v.x for v in vertices]
    ys=[v.y for v in vertices]
    camera.ortho_scale=max(max(xs)-min(xs),(max(ys)-min(ys))*1.5)*1.086
    eye.location += eye.rotation_euler.to_matrix() @ xyz(
        (max(xs)+min(xs))/2,0,-(max(ys)+min(ys))/2)
    scene.render.filepath=str(out/(key+'.png'))
    bpy.ops.render.render(write_still=True)
