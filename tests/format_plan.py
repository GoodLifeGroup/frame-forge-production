import sys,json
from pathlib import Path
sys.path.insert(0,str(Path(__file__).resolve().parents[1]/'tools'))
import format_plan as F
assert len(F.RECIPES)==39
cases=0
raw=json.loads((F.ROOT/'portable/format-recipes.json').read_text())['recipes']
assert len(raw)==len({r['id'] for r in raw})==len(F.RECIPES)
assert all(r['route'] in ('code','hybrid') and isinstance(r['requires_proof'],bool) and isinstance(r['requires_assets'],bool) and r['beats'] and r['qa'] for r in raw)
for id,r in F.RECIPES.items():
    assert (F.ROOT/'examples/styles'/ (r['starter']+'.json')).is_file()
    clean=dict(rights='cleared',proof='available',assets='available',audio='approved')
    for patch,expected in [({},'PLAN_ONLY_READY'),({'rights':'pending'},'HOLD'),({'fiction':'yes'},'HOLD'),({'fiction':'yes','disclosure':'confirmed'},'PLAN_ONLY_READY'),({'mode':'generated'},'HOLD'),({'audio':'pending'},'HOLD')]:
        result=F.plan(id,**(clean|patch));assert result['status']==expected and not result['external_calls'] and not result['publication_authorized'];cases+=1
    if r['requires_proof']:assert 'PROOF' in F.plan(id,**(clean|{'proof':'pending'}))['holds'];cases+=1
    if r['requires_assets']:assert 'ASSETS' in F.plan(id,**(clean|{'assets':'pending'}))['holds'];cases+=1
    if r['route']=='hybrid':assert 'HYBRID_PRODUCTION_REQUIRED' in F.plan(id,**(clean|{'mode':'code'}))['holds'];cases+=1
for recipe,kwargs in [('nonexistent',{}),('single-message-presenter',{'rights':'unknown'}),('motif-match-montage',{'mode':'remote'})]:
    try: F.plan(recipe,**kwargs)
    except ValueError: cases+=1
    else: raise AssertionError('Invalid inputs accepted')
for id in ("single-message-presenter","reaction-to-product-proof","retro-low-poly-sitcom","block-world-microstory","parallel-progress-comparison","motif-match-montage","pose-driven-character-story","quiet-atmosphere-story","historical-viewpoint","animated-comic-story","spatial-exploration","map-narrative","parameterized-brand-close"):
    assert id in F.RECIPES and F.plan(id)['status']=='HOLD'
    cases+=1
assert 'HYBRID_PRODUCTION_REQUIRED' in F.plan('reaction-to-product-proof',mode='code',rights='original',assets='available',proof='available')['holds']
cases+=1
print(json.dumps(dict(status='PASS',recipes=len(F.RECIPES),cases=cases,external_calls=False,publication_authorized=False)))
