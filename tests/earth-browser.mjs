// From project root, run node tests/earth-browser.mjs. Chrome is used by default.
import {chromium} from 'playwright'
import {createServer} from 'vite'
import assert from 'node:assert/strict'
const server=await createServer({server:{port:0,host:'127.0.0.1'},logLevel:'error'})
await server.listen()
try{
  for(const cpu of [false,true]){
    const browser=await chromium.launch({channel:process.env.CHROME_CHANNEL||'chrome',args:cpu?['--disable-webgl']:['--enable-unsafe-swiftshader','--use-angle=swiftshader']})
    try{
      const p=await browser.newPage({viewport:{width:900,height:740}})
      const errors=[]
      p.on('pageerror',e=>errors.push(e.message))
      await p.goto(server.resolvedUrls.local[0]+'tests/earth.html')
      await p.waitForFunction(cpu=>{
        const canvas=document.querySelectorAll('canvas')[cpu?1:0]
        return canvas&&!canvas.hidden&&canvas.width>700
      },cpu,{timeout:60000})
      if(process.env.EARTH_SCREENSHOTS)await p.screenshot({path:process.env.EARTH_SCREENSHOTS+'/'+(cpu?'cpu':'gpu')+'.png',timeout:60000})
      await p.mouse.click(450,370)
      assert.equal(await p.evaluate(()=>window.picked),'CHN')
      await p.mouse.move(470,370)
      await p.waitForFunction(()=>window.coords?.[1]>108)
      await p.mouse.wheel(0,-300)
      await p.waitForTimeout(350)
      await p.mouse.move(471,370)
      await p.waitForFunction(()=>window.coords?.[1]<108)
      await p.mouse.down();await p.mouse.move(650,370,{steps:5});await p.mouse.up()
      await p.mouse.move(450,370)
      await p.waitForFunction(()=>window.coords?.[1]<95)
      await p.evaluate(()=>update({selected:'CHN',values:{CHN:.7},command:{type:'fly',n:2}}))
      await p.waitForTimeout(300)
      await p.evaluate(()=>update({flat:true,values:{CHN:1},opacity:1,command:{type:'reset',n:3}}))
      // Verify that the flat map actually paints the same country at the hit location.
      await p.waitForFunction(()=>{
        const canvas=document.querySelectorAll('canvas')[2]
        if(canvas.hidden)return false
        const [r,g,b]=canvas.getContext('2d').getImageData(705,300,1,1).data
        return r>240&&g>110&&g<130&&b<90
      })
      await p.evaluate(()=>window.picked=null)
      await p.mouse.click(705,300)
      assert.equal(await p.evaluate(()=>window.picked),'CHN')
      assert.deepEqual(errors,[])
      console.log(cpu?'Canvas software globe passed':'WebGL 2 globe passed')
    }finally{await browser.close()}
  }
}finally{await server.close()}
