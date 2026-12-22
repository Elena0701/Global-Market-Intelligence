"""Rebuild the public World Development Indicators panel. Python 3.10+, no dependencies."""
import collections
import concurrent.futures
import csv
import datetime
import io
import json
import math
import os
import re
import time
import urllib.request
import zipfile
from pathlib import Path

ROOT = Path(__file__).resolve().parent
API = 'https://api.worldbank.org/v2/'
GEO = 'https://raw.githubusercontent.com/nvkelso/natural-earth-vector/master/geojson/ne_10m_admin_0_countries.geojson'
ISO = 'https://raw.githubusercontent.com/datasets/country-codes/main/data/country-codes.csv'
YEARS = list(range(2019, 2026))
INDICATORS = {
    'gdp': 'NY.GDP.MKTP.CD', 'pop': 'SP.POP.TOTL', 'pc': 'NY.GDP.PCAP.CD',
    'growth': 'NY.GDP.MKTP.KD.ZG', 'internet': 'IT.NET.USER.ZS',
    'imports': 'TM.VAL.MRCH.CD.WT', 'exports': 'TX.VAL.MRCH.CD.WT',
    'inflation': 'FP.CPI.TOTL.ZG', 'urban': 'SP.URB.TOTL.IN.ZS',
    'fx': 'PA.NUS.FCRF', 'fdi': 'BX.KLT.DINV.WD.GD.ZS',
}


def fetch(url):
    for attempt in range(3):
        try:
            request = urllib.request.Request(url, headers={'User-Agent': 'GlobalMarketIntelligence/1.0'})
            with urllib.request.urlopen(request, timeout=45) as response:
                return response.read()
        except OSError as exc:
            if getattr(exc, 'code', None) in (400, 403, 404, 429) or attempt == 2:
                raise
            time.sleep((attempt + 1) * 1.25)


def countries(language):
    data = json.loads(fetch(API + language + 'country?format=json&per_page=400'))
    if data[0]['pages'] != 1:
        raise ValueError('Country directory is incomplete')
    return {row['id']: row for row in data[1] if row['region']['id'] != 'NA'}


def reference_points():
    points = {}
    for feature in json.loads(fetch(GEO))['features']:
        row = feature['properties']
        points[row['ISO_A3_EH']] = [row['LABEL_Y'], row['LABEL_X']]
        if row['ADM0_A3'] == 'KOS':
            points['XKX'] = [row['LABEL_Y'], row['LABEL_X']]
    # The WDI Channel Islands entry covers both Jersey and Guernsey.
    points['CHI'] = [sum(pair)/2 for pair in zip(points['JEY'], points['GGY'])]
    return points


def currency_codes():
    # Directory reference only. Never applied to past local-currency observations.
    rows = csv.DictReader(io.StringIO(fetch(ISO).decode('utf-8-sig')))
    return {r['ISO3166-1-Alpha-3']: r['ISO4217-currency_alphabetic_code']
            for r in rows if re.fullmatch('[A-Z]{3}', r['ISO4217-currency_alphabetic_code'])}


def from_csv(code):
    raw = fetch(API + 'en/indicator/' + code + '?downloadformat=csv')
    with zipfile.ZipFile(io.BytesIO(raw)) as z:
        body = z.read(next(n for n in z.namelist() if n.startswith('API_') and n.endswith('.csv')))
    lines = csv.reader(io.StringIO(body.decode('utf-8-sig')))
    if next(lines)[1] != 'World Development Indicators':
        raise ValueError('Unexpected data source')
    next(lines)
    version = next(lines)[1]
    next(lines)
    headers = next(lines)
    index = [headers.index(str(y)) for y in YEARS]
    values = {}
    for row in lines:
        if not row:
            continue
        if row[3] != code or row[1] in values:
            raise ValueError('CSV indicator mismatch or duplicate geography')
        values[row[1]] = [float(row[j]) if row[j] else None for j in index]
    return version, values


def from_api(code):
    url = API + 'country/all/indicator/' + code + '?format=json&per_page=20000'
    head, rows = json.loads(fetch(url))
    if str(head['sourceid']) != '2' or int(head['pages']) != 1 or len(rows) != int(head['total']):
        raise ValueError('Incomplete WDI response')
    values = collections.defaultdict(dict)
    for row in rows:
        year = int(row['date'])
        if year not in YEARS:
            continue
        iso = row['countryiso3code']
        if not iso:
            continue
        if row['indicator']['id'] != code or year in values[iso]:
            raise ValueError('Unexpected indicator or duplicate year')
        values[iso][year] = row['value']
    return head['lastupdated'], {iso: [data.get(y) for y in YEARS] for iso, data in values.items()}


def series(code):
    try:
        return from_api(code)
    except (OSError, ValueError, KeyError) as first:
        if getattr(first, 'code', None) in (403, 429):
            raise
        print('Loading CSV alternative for', code, flush=True)
        return from_csv(code)


def build():
    with concurrent.futures.ThreadPoolExecutor(4) as pool:
        en, zh = (pool.submit(countries, lang) for lang in ('', 'zh/'))
        points = pool.submit(reference_points)
        currencies = pool.submit(currency_codes)
        results = dict(zip(INDICATORS, pool.map(series, INDICATORS.values())))
    en, zh, points, currencies = en.result(), zh.result(), points.result(), currencies.result()
    if len(en) < 210 or set(en) - set(zh):
        raise ValueError('Country list or translations missing')
    rows = []
    for iso in sorted(en):
        row = en[iso]
        lat, lon = points[iso]
        if not (-90 <= lat <= 90 and -180 <= lon <= 180):
            raise ValueError('Bad map label')
        values = {key: panel.get(iso, [None]*len(YEARS)) for key, (_, panel) in results.items()}
        if any(v is not None and not math.isfinite(v) for a in values.values() for v in a):
            raise ValueError('Non-finite observation')
        rows.append(dict(iso=iso, iso2=row['iso2Code'], en=row['name'], zh=zh[iso]['name'],
                         region=row['region']['id'], lat=round(lat, 5), lon=round(lon, 5),
                         currency=currencies.get(iso), v=values))
    updated = {key: datetime.date.fromisoformat(v[0]).isoformat() for key, v in results.items()}
    for k in INDICATORS:
        counts = [sum(r['v'][k][i] is not None for r in rows) for i in range(len(YEARS))]
        print(k, updated[k], counts)
        if counts[YEARS.index(2024)] < 120:
            raise ValueError('Unexpectedly low coverage for '+k)
    output = dict(asOf=max(updated.values()), years=YEARS, countries=rows,
                  indicators=INDICATORS, lastUpdated=updated,
                  sources={'indicators': 'https://data.worldbank.org/indicator/',
                           'countries': API+'country?format=json&per_page=400',
                           'mapLabels': GEO, 'currencyCodes': ISO})
    target = ROOT/'data.json'
    tmp = target.with_suffix('.json.tmp')
    tmp.write_text(json.dumps(output, ensure_ascii=False, separators=(',', ':'), allow_nan=False),
                   encoding='utf-8')
    os.replace(tmp, target)
    print('Saved', len(rows), 'economies')


if __name__ == '__main__':
    build()
