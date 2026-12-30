import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {controls,presets,simulate,ensemble,sensitivity,normalize} from '../src/model.js'

const countries=JSON.parse(readFileSync(new URL('../public/data.json',import.meta.url))).countries
const tiny=['CHN','USA','IND','WLD'].map(id=>countries.find(c=>c.id===id))
const base=presets[0].params
const near=(a,b,eps=1e-9)=>assert.ok(Math.abs(a-b)<=eps*Math.max(1,Math.abs(a),Math.abs(b)),a+' vs '+b)
const model=simulate(countries)
test('integration: 75 annual states, covered population and balanced world flows',()=>{
  const ids=Object.keys(model).filter(k=>k!=='WLD')
  assert.ok(ids.length>180)
  assert.equal(Object.keys(model.WLD).length,75)
  let cum=0
  for(let y=2026;y<=2100;y++){
    const rows=ids.map(i=>model[i][y]),w=model.WLD[y]
    for(const k of ['pop','energy','gdp','co2','labor','exportsModel','importsModel'])
      near(rows.reduce((s,r)=>s+(r[k]??0),0),w[k])
    near(rows.reduce((s,r)=>s+r.migration,0),0,1e-6)
    near(w.exportsModel,w.importsModel)
    near(w.gdp/w.pop,w.perCapita)
    near(w.cumulative,cum+=w.co2)
    assert.ok(w.tempLow<=w.temp+1e-12&&w.temp<=w.tempHigh+1e-12)
  }
})
test('all 20 presets have different inputs and outcomes',()=>{
  assert.ok(presets.length>=20)
  assert.equal(new Set(presets.map(p=>JSON.stringify(p.params))).size,presets.length)
  assert.equal(new Set(presets.map(p=>JSON.stringify(simulate(tiny,p.params).WLD[2100]))).size,presets.length)
  const baseline=simulate(tiny).WLD[2050]
  assert.ok(simulate(tiny,presets[2].params).WLD[2050].co2<baseline.co2)
  assert.ok(simulate(tiny,presets[10].params).WLD[2050].pop<baseline.pop)
  assert.ok(simulate(tiny,presets[1].params).WLD[2050].ai>baseline.ai)
})
test('property sweep: finite values, nonnegative mass and normalized shares at limits and seeded interiors',()=>{
  let s=137
  for(let i=0;i<36;i++){
    const p=Object.fromEntries(controls.map(c=>[c.key,i===0?c.min:i===1?c.max:c.min+(c.max-c.min)*((s=Math.imul(s,16807)>>>0)/2**32)]))
    for(const ys of Object.values(simulate(tiny,p,{seed:i})))for(const row of Object.values(ys)){
      assert.ok(Object.values(row).every(Number.isFinite))
      assert.ok(row.pop>0&&row.gdp>0&&row.energy>=0&&row.co2>=0&&row.labor<=row.pop)
      for(const k of ['renew','nuclear','fossil','urban','young','elderly','ai','auto'])assert.ok(row[k]>=0&&row[k]<=100)
      near(row.renew+row.nuclear+row.fossil,100)
      assert.ok(row.young+row.elderly<100)
    }
  }
})
test('seed replay, branch start and immutable lookup when rewinding',()=>{
  const a=simulate(tiny,base,{seed:17}),b=simulate(tiny,base,{seed:17})
  assert.deepEqual(a,b)
  assert.notEqual(a.WLD[2050].gdp,simulate(tiny,base,{seed:18}).WLD[2050].gdp)
  const fork=simulate(tiny,presets[2].params,{start:2050,seed:17}),ref=simulate(tiny)
  assert.deepEqual(fork.WLD[2049],ref.WLD[2049])
  assert.notEqual(fork.WLD[2050].co2,ref.WLD[2050].co2)
  assert.deepEqual(fork.CHN[2030],ref.CHN[2030])
})
test('diagnostics agree with direct simulations and reproduce quantiles',()=>{
  const opts={start:2040}
  const list=sensitivity(tiny,base,2050,'temp','WLD',opts)
  assert.equal(list.length,controls.length)
  for(const r of list)near(r.value,simulate(tiny,{...base,[r.key]:base[r.key]+r.step},opts).WLD[2050].temp)
  const q=ensemble(tiny,base,2090,'perCapita','CHN',20,23,opts)
  assert.deepEqual(q,ensemble(tiny,base,2090,'perCapita','CHN',20,23,opts))
  assert.ok(q.n===20&&q.p10<q.p50&&q.p50<q.p90)
})
test('missing observations stay absent, historical nominal values never enter real output',()=>{
  const one=[{id:'AAA',years:{2025:{pop:50,nominal:1000,energy:10}}}]
  const r=simulate(one)
  assert.equal(r.AAA[2026].gdp,undefined)
  assert.equal(r.AAA[2026].renew,undefined)
  assert.equal(r.WLD[2026].co2,undefined)
  assert.equal(r.WLD[2026].temp,undefined)
  assert.deepEqual(sensitivity(one,{},2050,'co2'),[])
  assert.equal(ensemble(one,{},2050,'co2').n,0)
})
test('malformed parameters, duplicates and empty data are safe',()=>{
  assert.deepEqual(normalize({clean:NaN,health:Infinity,mobility:'3'}),base)
  assert.equal(normalize({clean:1e6}).clean,100)
  assert.deepEqual(simulate([...tiny,...tiny]),simulate(tiny))
  assert.deepEqual(simulate([]).WLD[2026],{})
})
test('calibration diagnostics against UN WPP 2024 medium, via OWID',t=>{
  const refs={2050:9664378585,2084:10289315239,2100:10180160744}
  for(const [year,value] of Object.entries(refs)){
    const pop=model.WLD[year].pop,error=(pop/value-1)*100
    t.diagnostic(year+' '+Math.round(pop)+' vs '+value+' relative error '+error.toFixed(4)+'%')
    assert.ok(Math.abs(error)<2,'calibration drift exceeds 2%, review input vintage and assumptions')
  }
})
