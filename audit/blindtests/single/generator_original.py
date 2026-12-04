import json, math, os, random, hashlib
from pathlib import Path
p = Path(os.environ['work'])
rng = random.SystemRandom()
G=6.67430e-11; c=299792458
mass=10**rng.uniform(28.3,29.3)
radius=rng.uniform(20000,50000)
rs=2*G*mass/c**2
assert rs < radius and radius < 200000
z=lambda r: 1/math.sqrt(1-rs/r)-1
profile=[]
for i,r in enumerate([200000,350000,600000],1):
 for line in ['A','B']:
  profile.append({'profile_id':'P','point_id':str(i),'r_m':r,'line_id':line,'z':z(r),'sigma_z':0})
surface=[{'case_id':'S','line_id':line,'z':z(radius),'sigma_z':0} for line in ['A','B']]
input={'schema':'ciq-irp-1.4','mode':'profile','synthetic':True,'metadata':{'receiver':'infinity'},'settings':{'anchor':'A','g_si':None,'samples':0},'profile':profile,'surface':surface}
truth={'M_kg':mass,'R_m':radius,'GM_m3_s2':G*mass,'G_si':G,'rs_m':rs}
for name, data in [('input.json',input),('control.json',truth)]:
 (p/name).write_text(json.dumps(data,indent=2)+'\n')
for name in ['control.json','input.json']:
 print(name,'sha256',hashlib.sha256((p/name).read_bytes()).hexdigest())
print('work',p)
print('SYNTHETIC INPUT ONLY:',json.dumps(input))
