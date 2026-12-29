import bpy, math
from mathutils import Vector

OUT = '/workspace/scratch/c7b64f31ec61/sntf_character.glb'

bpy.ops.object.select_all(action='SELECT')
bpy.ops.object.delete(use_global=False)

def mat(name, color, metallic=0.0, rough=.55):
    m=bpy.data.materials.new(name); m.diffuse_color=(*color,1); m.use_nodes=True
    bs=m.node_tree.nodes.get('Principled BSDF'); bs.inputs['Base Color'].default_value=(*color,1); bs.inputs['Roughness'].default_value=rough; bs.inputs['Metallic'].default_value=metallic
    return m

skin=mat('Skin',(0.52,.28,.18),0,.7); hair=mat('Dark Hair',(.035,.022,.018),0,.55); jacket=mat('Graphite Uniform',(.045,.055,.075),0,.5); burg=mat('SNTF Burgundy',(.42,.025,.10),0,.5); pants=mat('Cargo Trousers',(.035,.045,.055),0,.65); shoes=mat('Sneakers',(.018,.022,.028),0,.45); badge=mat('SNTF Badge',(.72,.08,.18),.15,.3); white=mat('Badge Detail',(.9,.82,.68),.15,.35)

def smooth(obj):
    for p in obj.data.polygons: p.use_smooth=True

def cube(name, loc, scale, material, bevel=.06):
    bpy.ops.mesh.primitive_cube_add(location=loc); o=bpy.context.object; o.name=name; o.scale=scale; bpy.ops.object.transform_apply(location=False,rotation=False,scale=True); o.data.materials.append(material)
    if bevel:
        mod=o.modifiers.new('Soft edges','BEVEL'); mod.width=bevel; mod.segments=2
    return o

def sphere(name, loc, scale, material):
    bpy.ops.mesh.primitive_uv_sphere_add(segments=20, ring_count=12, location=loc); o=bpy.context.object; o.name=name; o.scale=scale; bpy.ops.object.transform_apply(location=False,rotation=False,scale=True); o.data.materials.append(material); smooth(o); return o

def cyl(name, loc, radius, depth, material):
    bpy.ops.mesh.primitive_cylinder_add(vertices=16, radius=radius, depth=depth, location=loc); o=bpy.context.object; o.name=name; o.data.materials.append(material); return o

# Model parts, centered at the origin and ready for third-person use.
parts=[]
parts += [cube('Torso',(0,1.55,0),(.48,.7,.28),jacket,.1), cube('BurgundyShoulders',(0,2.05,0),(.5,.12,.3),burg,.05)]
parts += [cube('JacketSide.L',(-.40,1.60,.285),(.075,.48,.025),burg,.025), cube('JacketSide.R',(.40,1.60,.285),(.075,.48,.025),burg,.025)]
parts += [cube('JacketZip',(0,1.58,.305),(.018,.57,.018),white,.01), cube('Collar.L',(-.19,2.10,.30),(.16,.12,.04),jacket,.025), cube('Collar.R',(.19,2.10,.30),(.16,.12,.04),jacket,.025)]
parts += [sphere('Head',(0,2.62,0),(.34,.38,.31),skin), sphere('Hair',(0,2.89,0),(.35,.16,.32),hair), cube('HairSide.L',(-.31,2.75,0),(.055,.18,.26),hair,.03), cube('HairSide.R',(.31,2.75,0),(.055,.18,.26),hair,.03)]
parts += [sphere('Eye.L',(-.12,2.68,.295),(.035,.035,.018),hair), sphere('Eye.R',(.12,2.68,.295),(.035,.035,.018),hair), cube('Brow.L',(-.12,2.77,.30),(.07,.018,.015),hair,.01), cube('Brow.R',(.12,2.77,.30),(.07,.018,.015),hair,.01), sphere('Nose',(0,2.59,.32),(.035,.055,.045),skin)]
parts += [cube('Arm.L',(-.62,1.52,0),(.14,.58,.15),jacket,.06), cube('Arm.R',(.62,1.52,0),(.14,.58,.15),jacket,.06)]
parts += [sphere('Hand.L',(-.62,.88,0),(.14,.14,.14),skin), sphere('Hand.R',(.62,.88,0),(.14,.14,.14),skin)]
parts += [cube('Leg.L',(-.23,.55,0),(.19,.68,.19),pants,.06), cube('Leg.R',(.23,.55,0),(.19,.68,.19),pants,.06)]
parts += [cube('Shoe.L',(-.23,-.16,-.09),(.22,.12,.34),shoes,.05), cube('Shoe.R',(.23,-.16,-.09),(.22,.12,.34),shoes,.05)]
parts += [cube('Belt',(0,.98,0),(.49,.08,.30),pants,.025), cube('Pocket.L',(-.27,.55,.20),(.15,.15,.035),pants,.025), cube('Pocket.R',(.27,.55,.20),(.15,.15,.035),pants,.025), cube('PocketTrim.L',(-.27,.66,.24),(.11,.018,.012),burg,.01), cube('PocketTrim.R',(.27,.66,.24),(.11,.018,.012),burg,.01)]
parts += [cube('ShoeSole.L',(-.23,-.28,-.09),(.24,.045,.35),white,.025), cube('ShoeSole.R',(.23,-.28,-.09),(.24,.045,.35),white,.025), cube('Lace.L',(-.23,-.17,.26),(.12,.018,.025),white,.01), cube('Lace.R',(.23,-.17,.26),(.12,.018,.025),white,.01)]
parts += [cube('CourierBag',(0,1.35,.38),(.26,.34,.08),pants,.04), cube('BagFlap',(0,1.55,.47),(.24,.07,.025),burg,.02), cube('BagStrap.L',(-.29,1.75,.32),(.035,.7,.025),pants,.015), cube('BagStrap.R',(.29,1.75,.32),(.035,.7,.025),pants,.015)]
# Small chest badge; it is intentionally subtle.
parts += [cyl('SNTF_Chest_Badge',(0,1.72,.30),.105,.025,badge)]

# Armature with a simple humanoid skeleton.
bpy.ops.object.armature_add(enter_editmode=True, location=(0,0,0)); arm=bpy.context.object; arm.name='SNTF_Character_Rig'; arm.data.name='SNTF_Character_Rig'
eb=arm.data.edit_bones; root=eb[0]; root.name='root'; root.head=(0,0,0); root.tail=(0,0.3,0)
def bone(name, head, tail, parent):
    b=eb.new(name); b.head=head; b.tail=tail; b.parent=parent; return b
spine=bone('spine',(0,.3,0),(0,1.4,0),root); head=bone('head',(0,1.4,0),(0,2.7,0),spine)
thL=bone('thigh.L',(-.23,1.0,0),(-.23,.25,0),root); thR=bone('thigh.R',(.23,1.0,0),(.23,.25,0),root)
upL=bone('upper_arm.L',(-.45,1.9,0),(-.7,1.3,0),spine); upR=bone('upper_arm.R',(.45,1.9,0),(.7,1.3,0),spine)
bpy.ops.object.mode_set(mode='POSE')
for p in parts:
    p.parent=arm; p.parent_type='OBJECT'
bpy.ops.object.mode_set(mode='OBJECT')

# A basic walk action is included so the asset is ready for later animation work.
act=bpy.data.actions.new('SNTF_Walk'); arm.animation_data_create(); arm.animation_data.action=act
for bname in ('thigh.L','thigh.R','upper_arm.L','upper_arm.R'):
    pb=arm.pose.bones[bname]; pb.rotation_mode='XYZ'
for frame,ang in ((1,.35),(13,-.35),(25,.35)):
    arm.pose.bones['thigh.L'].rotation_euler[0]=ang; arm.pose.bones['thigh.L'].keyframe_insert('rotation_euler',frame=frame)
    arm.pose.bones['thigh.R'].rotation_euler[0]=-ang; arm.pose.bones['thigh.R'].keyframe_insert('rotation_euler',frame=frame)
    arm.pose.bones['upper_arm.L'].rotation_euler[0]=-ang*.7; arm.pose.bones['upper_arm.L'].keyframe_insert('rotation_euler',frame=frame)
    arm.pose.bones['upper_arm.R'].rotation_euler[0]=ang*.7; arm.pose.bones['upper_arm.R'].keyframe_insert('rotation_euler',frame=frame)
act.frame_range=(1,25); act.name='SNTF_Walk'

# Ground is not part of the character asset; export the character and rig only.
bpy.context.view_layer.objects.active=arm; arm.select_set(True)
bpy.ops.export_scene.gltf(filepath=OUT, export_format='GLB', export_apply=True, export_animations=True, export_skins=True, export_morph=False)
print('EXPORTED', OUT)
