import React,{useState,useEffect} from 'react'
import {fmt,finite} from './ui.jsx'
import {simulate,presets} from './model.js'
export default function Analyst({s,db,t,name,country,unit,val,meta,scenario,missing}){
 const [q,Q]=useState(''),[answer,A]=useState(''),[busy,B]=useState(false),[remote,R]=useState(false),[provider,P]=useState(null)
 useEffect(()=>{fetch('/api/status').then(r=>r.json()).then(P).catch(()=>{})},[])
 const ask=async()=>{
 const en=/[a-z]/i.test(q)&&!/[\u3400-\u9fff]/.test(q)||!q&&s.en,l=(a,b)=>en?b:a,y=+(q.match(/\b(19[6-9]\d|20\d\d|2100)\b/)||q.match(/(19[6-9]\d|20\d\d|2100)/)||[s.year])[0],i=s.id
 let keys=/就业|自动|AI|automation|jobs/i.test(q)?['ai','auto','labor','productivity','gdp']:/人口|生育|population|birth/i.test(q)?['pop','fertility','elderly','labor']:/能源|气候|碳|energy|climate|carbon/i.test(q)?['energy','renew','co2','temp','tempLow','tempHigh']:['pop','gdp','energy','co2','temp','ai']
 const base=y>=2026?simulate(db.countries,presets[0].params,{start:s.start,...(s.seed===null?{}:{seed:s.seed})}):null
 const data=keys.map(k=>({metric:meta[k]?.[en?'en':'zh'],unit:unit(k),current:val(k,i,y),previous:val(k,i,y-1),baseline:base?.[i]?.[y]?.[k]}))
 let context={region:country(i),year:y,scenario,policyStart:s.start,seed:s.seed,params:s.params,data}
 if(remote){
 if(!confirm(t('将问题、地区、年份、参数和相关指标发送到外部模型，可能产生费用。继续？','Send question, region, year, parameters and related indicators externally? Charges may apply.')))return
 B(true);try{let r=await fetch('/api/ask',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({question:q,context,language:en?'English':'简体中文'}),signal:AbortSignal.timeout(45000)});if(!r.ok)throw Error();A(provider.model+'\n'+(await r.json()).answer)}catch{A(t('外部请求失败，请核对服务配置或使用本地模式。','External request failed. Check configuration or use local mode.'))}finally{B(false)}return}
 let lines=data.filter(a=>finite(a.current)).map(a=>a.metric+'　'+fmt(a.current,en)+' '+a.unit+(finite(a.baseline)?l('，相对基准差值 ',' · difference vs baseline ')+fmt(a.current-a.baseline,en):finite(a.previous)?l('，同比变化量 ',' · annual change ')+fmt(a.current-a.previous,en):''))
 A([l('本地数据分析模式','Local data analysis')+' · '+country(i)+' · '+y+' · '+(base?scenario:l('历史序列','Historical series')),lines.join('\n')||missing,base?l('模型用生育和死亡变化更新人口，用劳动与生产率推算产出。能源效率和能源结构共同影响排放，累计排放影响全球升温。自动化比例无法直接换算为失业人数。差值反映整组假设，单项影响可在政策实验室检验。','Births and deaths affect population. Labor and productivity drive output. Efficiency and energy mix affect emissions and cumulative warming. Automation does not directly measure job losses. Use sensitivity analysis to isolate assumptions.'):'',l('本地按关键词和年份提取所选地区指标。缺项略去。2026 年起均为假设模拟。','Local rules select indicators by keyword and year for the selected region. Missing values are omitted. From 2026 results are hypothetical.')].join('\n\n'))
 }
 return <><h3>{remote?provider?.model:t('本地数据分析模式','Local data analysis')}</h3><p>{country(s.id)} · {scenario} · {t('本地规则按问题中的年份和主题比较指标，不调用大模型。','Local rules compare indicators by topic and year without a language model.')}</p>{provider?.enabled&&<label><input type="checkbox" checked={remote} onChange={e=>R(e.target.checked)}/>{t('使用外部模型，可能收费','Use external model, charges may apply')} · {provider.model}</label>}<div className="bar">{[t('2050 年人口与基准相差多少？','Population vs baseline in 2050?'),t('2100 年能源与气候如何变化？','Energy and climate in 2100?'),t('AI 与就业','AI and jobs')].map(v=><button key={v} onClick={()=>Q(v)}>{v}</button>)}</div><textarea maxLength={2000} placeholder={t('输入问题…','Ask a question…')} value={q} onChange={e=>Q(e.target.value)}/><button className="primary" disabled={busy} onClick={ask}>{busy?'…':t('分析当前情景','Analyze scenario')}</button><div className="answer">{answer}</div></>
}
