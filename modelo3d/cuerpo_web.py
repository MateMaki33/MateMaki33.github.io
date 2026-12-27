# Exporta el modelo web: figura + órganos por sistema. blender -b -P cuerpo_web.py -- salida.glb
import sys,os,re,math
KIT="C:/Users/User/Desktop/kit_videos3d/"
sys.path.insert(0,KIT+"cine"); os.environ.setdefault("PROY",os.path.dirname(os.path.abspath(__file__)).replace("\\","/"))
sys.dont_write_bytecode=True
from lib import *
OUT=sys.argv[sys.argv.index("--")+1]
bpy.ops.wm.read_factory_settings(use_empty=True); s=bpy.context.scene
def low(o,tris,weld=.0004):
    b=bmesh.new(); b.from_mesh(o.data); bmesh.ops.remove_doubles(b,verts=b.verts,dist=weld); bmesh.ops.triangulate(b,faces=b.faces); b.to_mesh(o.data); b.free()
    n=len(o.data.polygons)
    if n>tris:
        bpy.context.view_layer.objects.active=o; m=o.modifiers.new("D",'DECIMATE'); m.ratio=tris/n
        dg=bpy.context.evaluated_depsgraph_get(); me=bpy.data.meshes.new_from_object(o.evaluated_get(dg)); o.modifiers.clear(); o.data=me
    return o
def clean(o,name):
    o.name=name; o.data.name=name
    if o.data.shape_keys: o.shape_key_clear()
    for a in [a.name for a in o.data.attributes if a.name not in("position",".edge_verts",".corner_vert",".corner_edge","sharp_face")]:
        try:o.data.attributes.remove(o.data.attributes[a])
        except Exception: pass
    o.data.materials.clear(); o.data.materials.append(bpy.data.materials.get(name) or bpy.data.materials.new(name)); o.data.shade_smooth(); return o
BV=None
def dentro(o,mm=.005,solo=None):
    """Mete bajo la piel lo que asome."""
    n=0
    for v in o.data.vertices:
        if solo and not solo(v.co): continue
        p,nn,_,_=BV.find_nearest(v.co)
        if p and (v.co-p).dot(nn)>-mm: v.co=p-nn*mm; n+=1
    print("@@ dentro",o.name,n)
def cabeza(obs):
    for o in obs:
        for v in o.data.vertices:
            w=min(max((v.co.z-1.47)/.07,0),1); w=w*w*(3-2*w); t=Vector((v.co.x*.88,.030+(v.co.y-.02)*.88,1.606+(v.co.z-1.64)*.88)); v.co=v.co.lerp(t,w)
def fundir(o,vox=.0011):
    """Une las láminas sueltas en una superficie cerrada y la suaviza."""
    bpy.context.view_layer.objects.active=o
    if o.data.shape_keys: o.shape_key_clear()
    m=o.modifiers.new("S",'SOLIDIFY'); m.thickness=.0022; m.offset=-1
    m=o.modifiers.new("R",'REMESH'); m.mode='VOXEL'; m.voxel_size=vox
    m=o.modifiers.new("L",'SMOOTH'); m.factor=.5; m.iterations=4
    dg=bpy.context.evaluated_depsgraph_get(); me=bpy.data.meshes.new_from_object(o.evaluated_get(dg)); o.modifiers.clear(); o.data=me
    # solo la cáscara exterior: fuera lo que queda encerrado
    from mathutils.bvhtree import BVHTree as B
    t=B.FromPolygons([v.co for v in me.vertices],[p.vertices[:] for p in me.polygons]); c=sum((v.co for v in me.vertices),Vector())/len(me.vertices)
    b=bmesh.new(); b.from_mesh(me); q=[]
    for f in b.faces:
        p=f.calc_center_median(); d=(p-c).normalized(); vis=False
        for k in (Vector((0,0,0)),Vector((.5,0,0)),Vector((-.5,0,0)),Vector((0,.5,0)),Vector((0,-.5,0)),Vector((0,0,.5)),Vector((0,0,-.5))):
            e=(d+k).normalized()
            if t.ray_cast(p+f.normal*.0004+e*.0004,e)[0] is None: vis=True; break
        if not vis: q.append(f)
    bmesh.ops.delete(b,geom=q,context='FACES'); b.to_mesh(me); b.free(); print("@@ fundido",o.name,len(me.polygons))
def org(name,rx,tris,no=None,fit=True):
    obs=load(rx=rx)
    if no:
        for o in [o for o in obs if re.search(no,o.name)]: obs.remove(o); bpy.data.objects.remove(o)
    print("@@",name,len(obs))
    if fit: fitza(obs)
    if name in("neuro_cerebro","neuro_cerebelo","neuro_medula"): cabeza(obs)
    q=join(obs,name)
    if name in("neuro_cerebro","neuro_cerebelo"): fundir(q)
    q=low(q,tris)
    if name in("neuro_nervios","cardio_arterias","cardio_venas","neuro_cerebro","neuro_cerebelo"): dentro(q)
    return clean(q,name)
# ── piel
with bpy.data.libraries.load(AST+"cuerpo.blend") as (a,b): b.objects=["CuerpoPie"]
o=b.objects[0]; s.collection.objects.link(o); o.location=(0,0,0)
if o.data.shape_keys: o.shape_key_clear()
from mathutils.bvhtree import BVHTree
BV=BVHTree.FromPolygons([v.co.copy() for v in o.data.vertices],[p.vertices[:] for p in o.data.polygons])
clean(low(o,26000),"piel")
# ── neuro
org("neuro_cerebro",r"(gyrus|gyri|Gyrus|pole|Insula|parietal lobule|sulc|Cuneus|Precuneus|Lateral occipital|Paracentral)",32000,no=r"^ |Posterior transverse coll|unterior|tentor")
org("neuro_cerebelo",r"^(Superior semilunar|Inferior semilunar|Gracile lobule|Biventral|Tonsil of cer|Anterior quadr|Posterior quadr|Central lobule|Wing of central)",4000)
org("neuro_medula",r"^(White matter of spinal cord|Medulla oblongata\.|Pons\.|Midbrain\.)",4500)
org("neuro_nervios",r"^(Sciatic|Tibial|Common fibular|Deep fibular|Superficial fibular|Femoral|Median|Ulnar|Radial|Musculocutaneous|Axillary|Intercostal|Saphenous|Posterior cord|Lateral cord|Medial cord|Superficial branch of radial|Deep branch of radial|Anterior root of spinal|Proper palmar dig|Common palmar dig|Sural|Lateral plantar|Medial plantar)( nerves?| nerve.*|.*)\.[lr]$",26000,no=r"arter|vein|node|muscle")
# ── cardio
org("cardio_corazon",r"^((Left|Right) (ventricle|atrium)|Ascending aorta|Pulmonary trunk|Bifurcation of pulmonary trunk)$",11000)
org("cardio_coronarias",r"^(Anterior interventricular artery|Right coronary artery|Left coronary artery|.*[Cc]ircumflex.*left coronary.*)$",4500)
VA=r"^(Aortic arch|Thoracic aorta|Abdominal aorta|Brachiocephalic trunk|(Left|Right) (common carotid|subclavian|renal|pulmonary) artery|((Internal|External) carotid|Axillary|Brachial|Radial|Ulnar|Common iliac|External iliac|Internal iliac|Femoral|Popliteal|Anterior tibial|Posterior tibial|Fibular|Deep femoral|Superficial temporal|Facial) artery\.[lr]|Superior mesenteric artery)$"
org("cardio_arterias",VA,17000)
VV=r"^(Superior vena cava|Inferior vena cava.*|(Left|Right) (brachiocephalic|subclavian|renal) vein|(Internal jugular|Axillary|Common iliac|External iliac|Femoral|Popliteal|Great saphenous|Small saphenous) vein\.[lr])$"
org("cardio_venas",VV,9000)
# ── respiratorio
org("resp_pulmones",r"^(Superior|Inferior|Middle) lobe of (left|right) lung$",13000)
org("resp_via",r"^(Trachea|.*(main|lobar) bronchus|Epiglottis|Laryngopharynx|.*(Thyroid|Cricoid) cartilage)$",5500)
# ── digestivo
org("dig_higado",r"^Liver$",5000); org("dig_vesicula",r"^(Gallbladder|Bile duct)$",700)
org("dig_estomago",r"^(Stomach|Oesophagus)$",5500); org("dig_pancreas",r"^Pancreas$",2000)
org("dig_delgado",r"^(Duodenum|Jejunum|Ileum)$",11000)
org("dig_colon",r"^(Ascending colon|Transverse colon|Descending colon|Sigmoid colon|C[ae]+cum|Rectum|Vermiform appendix)$",11000)
org("dig_bazo",r"^Spleen$",1000)
# ── urinario
org("uro_rinones",r"^Kidney\.",5000); org("uro_via",r"^(Ureter\.|Urinary bladder|Renal pelvis\.)",4500)
# ── ORL
org("orl_garganta",r"^(Tongue|Oropharynx|Nasopharynx|Palatine tonsil\.[lr]|Soft palate|Uvula.*|Mucosa of nasal cavity)$",5000)
# ── esqueleto (Human Base Meshes): cada hueso sigue el segmento de la figura
with bpy.data.libraries.load(KIT+"assets/human-base-meshes-bundle-v1.4.1/human_base_meshes_bundle.blend") as (a,b): b.objects=[n for n in a.objects if n.startswith("GEO-skeletion")]
bones=list(b.objects)
for o in bones: s.collection.objects.link(o)
bpy.context.view_layer.update(); dg=bpy.context.evaluated_depsgraph_get()
r=np.load(AST+"rig.npz"); J={str(k):(np.array(p[0]),np.array(p[1])) for k,p in zip(r["names"],r["J"])}
X0=-7.4105
SK=dict(bra=((.185,.0,1.435),(.345,-.005,1.165)),ant=((.345,-.005,1.165),(.425,-.055,.945)),man=((.425,-.055,.945),(.435,-.09,.79)),
 mus=((.10,-.01,.925),(.105,-.005,.485)),pie=((.105,-.005,.485),(.125,.0,.08)),p=((.125,.0,.08),(.135,-.12,.015)))
def seg(nm):
    n=nm.lower()
    if "humerus" in n: return "bra"
    if "radius" in n or "ulna" in n: return "ant"
    if re.search(r"hand|index|middle\.(middle|ring|little)|\.(little|ring|thumb|middle)\.[lr]$",n): return "man"
    if "femur" in n or "patella" in n: return "mus"
    if "tibula" in n or "fibula" in n: return "pie"
    if re.search(r"foot|metatarsal|distal\.\d|proximal\.\d|middle\.\d",n): return "p"
    return None
new=[]
for o in bones:
    me=bpy.data.meshes.new_from_object(o.evaluated_get(dg)); me.transform(o.matrix_world); n=len(me.vertices); v=np.empty(n*3); me.vertices.foreach_get("co",v); v=v.reshape(-1,3); v[:,0]-=X0
    k=seg(o.name)
    if k:
        sd=1 if v[:,0].mean()>0 else -1; a,b_=[np.array(q) for q in SK[k]]; c,d=J[k+"L"]; c=c.copy(); d=d.copy()
        u=Vector(b_-a); w=Vector(d-c); q=np.array(u.rotation_difference(w).to_matrix()); sc=w.length/u.length; v[:,0]*=sd; ax=np.array(u.normalized())
        y=v-a; al=(y@ax)[:,None]*ax; y=(y-al)*.95+al*sc; v=y@q.T+c; v[:,0]*=sd
    else:
        # tronco: altura por tramos; cráneo dentro de la cabeza
        z=v[:,2]; v[:,2]=np.interp(z,[.85,.925,1.035,1.48,1.548,1.762],[.835,.90,1.005,1.405,1.475,1.675])
        f=np.interp(z,[.85,1.0,1.2,1.45,1.55,1.7],[.93,.93,.93,.93,.92,.92]); v[:,0]*=f; v[:,1]=(v[:,1]+.0)*f+np.interp(z,[.85,1.1,1.4,1.55],[.035,.035,.035,.03])
        if 'skull' in o.name: v[:,1]+=.018
    me.vertices.foreach_set("co",v.ravel()); me.update(); q=bpy.data.objects.new("b",me); s.collection.objects.link(q); q["sk"]="skull" in o.name; new.append((o.name,q))
for o in bones: bpy.data.objects.remove(o)
sp=[q for n,q in new if "spine" in n or "sacral" in n or "coccy" in n]; al=[q for n,q in new if q not in sp]
hu=low(join(al,"musc_huesos"),42000); dentro(hu,.002,lambda c:c.z<.12 or (abs(c.x)>.33 and c.z<.95)); clean(hu,"musc_huesos"); clean(low(join(sp,"musc_columna"),11000),"musc_columna")
for o in list(s.objects):
    if o.type!='MESH' : bpy.data.objects.remove(o); continue
    lo,hi=bbox([o]); print("@@",o.name,len(o.data.polygons),[round(x,2) for x in lo],[round(x,2) for x in hi])
bpy.ops.wm.save_as_mainfile(filepath=OUT.replace(".glb",".blend"))
bpy.ops.export_scene.gltf(filepath=OUT,export_format='GLB',export_apply=False,export_texcoords=False,export_normals=True,export_animations=False,export_yup=True)
