import React,{useEffect,useRef,useState} from 'react'
import {clamp,location,paint,rad,renderer,shapes,wrap} from './earth-render.js'

const base=import.meta.env.BASE_URL+'earth/'
const home=flat=>flat?{lon:0,lat:0,z:1}:{lon:104,lat:29,z:1}
const style={position:'absolute',inset:0,height:'100%',width:'100%'}
function image(name){
  const img=new Image()
  img.src=base+name+'.webp'
  return img.decode().then(()=>img)
}
// Software rasterisation for browsers that cannot initialise WebGL 2.
function software(canvas){
  const ctx=canvas.getContext('2d'),map=document.createElement('canvas')
  map.width=2048;map.height=1024
  const m=map.getContext('2d',{willReadFrequently:true})
  let pixels
  return {
    update(night,layer){
      m.drawImage(night,0,0,2048,1024);m.drawImage(layer,0,0,2048,1024)
      pixels=m.getImageData(0,0,2048,1024).data
    },
    draw(v,r){
      const w=canvas.width,h=canvas.height,im=ctx.createImageData(w,h),p=im.data
      const c=Math.cos(v.lat*rad),s=Math.sin(v.lat*rad)
      for(let j=0;j<h;j++)for(let i=0;i<w;i++){
        const x=(i+.5-w/2)/r,y=(h/2-j-.5)/r,q=x*x+y*y,k=4*(j*w+i)
        if(q>1){
          if(q>2)continue
          p[k]=40;p[k+1]=144;p[k+2]=255;p[k+3]=230*Math.exp(-24*(Math.sqrt(q)-1))
          continue
        }
        const z=Math.sqrt(1-q),lon=Math.atan2(x,z*c-y*s)/rad+v.lon
        const a=(Math.floor((lon+180)*2048/360)+4096)&2047,b=clamp(Math.floor((.5-Math.asin(y*c+z*s)/Math.PI)*1024),0,1023)
        const t=4*(2048*b+a),rim=(1-z)**4*(1-.44*x+.4*y)
        p[k]=pixels[t]+95*rim;p[k+1]=pixels[t+1]+185*rim;p[k+2]=pixels[t+2]+255*rim;p[k+3]=255
      }
      ctx.putImageData(im,0,0)
    }
  }
}
function mount(host,tip,props,notify){
  let gpu,soft,night,land=[],dead=false,dirty=true,raf=0,prev=0,elapsed=0,overlayKey='',lastHover=0
  const low=props.current.quality==='low'||(props.current.quality==='auto'&&(innerWidth<700||navigator.deviceMemory<=2))
  const make=()=>{const el=document.createElement('canvas');Object.assign(el.style,style);host.append(el);return el}
  const gpuCanvas=make(),cpuCanvas=make(),flatCanvas=make()
  const media=matchMedia('(prefers-reduced-motion: reduce)')
  const controller=new AbortController(),signal=controller.signal
  const listen=(el,event,fn)=>el.addEventListener(event,fn,{signal,passive:false})
  const layer=document.createElement('canvas')
  const hit=document.createElement('canvas').getContext('2d')
  const switchToCPU=()=>{
    gpu?.dispose();gpu=null;soft=software(cpuCanvas)
    if(night)soft.update(night,layer)
    dirty=true;notify('cpu')
  }
  try{gpu=renderer(gpuCanvas)}catch{switchToCPU()}
  listen(gpuCanvas,'webglcontextlost',switchToCPU)
  const res=low||gpu?.max<4096?2048:4096
  layer.width=res;layer.height=res/2
  const views=[home(false),home(true)],targets=views.map(v=>({...v}))
  const flat=()=>!!props.current.flat,idx=()=>Number(flat()),view=()=>views[idx()],goal=()=>targets[idx()]
  const radius=()=>view().z*(flat()?Math.min(host.clientWidth*.49,host.clientHeight*.90):Math.min(host.clientWidth*.445,host.clientHeight*.395))
  function updateLayer(){
    const p=props.current,key=JSON.stringify([p.values,p.opacity,p.borders,p.selected])
    if(!night||key===overlayKey)return
    overlayKey=key
    paint(layer,land,p);gpu?.upload(3,layer);soft?.update(night,layer);dirty=true
  }
  function fly(id,initial=false){
    const c=props.current.countries.find(x=>x.id===id)
    const biggest=land.filter(x=>x.id===id).sort((a,b)=>(b.east-b.west)*(b.north-b.south)-(a.east-a.west)*(a.north-a.south))[0]
    const lon=biggest?(biggest.west+biggest.east)/2:c?.lon
    const lat=biggest?(biggest.north+biggest.south)/2:c?.lat
    if(!Number.isFinite(lon)||!Number.isFinite(lat))return
    targets.forEach((v,i)=>Object.assign(v,{lon,lat,z:i?2.2:1.23}))
    if(initial)views.forEach((v,i)=>Object.assign(v,targets[i]))
  }
  Promise.all([image('night'+res),image('day'+res),image('mist'),fetch(base+'land.json',{signal}).then(r=>r.json())])
    .then(([n,d,m,rows])=>{
      if(dead)return
      land=shapes(rows);night=n
      gpu?.upload(0,n);gpu?.upload(1,d);gpu?.upload(2,m)
      if(props.current.selected!=='WLD')fly(props.current.selected,true)
      updateLayer();notify(gpu?'':'cpu')
    }).catch(()=>{if(!dead)notify('error')})
  function zoom(f){goal().z=clamp(goal().z*f,flat()?1:.52,10);dirty=true}
  function act(type){
    if(type==='in'||type==='out')zoom(type==='in'?1.24:1/1.24)
    if(type==='reset')targets.forEach((v,i)=>Object.assign(v,home(!!i)))
    if(type==='fly')fly(props.current.selected)
    dirty=true
  }
  function draw(t){
    raf=requestAnimationFrame(draw)
    const p=props.current,reduced=p.reduce||media.matches
    const dt=Math.min(.1,(t-prev)/1000)
    if(!night||document.hidden||!host.clientWidth||dt<(soft ? .05 : low ? .033 : .016))return
    prev=t
    const v=view(),g=goal(),f=reduced?1:1-Math.exp(-dt*10)
    if(p.spin&&!pointers.size)g.lon=wrap(g.lon+dt*2.6)
    for(const k of ['lat','lon','z']){
      const delta=k==='lon'?wrap(g[k]-v[k]):g[k]-v[k]
      if(Math.abs(delta)>1e-5){v[k]+=Math.abs(delta)<.0002?delta:delta*f;dirty=true}
    }
    v.lon=wrap(v.lon)
    if(!reduced)elapsed+=dt
    if(!dirty&&(flat()||soft||reduced||Math.floor(elapsed*8)===Math.floor((elapsed-dt)*8)))return
    dirty=false
    gpuCanvas.hidden=flat()||!gpu;cpuCanvas.hidden=flat()||!soft;flatCanvas.hidden=!flat()
    const canvas=flat()?flatCanvas:gpu?gpuCanvas:cpuCanvas
    const scale=Math.min(devicePixelRatio||1,low?1:2,(soft&&!flat()?820:2560)/Math.max(host.clientWidth,host.clientHeight))
    const w=Math.max(1,Math.round(host.clientWidth*scale)),h=Math.max(1,Math.round(host.clientHeight*scale)),r=radius()*scale
    if(canvas.width!==w||canvas.height!==h){canvas.width=w;canvas.height=h}
    if(flat()){
      const ctx=canvas.getContext('2d')
      ctx.clearRect(0,0,w,h)
      const left=w/2-r-v.lon*r/180,top=h/2-r/2+v.lat*r/180
      for(let x=left-2*r;x<w;x+=2*r){
        ctx.drawImage(night,x,top,2*r,r);ctx.drawImage(layer,x,top,2*r,r)
      }
    }else (gpu||soft).draw(v,r,elapsed)
  }
  const pointers=new Map()
  let moved=false,start,hoverTimer
  const distance=()=>{const [a,b]=pointers.values();return Math.hypot(a.x-b.x,a.y-b.y)}
  function pick(e,hover=false){
    const b=host.getBoundingClientRect(),x=e.clientX-b.left,y=e.clientY-b.top
    const point=location((x-b.width/2)/radius(),(b.height/2-y)/radius(),view(),flat())
    tip.hidden=true
    if(!point)return {}
    const [lon,lat]=point
    const id=land.find(f=>lon>=f.west&&lon<=f.east&&lat>=f.south&&lat<=f.north&&hit.isPointInPath(f.path,lon,lat,'evenodd'))?.id
    const p=props.current,c=p.countries.find(c=>c.id===id)
    if(hover){
      p.onCoords?.(lat,lon);host.style.cursor=c?'pointer':'grab'
      if(c){tip.textContent=(p.en?c.name:c.zh)||c.name;tip.hidden=false;tip.style.left=Math.max(4,Math.min(x+16,b.width-tip.offsetWidth-5))+'px';tip.style.top=Math.max(5,y-34)+'px'}
    }
    return {lon,lat,id:c?.id}
  }
  listen(host,'pointerdown',e=>{
    if(e.button!==0)return
    clearTimeout(hoverTimer)
    host.focus({preventScroll:true});host.setPointerCapture(e.pointerId)
    start={x:e.clientX,y:e.clientY};pointers.set(e.pointerId,start)
    moved=pointers.size>1;tip.hidden=true;host.style.cursor='grabbing'
  })
  listen(host,'pointermove',e=>{
    const old=pointers.get(e.pointerId)
    if(!old){
      clearTimeout(hoverTimer)
      hoverTimer=setTimeout(()=>{lastHover=performance.now();pick(e,true)},Math.max(0,65-performance.now()+lastHover))
      return
    }
    const dist=pointers.size===2?distance():0
    pointers.set(e.pointerId,{x:e.clientX,y:e.clientY})
    if(dist)zoom(distance()/dist)
    moved=moved||Math.hypot(e.clientX-start.x,e.clientY-start.y)>4
    if(!moved)return
    const k=(flat()?180:65)/radius()/(dist?2:1),v=view()
    v.lon=goal().lon=wrap(v.lon-(e.clientX-old.x)*k)
    v.lat=goal().lat=clamp(v.lat+(e.clientY-old.y)*k,-89.9,89.9);dirty=true
  })
  listen(host,'pointerup',e=>{
    if(!pointers.delete(e.pointerId))return
    host.style.cursor='grab'
    if(!moved){const {id}=pick(e);if(id)props.current.onSelect?.(id)}
  })
  for(const event of ['pointercancel','lostpointercapture'])listen(host,event,e=>pointers.delete(e.pointerId))
  listen(host,'pointerleave',()=>{clearTimeout(hoverTimer);tip.hidden=true})
  listen(host,'dblclick',e=>{
    const {lat,lon}=pick(e)
    if(lat!=null)Object.assign(goal(),{lat,lon,z:clamp(goal().z*1.45,1,10)})
  })
  listen(host,'wheel',e=>{e.preventDefault();zoom(Math.exp(clamp(-e.deltaY*.0018,-.36,.36)))})
  listen(host,'keydown',e=>{
    const g=goal()
    if(e.key==='ArrowLeft')g.lon-=10/g.z
    else if(e.key==='ArrowRight')g.lon+=10/g.z
    else if(e.key==='ArrowUp')g.lat=clamp(g.lat+10/g.z,-90,90)
    else if(e.key==='ArrowDown')g.lat=clamp(g.lat-10/g.z,-90,90)
    else if(['+','=','-','Home'].includes(e.key))act(e.key==='Home'?'reset':e.key==='-'?'out':'in')
    else return
    e.preventDefault();e.stopPropagation()
  })
  const ro=new ResizeObserver(()=>{dirty=true});ro.observe(host)
  raf=requestAnimationFrame(draw)
  return {act,update(){dirty=true;tip.hidden=true;updateLayer()},dispose(){
    dead=true;clearTimeout(hoverTimer);controller.abort();ro.disconnect();cancelAnimationFrame(raf);gpu?.dispose();host.replaceChildren()
  }}
}
export default function Globe(props){
  const host=useRef(),tip=useRef(),engine=useRef(),latest=useRef(props)
  latest.current=props
  const [status,set]=useState('loading'),en=props.en
  useEffect(()=>{set('loading');const instance=mount(host.current,tip.current,latest,set);engine.current=instance;return ()=>instance.dispose()},[props.quality])
  useEffect(()=>engine.current?.update(),[props.flat,props.borders,props.opacity,JSON.stringify(props.values),props.selected,props.en])
  useEffect(()=>engine.current?.act(props.command?.type),[props.command?.n])
  const label={loading:en?'Loading Earth…':'正在加载地球…',cpu:en?'Software rendering':'软件渲染',error:en?'Map assets unavailable. Reload to retry.':'地球素材加载失败，请刷新重试。'}[status]
  return <div style={{...style,overflow:'hidden',background:'#030710 url('+base+'sky.webp) center / cover'}}>
    <div ref={host} tabIndex={0} role="application" aria-label={en?'Earth. Arrow keys rotate, plus and minus zoom, Home resets.':'地球，方向键旋转，加减键缩放，Home 键重置'} style={{...style,touchAction:'none',cursor:'grab'}}/>
    <span hidden ref={tip} style={{position:'absolute',pointerEvents:'none',color:'white',background:'#081322ed',border:'1px solid #486681',padding:'5px 10px',fontSize:13,borderRadius:6}}/>
    {label&&<small role="status" style={{position:'absolute',pointerEvents:'none',left:'50%',top:status==='cpu'?'91%':'50%',transform:'translate(-50%,-50%)',color:'#adcae5'}}>{label}</small>}
  </div>
}
