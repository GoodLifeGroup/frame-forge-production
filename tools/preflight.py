"""Local source check. No paid services, publication, or external media."""
from pathlib import Path
import subprocess,sys
root=Path(__file__).resolve().parents[1]
checks=[['npm','test'],['node','stylelab/test.cjs'],*[['python3',f'tests/{x}.py'] for x in ['style_routes','portable','format_plan','voiceover_plan','workbench']]]
checks.extend([[sys.executable,'tools/check_route_registry.py'],[sys.executable,'-m','unittest','discover','-s','tests','-p','test_*.py'],['node','examples/action-study/mailbox.cjs','test']])
if '--working' not in sys.argv:checks.append(['python3','tests/public_release.py'])
for args in checks:
 print('CHECK',*args,flush=True)
 subprocess.run(args,cwd=root,check=True)
print('PASS: selected technical checks; creative approval remains pending.')
