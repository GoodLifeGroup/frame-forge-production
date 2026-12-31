import copy, json, sys, tempfile
from pathlib import Path
sys.path.insert(0,str(Path(__file__).resolve().parents[1]/'tools'))
import forge, review
ROOT=forge.ROOT
j=forge.read_json(ROOT/'examples/jobs/whale-mail-wide.json')
p=forge.plan(j)
assert p['action']=='LOCAL_RENDER_READY' and p['expected']['frames']==720 and len(p['shots'])==8
assert p['creative_approval']=='PENDING' and not p['publication_authorized']
assert p['command']==['node','render.cjs','films/mail.json','wide','hd','--ss=1.5']
assert forge.plan(forge.read_json(ROOT/'examples/jobs/whale-mail-vertical.json'))['expected']['height']==1920
assert forge.plan(forge.read_json(ROOT/'examples/jobs/porthole-review.json'))['action']=='MANUAL_REVIEW'
for change,status in [({'rights':'pending'},'HOLD_RIGHTS'),({'audio':'approved-voice'},'HOLD_ASSETS'),({'style':'cel-character-comedy'},'HOLD_UNVALIDATED_ENGINE_OR_STYLE')]:
 x=copy.deepcopy(j);x.update(change); assert forge.plan(x)['action']==status
bad=[{'frames':719},{'frames':True},{'fps':24},{'format':'wide;echo bad'},{'style':'made-up'},{'project':'../outside.mp4'},{'project':'https://example.org/evil.json'},{'project':'/tmp/private.json'},{'project':'README.md'},{'outcome':'ad'},{'rights':'approved'},{'schema_version':True},{'extra':'arbitrary shell'}]
for change in bad:
 x=copy.deepcopy(j);x.update(change)
 try: forge.plan(x)
 except (ValueError,TypeError): pass
 else: raise AssertionError(change)
with tempfile.TemporaryDirectory() as d:
 f=Path(d)/'dup.json';f.write_text('{"a":1,"a":2}')
 try: forge.read_json(f)
 except ValueError: pass
 else: raise AssertionError('duplicate JSON keys accepted')
s=review.sample_indices(p['shots'],720)
assert 0 in s and 719 in s and 74 in s and 75 in s and 416 in s and 417 in s
assert review.sample_indices(None,96)==[0,24,48,72,95]
print(json.dumps({'status':'PASS','positive_routes':4,'hold_cases':3,'invalid_jobs':len(bad)+1,'cut_samples':len(s),'approval_escalation':False}))
