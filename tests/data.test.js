import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
const {countries,metrics,files}=JSON.parse(readFileSync(new URL('../public/data.json',import.meta.url)))
const world=countries.find(c=>c.id==='WLD')
test('Historical provenance, geographic keys and finite annual observations',()=>{
  assert.ok(countries.length>200)
  assert.equal(new Set(countries.map(c=>c.id)).size,countries.length)
  const counts={}
  for(const c of countries){
    assert.ok(c.zh && c.name)
    assert.ok(c.lat===null || Math.abs(c.lat)<=90)
    assert.ok(c.lon===null || Math.abs(c.lon)<=180)
    for(const [year,row] of Object.entries(c.years)){
      assert.ok(year>=1960 && year<2026)
      for(const [k,v] of Object.entries(row)){
        assert.ok(metrics[k] && Number.isFinite(v))
        counts[k]=(counts[k]||0)+1
      }
      if(row.pop!=null)assert.ok(row.pop>=0)
      if(row.perCapita!=null)assert.ok(Math.abs(row.perCapita-row.gdp/row.pop)<1e-8*Math.max(1,row.perCapita))
      const shares=[row.renew,row.nuclear,row.fossil]
      for(const value of shares)if(value!=null)assert.ok(value>=0&&value<=100)
      // OWID publishes components rounded independently to three decimals.
      if(shares.every(Number.isFinite))assert.ok(Math.abs(shares.reduce((a,b)=>a+b)-100)<=.00151)
    }
  }
  for(const [k,m] of Object.entries(metrics)){
    assert.equal(counts[k],m.count)
    assert.ok(m.zh&&m.en&&m.unit&&m.license&&m.url.startsWith('https://'))
    if(m.inputs)assert.ok(m.inputs.every(i=>metrics[i]))
    else assert.match(files[m.file].sha256,/^[a-f0-9]{64}$/)
  }
})
test('Reference scales, temperature baseline, missing values, and observed zero',()=>{
  const row=world.years[2024]
  assert.ok(row.pop>8e9&&row.pop<9e9)
  assert.ok(row.gdp>8e13&&row.gdp<11e13)
  assert.ok(row.co2>35e9&&row.co2<42e9)
  assert.ok(row.temp>1.45&&row.temp<1.7)
  assert.ok(row.energy>150000&&row.energy<200000)
  assert.equal(world.years[2025].migration,0)
  assert.equal(countries.find(c=>c.id==='CHN').years[2024].temp,undefined)
})
