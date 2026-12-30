import {presets,controls} from './model.js'
export const defaults={year:2026,id:'WLD',metric:'pop',preset:0,params:presets[0].params,start:2026,seed:null,en:false,light:false,wide:false,flat:false,borders:true,layer:'',opacity:.72,quality:'auto',reduce:false,compare:['CHN','USA','IND'],scenarios:[0,1,2],snapshots:[],speed:1}
export function validate(raw,ids,keys){
 if(!raw||typeof raw!=='object'||Array.isArray(raw))throw Error('format')
 const pick=(v,list,d)=>list.includes(v)?v:d,num=(v,l,h,d)=>Number.isInteger(v)&&v>=l&&v<=h?v:d
 const clean=r=>{
 let o={...defaults};for(let k of Object.keys(o))if(typeof o[k]==='boolean'&&typeof r[k]==='boolean')o[k]=r[k]
 o.year=num(r.year,1960,2100,2026);o.start=num(r.start,2026,2100,2026);o.seed=num(r.seed,0,2147483647,null);o.id=pick(r.id,ids,'WLD');o.metric=pick(r.metric,keys,'pop');o.layer=pick(r.layer,keys,'');o.preset=num(r.preset,0,presets.length-1,0);o.quality=pick(r.quality,['auto','low','high'],'auto');o.speed=pick(r.speed,[.5,1,2,5,10],1);if(Number.isFinite(r.opacity))o.opacity=Math.min(1,Math.max(0,r.opacity))
 o.params={...presets[o.preset].params};for(let c of controls){let v=r.params?.[c.key];if(Number.isFinite(v)&&v>=c.min&&v<=c.max)o.params[c.key]=v}
 for(let [k,allow] of [['compare',ids],['scenarios',presets.map((_,i)=>i)]])if(Array.isArray(r[k]))o[k]=[...new Set(r[k].filter(v=>allow.includes(v)))].slice(0,6)
 return o}
 let o=clean(raw);if(Array.isArray(raw.snapshots))o.snapshots=raw.snapshots.slice(0,40).filter(s=>s?.state&&typeof s.name==='string').map(s=>({name:s.name.slice(0,80),state:{...clean(s.state),snapshots:undefined}}));return o
}
export function download(name,body,type='application/json'){
 let a=document.createElement('a');a.href=URL.createObjectURL(body instanceof Blob?body:new Blob([body],{type}));a.download=name;a.click();setTimeout(()=>URL.revokeObjectURL(a.href),30000)
}
export async function png(svg){
 let s=svg.cloneNode(true);s.setAttribute('width',1220);s.setAttribute('height',384);s.querySelectorAll('text').forEach(t=>t.setAttribute('fill','#c5d9ef'))
 let im=new Image();im.src='data:image/svg+xml;charset=utf-8,'+encodeURIComponent(new XMLSerializer().serializeToString(s));await im.decode()
 let c=document.createElement('canvas');c.width=1220;c.height=384;let g=c.getContext('2d');g.fillStyle='#101b29';g.fillRect(0,0,1220,384);g.drawImage(im,0,0);c.toBlob(b=>download('GENESIS.png',b))
}
