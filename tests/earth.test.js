import test from 'node:test'
import assert from 'node:assert/strict'
import {location,color,wrap,rad} from '../src/earth-render.js'
import {readFileSync} from 'node:fs'
test('orthographic picking inverts the visible hemisphere, including date line',()=>{
  let n=0
  for(let lat=-80;lat<=80;lat+=20)for(let lon=-180;lon<180;lon+=15){
    const v={lat:38,lon:172},dl=(lon-v.lon)*rad,b=lat*rad,c=v.lat*rad
    const x=Math.cos(b)*Math.sin(dl),y=Math.sin(b)*Math.cos(c)-Math.cos(b)*Math.cos(dl)*Math.sin(c)
    if(Math.sin(b)*Math.sin(c)+Math.cos(b)*Math.cos(dl)*Math.cos(c)<.001)continue
    const [a,d]=location(x,y,v,false)
    assert(Math.abs(wrap(a-lon))<1e-7&&Math.abs(d-lat)<1e-7);n++
  }
  assert(n>90);assert.equal(location(1,1,{lat:0,lon:0},false),null)
})
test('flat latitude, longitude wrap and no selection beyond poles',()=>{
  const v={lat:0,lon:170}
  assert.deepEqual(location(.1,.5,v,true),[-172,90])
  assert.equal(location(0,-.51,v,true),null)
})
test('colour endpoints match the legend',()=>{
  assert.equal(color(0),'rgb(40,74,147)');assert.equal(color(1),'rgb(255,120,83)')
})
test('packaged geometry has closed rings and valid coordinate ranges',()=>{
  const rows=JSON.parse(readFileSync(new URL('../public/earth/land.json',import.meta.url)))
  assert(new Set(rows.map(r=>r[0])).size>200)
  for(const [,rings] of rows)for(const ring of rings){
    assert.deepEqual(ring[0],ring.at(-1))
    for(const [x,y] of ring)assert(Math.abs(x)<=1800000&&Math.abs(y)<=900000)
  }
})
