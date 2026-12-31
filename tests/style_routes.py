import json, sys, copy
from pathlib import Path
sys.path.insert(0,str(Path(__file__).resolve().parents[1]/'tools'))
import forge
base=forge.read_json(forge.ROOT/'examples/jobs/style-paper-collage.json')
assert len(forge.PROFILES)==46
for style,profile in forge.PROFILES.items():
    j={**base,'style':style,'outcome':profile['outcomes'][0],'project':profile['starter']['project']}
    p=forge.plan(j)
    assert p['action']=='LOCAL_RENDER_READY' and p['engine']=='style-lab' and not p['publication_authorized'] and p['creative_approval']=='PENDING'
    assert p['expected']=={'width':960,'height':540,'fps':24,'frames':60,'has_audio':False}
    assert forge.plan({**j,'rights':'pending'})['action']=='HOLD_RIGHTS'
    assert forge.plan({**j,'audio':'approved-voice'})['action']=='HOLD_ASSETS'
for patch in [{'style':'illustrated-adventure'},{'format':'tall'},{'fps':30},{'frames':61},{'preset':'uhd'},{'project':'examples/styles/paper-atlas.json'}]:
    try: forge.plan({**base,**patch})
    except (ValueError,TypeError): pass
    else: raise AssertionError(patch)
print(json.dumps({'status':'PASS','starter_routes':46,'rights_holds':46,'audio_holds':46,'adverse_cases':6,'creative_approval':'PENDING','publication_authorized':False}))
