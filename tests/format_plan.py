import sys,json
from pathlib import Path
sys.path.insert(0,str(Path(__file__).resolve().parents[1]/'tools'))
import format_plan as F
assert len(F.RECIPES)==26
cases=0
for id,r in F.RECIPES.items():
    assert (F.ROOT/'examples/styles'/ (r['starter']+'.json')).is_file()
    clean=dict(rights='cleared',proof='available',assets='available',audio='approved')
    for patch,expected in [({},'PLAN_ONLY_READY'),({'rights':'pending'},'HOLD'),({'fiction':'yes'},'HOLD'),({'fiction':'yes','disclosure':'confirmed'},'PLAN_ONLY_READY'),({'mode':'generated'},'HOLD'),({'audio':'pending'},'HOLD')]:
        result=F.plan(id,**(clean|patch));assert result['status']==expected and not result['external_calls'] and not result['publication_authorized'];cases+=1
    if r['requires_proof']:assert 'PROOF' in F.plan(id,**(clean|{'proof':'pending'}))['holds'];cases+=1
    if r['requires_assets']:assert 'ASSETS' in F.plan(id,**(clean|{'assets':'pending'}))['holds'];cases+=1
    if r['route']=='hybrid':assert 'HYBRID_PRODUCTION_REQUIRED' in F.plan(id,**(clean|{'mode':'code'}))['holds'];cases+=1
print(json.dumps(dict(status='PASS',recipes=len(F.RECIPES),cases=cases,external_calls=False,publication_authorized=False)))
