// GENESIS 1.0 · annual exploratory stock/flow model. See docs/model.md.
// Deliberately independent of the DOM, network and local storage.
export const version = '1.0'
const entries = [
  ['productivityRate','基础生产率增速','Underlying productivity growth',1.7,'%',-3,5,.1,'年增速，另叠加技术、教育和气候效应','Annual rate before technology, education and climate effects'],
  ['aiInvestment','人工智能研发','AI investment',45],
  ['automation','自动化推广','Automation diffusion',45],
  ['education','教育投入','Education',50],
  ['investment','生产性投资','Productive investment',50],
  ['openness','贸易开放','Trade openness',50],
  ['fertilityShift','生育率变化','Fertility shift',0,'',-1.5,1.5,.05,'每名妇女相对基准增加的生育数','Additional births per woman relative to baseline'],
  ['health','医疗改善','Healthcare',50],
  ['participation','劳动参与支持','Labor participation support',50],
  ['mobility','跨国流动','Cross-border mobility',30],
  ['urbanization','城市化投入','Urban investment',45],
  ['clean','可再生能源投资','Renewables investment',45],
  ['nuclearBuild','核能建设','Nuclear deployment',20],
  ['efficiency','能源效率改进','Efficiency improvements',50],
  ['carbon','碳减排力度','Carbon mitigation',35],
  ['scarcity','资源短缺压力','Resource scarcity',20],
  ['adaptation','气候适应投入','Climate adaptation',45],
  ['tcre','累计排放温度响应','Climate response to cumulative emissions',.45,'°C',.27,.63,.01,'每累计排放一万亿吨二氧化碳对应的升温','Warming per trillion tonnes of cumulative CO₂']
]
export const controls = entries.map(([key,zh,en,initial,unit='%',min=0,max=100,step=1,zhHint='情景强度，0 最低、100 最高。非实测比例。',enHint='Scenario intensity, from 0 (lowest) to 100 (highest). Not an observed share.'])=>({key,zh,en,initial,unit,min,max,step,zhHint,enHint}))
const base = Object.fromEntries(controls.map(c=>[c.key,c.initial]))
export const presets = [
  ['基准发展','Baseline',{}],
  ['人工智能加速发展','Accelerated AI',{aiInvestment:95,education:75,automation:75}],
  ['全球清洁能源革命','Clean energy revolution',{clean:100,carbon:85,efficiency:75}],
  ['高度自动化社会','Automated society',{automation:100,aiInvestment:75,participation:35}],
  ['全球科技大爆发','Technology boom',{productivityRate:3.1,aiInvestment:90,education:85,efficiency:75}],
  ['全球经济繁荣','Economic expansion',{investment:90,openness:90,productivityRate:2.5}],
  ['全球长期经济衰退','Prolonged recession',{productivityRate:-.8,investment:10,openness:25}],
  ['全球贸易碎片化','Trade fragmentation',{openness:5,investment:35,mobility:10}],
  ['全球可持续合作','Sustainable cooperation',{openness:90,adaptation:90,clean:85,education:80,carbon:80}],
  ['全球人口老龄化','Population ageing',{health:95,fertilityShift:-.25,participation:40}],
  ['全球低生育率','Low fertility',{fertilityShift:-.65}],
  ['生育率恢复','Fertility recovery',{fertilityShift:.45,health:60}],
  ['医疗科技重大突破','Medical breakthrough',{health:100,participation:65}],
  ['全球教育水平提升','Education expansion',{education:100,participation:65}],
  ['全球能源资源短缺','Energy scarcity',{scarcity:95,efficiency:70,investment:30}],
  ['严重气候变化','Severe climate change',{carbon:0,clean:5,efficiency:10,adaptation:10,tcre:.63}],
  ['快速脱碳社会','Rapid decarbonization',{carbon:100,clean:90,nuclearBuild:80,efficiency:90}],
  ['全球高效率城市化','Efficient urbanization',{urbanization:100,efficiency:95,investment:75}],
  ['技术发展停滞','Technology stagnation',{productivityRate:.2,aiInvestment:5,automation:5,efficiency:25}],
  ['自定义情景','Custom scenario',{investment:60,clean:55}]
].map(([zh,en,p])=>({zh,en,params:{...base,...p}}))
const pct='%', dollars='2015 USD', people='people'
export const metrics=Object.fromEntries([
  ['pc','人均实际 GDP','Real GDP per person',dollars,'2015 年美元'],
  ['temp','全球平均升温','Global warming','°C'],
  ['tempLow','低响应升温','Low-response warming','°C'],
  ['tempHigh','高响应升温','High-response warming','°C'],
  ['ai','AI 采用率（实验）','AI adoption (experimental)',pct],
  ['auto','任务自动化率（实验）','Task automation (experimental)',pct],
  ['old','65 岁及以上占比','Share aged 65+',pct],
  ['labor','劳动力（估算）','Labor force (estimated)',people,'人'],
  ['productivity','每名劳动者产出','Output per worker',dollars,'2015 年美元'],
  ['migration','模拟净迁移','Simulated net migration',people,'人'],
  ['popGrowth','模拟人口增速','Simulated population growth',pct],
  ['gdpGrowth','模拟实际 GDP 增速','Simulated real GDP growth',pct],
  ['exportsModel','模拟出口等价规模','Modeled export equivalent',dollars,'2015 年美元'],
  ['importsModel','模拟进口等价规模','Modeled import equivalent',dollars,'2015 年美元'],
  ['tradeModel','模拟贸易开放度','Modeled trade openness',pct],
  ['fossil','化石一次能源占比','Fossil primary energy share',pct],
  ['cumulative','2026 年起累计 CO₂','Cumulative CO₂ since 2026','t','吨'],
  ['risk','综合压力（实验指数）','Combined stress (experimental)','/100'],
  ['waterModel','缺水压力（实验指数）','Water stress (experimental)','/100'],
  ['food','粮食压力（实验指数）','Food stress (experimental)','/100']
].map(([key,zh,en,unit,unitZh=unit])=>[key,{zh,en,unit,unitZh,source:'GENESIS 1.0',url:'./docs/model.md',type:'simulation'}]))
const clamp=(x,a,b)=>Math.max(a,Math.min(b,x))
const valid=x=>Number.isFinite(x)&&Math.abs(x)<1e24
const safe=(x,d,a,b)=>valid(x)?clamp(x,a,b):d
export const normalize=params=>Object.fromEntries(controls.map(c=>[c.key,safe(params?.[c.key],c.initial,c.min,c.max)]))
function random(seed){
  let x=seed>>>0
  return ()=>((x=(Math.imul(1664525,x)+1013904223)>>>0)/4294967296)
}
function last(years,k,start=2025,end=2015){
  for(let y=start;y>=end;y--) {
    const x=years?.[y]?.[k]
    if(valid(x)&&x>=0)return x
  }
}
function initial(countries){
  const world=countries.find(c=>c.id==='WLD')?.years
  const rows=[]
  const seen=new Set()
  for(const {id,years} of countries){
    if(!/^[A-Z]{3}$/.test(id)||id==='WLD'||seen.has(id))continue
    const pop=last(years,'pop')
    if(!(pop>0))continue
    seen.add(id)
    let y=2025
    while(y>2015&&years[y]?.pop!==pop)y--
    const prev=years[y-5]?.pop
    const fertility=clamp(last(years,'fertility')??last(world,'fertility')??2.2,.2,9)
    const r=valid(prev)&&prev>0?Math.log(pop/prev)/5:.008+.006*(fertility-2.2)
    const internet=clamp(last(years,'internet')??50,0,100)
    const old=clamp(last(years,'elderly')??(13-3*(fertility-2.2)),1,45)
    let renew=last(years,'renew'),nuclear=last(years,'nuclear')
    const observedMix=renew!=null&&nuclear!=null
    const young=clamp(last(years,'young')??(11+6*fertility),4,Math.min(55,99-old))
    // Missing generation detail is an explicit model prior, never historical zero.
    renew=clamp(renew??last(world,'renew')??15,0,100)
    nuclear=clamp(nuclear??last(world,'nuclear')??4,0,100)
    const scale=100/Math.max(100,renew+nuclear)
    renew*=scale;nuclear*=scale
    const gdp=last(years,'gdp'),energy=last(years,'energy'),co2=last(years,'co2')
    const urbanRaw=last(years,'urban'),urban=urbanRaw==null?undefined:Math.min(100,urbanRaw)
    const density=last(years,'density'),labor=last(years,'labor')
    const participation=labor>0?clamp(labor/pop+.004*old,.25,.85):.55
    const tradeModel=last(years,'trade')
    rows.push({id,pop,observedMix,young,land:density>0?pop/density:undefined,gdp,energy,co2,urban,tradeModel,old,fertility,renew,nuclear,
      fossil:Math.max(0,100-(renew+nuclear)),ai:internet*.18,auto:internet*.09,
      r:clamp(r,-.02,.035),f0:fertility,labor:pop*(participation-old*.004),participation,part0:participation})
  }
  // Reconcile well-covered additive series to the latest world anchor.
  for(const key of ['pop','gdp','energy','co2']){
    const sum=rows.reduce((s,r)=>s+(r[key]??0),0),target=last(world,key)
    if(target>0&&sum/target>.80&&sum/target<1.2)
      for(const r of rows)if(r[key]!=null)r[key]*=target/sum
  }
  for(const r of rows)r.labor=r.pop*(r.participation-r.old*.004)
  return rows
}
function aliases(row){
  if(row.pc!=null)row.perCapita=row.pc
  if(row.old!=null)row.elderly=row.old
  if(row.popGrowth!=null)row.growth=row.popGrowth
}
const totals=['pop','labor','gdp','energy','co2','exportsModel','importsModel']
const means=['urban','young','old','fertility','ai','auto','food','waterModel','risk','renew','nuclear','fossil']
function run(countries,params,options={},target){
  const rows=initial(countries),out={WLD:{}},p=normalize(params)
  const start=Math.round(safe(options.start,2026,2026,2100))
  const rand=Number.isFinite(options.seed)?random(options.seed):null
  // A seeded trial draws persistent parameter shifts and annual growth shocks.
  if(rand){
    p.tcre=clamp(p.tcre+.18*(rand()+rand()-1),.27,.63)
    p.fertilityShift+=.25*(rand()+rand()-1)
    p.productivityRate+=.75*(rand()+rand()-1)
  }
  if(!target)for(const r of rows)out[r.id]={}
  const hist=countries.find(c=>c.id==='WLD')?.years
  const temps=[2021,2022,2023,2024,2025].map(y=>hist?.[y]?.temp).filter(valid)
  const anchor=temps.length?temps.reduce((a,b)=>a+b,0)/temps.length:1.35
  let temp=anchor,cum=0
  for(let y=2026;y<=(target?.year??2100);y++){
    const a=y<start?base:p,t=y-2025
    const noise=rand&&y>=start ? .015*(rand()+rand()-1) : 0
    const sum={},wt={},weighted={}
    let intermediateCO2=0
    let before=0,priorGDP=0,supply=0,demand=0,area=0,areaPop=0
    for(const r of rows){
      before+=r.pop;priorGDP+=r.gdp??0
      r.fertility=Math.max(.2,1.8+(r.f0-1.8)*Math.exp(-t/34)+a.fertilityShift)
      const natural=-.0043+(r.r+.0043)*Math.exp(-t/43)+.006*a.fertilityShift*(1-Math.exp(-t/10))+.000035*(a.health-50)-.0002*Math.max(0,temp-1.5)**2
      r.prev=r.pop
      r.pop*=Math.exp(natural)
      r.weight=r.pop*(.35+.65*Math.tanh(Math.log(1+(r.gdp??0)/r.pop/15000))+.3*(r.gdp==null))
      supply+=r.pop;demand+=r.weight
    }
    const pool=supply*.001*a.mobility/100
    for(const r of rows){
      const oldGDP=r.gdp,oldLabor=r.labor,oldAI=r.ai,oldFossil=r.fossil
      r.migration=pool*(r.weight/demand-r.pop/supply)
      r.pop+=r.migration
      r.old+=(clamp(29-6*(r.fertility-1.8)+.05*(a.health-50),4,43)-r.old)/42
      r.young+=(clamp(6+6*r.fertility,8,48)-r.young)/18
      r.participation+=(r.part0+.0018*(a.participation-50)-r.participation)/12
      r.labor=r.pop*clamp(r.participation-.004*r.old,.08,1-r.young/100)
      r.ai+=(100-r.ai)*(.002+.00077*a.aiInvestment)*(.65+.007*a.education)
      r.auto+=(r.ai-r.auto)*(.01+.001*a.automation)
      if(r.urban!=null)r.urban+=(100-r.urban)*(.002+.00022*a.urbanization)
      const exposure=1.12-.22*Math.tanh((r.gdp==null?15000:r.gdp/r.pop)/20000)
      r.waterModel=clamp(14*temp*exposure+.35*a.scarcity-.15*a.adaptation,0,100)
      r.food=clamp(.5*r.waterModel+12*Math.max(0,temp-1)-.06*a.adaptation,0,100)
      r.risk=(r.food+r.waterModel)/2
      const growth=a.productivityRate/100+.00010*(a.investment-50)+.00007*(a.education-50)+.00006*(a.openness-50)+.002*(r.ai-oldAI)+.00003*r.auto-.00009*(a.scarcity-20)-.000002*r.risk**2+noise
      const outputRatio=Math.exp(growth)*r.labor/oldLabor
      if(oldGDP!=null){
        r.gdp*=outputRatio
        if(r.tradeModel!=null){
          r.tradeModel*=Math.exp(.00014*(a.openness-50))
          r.exportsModel=r.importsModel=r.gdp*r.tradeModel/200
        }
      }
      const demandRatio=outputRatio**.72*(r.pop/r.prev)**.28*Math.exp(-.00026*a.efficiency+.0009*(r.ai-oldAI)-.00006*(a.scarcity-20))
      if(r.energy!=null)r.energy*=demandRatio
      // Competing hazards move mass from fossil to renewables or nuclear.
      const clean=.000006*a.clean**2+.00023*a.carbon,nuke=.00015*a.nuclearBuild
      const transfer=oldFossil*(-Math.expm1(-clean-nuke))
      const green=clean+nuke>0?transfer*clean/(clean+nuke):0
      r.renew+=green;r.nuclear+=transfer-green;r.fossil=oldFossil-transfer
      if(r.co2!=null)r.co2*=demandRatio*(.1+.9*Math.exp(-clean-nuke))*Math.exp(-.00010*a.carbon)
      if(target&&y<target.year){intermediateCO2+=r.co2??0;continue}
      const row={migration:r.migration,popGrowth:100*(r.pop/r.prev-1)}
      if(oldGDP>0)row.gdpGrowth=100*(outputRatio-1)
      if(r.gdp!=null){row.pc=r.gdp/r.pop;row.productivity=r.gdp/r.labor}
      if(r.tradeModel!=null)row.tradeModel=r.tradeModel
      if(r.land){row.density=r.pop/r.land;area+=r.land;areaPop+=r.pop}
      for(const k of totals)if(r[k]!=null){row[k]=r[k];sum[k]=(sum[k]??0)+r[k]}
      for(const k of means)if(r[k]!=null){
        const mix=k==='renew'||k==='nuclear'||k==='fossil'
        const w=mix?r.energy:r.pop
        if(mix&&w==null)continue
        if(!mix||r.observedMix)row[k]=r[k]
        if(w>0){weighted[k]=(weighted[k]??0)+w*r[k];wt[k]=(wt[k]??0)+w}
      }
      aliases(row)
      if(!target)out[r.id][y]=row
      else if(target.id===r.id&&y===target.year)return row[target.key]
    }
    if(target&&y<target.year){
      cum+=intermediateCO2;temp+=a.tcre*intermediateCO2/1e12
      continue
    }
    for(const k of means)if(wt[k])sum[k]=weighted[k]/wt[k]
    if(sum.pop>0){
      if(area>0)sum.density=areaPop/area
      sum.migration=0;sum.popGrowth=100*(sum.pop/before-1)
      if(priorGDP>0){
        sum.gdpGrowth=100*(sum.gdp/priorGDP-1)
        sum.pc=sum.gdp/sum.pop;sum.productivity=sum.gdp/sum.labor
        if(sum.exportsModel!=null)sum.tradeModel=200*sum.exportsModel/sum.gdp
      }
    }
    if(sum.co2!=null){
      cum+=sum.co2
      sum.cumulative=cum
      temp+=a.tcre*sum.co2/1e12
      sum.temp=temp;sum.tempLow=anchor+.27*cum/1e12;sum.tempHigh=anchor+.63*cum/1e12
    }
    aliases(sum)
    if(!target)out.WLD[y]=sum
    else if(target.id==='WLD'&&y===target.year)return sum[target.key]
  }
  return target?undefined:out
}
export function simulate(countries,params=base,options={}){return run(countries,params,options)}
const targetFor=(year,key,id)=>({year:Math.round(safe(year,2050,2026,2100)),key,id})
export function sensitivity(countries,params,year=2050,key='gdp',id='WLD',options={}){
  const target=targetFor(year,key,id),p=normalize(params)
  const base=run(countries,p,options,target)
  if(!Number.isFinite(base))return []
  return controls.map(c=>{
    const d=(c.max-c.min)*.1
    const step=p[c.key]+d<=c.max?d:-d
    const value=run(countries,{...p,[c.key]:p[c.key]+step},options,target)
    return {key:c.key,base,value,delta:value-base,step}
  }).filter(x=>Number.isFinite(x.delta)).sort((a,b)=>Math.abs(b.delta)-Math.abs(a.delta))
}
export function ensemble(countries,params,year=2050,key='gdp',id='WLD',runs=32,seed=1,options={}){
  const target=targetFor(year,key,id),xs=[],next=random(seed)
  for(let i=0;i<Math.round(safe(runs,32,2,256));i++){
    const x=run(countries,params,{...options,seed:Math.floor(next()*4294967296)},target)
    if(Number.isFinite(x))xs.push(x)
  }
  xs.sort((a,b)=>a-b)
  const q=f=>xs[Math.round((xs.length-1)*f)]??null
  return {p10:q(.1),p50:q(.5),p90:q(.9),n:xs.length}
}
