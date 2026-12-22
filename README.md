# Meridian · Global Market Intelligence

[Explore in English](https://elena0701.github.io/Global-Market-Intelligence/?lang=en) · [中文版](https://elena0701.github.io/Global-Market-Intelligence/?lang=zh)

**Which export market deserves a pilot, and how much demand would justify the launch?**

Meridian combines a rotating country atlas, a transparent screening model, product-level import flows and a unit economics simulator. Built with native Canvas, JavaScript and Python. All calculations run locally in the browser.

![Meridian global market atlas with Indonesia selected](preview.png)

## Walk through a skincare launch

1. [Compare Indonesia, Vietnam and Mexico](https://elena0701.github.io/Global-Market-Intelligence/?lang=en&view=1). Change weights to emphasize purchasing power or digital reach. Check how the shortlist changes.
2. [Investigate Indonesia's HS 330499 imports](https://elena0701.github.io/Global-Market-Intelligence/?lang=en&view=2&market=IDN&hs=330499). Compare growth and origin concentration. Imports measure cross-border shipments, not addressable retail demand.
3. [Stress-test a launch](https://elena0701.github.io/Global-Market-Intelligence/?lang=en&view=3&market=IDN). Replace illustrative inputs with supplier quotes and acquisition estimates. Export a bilingual-ready brief in the active language using Print to PDF.

## Coverage by period

| Period | Reporting markets across the catalogue | Use |
|---|---:|---|
| 2025 | 130 | Annual market sizing and same-source growth |
| September 2026 | 52 | Monthly comparison base |
| October 2026 | 26 | Recent demand by destination |
| November 2026 | 1 | Switzerland only |

Each product may cover fewer destinations. The application shows the actual count for the chosen period. Macro year and product period are independent. Market scores use WDI indicators only.

## 数据与分析方法 / Data & methodology

- [World Bank WDI](https://databank.worldbank.org/source/world-development-indicators) · 217 economies × 11 annual indicators, 2019–2025. The 2025 default scores 162 markets. Where 2025 internet use is unavailable, the score alone uses 2024 internet use if reported. Monetary aggregates in current USD. Missing values stay blank.
- [CEPII BACI](https://www.cepii.fr/CEPII/en/bdd_modele/bdd_modele_item.asp?id=37) · HS 2022 release 202601. Gaulier & Zignago (2010), CEPII Working Paper 2010-23. 65 selected HS6 categories, 2024 imports at FOB values with 2023 comparisons. Origin HHI sums squared supplier shares in percentage points and cannot identify firm-level competition.
- [UN Comtrade](https://comtrade.un.org/en/api-docs) · 65 product lines in 2025, with partial monthly observations through November 2026. The November sample covers only Switzerland. [Inspect October 2026](https://elena0701.github.io/Global-Market-Intelligence/?lang=en&view=2&market=IDN&hs=330499&period=202610). World partner imports, primary value, current USD, as reported HS. Yearly and monthly changes use UN observations from the matching prior period when available. Coverage and reporting classifications can vary. The 2024 BACI tab uses reconciled FOB flows and is separate from the UN comparison base.
- [Natural Earth](https://www.naturalearthdata.com/) · 1:50m boundaries for visual exploration.
- Weighted mean of global midrank percentiles for imports (20), population (15), GDP per capita (15), real growth (15), internet use (15), GDP (10), lower absolute inflation (5) and urbanization (5). The complete-case universe changes by year. Size indicators overlap. Scores are screening heuristics, not forecasts.
- Unit contribution = USD price after FX movement × (1 − channel fee) − (production + freight) × (1 + duty) − acquisition cost. Break-even volume rounds fixed costs divided by positive contribution up to whole units. Validate taxes, landed costs, returns and pricing independently.

面向出海团队的双语决策看板。先筛选市场，再检查具体品类的进口规模、来源和集中度，最后测算不同汇率下的经营利润。评分可调整，模拟参数为示例。数据为历史快照，宏观指标默认展示 2025 年。65 项商品可按品类或 HS 编码搜索。2026 年月度数据按各市场实际报送情况展示，全年与单月分开，未报送的数值保留为空。

## Reproduce

Use Python 3.10+ and run `python -m http.server 8000` in the repository. Open http://localhost:8000/. To rebuild snapshots run `python build_data.py` and `python build_trade.py`, followed by `python build_latest.py` and `python verify.py` with network access. Upstream revisions can change results. The UN builder uses a sibling comtrade-cache directory for resumable downloads. Use a clean cache to pick up upstream revisions. Review and commit the generated JSON to publish via GitHub Actions.


