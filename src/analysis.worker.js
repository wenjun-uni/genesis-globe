import {ensemble,sensitivity} from './model.js'
self.onmessage=({data:{kind,countries,params,year,metric,id,start,seed}})=>{
 try{let args=[countries,params,year,metric,id];self.postMessage(kind==='mc'?ensemble(...args,32,seed??1,{start}):sensitivity(...args,{start,...(seed===null?{}:{seed})}))}catch{self.postMessage(null)}
}
