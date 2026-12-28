# Builds blender/heist-game.blend from the game's own models. Run: pip install bpy, then python tools/build_blend.py
import bpy,json,math,os,sys
from mathutils import Vector
R=os.path.join(os.path.dirname(os.path.abspath(__file__)),'..','public','assets')+'/';M=R+'models/';OUT=os.path.join(os.path.dirname(os.path.abspath(__file__)),'..','blender','heist-game.blend')
bpy.ops.wm.read_factory_settings(use_empty=True)
S1=bpy.context.scene;S1.name='1 Characters';S2=bpy.data.scenes.new('2 Vehicles');S3=bpy.data.scenes.new('3 World - Mumbai');S4=bpy.data.scenes.new('4 World - Swiss Alps');S5=bpy.data.scenes.new('5 World - Monaco');S6=bpy.data.scenes.new('6 The ship Solenne');S7=bpy.data.scenes.new('7 The auction house')
def use(s):bpy.context.window.scene=s if bpy.context.window else s
def sky(s,strength=.9,col=(.55,.68,.86)):
    w=bpy.data.worlds.new(s.name+' sky');s.world=w;w.use_nodes=True;nt=w.node_tree;bg=nt.nodes.get('Background') or nt.nodes.new('ShaderNodeBackground');bg.inputs[1].default_value=strength
    tc=nt.nodes.new('ShaderNodeTexCoord');sp=nt.nodes.new('ShaderNodeSeparateXYZ');cr=nt.nodes.new('ShaderNodeValToRGB');cr.color_ramp.elements[0].color=(.50,.66,.86,1);cr.color_ramp.elements[1].color=(.05,.17,.52,1);cr.color_ramp.elements[1].position=.75
    nt.links.new(tc.outputs['Generated'],sp.inputs[0]);nt.links.new(sp.outputs[2],cr.inputs[0]);nt.links.new(cr.outputs[0],bg.inputs[0])
    out=nt.nodes.get('World Output') or nt.nodes.new('ShaderNodeOutputWorld');nt.links.new(bg.outputs[0],out.inputs[0])
def link(s,o):s.collection.objects.link(o)
def sun(s):
    l=bpy.data.lights.new('Sun 3 pm','SUN');l.energy=6.5;l.color=(1,.89,.74);l.angle=math.radians(.6);o=bpy.data.objects.new('Sun 3 pm',l);d=Vector((-.66,-.5,.56));o.rotation_euler=d.to_track_quat('Z','Y').to_euler();link(s,o)
def cam(s,p,t,lens=40):
    c=bpy.data.cameras.new('Camera');c.lens=lens;c.clip_end=12000;o=bpy.data.objects.new('Camera '+s.name,c);o.location=p;o.rotation_euler=(Vector(t)-Vector(p)).to_track_quat('-Z','Y').to_euler();link(s,o);s.camera=o
def imp(f,s):
    bpy.context.window.scene=s;before=set(bpy.data.objects);bpy.ops.import_scene.gltf(filepath=f);return [o for o in bpy.data.objects if o not in before]
def coll(s,n,obs):
    c=bpy.data.collections.new(n);s.collection.children.link(c)
    for o in obs:
        for k in list(o.users_collection):k.objects.unlink(o)
        c.objects.link(o)
    return c
def mat(n,c,r=.8,m=0):
    x=bpy.data.materials.new(n);x.use_nodes=True;b=x.node_tree.nodes['Principled BSDF'];b.inputs['Base Color'].default_value=(*c,1);b.inputs['Roughness'].default_value=r;b.inputs['Metallic'].default_value=m;return x
def plane(s,n,size,m,z=0):
    me=bpy.data.meshes.new(n);h=size/2;me.from_pydata([(-h,-h,z),(h,-h,z),(h,h,z),(-h,h,z)],[],[(0,1,2,3)]);me.materials.append(m);o=bpy.data.objects.new(n,me);link(s,o);return o
def label(s,t,p,size=.3,rx=math.pi/2,rz=0,m=None):
    c=bpy.data.curves.new(t,'FONT');c.body=t;c.size=size;c.align_x='CENTER';o=bpy.data.objects.new('Label '+t,c);o.location=p;o.rotation_euler=(rx,0,rz);
    if m:c.materials.append(m)
    link(s,o)
ink=mat('Label',(.9,.86,.75),.6);floor=mat('Studio floor',(.16,.17,.17),.45)
for s in (S1,S2,S3,S4,S5,S6):
    sky(s,*((.9,) if s is not S4 else (.12,)));
    if s is not S4:sun(s)
    else:
        l=bpy.data.lights.new('Moon','SUN');l.energy=1.6;l.color=(.72,.82,1);l.angle=math.radians(.5);o=bpy.data.objects.new('Moon',l);o.rotation_euler=Vector((.60,-.64,.47)).to_track_quat('Z','Y').to_euler();link(s,o)
    s.render.engine='CYCLES';s.cycles.samples=24;s.cycles.use_denoising=True;s.render.resolution_x=1600;s.render.resolution_y=900;s.view_settings.view_transform='AgX';s.view_settings.look='AgX - Medium High Contrast';s.view_settings.exposure=.15;s.unit_settings.system='METRIC';s.cycles.max_bounces=5
# ---- 1 characters
plane(S1,'Floor',60,floor)
acts={}
import subprocess,tempfile
tmp=os.path.join(tempfile.mkdtemp(),'clips.glb');subprocess.run(['node',os.path.join(os.path.dirname(os.path.abspath(__file__)),'merge_clips.mjs'),tmp],check=True)
b=set(bpy.data.actions);obs=imp(tmp,S1)
for a in list(bpy.data.actions):
    if a not in b:n=a.name.split('_')[0];a.name=n;a.use_fake_user=True;acts[n]=a
for o in obs:bpy.data.objects.remove(o,do_unlink=True)
print('actions',len(acts),sorted(acts)[:5])
cast=[('Kabir, leader','kabir','idle-foldarms'),('Arjun, hacker','arjun','idle-a'),('Dev, driver','dev','idle-talkingphone'),('Vikram, fighter','vikram','fighting-idle'),('Sameer, climber','sameer','idle-a'),('Zoya, rider','zoya','idle-foldarms'),('Meera, medic','meera','idle-a'),('Tara, shooter','tara','idle-subtle'),('Truck guard','guard','fighting-idle'),('Police officer','cop','idle-a'),('Unknown caller','caller','idle-talkingphone')]
cast+=[('Inspector Rane','rane','idle-foldarms'),('Swiss officer','alpcop','idle-a'),('Special unit','riot','fighting-idle'),('Train guard','railguard','idle-a'),('Conductor','conductor','idle-subtle')]+[(f'Passer-by {i}',f'civ{i}','walk' if i%2 else 'idle-a') for i in range(1,7)]+[('Ship security','seaguard','idle-foldarms'),('Captain','captain','idle-subtle')]+[(f'Guest {i-6}',f'civ{i}','walk' if i%2 else 'idle-a') for i in range(7,12)]
for i,(n,f,a) in enumerate(cast):
    obs=imp(M+'characters/'+f+'.glb',S1);arm=next(o for o in obs if o.type=='ARMATURE');nm=n.split(',')[0];arm.name=nm
    for o in obs:
        if o.type=='MESH' and o.parent!=arm and not o.vertex_groups:bpy.data.objects.remove(o,do_unlink=True)
    obs=[o for o in obs if o.name in bpy.data.objects] if False else [o for o in bpy.data.objects if o==arm or o.parent==arm]
    coll(S1,n,obs);X=(i%11-5)*1.05;Y=2.6*(i//11);arm.location=(X,Y,0)
    ad=arm.animation_data or arm.animation_data_create();ad.action=acts.get(a) or next(iter(acts.values()))
    try:
        if ad.action_suitable_slots:ad.action_slot=ad.action_suitable_slots[0]
    except Exception as e:print(e)
    arm.show_in_front=False;arm.hide_render=True;label(S1,n,(X,Y-.75,.02),.15,0,0,ink)
S1.frame_start=1;S1.frame_end=72;S1.frame_set(12);cam(S1,(0,-10.4,1.75),(0,0,.92),30)
# ---- 2 vehicles
plane(S2,'Floor',200,floor)
veh=[('red_coupe','Red coupe',-12,0),('pickup','Pickup',-8,0),('blue_bike','Blue superbike',-5,0),('rickshaw','Auto-rickshaw',-2.6,0),('armoured_truck','Armoured truck',1.6,1),('police_suv','Police SUV',5.8,0),('police_sedan','Police sedan',9,0),('cargo_truck','Cargo truck',-13.5,10),('escort_suv','Escort SUV',-8.6,9),('hatchback','Hatchback',-4.8,9),('van','Van',9,9),('speedboat','Speedboat',-9.6,-8.5),('jetski','Jet ski',-5,-9),('police_boat','Police boat',7.6,-8.6),('steel_case','Steel case',4.4,-4.6),('train_engine','Night train engine',-24,-60),('train_coach','Night train coach',-17,-60),('train_secure','Night train secure coach',-10,-60),('freight_wagon','Freight wagon',-3,-60),('helicopter','Police helicopter',8,-60),('airliner','Airliner',0,46)]
for f,n,x,y in veh:
    obs=imp(M+'vehicles/'+f+'.glb',S2);roots=[o for o in obs if o.parent is None or o.parent not in obs];e=bpy.data.objects.new(n,None);link(S2,e)
    for o in roots:o.parent=e
    coll(S2,n,obs+[e]);e.location=(x,y,2.95 if f=='airliner' else 0);e.rotation_euler=(0,0,math.radians(28 if f not in('airliner','armoured_truck') and not f.startswith(('train','freight')) else 0))
    label(S2,n,(x,y-(24 if f=='airliner' else 13.5 if f.startswith(('train','freight')) else 7 if f=='helicopter' else 5.4 if f in('cargo_truck','police_boat') else 3.6),.02),.2,0,0,ink)
cam(S2,(-2,-28,8.4),(-1.2,0,.6),27)
# ---- 3 world
j=json.load(open(R+'data/route.json'));P=j['pts'];st=j['step']
for n,s0 in (('marine_drive',360),('sea_link',11880)):
    obs=imp(M+f'world/{n}.glb',S3);p=P[s0//st];nm={'marine_drive':'Marine Drive','sea_link':'Bandra-Worli Sea Link'}[n];coll(S3,nm,obs)
    for o in obs:
        if o.parent is None:o.location=(p[0],-p[1],0)
sea=mat('Arabian Sea',(.012,.075,.09),.12);nt=sea.node_tree;b=nt.nodes['Principled BSDF'];nz=nt.nodes.new('ShaderNodeTexNoise');nz.inputs['Scale'].default_value=.12;nz.inputs['Detail'].default_value=8;bp=nt.nodes.new('ShaderNodeBump');bp.inputs['Strength'].default_value=.55;bp.inputs['Distance'].default_value=1.2;tc=nt.nodes.new('ShaderNodeTexCoord');nt.links.new(tc.outputs['Object'],nz.inputs['Vector']);nt.links.new(nz.outputs[0],bp.inputs['Height']);nt.links.new(bp.outputs[0],b.inputs['Normal'])
o=plane(S3,'Arabian Sea',30000,sea);mx=sum(p[0] for p in P)/len(P);my=-sum(p[1] for p in P)/len(P);o.location=(mx,my,0)
cu=bpy.data.curves.new('Route centreline (OpenStreetMap)','CURVE');cu.dimensions='3D';sp=cu.splines.new('POLY');pts=P[::3];sp.points.add(len(pts)-1)
for q,p in zip(sp.points,pts):q.co=(p[0],-p[1],30,1)
cu.bevel_depth=3;cu.materials.append(mat('Route line',(.95,.5,.05)));ro=bpy.data.objects.new('Route centreline (OpenStreetMap)',cu);link(S3,ro);ro.hide_render=True
for k,n in {'coast':'Coastal Road start','tunA':'Tunnel south','tunB':'Tunnel north','haji':'Haji Ali','worli':'Worli','link':'Sea Link start','linkEnd':'Unfinished northern bridge'}.items():
    p=P[min(len(P)-1,round(j['marks'][k]/st))];e=bpy.data.objects.new(n,None);e.empty_display_size=60;e.location=(p[0],-p[1],10);e.show_name=True;link(S3,e)
def at(s,x,z):
    i=s//st;a=Vector((P[i][0],-P[i][1],0));d=Vector((P[i+1][0]-P[i-1][0],-(P[i+1][1]-P[i-1][1]),0)).normalized();r=Vector((d.y,-d.x,0));return a+r*x+Vector((0,0,z)),d
red=bpy.data.objects['Red coupe'];tr=bpy.data.objects['Armoured truck']
for src,s,x in ((red,760,0),(tr,800,3.6),(bpy.data.objects['Blue superbike'],770,-3.4)):
    c=next(k for k in src.users_collection);e=bpy.data.objects.new(c.name+' on the road',None);e.instance_type='COLLECTION';e.instance_collection=c;p,d=at(s,x,5);ang=math.atan2(d.y,d.x)+math.pi/2;inv=-src.rotation_euler.z;import mathutils
    m=mathutils.Matrix.Translation(p)@mathutils.Matrix.Rotation(ang+inv,4,'Z')@mathutils.Matrix.Translation(-src.location);e.matrix_world=m;link(S3,e)
p,_=at(742,-3.5,8.2);t,_=at(830,2,6);cam(S3,p,t,32)
cp=bpy.data.cameras.new('Sea Link view');cp.lens=30;cp.clip_end=12000;co=bpy.data.objects.new('Camera Sea Link',cp);p,_=at(12560,-150,58);t,_=at(12930,0,32);co.location=p;co.rotation_euler=(t-p).to_track_quat('-Z','Y').to_euler();link(S3,co)
# ---- 4 world: the lake road at Sisikon
obs=imp(M+'world/axenstrasse.glb',S4);coll(S4,'Axenstrasse at Sisikon',obs)
lake=mat('Lake Uri',(.006,.014,.028),.1);la=plane(S4,'Lake Uri',14000,lake);la.location=(0,0,-8.2)
jA=json.load(open(R+'data/route_alps.json'));PA=jA['pts'];o0=PA[924];cu=bpy.data.curves.new('Axenstrasse centreline (OpenStreetMap)','CURVE');cu.dimensions='3D';sp=cu.splines.new('POLY');pts=PA[::3];sp.points.add(len(pts)-1)
for q,p in zip(sp.points,pts):q.co=(p[0]-o0[0],-(p[1]-o0[1]),25,1)
cu.bevel_depth=2;cu.materials.append(bpy.data.materials['Route line']);ro=bpy.data.objects.new('Axenstrasse centreline (OpenStreetMap)',cu);link(S4,ro);ro.hide_render=True
cam(S4,(16,150,16),(2,-60,4),28)
# ---- 5 world: Port Hercule in the morning
obs=imp(M+'world/port_hercule.glb',S5);coll(S5,'Port Hercule',obs)
med=mat('Mediterranean Sea',(.01,.05,.085),.1);nt=med.node_tree;b=nt.nodes['Principled BSDF'];nz=nt.nodes.new('ShaderNodeTexNoise');nz.inputs['Scale'].default_value=.14;nz.inputs['Detail'].default_value=8;bp=nt.nodes.new('ShaderNodeBump');bp.inputs['Strength'].default_value=.5;tc=nt.nodes.new('ShaderNodeTexCoord');nt.links.new(tc.outputs['Object'],nz.inputs['Vector']);nt.links.new(nz.outputs[0],bp.inputs['Height']);nt.links.new(bp.outputs[0],b.inputs['Normal'])
zb=min((o.matrix_world@Vector(c)).z for o in obs if o.type=='MESH' and o.name.startswith('Quay paving') for c in o.bound_box);se=plane(S5,'Mediterranean Sea',12000,med);se.location=(0,0,zb-2.3)
jM=json.load(open(R+'data/route_monaco.json'));PM=jM['pts'];o0=PM[437];cu=bpy.data.curves.new('Basse Corniche centreline (OpenStreetMap)','CURVE');cu.dimensions='3D';sp=cu.splines.new('POLY');pts=PM[::3];sp.points.add(len(pts)-1)
for q,p in zip(sp.points,pts):q.co=(p[0]-o0[0],-(p[1]-o0[1]),25,1)
cu.bevel_depth=2;cu.materials.append(bpy.data.materials['Route line']);ro=bpy.data.objects.new('Basse Corniche centreline (OpenStreetMap)',cu);link(S5,ro);ro.hide_render=True
# ---- 6 the ship, with boats in its wake. Three cameras: outside, kitchen, auction hall
obs=imp(M+'vehicles/cruise_ship.glb',S6);coll(S6,'Solenne',obs);se=plane(S6,'Sea around the ship',3000,med);se.location=(0,0,0)
for src,x,y,a in (('Speedboat',-6,76,0),('Jet ski',5,86,6),('Police boat',24,52,-8)):
    q=bpy.data.objects[src];c=next(k for k in q.users_collection);e=bpy.data.objects.new(src+' at sea',None);e.instance_type='COLLECTION';e.instance_collection=c;import mathutils
    e.matrix_world=mathutils.Matrix.Translation((x,y,0))@mathutils.Matrix.Rotation(math.radians(a)-q.rotation_euler.z,4,'Z')@mathutils.Matrix.Translation(-q.location);link(S6,e)
cam(S5,(-640,210,52),(60,-190,52),30)
cam(S6,(58,92,17),(0,-8,6),30)
for n,p,w in (('Hall front',(0,-19,8.2),700),('Hall back',(0,-7,8.2),700),('Lobby',(0,20,8.2),500),('Kitchen',(0,41,4.4),200),('Strongroom',(0,-3,4.4),140)):
    l=bpy.data.lights.new('Room light '+n,'POINT');l.energy=w;l.color=(1,.86,.66);l.shadow_soft_size=.9;o=bpy.data.objects.new('Room light '+n,l);o.location=p;link(S6,o)
for n,p,t in (('Kitchen',(0,49.6,3.3),(0,30,2.9)),('Auction hall',(0,6,7),(0,-24,6.4))):
    c=bpy.data.cameras.new(n);c.lens=20;c.clip_end=3000;o=bpy.data.objects.new('Camera '+n,c);o.location=p;o.rotation_euler=(Vector(t)-Vector(p)).to_track_quat('-Z','Y').to_euler();link(S6,o)
# ---- 7 Harcourt & Vane in London: the front, the saleroom, the viewing room, the strongroom
sky(S7,.3)
obs=imp(M+'world/auction_house.glb',S7);coll(S7,'Harcourt & Vane',obs);next(o for o in obs if o.name.startswith('Outside')).location.x+=70 # the shell stands beside the rooms, so that both can be seen
pv=plane(S7,'Wet street',110,mat('Wet asphalt',(.02,.02,.022),.18));pv.location=(142,0,-.05)
cam(S7,(116,34,2.4),(82,0,5.5),32)
for n,p,w in (('Gallery',(0,2,4.2),500),('Viewing room',(5,23,4.2),500),('Saleroom front',(3,-26,4.2),600),('Saleroom back',(3,-14,4.2),600),('Entrance',(9,0,4.2),400),('Strongroom',(3,-16.5,-1),160),('Camera room',(0,6,-1),120)):
    l=bpy.data.lights.new('Room light '+n,'POINT');l.energy=w;l.color=(1,.86,.66);l.shadow_soft_size=.6;o=bpy.data.objects.new('Room light '+n,l);o.location=p;link(S7,o)
for n,p,t in (('Saleroom',(3,-10,2.6),(3,-31,2)),('Viewing room',(-2,29,2.4),(6,22.5,1.8)),('Strongroom',(-.5,-13,-2.4),(4,-17,-2.9)),('Gallery',(0,12.5,2.4),(0,-9,2.1))):
    c=bpy.data.cameras.new(n+' ');c.lens=20;c.clip_end=1000;o=bpy.data.objects.new('Camera '+n+' ',c);o.location=p;o.rotation_euler=(Vector(t)-Vector(p)).to_track_quat('-Z','Y').to_euler();link(S7,o)
for tx,b in (('How to use this file','Seven scenes, chosen from the scene menu at the top right of Blender:\n1 Characters, 2 Vehicles, 3 World - Mumbai, 4 World - Swiss Alps,\n5 World - Monaco, 6 The ship Solenne, 7 The auction house.\n\nSet the viewport to Material Preview (Z, then 2) to see textures.\n\nCredits\nRoad map (c) OpenStreetMap contributors, ODbL. Building shapes are original, not surveyed.\nThe Worli stretch between 18.985 N and 19.013 N is approximated.\nThe last bends into Villefranche are replaced by a straight road.\nCoupe: "Car Concept" (c) Darmstadt Graphics Group, CC BY 4.0, simplified and recoloured.\nPeople: MakeHuman, CC0, original faces. Motion: Mesh2Motion, CC0.\n'),):
    x=bpy.data.texts.new(tx);x.write(b)
bpy.ops.file.pack_all();bpy.context.window.scene=S1
bpy.ops.wm.save_as_mainfile(filepath=OUT,compress=True);print('SAVED',os.path.getsize(OUT)/1e6)
for s in (S1,S2,S3,S4,S5,S6,S7):print(s.name,len(s.objects))
