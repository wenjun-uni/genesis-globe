import React,{useState} from 'react'
import {LayoutGrid,Globe2,Flag,ChartNoAxesCombined,Users, Zap,CloudSun,Cpu,ArrowLeftRight,Orbit,FlaskConical,GitCompare, Sparkles,Files,Settings,Earth,TrendingUp,Cloud,Leaf,Thermometer,Building2} from 'lucide-react'
export const nav='全球总览|数字地球|国家与地区|全球经济|人口与社会|能源与资源|气候与环境|人工智能与科技|全球贸易|文明未来模拟|政策实验室|情景对比|文明分析师|数据报告|系统设置'.split('|')
export const english='Overview|Digital Earth|Countries & regions|Economy|Population|Energy|Climate|AI & technology|Trade|Simulation|Policy lab|Scenarios|Analyst|Reports|Settings'.split('|')
export const icons=[LayoutGrid,Globe2,Flag,ChartNoAxesCombined,Users,Zap,CloudSun,Cpu,ArrowLeftRight,Orbit,FlaskConical,GitCompare,Sparkles,Files,Settings]
export const colors=['#5bbcff','#4fdfbb','#ffb65c','#c09aff','#ff8589','#74d699','#88aafa']
export const symbols={pop:Users,gdp:TrendingUp,energy:Zap,co2:Cloud,temp:Thermometer,renew:Leaf,urban:Building2,ai:Cpu}
export const years=Array.from({length:141},(_,i)=>1960+i)
export const finite=Number.isFinite
export function fmt(v,en=false,d=2){
 if(!finite(v))return '—'
 let [n,u]=(en?[[1e12,'T'],[1e9,'B'],[1e6,'M'],[1e3,'K']]:[[1e12,'万亿'],[1e8,'亿'],[1e4,'万']]).find(([n])=>Math.abs(v)>=n)||[1,'']
 return (v/n).toLocaleString(en?'en':'zh',{maximumFractionDigits:d,minimumFractionDigits:Math.abs(v/n)<100&&v%1!==0?Math.min(2,d):0})+u
}
export function Icon({i:I,label,active,children,...p}){return <button title={label} aria-label={label} className={'icon '+(active?'active':'')} {...p}><I size={18} strokeWidth={1.7}/>{children}</button>}
export function line(a,w,h,min,max,offset=0,range=a.length-1){
 let s='',gap=true
 a.forEach((v,i)=>{if(!finite(v)){gap=true;return} s+=(gap?'M':'L')+((i+offset)*w/(range||1)).toFixed(2)+' '+(h-(v-min)/(max-min||1)*h).toFixed(2);gap=false})
 return s
}
export function Spark({a,color,id}){
 const valid=a.filter(finite);if(valid.length<2)return null
 const path=line(a,90,28,Math.min(...valid),Math.max(...valid))
 return <svg className="spark" viewBox="-1 -4 94 40" aria-hidden><defs><linearGradient id={'s'+id} x2="0" y2="1"><stop stopColor={color} stopOpacity=".28"/><stop offset="1" stopColor={color} stopOpacity="0"/></linearGradient></defs>{valid.length===a.length&&<path d={path+'L90 36H0Z'} fill={'url(#s'+id+')'}/>}<path d={path} stroke={color} strokeWidth="1.7" fill="none" strokeLinejoin="round"/></svg>
}
export function Plot({series,start=1960,end=2100,year,en,unit='',jump}){
 const [hover,set]=useState(null),all=series.flatMap(s=>s.a).filter(finite)
 if(!all.length)return <p>{en?'No reliable data':'暂无可靠数据'}</p>
 let lo=Math.min(...all),hi=Math.max(...all);if(lo===hi){lo-=1;hi+=1}
 const x=y=>64+(y-start)*520/(end-start),at=Math.max(start,Math.min(end,hover??year)),y=v=>155-(v-lo)/(hi-lo)*138
 return <div className="plot"><svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 610 192" onPointerMove={e=>{let r=e.currentTarget.getBoundingClientRect();set(Math.max(start,Math.min(end,Math.round(start+((e.clientX-r.left)/r.width*610-64)/520*(end-start)))) )}} onPointerLeave={()=>set(null)} onClick={()=>jump?.(at)}>
 {[0,.25,.5,.75,1].map(f=><g key={f}><path d={'M64 '+(17+138*f)+'h520'} stroke="#748ba8" opacity=".25"/><text x="57" y={22+138*f} textAnchor="end">{fmt(hi-f*(hi-lo),en,1)}</text><text x={64+520*f} y="180" textAnchor="middle">{Math.round(start+f*(end-start))}</text></g>)}
 {start<2026&&end>=2026&&<path d={'M'+x(2026)+' 10V158'} stroke="#8799ad" strokeDasharray="3 4"/>}
 {series.map(({a},i)=><g key={i}>{[false,true].map(sim=><path key={String(sim)} d={line(a.map((v,j)=>(start+j>=2026)===sim?v:null),520,138,lo,hi)} transform="translate(64 17)" fill="none" stroke={colors[i%7]} strokeWidth="2.5" strokeLinejoin="round" strokeDasharray={sim?'6 3':undefined}/>)}{a.map((v,j)=>finite(v)&&!finite(a[j-1])&&!finite(a[j+1])?<circle key={j} cx={x(start+j)} cy={y(v)} r="3" fill={colors[i%7]}/>:null)}{finite(a[at-start])&&<circle cx={x(at)} cy={y(a[at-start])} r="4" fill={colors[i%7]}/>}</g>)}
 <path d={'M'+x(at)+' 10V158'} stroke="#91a5bc" opacity=".6"/></svg><div className="legend"><b>{at}</b>{series.map((s,i)=><span key={i} style={{color:colors[i%7]}}>{s.name}　{fmt(s.a[at-start],en)} {unit}</span>)}</div></div>
}
