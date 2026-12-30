"""python src/sheet.py <ids...>: one frame per subtitle phrase, for looking over a video"""
import re, subprocess, sys, os
r=os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
for v in sys.argv[1:]:
    h=open(f'{r}/videos/{v}/index.html',encoding='utf8').read()
    e=[float(x) for x in re.findall(r'\.set\("#cap-\d+", \{opacity:0\}, ([\d.]+)\)',h)]
    print(v,len(e),subprocess.run([sys.executable,f"{r}/src/look.py",v,",".join(f"{x-0.12:.2f}" for x in e)],capture_output=True,text=True).stdout.strip())
