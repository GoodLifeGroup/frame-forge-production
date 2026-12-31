"""Local source check. No paid services, publication, or external media."""
from pathlib import Path
import subprocess,sys
root=Path(__file__).resolve().parents[1]
checks=[['npm','test'],['node','stylelab/test.cjs'],*[['python3',f'tests/{x}.py'] for x in ['style_routes','portable','format_plan','voiceover_plan','workbench']]]
if '--working' not in sys.argv:checks.append(['python3','tests/public_release.py'])
for args in checks:
 print('CHECK',*args,flush=True)
 subprocess.run(args,cwd=root,check=True)
print('PASS: selected technical checks; creative approval remains pending.')
