import sys,trimesh,numpy as np,fast_simplification as fs
m=trimesh.load(sys.argv[1],process=False); c=m.split(only_watertight=False) if 0 else None
v,f=fs.simplify(m.vertices.astype(np.float32),m.faces.astype(np.int32),target_count=int(sys.argv[3])); g=trimesh.Trimesh(v,f); g.vertex_normals; print(len(f),g.bounds.round(2).tolist(),g.is_watertight); g.export(sys.argv[2])
