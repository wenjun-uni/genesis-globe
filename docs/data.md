> 以下描述原开发快照。公开仓库不含此快照，请执行 `python3 scripts/data.py` 从来源重建。上游修订会改变结果。

# 历史数据、口径与再利用

本版快照于 2026 年 12 月 6 日获取，覆盖 1960—2025 年。217 个世界银行经济体和单列的全球序列，共 45 项指标、394,675 个年度数值，含派生人均值。各指标的覆盖范围不同。历史序列含官方估算、机构建模和后续修订，不能一律解读为逐年直接测量。未来情景不写入该快照。

## 如何追溯一个数值

在 `public/data.json` 中按经济体代码、年份和指标查找，例如 `WLD → years → 2024 → co2`。同文件 `metrics.co2` 给出机构、单位、许可、链接、原字段及对应文件。`files` 保存下载地址、获取时间（UTC，取本地下载完成时间）和原文件 SHA-256。WDI 另附上游机构、批次更新日。派生量沿 `inputs` 回查各输入。缺值省略，实际为零的观测保留。无历史插值，数值最多保留十位有效数字。页面显示还会取整。模拟起算时对不同年份和缺失项的处理另见模型说明。

## 数据出处

- [世界银行世界发展指标 WDI](https://databank.worldbank.org/source/world-development-indicators) 及 [经济体目录](https://api.worldbank.org/v2/country?format=json&per_page=500)。使用中英文名称、行政中心、近似坐标、地区和收入组，个别地名补译。按世界银行经济体代码关联，代码与 ISO 可能不同。地区是世界银行分组，收入组和行政中心没有逐年回溯。六个经济体无坐标。边界、名称和覆盖范围不表达法律地位。全球值直接取机构发布的汇总，各国相加会受覆盖及定义影响。适用[世界银行数据使用条款](https://www.worldbank.org/en/about/legal/terms-of-use-for-datasets)，默认 [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/)，第三方例外以各指标元数据和原机构条款为准。
- [Our World in Data 能源数据](https://github.com/owid/energy-data)，Pablo Rosado、Hannah Ritchie、Edouard Mathieu 和 Max Roser 整理。主要上游为 [Energy Institute Statistical Review of World Energy 2025](https://www.energyinst.org/statistical-review) 及[美国能源信息署国际数据](https://www.eia.gov/international/)。采用 OWID 整理后的一次能源序列。OWID 自有数据按 CC BY 4.0 授权，第三方数据保留各自条款，尤其不应推定 Energy Institute 原始年鉴可自由再分发。公开部署或商业再利用前按上游条款复核范围、保留署名并在需要时另获许可。
- [Our World in Data 碳排放](https://github.com/owid/co2-data)，上游为 [Global Carbon Project 全球碳预算](https://globalcarbonbudget.org/)，按 CC BY 4.0 署名。取化石燃料和工业过程的领土排放，排除土地利用变化。将原文件的百万吨乘以一百万转为吨二氧化碳。全球包含跨境运输等未必分摊给各经济体的排放。
- [Met Office Hadley Centre 与 University of East Anglia Climatic Research Unit，HadCRUT.5.2.0.0](https://www.metoffice.gov.uk/hadobs/hadcrut5/)，使用空间补全版全球年均序列。参见 [Morice 等，2021](https://doi.org/10.1029/2019JD032361)。Contains public sector information licensed under the [Open Government Licence v3.0](https://www.nationalarchives.gov.uk/doc/open-government-licence/version/3/). 各年温度距平减去该序列 1850—1900 年（含首尾）51 个年度的算术平均值。仅取中心估计，排除未完结的 2026 年。单年温差不同于多年气候阈值。

## 口径与限制

- 实际 GDP 使用 2015 年不变美元。人均实际 GDP 由同年同经济体实际 GDP 除以总人口。名义 GDP 和进出口额使用当年美元，购买力平价 GDP 使用当年国际元。贸易占比取 WDI 已发布的进出口总额与 GDP 之比，可能超过 100%。全球进出口历史统计存在差额。制造业属于工业，不能重复相加。
- 人口密度使用陆地面积作分母，地表面积另含内陆水域。老龄占比指 65 岁及以上，低龄占比指 0 至 14 岁。水压力是淡水取用量相对于可用淡水资源的比例，可能超过 100%。研发、教育和卫生支出均以 GDP 为分母，其中教育仅计政府支出。
- 一次能源使用 OWID [替代法](https://ourworldindata.org/energy-substitution-method)，单位 TWh。化石、核能、可再生构成一级分类，煤、油、气及水、风、太阳能分别属于其子类。原始各项独立四舍五入，完整年度三项之和与 100% 相差至多 0.001 个百分点。保留原始精度。WDI 的可再生终端消费占比另列，两者都不能当作发电占比。一次能源截至 2024 年。
- 原始缺项、来源口径差异或区域代码不匹配均可能导致空白。地图国家级着色不能解释为城市或网格数据。互联网使用率、研发投入等也不能直接解释为 AI 采用率。

## 更新与校验

项目根目录执行 `python3 scripts/data.py /路径/空缓存目录`，需 Python 3.9+、curl 和网络。脚本复用现存缓存，若需重新下载请换空目录。它使用固定历史截止年和指定 HadCRUT 版本，其他上游会修订。若要逐字节复现本版，请保留交付的 JSON。重新采集后应核查哈希、许可、GDP 基年及模型起点。运行 `node --test tests/data.test.js` 验证来源索引、缺失与零值、数值尺度、人均换算、能源误差和年度范围。这些检查不构成对上游统计准确性的独立认证。
