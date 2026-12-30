import test from 'node:test'
import assert from 'node:assert/strict'
import {simulate, normalize, presets} from '../src/model.js'

// No historical snapshot needed. Two fictional regions with contrasting inputs.
const regions = [
  {id:'AAA', years:{2025:{pop:500000, gdp:1000000000, co2:0.003, energy:1}}},
  {id:'BBB', years:{2025:{pop:700000, gdp:3500000000, co2:0.007, energy:2}}}
]
test('synthetic global totals reconcile across all projected years', () => {
  const projection = simulate(regions)
  assert.equal(Object.keys(projection.WLD).length, 75)
  for (let year=2026; year<=2100; year++) {
    for (const key of ['pop','gdp','co2','energy']) {
      const sum = projection.AAA[year][key] + projection.BBB[year][key]
      assert.ok(Number.isFinite(sum) && sum >= 0)
      assert.equal(projection.WLD[year][key], sum)
    }
  }
})
test('invalid controls fall back to defaults and duplicate regions count once', () => {
  assert.deepEqual(normalize({health:Infinity, mobility:'3'}), presets[0].params)
  assert.deepEqual(simulate([...regions, regions[0]]), simulate(regions))
})
