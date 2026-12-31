import sys,csv,json,subprocess,math
from pathlib import Path
base=Path(__file__).resolve().parents[1]
sys.path.insert(0,str(base/'tools'))
from cohort import cohort
with (base/'examples/cohort.csv').open() as f:src=list(csv.DictReader(f))
metrics,cards,key=cohort(src)
assert len(cards)==len(key)==1 and key[0]['outlier']=='c'
assert all(k not in cards[0] for k in ['views','id','outlier','multiple'])
assert metrics[2]['multiple']==5.4 and metrics[2]['other_median']==200000
assert metrics[5]['kind']=='youtube-short' and metrics[6]['flag']=='too recent'
assert metrics[7]['kind']=='youtube-long' and metrics[7]['flag']=='too few mature uploads'
assert cohort([dict(x,views='0') for x in src])[0][0]['flag']=='zero baseline'
assert cohort([dict(x,subscribers='0') for x in src])[0][2]['flag']=='outlier'
assert cohort([dict(x,views=str(int(x['views'])//2)) for x in src])[0][2]['flag']=='high ratio below floor'
for change in [dict(id='b'),dict(views='-1'),dict(seconds='NaN'),dict(platform='xyz')]:
 try:cohort([{**src[0],**change}]+src[1:])
 except ValueError:pass
 else:raise AssertionError(change)
print(json.dumps(dict(status='PASS',blind_pairs=len(cards),bad_rows_rejected=4)))
