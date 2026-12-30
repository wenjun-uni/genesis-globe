# GENESIS · Historical indicators and scenario modeling

![GENESIS](showcase/cover.svg)

[简体中文](README.md) · [Architecture & roadmap · 中文](DEVELOPMENT.md) · [Checks](https://github.com/wenjun-uni/genesis-globe/actions/workflows/checks.yml) · [Watch demo](showcase/demo.gif) · [Releases](https://github.com/wenjun-uni/genesis-globe/releases)

Rotate the globe to explore historical indicators, then change a population, technology or energy assumption and compare the result against a baseline. Future curves represent scenarios. They are separate from historical observations.

![GENESIS · Sample session](showcase/preview.png)

<details>
<summary>View the walkthrough</summary>

Rotate the globe and choose a region. Rebuild the historical data locally before the first run.

![View the walkthrough](showcase/demo.gif)

</details>

## Build the local dataset

Use Node.js 22, npm, Python 3.9 or later, curl and internet access. Run from the repository root.

```sh
npm ci
python3 scripts/data.py
npm run dev
```

The data script retrieves source records and creates `public/data.json`. Rebuilding at a later date may yield revised values. Open the local URL shown by Vite, choose a region and metric, move through time, then vary one assumption at a time.

## Verification and sources

Run `npm test` and `npm run build`, then use `npm start` for a [local preview](http://127.0.0.1:4178/). With Chrome available, run `npm run e2e` to exercise the globe.

- [Data sources and reuse](docs/data.md) documents definitions, gaps, revisions and attribution.
- [Globe credits](docs/globe.md) covers imagery and boundaries. To rebuild these assets, install Pillow, NumPy and pyshp before running `python3 scripts/earth.py`.
- [Model notes](docs/model.md) covers parameters, calibration and uncertainty.

The model gateway is disabled by default. Optional `GENESIS_PROVIDER`, `GENESIS_MODEL` and `GENESIS_KEY` settings belong in the local process environment. Enabling the gateway can send selected scenario details to the configured provider.

## Related projects

[GENESIS Lab](https://github.com/wenjun-uni/genesis-lab) · [Timeline 2030](https://github.com/wenjun-uni/timeline-2030) · [All projects](https://github.com/wenjun-uni/wenjun-uni)

## License

[MIT](LICENSE) applies to the original code contributed here. Upstream code, third-party data, assets and trademarks retain their own terms.
