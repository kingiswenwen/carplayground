"""Blender, headless. Build an original short wheelbase, split-screen toy pickup.
Run blender -b -t 4 --python tools/valley/coachworks.py -- <destination.glb>
All measurements below are in game coordinates (+X nose, +Y up, +Z near side).
Origins of moving parts are preserved by merging only within a physical assembly.
"""
import bpy
import sys
import math
from math import sin, cos, pi, radians
from mathutils import Vector, Matrix
from pathlib import Path

if __name__ == "__main__":bpy.ops.wm.read_factory_settings(use_empty=True)
parts={}
palette={}
current='shell'
origins={}
def linear(h):
    return tuple((v/12.92 if v<.04045 else ((v+.055)/1.055)**2.4) for v in (int(h[i:i+2],16)/255 for i in (0,2,4)))+(1.,)

def mat(name,h,r=.48,m=.02,c=0):
    a=bpy.data.materials.new(name);a.use_nodes=True
    v=next(n for n in a.node_tree.nodes if n.type=='BSDF_PRINCIPLED').inputs
    v['Base Color'].default_value=linear(h)
    v['Roughness'].default_value=r; v['Metallic'].default_value=m
    if c:
        v['Coat Weight'].default_value=c
        v['Coat Roughness'].default_value=.14
    palette[name]=a
    return name

sun=mat('Sunburst','ffb119',.25,.19,.72)
honey=mat('Honey','d67611',.32,.20,.54)
white=mat('Ivory','ffefd2',.27,.12,.58)
forest=mat('Forest','196353',.37)
tire=mat('Rubber','1d2226',.79)
tread=mat('Blocks','2b3033',.78)
cavity=mat('Cavity','13171b',.57)
chrome=mat('Nickel','e5e6df',.19,.87)
tin=mat('Brushed','94a3ac',.31,.65)
brass=mat('Brass','e6983a',.27,.59)
paintRed=mat('Rear','c92516',.18,.11,.8)
amber=mat('Amber','ff7d13',.15,.05,.85)
light=mat('Lens','fff2bb',.22,.09,.83)
glass=mat('Glass','24445a',.095,.22,.4)
suede=mat('Seat','845036',.71)
oak=mat('Oak','b27443',.64)
wheat=mat('Birch','e9af6e',.58)
steel=mat('Steel','465358',.47,.56)
aqua=mat('Turquoise','147f80',.27,.14,.6)
def v(x,y,z):return Vector((x,-z,y))
def at(p):return v(*p)
def group(id,xyz=(0,0,0)):
    global current
    current=id
    parts[id]=[]
    origins[id]=at(xyz)
def setup(material,pt,r=0,rot=(0,0,0),seg=3,smooth=False):
    o=bpy.context.object;o.location=at(pt)
    o.data.transform(Matrix.Diagonal((*o.scale,1)));o.scale=(1,1,1)
    o.rotation_euler=(rot[0],-rot[2],rot[1])
    o.data.materials.append(palette[material]);parts[current].append(o)
    if r:
        bevel=o.modifiers.new('Rounded casting','BEVEL')
        bevel.width=r;bevel.segments=seg;bevel.harden_normals=True
        bevel.limit_method='ANGLE';bevel.angle_limit=math.radians(23)
        w=o.modifiers.new('Face highlights','WEIGHTED_NORMAL')
        w.keep_sharp=True;w.weight=55
    if r or smooth:
        for p in o.data.polygons:p.use_smooth=True
    return o
def box(m,pt,sz,r=.024,rot=(0,0,0),seg=3):
    bpy.ops.mesh.primitive_cube_add(size=1)
    bpy.context.object.scale=tuple(abs(i) for i in at(sz))
    return setup(m,pt,min(r,min(sz)*.477),rot,seg)
def tube(m,pt,r,l,axis='y',b=.009,n=32,top=None):
    bpy.ops.mesh.primitive_cone_add(vertices=n,radius1=r,radius2=top if top is not None else r,depth=l)
    o=setup(m,pt,min(b,l*.46,r*.47),dict(y=(0,0,0),z=(pi/2,0,0),x=(0,0,-pi/2))[axis],2)
    if not b:
        for p in o.data.polygons:p.use_smooth=len(p.vertices)==4
    return o
def ring(m,pt,major,minor,axis='z',n=40,k=10):
    bpy.ops.mesh.primitive_torus_add(major_radius=major,minor_radius=minor,major_segments=n,minor_segments=k)
    return setup(m,pt,0,dict(y=(0,0,0),z=(pi/2,0,0),x=(0,0,-pi/2))[axis],smooth=True)
def oval(m,pt,sz,n=16):
    bpy.ops.mesh.primitive_uv_sphere_add(segments=n,ring_count=n//2,radius=1)
    bpy.context.object.scale=tuple(abs(i) for i in at(sz))
    return setup(m,pt,smooth=True)
def rod(m,start,end,r=.018,n=12):
    a,b=at(start),at(end);mid=(a+b)*.5
    bpy.ops.mesh.primitive_cylinder_add(vertices=n,radius=r,depth=(b-a).length)
    o=setup(m,(mid.x,mid.z,-mid.y))
    o.rotation_euler=(b-a).to_track_quat('Z','Y').to_euler()
    for p in o.data.polygons:p.use_smooth=len(p.vertices)==4
    return o
def shape(m,pairs,zz,thick,r,segments=3):
    verts=[at((x,y,zz+z)) for z in (-thick/2,thick/2) for x,y in pairs];cnt=len(pairs)
    faces=[tuple(range(cnt-1,-1,-1)),tuple(range(cnt,2*cnt))]
    for i in range(cnt):
        j=(i+1)%cnt;faces.append((i,j,j+cnt,i+cnt))
    mesh=bpy.data.meshes.new('Panel')
    mesh.from_pydata(verts,[],faces);mesh.update()
    o=bpy.data.objects.new('Panel',mesh)
    bpy.context.collection.objects.link(o);bpy.context.view_layer.objects.active=o
    import bmesh
    bm=bmesh.new();bm.from_mesh(mesh)
    bmesh.ops.recalc_face_normals(bm,faces=bm.faces[:]);bm.to_mesh(mesh);bm.free()
    return setup(m,(0,0,0),r,seg=segments)

def cast():
    group('shell')
    # Ladder chassis, axle castings and rock guards
    box(steel,(0,.454,0),(3.96,.215,1.035),.085)
    box(cavity,(-.18,.48,0),(2.28,.21,1.23),.07)
    for x in [-1.265,1.265]:
        tube(steel,(x,.485,0),.105,1.689,'z')
        oval(cavity,(x,.485,0),(.204,.185,.198))
    box(sun,(0,.825,0),(3.856,.55,1.314),.144,seg=6)
    box(sun,(-.064,.863,0),(1.406,.87,1.70),.117,seg=5)
    # Separate round bonnet shoulders and a domed cover with a central seam
    box(sun,(1.117,.97,0),(1.558,.832,1.415),.208,seg=6)
    box(honey,(1.174,1.308,0),(1.40,.116,1.392),.05,seg=3)
    box(sun,(1.163,1.368,0),(1.477,.165,1.451),.081,seg=5)
    box(sun,(1.12,1.449,0),(1.283,.059,.35),.026)
    box(chrome,(1.72,1.395,0),(.123,.054,.211),.023)
    box(steel,(1.863,.981,0),(.167,.645,.85),.083,seg=4)
    box(cavity,(1.946,.952,0),(.044,.56,.768),.021)
    for i in range(6):
        box(chrome,(1.982,.75+i*.084,0),(.043,.041,.728-abs(i-3)*.016),.017)
    box(chrome,(2.002,.471,0),(.229,.182,1.910),.087,seg=5)
    box(tin,(-2.005,.454,0),(.198,.195,1.81),.072,seg=4)
    box(chrome,(1.948,1.276,0),(.064,.081,.816))
    # Interior; see-through side windows and two-tone, gently raked roof.
    box(suede,(-.312,1.182,0),(.548,.164,1.296),.077,seg=4)
    box(suede,(-.505,1.434,0),(.22,.554,1.323),.101,(0,0,.108),seg=4)
    for z in [-.477,-.243,0,.243,.477]:
        box(oak,(-.391,1.427,z),(.052,.411,.016),.007,(0,0,.103),2)
    box(steel,(.412,1.355,0),(.307,.206,1.417),.09)
    rod(steel,(.357,1.391,.415),(.135,1.595,.415),.042)
    ring(cavity,(.145,1.575,.415),.158,.018,'x',32,8).rotation_euler[1]+=.39
    box(sun,(-.704,1.366,0),(.161,.171,1.607),.075)
    box(sun,(-.708,1.757,0),(.082,.65,1.414),.034)
    box(glass,(-.753,1.749,0),(.051,.459,1.185),.024)
    box(tin,(-.782,1.501,0),(.032,.042,1.273),.015)
    box(sun,(-.064,2.034,0),(1.501,.173,1.722),.081,seg=4)
    box(white,(-.096,2.151,0),(1.66,.22,1.792),.108,seg=6)
    box(white,(-.103,2.224,0),(1.48,.104,1.625),.052,seg=5)
    box(glass,(.586,1.726,0),(.042,.638,1.417),.02,(0,0,.20))
    box(tin,(.62,1.726,0),(.036,.633,.038),.015,(0,0,.2))
    for s in (-1,1):
        # Exterior window surround, doors, handles, hinges, glazed mirrors.
        z=s*.775
        box(sun,(-.701,1.721,z),(.148,.675,.136),.061)
        box(sun,(.586,1.729,z),(.165,.704,.136),.062,(0,0,.196),4)
        box(sun,(.004,1.391,z),(1.436,.107,.134),.045)
        box(honey,(-.064,.985,s*.843),(1.213,.778,.047),.022)
        box(sun,(-.064,.988,s*.865),(1.17,.739,.069),.033)
        box(brass,(.47,.907,s*.903),(.062,.129,.039),.016)
        box(chrome,(-.363,1.215,s*.926),(.199,.055,.049),.022)
        box(tin,(-.302,1.201,s*.91),(.072,.091,.051),.024)
        box(tin,(-.018,.469,s*.951),(1.235,.089,.277),.043)
        box(cavity,(-.018,.519,s*.966),(1.07,.039,.192),.017)
        for i in range(3):
            box(steel,(-.02,.542,s*(.913+i*.057)),(.894,.017,.019),.006)
        rod(chrome,(.516,1.504,z),(.47,1.567,1.038*s),.033)
        box(sun,(.461,1.596,s*1.073),(.109,.194,.224),.052,seg=5)
        box(tin,(.4,1.601,s*1.073),(.014,.141,.172),.007)
        box(cavity,(1.971,.519,s*.599),(.189,.253,.149),.061)
        tube(sun,(1.781,1.099,s*.619),.23,.273,'x',.035)
        tube(chrome,(1.919,1.099,s*.619),.203,.091,'x',.026)
        tube(light,(1.97,1.099,s*.619),.164,.047,'x',.018)
        ring(chrome,(1.997,1.099,s*.619),.163,.016,'x',32,7)
        oval(light,(1.994,1.099,s*.619),(.037,.148,.148))
        tube(amber,(1.954,.726,s*.657),.073,.066,'x',.016)
        for x in (-1.265,1.265):
            # Continuous cast wheel arch, open underneath and with a separate lip.
            rim=[]
            for angle in range(-11,192,5):rim.append((x+.674*cos(radians(angle)),.494+.676*sin(radians(angle))))
            for angle in range(189,-12,-5):rim.append((x+.557*cos(radians(angle)),.494+.557*sin(radians(angle))))
            shape(sun,rim,.872*s,.467,.049,4)
            shape(honey,rim,1.087*s,.044,.017,3)
        box(sun,(-1.346,1.22,s*.76),(1.238,.285,.155),.068)
        tube(chrome,(-1.331,1.242,s*.855),.066,.026,'z',.004)
    box(steel,(2.085,.43,0),(.141,.107,.389),.042)
    ring(brass,(2.158,.444,0),.097,.028,'y',22,7)
    # Planked cargo floor and folding tailgate
    box(sun,(-1.343,.919,0),(1.324,.378,1.519),.087)
    for j in range(6):
        box(wheat if j%2 else oak,(-1.371,1.121,(j-2.5)*.221),(1.071,.058,.209),.02)
    group('bed')
    for s in [-1,1]:
        for j in range(2):
            box(oak if j else wheat,(-1.37,1.348+j*.158,.729*s),(1.23,.154,.096),.022)
        for x in [-1.912,-1.441,-.837]:
            box(honey,(x,1.416,.776*s),(.069,.455,.115),.029)
            for y in (1.326,1.538):tube(chrome,(x,y,.839*s),.021,.016,'z',.005,10)
        box(wheat,(-1.363,1.626,.739*s),(1.25,.088,.149),.034)
    for j in range(3):
        box(oak if j==1 else wheat,(-1.937,1.22+j*.157,0),(.111,.15,1.41),.036)
    box(wheat,(-1.95,1.625,0),(.128,.093,1.573),.035)
    for s in (-1,1):
        box(tin,(-2.013,1.36,.568*s),(.039,.472,.078),.014)
        for y in [1.215,1.536]:tube(chrome,(-2.036,y,.568*s),.017,.016,'x',.002,10)
        tube(tin,(-1.979,.932,.592*s),.12,.061,'x',.013)
        tube(paintRed,(-2.029,.932,.592*s),.099,.055,'x',.019)
        box(tin,(-2.054,.51,.485*s),(.155,.158,.105),.025)
    # Single master wheel, instantiated four times with independent steering and roll.
    group('wheel')
    tube(tire,(0,0,0),.466,.339,'z',.056,48)
    for s in (-1,1):
        ring(tire,(0,0,.136*s),.382,.079,'z',48,9)
        ring(tread,(0,0,.213*s),.346,.011,'z',40,6)
        ring(tread,(0,0,.209*s),.404,.011,'z',40,6)
    for i in range(30):
        a=i*pi/15
        # Chevron rubber blocks
        box(tread,(.462*cos(a),.462*sin(a),0),(.046,.071,.342),.012,(0,0,a),1)
    tube(steel,(0,0,.174),.302,.092,'z',.03,38)
    ring(chrome,(0,0,.218),.278,.025,'z')
    tube(white,(0,0,.215),.246,.046,'z',.015)
    for i in range(8):
        a=i*pi/4
        tube(steel,(.194*cos(a),.194*sin(a),.237),.035,.012,'z',.004,12)
        tube(tin,(.135*cos(a+pi/8),.135*sin(a+pi/8),.249),.016,.023,'z',.005,6)
    ring(chrome,(0,0,.234),.119,.018)
    oval(chrome,(0,0,.243),(.112,.112,.057),24)

def export():
    # Apply modifiers and weld component draw batches, preserving the wheel pivot.
    bpy.ops.object.select_all(action='SELECT')
    bpy.ops.object.convert(target='MESH')
    for name,objects in parts.items():
        bpy.ops.object.select_all(action='DESELECT')
        for o in objects:o.select_set(True)
        bpy.context.view_layer.objects.active=objects[0]
        if len(objects)>1:bpy.ops.object.join()
        main=bpy.context.object;main.name=name;main.data.name=name
        main.data.transform(main.matrix_world)
        main.matrix_world=Matrix.Identity(4)
        main.data.update()
        bpy.ops.object.material_slot_remove_unused()
        print('Assembly',name,len(main.data.polygons),'faces')
    out=Path(sys.argv[sys.argv.index('--')+1]).resolve()
    if '--source' in sys.argv:
        bpy.ops.wm.save_as_mainfile(filepath=str(out.with_suffix('.blend')),compress=True)
    bpy.ops.export_scene.gltf(filepath=str(out),export_format='GLB',export_materials='EXPORT',
        export_yup=True,export_texcoords=False,export_animations=False,export_cameras=False,
        export_normals=True,export_tangents=False,export_lights=False,export_apply=True)

if __name__=='__main__':
    cast()
    export()
