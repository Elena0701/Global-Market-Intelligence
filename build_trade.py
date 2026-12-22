"""Cross-border merchandise panel. Only the Python standard library is required.

Usage: python build_trade.py [--archive /path/to/BACI_HS22_V202601.zip]
The default downloads the public CEPII release to a temporary file (~301 MB).
The final JSON is an aggregate by destination and selected tariff line, not a
copy of the underlying bilateral dataset. Missing observations stay absent.
"""
from __future__ import annotations

import argparse
import csv
import io
import json
from collections import defaultdict
from decimal import Decimal
from pathlib import Path
import shutil
from tempfile import TemporaryDirectory
from urllib.request import urlopen
from zipfile import ZipFile

SOURCE = "https://www.cepii.fr/DATA_DOWNLOAD/baci/data/BACI_HS22_V202601.zip"
YEAR = 2024
RELEASE = "202601"
CHINA = "156"
PRODUCTS = [
    ("330499", "其他护肤品（含防晒）", "Other skin care incl. sunscreen"),
    ("851713", "智能手机", "Smartphones"),
    ("851830", "耳机与麦克风套装", "Headphones & headset kits"),
    ("847130", "便携式电脑（≤10 kg）", "Portable computers (≤10 kg)"),
    ("850811", "吸尘器（≤1,500 W、≤20 L）", "Vacuum cleaners (≤1,500 W, ≤20 L)"),
    ("610910", "棉制针织 T 恤及背心", "Cotton knit T-shirts & singlets"),
    ("420222", "塑料片材或纺织面手提包", "Plastic-sheet or textile handbags"),
    ("940360", "其他木制家具", "Other wooden furniture"),
    ("961700", "保温瓶及部件", "Vacuum flasks & parts"),
    ("950691", "健身及体操器材", "Gym & athletics equipment"),
    ("950300", "玩具、模型及拼图", "Toys, models & puzzles"),
    ("230910", "零售犬猫食品", "Retail dog & cat food"),
    ("850760", "锂离子蓄电池", "Lithium-ion accumulators"),
    ("854143", "光伏组件与面板", "Photovoltaic modules & panels"),
    ("870380", "纯电动乘用车", "Battery-electric passenger cars"),
    ("330410", "唇部彩妆", "Lip makeup"),
    ("330420", "眼部彩妆", "Eye makeup"),
    ("330300", "香水及花露水", "Perfumes & toilet waters"),
    ("330510", "洗发水", "Shampoo"),
    ("330590", "其他护发产品", "Other hair preparations"),
    ("330610", "牙膏等洁齿品", "Dentifrices"),
    ("340130", "洗肤液及洁肤霜", "Skin washing liquids & creams"),
    ("960321", "牙刷", "Toothbrushes"),
    ("851631", "电吹风", "Hair dryers"),
    ("851010", "电动剃须刀", "Electric shavers"),
    ("850940", "食品研磨及搅拌机", "Food mixers & grinders"),
    ("851671", "电咖啡机与茶具", "Electric coffee & tea makers"),
    ("851672", "电烤面包机", "Toasters"),
    ("851650", "微波炉", "Microwave ovens"),
    ("851660", "其他电烤箱及电炉", "Electric ovens & cookers"),
    ("841451", "小型风扇（≤125W）", "Fans up to 125 W"),
    ("392410", "塑料餐厨具", "Plastic kitchenware"),
    ("691110", "瓷制餐厨具", "Porcelain tableware"),
    ("732393", "不锈钢家居用品", "Stainless household goods"),
    ("630260", "棉制毛巾类织物", "Cotton terry linens"),
    ("940521", "LED", "台灯与落地灯 LED desk & floor lamps"),
    ("851821", "单扬声器音箱", "Single loudspeaker enclosures"),
    ("851762", "网络通信设备", "Network equipment"),
    ("852872", "彩色电视机", "Colour TV sets"),
    ("850440", "静止式变流器", "Static converters"),
    ("852351", "固态存储设备", "Solid-state storage"),
    ("847160", "电脑输入输出设备", "Computer peripherals"),
    ("900410", "太阳镜", "Sunglasses"),
    ("420212", "塑料或纺织面旅行箱", "Travel cases, plastic or textile"),
    ("610990", "其他针织", "T 恤 Other knit T-shirts"),
    ("611020", "棉制针织套衫", "Cotton pullovers"),
    ("611030", "化纤针织套衫", "Synthetic & artificial fibre pullovers"),
    ("620462", "女式棉裤", "Women’s cotton trousers"),
    ("640411", "纺织面运动鞋", "Textile sports footwear"),
    ("650500", "纺织帽", "Textile hats"),
    ("711719", "其他贱金属仿首饰", "Base metal imitation jewellery"),
    ("950450", "电子游戏机", "Video game consoles"),
    ("950662", "充气球类", "Inflatable sports balls"),
    ("950631", "高尔夫球杆", "Golf clubs"),
    ("871200", "非机动自行车", "Bicycles"),
    ("871160", "电动摩托及助力车", "Electric motorcycles & cycles"),
    ("871500", "婴儿车及部件", "Baby carriages & parts"),
    ("401110", "乘用车新轮胎", "New car tyres"),
    ("870870", "车轮及零件", "Road wheels & parts"),
    ("090121", "烘焙咖啡（未脱咖啡因）", "Roasted caffeinated coffee"),
    ("090210", "小包装绿茶（≤3kg）", "Green tea up to 3 kg"),
    ("180631", "夹心巧克力块", "Filled chocolate bars"),
    ("190531", "甜饼干", "Sweet biscuits"),
    ("220300", "麦芽啤酒", "Malt beer"),
    ("220210", "加糖或调味水", "Flavoured or sweetened water"),
]
CODES = {code.encode(): code for code, _, _ in PRODUCTS}


def codes(archive):
    with archive.open(f"country_codes_V{RELEASE}.csv") as raw:
        country = {r["country_code"]: r["country_iso3"]
                   for r in csv.DictReader(io.TextIOWrapper(raw, encoding="utf-8-sig"))}
    with archive.open(f"product_codes_HS22_V{RELEASE}.csv") as raw:
        catalogue = {r["code"] for r in csv.DictReader(io.TextIOWrapper(raw, encoding="utf-8-sig"))}
    if not set(CODES.values()).issubset(catalogue) or country.get(CHINA) != "CHN":
        raise ValueError("The CEPII codebook does not match the configured release")
    return {k.encode(): v for k, v in country.items()}


def flows(archive, year, country):
    # HS22 BACI stores t (year), i (exporter), j (importer), k (HS6),
    # v (thousands of current USD, three decimals) and q (tonnes).
    table = defaultdict(lambda: defaultdict(lambda: defaultdict(int)))
    with archive.open(f"BACI_HS22_Y{year}_V{RELEASE}.csv") as raw:
        if next(raw).strip() != b"t,i,j,k,v,q":
            raise ValueError("Unexpected BACI field order")
        period = str(year).encode()
        for line in raw:
            t, i, j, k, v, _ = line.split(b",", 5)
            if k not in CODES:
                continue
            if t != period:
                raise ValueError("Unexpected reference year")
            usd = Decimal(v.decode("ascii")) * 1000
            if not usd.is_finite() or usd < 0 or abs(usd-round(usd)) > Decimal("0.001"):
                raise ValueError(f"Unexpected trade value {usd}")
            if usd > 0:
                table[CODES[k]][country[j]][country[i]] += round(usd)
    return table


def build(path):
    with ZipFile(path) as archive:
        country = codes(archive)
        current = flows(archive, YEAR, country)
        previous = flows(archive, YEAR - 1, country)
    products = []
    for code, zh, en in PRODUCTS:
        item = {"id": code, "zh": zh, "en": en, "values": {}, "china": {},
                "previous": {}, "leaders": {}, "hhi": {}}
        for iso, by_origin in sorted(current[code].items()):
            if len(iso) != 3 or not iso.isalpha():
                # Do not treat residual geographies as candidate markets.
                continue
            total = sum(by_origin.values())
            item["values"][iso] = total
            if "CHN" in by_origin:
                item["china"][iso] = by_origin["CHN"]
            if iso in previous[code]:
                item["previous"][iso] = sum(previous[code][iso].values())
            item["leaders"][iso] = sorted(by_origin.items(), key=lambda p: (-p[1], p[0]))[:3]
            # Origin HHI is a sourcing concentration proxy, not firm concentration.
            item["hhi"][iso] = round(10000 * sum(v*v for v in by_origin.values()) / total**2, 1)
        if min(map(len, [item["values"], item["previous"], item["china"]])) < 10:
            raise ValueError(f"Low coverage for HS {code}")
        for iso, total in item["values"].items():
            if not (0 < item["hhi"][iso] <= 10000 and
                    item["china"].get(iso, 0) <= total and
                    sum(v for _, v in item["leaders"][iso]) <= total):
                raise ValueError(f"Aggregation check failed: {iso} / HS {code}")
        products.append(item)
        print(code, en, len(item["values"]), "destinations", flush=True)
    return {"source": SOURCE, "provider": "CEPII BACI", "year": YEAR,
            "release": RELEASE, "hsVersion": "HS 2022", "unit": "current USD, FOB",
            "reference": "Gaulier & Zignago (2010), CEPII Working Paper 2010-23",
            "products": products}


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--archive", type=Path)
    parser.add_argument("--out", type=Path, default=Path(__file__).with_name("trade.json"))
    args = parser.parse_args()
    with TemporaryDirectory() as cache:
        path = args.archive
        if not path:
            path = Path(cache) / "BACI.zip"
            with urlopen(SOURCE, timeout=120) as response, path.open("wb") as stream:
                shutil.copyfileobj(response, stream, 1024*1024)
        result = build(path)
    temp = args.out.with_suffix(".tmp")
    temp.write_text(json.dumps(result, ensure_ascii=False, allow_nan=False, separators=(",", ":")), encoding="utf-8")
    temp.replace(args.out)


if __name__ == "__main__":
    main()


