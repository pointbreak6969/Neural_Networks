"""python src/look.py <id> <t,t,...>  -> contact sheets in .cache/snap/<id>"""
import subprocess, sys, shutil, os
r=os.path.dirname(os.path.dirname(os.path.abspath(__file__))); v=sys.argv[1]
o=os.path.join(r,".cache","snap",v); shutil.rmtree(o,ignore_errors=True)
subprocess.run([shutil.which("npx"),"--no-install","hyperframes","snapshot","--no-end","--at",sys.argv[2],"-o",o],cwd=os.path.join(r,"videos",v),check=True,capture_output=True)
print(sorted(f for f in os.listdir(o) if f.endswith("jpg")))
