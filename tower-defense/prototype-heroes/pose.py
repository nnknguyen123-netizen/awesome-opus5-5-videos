import sys,json,struct,numpy as np
def load(f):
    b=open(f,'rb').read(); n=struct.unpack('<I',b[12:16])[0]; return json.loads(b[20:20+n]),b[28+n:]
def q2m(q):
    x,y,z,w=q; return np.array([[1-2*(y*y+z*z),2*(x*y-z*w),2*(x*z+y*w)],[2*(x*y+z*w),1-2*(x*x+z*z),2*(y*z-x*w)],[2*(x*z-y*w),2*(y*z+x*w),1-2*(x*x+y*y)]])
def acc(j,bin,i):
    a=j['accessors'][i]; v=j['bufferViews'][a['bufferView']]; o=v.get('byteOffset',0)+a.get('byteOffset',0); n={'SCALAR':1,'VEC3':3,'VEC4':4}[a['type']]; t={5126:'<f4',5122:'<i2',5120:'i1'}[a['componentType']]; x=np.frombuffer(bin,t,a['count']*n,o).reshape(-1,n).astype(float); return x/{'<f4':1,'<i2':32767,'i1':127}[t]
def pose(j,bin,name,t):
    N=j['nodes']; T=[np.array(x.get('translation',[0,0,0]),float) for x in N]; R=[np.array(x.get('rotation',[0,0,0,1]),float) for x in N]
    if name:
        a=[a for a in j['animations'] if a['name']==name][0]
        for c in a['channels']:
            s=a['samplers'][c['sampler']]; tt=acc(j,bin,s['input'])[:,0]; v=acc(j,bin,s['output']); k=min(np.searchsorted(tt,t),len(tt)-1)
            if c['target']['path']=='rotation': R[c['target']['node']]=v[k]
            if c['target']['path']=='translation': T[c['target']['node']]=v[k]
    par={c:i for i,x in enumerate(N) for c in x.get('children',[])}; W={}
    def fk(i):
        if i not in W:
            M=np.eye(4); M[:3,:3]=q2m(R[i]); M[:3,3]=T[i]; W[i]=fk(par[i])@M if i in par else M
        return W[i]
    return {N[i].get('name'):fk(i) for i in range(len(N))}
if __name__=='__main__':
  D=sys.argv[1]
  for f,n,t in [('combat-ranged','Ranged_Bow_Draw',1.2),('combat-ranged','Ranged_Bow_Aiming_Idle',.5),('combat-ranged','Ranged_Bow_Idle',.5),('combat-ranged','Ranged_Bow_Draw_Up',1.2),('combat-ranged','Ranged_Magic_Spellcasting_Long',1.),('combat-ranged','Ranged_Magic_Raise',1.),('combat-ranged','Ranged_2H_Aiming',.5),('combat-melee','Melee_2H_Idle',.5),('combat-melee','Melee_2H_Attack_Stab',.7),('combat-melee','Melee_Blocking',.5),('general','Idle_A',.5)]:
    j,b=load(D+f'/rig-medium-{f}.glb'); P=pose(j,b,n,t); print(n,*[(k,P[k][:3,3].round(2).tolist(),'Y',P[k][:3,1].round(2).tolist(),'Z',P[k][:3,2].round(2).tolist()) for k in ('handslot.l','handslot.r')])
