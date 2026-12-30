# GENESIS · 创世纪 · 开发指南

[使用说明](README.md) · [English](README.en.md)

## 运行路径

```mermaid
flowchart TD
    A["原始统计来源"] --> B["scripts/data.py"] --> C["本机历史数据"]
    C --> D["指标与地球视图"]
    C --> E["情景模型"]
    F["参数与基线"] --> E
    E --> G["曲线比较"]
```

`src/main.jsx` 读取数据和工作区状态，`src/state.js` 校验配置。`src/model.js` 定义指标、预设和模拟逻辑。地球视图由 `src/Globe.jsx` 和 `src/earth-render.js` 实现。修改数据口径前先阅读[数据说明](docs/data.md)，区分缺失值与零值。

## 怎样验证改动

1. 用 Node.js 22 执行 `npm ci`，联网运行 `python3 scripts/data.py`，确认生成 `public/data.json`。保留获取时间，避免把上游修订误当成计算回归。
2. 运行 `npm test` 与 `npm run build`。若改动渲染层，安装 Chrome 后再运行 `npm run e2e`。
3. 执行 `npm start`，打开本机 4178 端口。保持地区与基线不变，只调整一个参数，确认历史曲线不随情景改变。

## 后续计划

- 在导出的对比结果中记录模型版本、参数和数据获取时间。
- 增加展示数据缺口和估算口径的逐年提示。
