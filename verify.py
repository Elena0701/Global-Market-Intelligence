"""Integrity checks for the deployed panel. Run from the repository root."""
import json
from pathlib import Path
def read(name):
    return json.loads(Path(name+'.json').read_bytes())
panel=read('latest')
baci=read('trade')['products']
wdi=read('data')['countries']
ids={p['id'] for p in baci}
assert len(ids)==len(baci)==65
assert len(wdi)==217
assert all(set(panel[k])==ids for k in ('2024','2025','202609','202610','202611'))
for period,products in panel.items():
    assert set(products)<=ids and period.isdigit()
    for product,values in products.items():
        assert all(len(country)==3 and amount>=0 for country,amount in values.items())
        if period=='2025':
            assert len(values)>60
    print(period,len(products),'HS codes,',sum(map(len,products.values())),'values')
assert panel['2025']['330499']['IDN']==452927290
assert panel['202610']['330499']['IDN']==42343209
assert 'IDN' not in panel['202611']['330499']
for product in baci:
    for country,total in product['values'].items():
        assert 0<product['hhi'][country]<=10000
        assert sum(v for _,v in product['leaders'][country])<=total


