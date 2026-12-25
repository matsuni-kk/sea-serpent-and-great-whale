# Blender(背景モード)でGLBを読み込み、指定した動きの1コマを絵にする。使い方:
#  Blender -b --factory-startup --python 見る.py -- <幅x高さ> <出力.png> <GLB> <動きの名前> <秒> <向き(度。0=正面)> <見下ろし(度)> [寄り] [次の組…]
import bpy,sys,math,mathutils as mu
a=sys.argv[sys.argv.index('--')+1:];W,H=map(int,a[0].split('x'));a=a[1:]
def shot(out,glb,clip,sec,az,el,zoom):
    bpy.ops.wm.read_factory_settings(use_empty=True);s=bpy.context.scene;bpy.ops.import_scene.gltf(filepath=glb);s.render.fps=30
    ob=list(s.objects);names=[]
    for o in ob:
        d=o.animation_data
        if not d: continue
        acts={t.name:(t.strips[0].action,t.strips[0].action_slot) for t in d.nla_tracks if t.strips};names+=list(acts);d.use_nla=False;k=next((x for x in acts if x.split('_')[0]==clip or x==clip),None)
        if k: d.action,d.action_slot=acts[k] # 部品ごとの節では、1つの動きに物の数だけ枠があるので、自分の枠を選ぶ
    print('動き',sorted(set(names)),'材質',[m.name for m in bpy.data.materials][:8],'面',sum(len(o.data.polygons) for o in ob if o.type=='MESH'));s.frame_set(int(float(sec)*30));dg=bpy.context.evaluated_depsgraph_get();lo=[1e9]*3;hi=[-1e9]*3
    for o in ob:
        if o.type!='MESH' or o.name.startswith('Icosphere'): continue
        e=o.evaluated_get(dg);m=e.to_mesh();n=len(m.vertices)
        for v in list(m.vertices)[::max(1,n//6000)]:
            p=e.matrix_world@v.co
            for i in range(3): lo[i]=min(lo[i],p[i]);hi[i]=max(hi[i],p[i])
        e.to_mesh_clear()
    c=mu.Vector([(x+y)/2 for x,y in zip(lo,hi)]);r=max(1e-3,(mu.Vector(hi)-mu.Vector(lo)).length/2);print('範囲',[round(x,1) for x in lo],[round(x,1) for x in hi])
    A=math.radians(float(az));E=math.radians(float(el));d=mu.Vector((math.sin(A)*math.cos(E),math.cos(A)*math.cos(E),math.sin(E))) # glTFの前(-z)は、Blenderでは+y
    cam=bpy.data.objects.new('cam',bpy.data.cameras.new('cam'));s.collection.objects.link(cam);s.camera=cam;cam.data.lens=50;cam.data.clip_end=r*50;cam.data.clip_start=r/100;cam.location=c+d*r*2.9/float(zoom);cam.rotation_euler=(-d).to_track_quat('-Z','Y').to_euler()
    for e,rx,rz in((3.2,50,math.degrees(-A)+215),(1.1,65,math.degrees(-A)+20)): l=bpy.data.objects.new('sun',bpy.data.lights.new('sun','SUN'));l.data.energy=e;l.data.angle=.1;l.rotation_euler=(math.radians(rx),0,math.radians(rz));s.collection.objects.link(l)
    w=bpy.data.worlds.new('w');s.world=w;w.use_nodes=True;w.node_tree.nodes['Background'].inputs[0].default_value=(.30,.33,.38,1);w.node_tree.nodes['Background'].inputs[1].default_value=.9
    ids=[e.identifier for e in s.render.bl_rna.properties['engine'].enum_items] if hasattr(s.render.bl_rna.properties['engine'],'enum_items') else [];
    for e in('BLENDER_EEVEE','BLENDER_EEVEE_NEXT'):
        try: s.render.engine=e;break
        except TypeError: pass
    s.view_settings.view_transform='AgX';s.render.resolution_x=W;s.render.resolution_y=H;s.render.filepath=out;s.render.image_settings.file_format='PNG';bpy.ops.render.render(write_still=True);print('描いた',out)
while len(a)>=6:
    n=7 if len(a)>6 and a[6].replace('.','',1).isdigit() else 6;shot(*(a[:6]+[a[6] if n==7 else 1]));a=a[n:]
