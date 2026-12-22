"""Build an annual and monthly UN Comtrade import supplement. Run from gmi/."""
from build_trade import PRODUCTS
from pathlib import Path
import json, time, urllib.request as u, sys
cache=Path('../comtrade-cache')
cache.mkdir(exist_ok=True)
def fetch(key,url):
 path=cache/key
 if path.exists():return json.loads(path.read_bytes())
 for attempt in range(4):
  try:
   with u.urlopen(url,timeout=50) as r: data=json.load(r)
   path.write_text(json.dumps(data))
   return data
  except Exception as e:
   print(key,e,flush=True)
   time.sleep(5*(attempt+1))
 raise RuntimeError(key)
refs=fetch('reporters.json','https://comtradeapi.un.org/files/v1/app/reference/Reporters.json')
iso={x['id']:x['reporterCodeIsoAlpha3'] for x in refs['results'] if not x['isGroup']}
codes=[x[0] for x in PRODUCTS]
def get(period,items):
 q=('A' if len(period)==4 else 'M')+'/HS?period='+period+'&cmdCode='+','.join(items)+'&flowCode=M&partnerCode=0'
 key=period+'-'+'-'.join(items)+'.json'
 if 'collect' in sys.argv and not (cache/key).exists():return []
 d=fetch(key,'https://comtradeapi.un.org/public/v1/preview/C/'+q)['data']
 if len(d)>=500:
  assert len(items)>1
  i=len(items)//2
  return get(period,items[:i])+get(period,items[i:])
 return d
out={}
for period,size in [('202611',12),('202610',12),('2025',3),('202609',6),('2024',2)]:
 result={}
 for i in range(0,len(codes),size):
  try:rows=get(period,codes[i:i+size])
  except RuntimeError:raise
  for r in rows:
   id=iso.get(r['reporterCode'])
   if not id or not r['primaryValue'] or r['partner2Code'] or r['customsCode']!='C00' or r['motCode']:continue
   assert r['period']==period and r['partnerCode']==0 and r['flowCode']=='M'
   result.setdefault(r['cmdCode'],{})[id]=round(r['primaryValue'])
  print(period,i,len(rows),flush=True)
  if 'collect' not in sys.argv:time.sleep(1.2)
  if i==0 and period=='202611' and not rows:break
 if result:out[period]=result
if 'collect' not in sys.argv:
 for key in ('2024','2025','202609','202610'):
  assert set(out[key])==set(codes),key
Path('latest.tmp').write_text(json.dumps(out,separators=(',',':')))
Path('latest.tmp').replace('latest.json')


