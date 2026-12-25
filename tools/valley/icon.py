import bpy,math
import mathutils as mu
from pathlib import Path
for ob in list(bpy.context.scene.objects):
    if ob.name=='wheel':
        for i in (-1,1):
            for s in (-1,1):
                n=ob.copy();bpy.context.collection.objects.link(n)
                n.location=(1.265*i,-s*.87,.485)
                n.rotation_euler.z=math.pi if s<0 else 0
        ob.hide_render=True
world=bpy.data.worlds.new('Studio');world.use_nodes=True
world.node_tree.nodes.clear();base=world.node_tree.nodes.new("ShaderNodeBackground");base.inputs[0].default_value=(.83,.864,1.,1.);base.inputs[1].default_value=.58;end=world.node_tree.nodes.new("ShaderNodeOutputWorld");world.node_tree.links.new(base.outputs[0],end.inputs[0])
scene=bpy.context.scene;scene.world=world

import sys
sys.path.insert(0,str(Path(__file__).parent.resolve()))
from coachworks import mat,box,group,oval,tube,ring,rod
group("Land")
pine=mat("Valley green","168770")
azure=mat("Pacific","006b81")
grass=mat("Bright bank","7EBF37")
lemon=mat("Light hill","bbe453")
ever=mat("Spruce","17663f")
cloud=mat("Mist","4bb9c5")
paper=mat("Cloud white","fff6db")
red=mat("Enamel","DD3929")
wood=mat("Post","8C4D27")
pebble=mat("Ground","79C8B3")
box(azure,(0,-18,0),(120,33,120),.1)
box(azure,(0,5,-14),(65,40,1),.1)
box(azure,(-13,5,-2),(1,38,60),.1)
oval(pebble,(0,-.489,0),(8.2,.494,8.44),48)
oval(pine,(-4.184,-.474,-3.782),(5.04,1.59,3.06),48)
oval(grass,(.3,-1.54,-5.51),(4.37,2.518,3.703),48)
oval(ever,(-1.873,.955,-11.15),(7.283,2.667,4.211),36)
oval(pine,(3.71,-1.08,-7.382),(5.634,3.359,2.035),32)
oval(cloud,(-4.793,1.61,-11.99),(8.625,3.641,3.32),36)
for n,(x,y,z,r) in enumerate([(-3.257,.067,-.41,1.036),(1.034,.461,-4.49,.817),(1.471,.217,-3.413,.692),(3.189,.277,-3.986,.948),(-4.566,.172,-1.465,.664)]):
 tube(wood,(x,y+.711*r,z),.095*r,1.62*r)
 for i in range(3):
  tube([ever,pine,grass][i],(x,y+(1.329+.457*i)*r,z),(.763-i*.154)*r,1.121*r,"y",.048,26,.032)
for i in [0,1,2]:
 oval(paper,(-5.224+i*.529,3.166+.186*math.sin(2*i),-5.8),(.544,.37,.491))
def aim(q, target=(0,0,1)):q.rotation_euler=(mu.Vector(target)-q.location).to_track_quat('-Z','Y').to_euler()
for p,e,d in [((5,-4,7),825,5),((-3,2,5),750,4)]:
    bpy.ops.object.light_add(type='AREA',location=p);a=bpy.context.object;a.data.energy=e;a.data.size=d;aim(a)
bpy.ops.object.camera_add(location=(7.2,-8.25,4.5))
scene.camera=bpy.context.object;scene.camera.data.lens=55.;aim(scene.camera)
scene.render.resolution_percentage=100;scene.render.resolution_x=840;scene.render.resolution_y=508
scene.render.engine='CYCLES';scene.cycles.samples=8;scene.cycles.use_denoising=True;scene.cycles.max_bounces=3
scene.view_settings.view_transform="Khronos PBR Neutral"

scene.render.resolution_x=1024;scene.render.resolution_y=1024
scene.render.image_settings.color_mode='RGB'
scene.camera.location=(5.68,-6.11,3.534)
aim(scene.camera,(.0,.0,1.16))
scene.camera.data.lens=57
scene.camera.data.dof.use_dof=True
scene.camera.data.dof.focus_distance=(scene.camera.location-mu.Vector((0,0,1.14))).length-.518
scene.camera.data.dof.aperture_fstop=.685
scene.cycles.samples=21
scene.view_settings.exposure=-.09
scene.render.filepath=str(Path(bpy.data.filepath).parent/'valley-icon.png')
bpy.ops.render.render(write_still=True)
