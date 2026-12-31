"""Offline review of an authorised CSV snapshot. No credentials or remote calls."""
import argparse,csv,json,math,statistics,random,bisect
from pathlib import Path
FLOOR={'youtube-short':1000000,'youtube-long':300000,'tiktok':500000,'instagram':500000}
def cohort(rows,seed=25):
    result=[];bins={};seen=set()
    for line,r in enumerate(rows,2):
        uid=r['id'].strip()
        if not uid or uid in seen:raise ValueError('Row %d needs a unique id'%line)
        seen.add(uid)
        channel=r['channel'].strip();site=r['platform'].strip().lower()
        sec=float(r['seconds']);views=int(r['views']);age=int(r['age_days'])
        followers=int(r['subscribers']) if r.get('subscribers') else 0
        if not channel or not (0<sec and math.isfinite(sec)) or min(views,age,followers)<0:raise ValueError('Invalid fields on row %d'%line)
        if site not in ('youtube','tiktok','instagram'):raise ValueError('Use youtube, tiktok or instagram')
        kind=site if site!='youtube' else ('youtube-short' if sec<=180 else 'youtube-long')
        item=dict(id=uid,channel=channel,kind=kind,title=r['title'].strip(),views=views,age_days=age,
          views_per_subscriber=round(views/followers,5) if followers else None,other_median=None,multiple=None,flag='too recent')
        result.append(item)
        if age>=7:bins.setdefault((channel,kind),[]).append(item)
    rng=random.Random(seed);cards=[];key=[]
    for (_,kind),group in sorted(bins.items()):
        counts=sorted(j['views'] for j in group)
        for j in group:
            j['cohort_n']=len(group)
            if len(group)<6:j['flag']='too few mature uploads';continue
            i=bisect.bisect_left(counts,j['views']);n=len(counts)-1
            # Median after removing this upload. Equal counts are interchangeable.
            sample=lambda k:counts[k+(k>=i)]
            m=(sample(n//2)+sample((n-1)//2))/2
            j['other_median']=m
            if not m:j['flag']='zero baseline';continue
            val=j['views']/m;j['multiple']=val
            j['flag']=('outlier' if val>=5 and j['views']>=FLOOR[kind] else 'high ratio below floor' if val>=5 else 'usual' if .5<=val<=2 else 'other')
        usual=[j for j in group if .7<=(j['multiple'] or 0)<=1.4]
        rng.shuffle(usual)
        for j in sorted(group,key=lambda x:-x['views']):
            if not usual or j['flag']!='outlier':continue
            # Choose a similar age, and consume each comparison at most once.
            b=min(usual,key=lambda x:abs(j['age_days']-x['age_days']));usual.remove(b)
            a=[j,b];rng.shuffle(a);n=len(cards)+1
            cards.append(dict(pair=n,A=a[0]['title'],B=a[1]['title'],observation='',hypothesis='',next_test=''))
            key.append(dict(pair=n,A=a[0]['id'],B=a[1]['id'],outlier=j['id']))
    return result,cards,key
if __name__=='__main__':
    ap=argparse.ArgumentParser(description=__doc__)
    ap.add_argument('snapshot',type=Path)
    ap.add_argument('destination',type=Path)
    ap.add_argument('--seed',type=int,default=25)
    args=ap.parse_args()
    with args.snapshot.open(encoding='utf-8-sig',newline='') as f:data=cohort(csv.DictReader(f),args.seed)
    if not data[0]:raise ValueError('No rows')
    args.destination.mkdir(exist_ok=False,parents=True)
    for filename,value in zip(('metrics','blind','key'),data):
        (args.destination/(filename+'.json')).write_text(json.dumps(value,ensure_ascii=False,indent=2)+'\n',encoding='utf8')
    print('Uploads',len(data[0]),'pairs',len(data[1]),'Read blind.json before opening the key.')
