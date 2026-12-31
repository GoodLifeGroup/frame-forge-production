"""Offline production-format planner. It never invokes models, rendering or publishing."""
import argparse,json
from pathlib import Path
ROOT=Path(__file__).resolve().parents[1]
RECIPES={r['id']:r for r in json.loads((ROOT/'portable/format-recipes.json').read_text())['recipes']}
def plan(recipe,*,rights='pending',proof='pending',assets='pending',audio='silent',fiction='no',disclosure='pending',mode='default'):
    if recipe not in RECIPES:raise ValueError('Unknown recipe')
    for name,value,options in [('rights',rights,('original','cleared','pending')),('proof',proof,('available','pending')),('assets',assets,('available','pending')),('audio',audio,('silent','approved','pending')),('fiction',fiction,('yes','no')),('disclosure',disclosure,('confirmed','pending')),('mode',mode,('default','code','hybrid','generated'))]:
        if value not in options:raise ValueError('Invalid '+name)
    r=RECIPES[recipe];route=r['route'] if mode=='default' else mode
    holds=[]
    if rights=='pending':holds.append('RIGHTS')
    if fiction=='yes' and disclosure!='confirmed':holds.append('DISCLOSURE')
    if r['requires_proof'] and proof!='available':holds.append('PROOF')
    if r['requires_assets'] and assets!='available':holds.append('ASSETS')
    if audio=='pending':holds.append('AUDIO')
    if route=='code' and r['route']=='hybrid':holds.append('HYBRID_PRODUCTION_REQUIRED')
    if route=='generated':holds.append('SEPARATE_GENERATION_AUTHORIZATION_REQUIRED')
    return {'recipe':r,'route':route,'starter_project':'examples/styles/'+r['starter']+'.json','status':'HOLD' if holds else 'PLAN_ONLY_READY','holds':holds,'creative_approval':'PENDING','publication_authorized':False,'external_calls':False}
def main():
    p=argparse.ArgumentParser(description=__doc__);p.add_argument('action',choices=['list','plan']);p.add_argument('recipe',nargs='?',choices=sorted(RECIPES))
    for n,values,default in [('rights',['original','cleared','pending'],'pending'),('proof',['available','pending'],'pending'),('assets',['available','pending'],'pending'),('audio',['silent','approved','pending'],'silent'),('fiction',['yes','no'],'no'),('disclosure',['confirmed','pending'],'pending'),('mode',['default','code','hybrid','generated'],'default')]:
        p.add_argument('--'+n,choices=values,default=default)
    a=p.parse_args()
    if a.action=='list':print(json.dumps(list(RECIPES.values()),indent=2));return
    if not a.recipe:p.error('recipe required for plan')
    print(json.dumps(plan(a.recipe,**{k:v for k,v in vars(a).items() if k not in ('action','recipe')}),indent=2))
if __name__=='__main__':main()
