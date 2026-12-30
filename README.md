# GENESIS · 创世纪

![GENESIS](showcase/cover.svg)

[English](README.en.md) · [架构、开发与路线图](DEVELOPMENT.md) · [自动测试](https://github.com/wenjun-uni/genesis-globe/actions/workflows/checks.yml) · [操作动图](showcase/demo.gif) · [发布版本](https://github.com/wenjun-uni/genesis-globe/releases)

在可旋转的地球上浏览历史指标，改变人口、技术、能源等假设，对比不同情景下的长期演化。

![GENESIS · 示例画面](showcase/preview.png)

<details>
<summary>展开查看实际操作</summary>

旋转地球并选择区域。示例使用本地历史数据，首次运行需自行重建。

![展开查看实际操作](showcase/demo.gif)

</details>

## 从源码运行

需要 Node.js 22、npm、Python 3.9 以上、curl 和网络连接。在仓库根目录执行以下命令。

```sh
npm ci
python3 scripts/data.py
npm run dev
```

打开终端显示的本机地址。选择国家或地区，切换指标、时间和地图模式，再调整模拟参数对比基线。历史数据与模型结果分开显示，2026 年以后的曲线是情景假设。

## 数据与素材

- 公开仓库保留采集脚本，第三方历史快照由运行者从原始来源重建。首次采集需联网，生成 `public/data.json`。后续可复用本地缓存，来源许可、口径和版本限制见[数据说明](docs/data.md)。
- [地球素材与署名](docs/globe.md)列出了由 NASA Earth Observatory、NOAA 等来源制作的日夜贴图和 Natural Earth 边界。需要重建时安装 Pillow、NumPy、pyshp，运行 `python3 scripts/earth.py`。
- [模型说明](docs/model.md)记录参数、校准与不确定性。跨期比较要考虑缺失值和统计口径变化。

## 检查与构建

```sh
npm test
npm run build
npm start
```

生产预览位于 http://127.0.0.1:4178/ 。装有 Chrome 时可用 `npm run e2e` 测试地球交互。模型网关默认关闭。若自行配置 `GENESIS_PROVIDER`、`GENESIS_MODEL` 和 `GENESIS_KEY`，仅在本机进程设置。模型请求会把所选情景发送至所配置的服务。

## 相关项目

[GENESIS Lab](https://github.com/wenjun-uni/genesis-lab) · [Timeline 2030](https://github.com/wenjun-uni/timeline-2030) · [作品目录](https://github.com/wenjun-uni/wenjun-uni)

## 许可范围

本项目的原创代码采用 [MIT 许可](LICENSE)。上游代码、第三方数据、素材和商标分别遵循原有条款。
