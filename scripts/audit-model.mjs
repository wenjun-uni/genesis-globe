// Recompute numerical checks on the entire bundled dataset and all scenarios.
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {performance} from 'node:perf_hooks'
import {simulate,presets} from '../src/model.js'
const {countries}=JSON.parse(readFileSync(new URL('../public/data.json',import.meta.url)))
let states=0, maxShareError=0,maxMigrationError=0,maxPopulationError=0
const durations=[]
for(const {params} of presets){
  const start=performance.now()
  const path=simulate(countries,params)
  durations.push(performance.now()-start)
  for(let y=2026;y<=2100;y++){
    let pop=0,migration=0
    for(const [id,years] of Object.entries(path)){
      const r=years[y]
      states++
      assert.ok(Object.values(r).every(Number.isFinite),id+' '+y+' non-finite value')
      assert.ok(r.pop>0&&r.labor<=r.pop&&r.labor>0&&r.young+r.elderly<=100)
      for(const k of ['gdp','energy','co2','nuclear','renew','fossil'])if(k in r)assert.ok(r[k]>=0)
      if(r.renew!=null)maxShareError=Math.max(maxShareError,Math.abs(r.renew+r.fossil+r.nuclear-100))
      if(id!=='WLD'){pop+=r.pop;migration+=r.migration}
    }
    maxMigrationError=Math.max(maxMigrationError,Math.abs(migration))
    maxPopulationError=Math.max(maxPopulationError,Math.abs(pop-path.WLD[y].pop))
    assert.equal(path.WLD[y].exportsModel,path.WLD[y].importsModel)
  }
}
assert.ok(maxShareError<1e-9&&maxMigrationError<1e-6&&maxPopulationError<1e-4)
durations.sort((a,b)=>a-b)
console.log(JSON.stringify({node:process.version,platform:process.platform,arch:process.arch,scenarios:presets.length,states,maxShareError,maxMigrationError,maxPopulationError,medianMs:(durations[9]+durations[10])/2,minMs:durations[0],maxMs:durations.at(-1)},null,2))
