"""Build the read-only statistical snapshot. Python 3.9+, curl. See docs/data.md."""
import csv, json, math, datetime, hashlib, io, pathlib, subprocess, sys, zipfile
from concurrent.futures import ThreadPoolExecutor
from statistics import mean

root = pathlib.Path(__file__).resolve().parents[1]
cache = pathlib.Path(sys.argv[1] if len(sys.argv)>1 else '.data-cache')
cache.mkdir(parents=True,exist_ok=True)
spec = """pop SP.POP.TOTL 总人口 people 人
gdp NY.GDP.MKTP.KD 实际GDP USD2015 2015年美元
nominal NY.GDP.MKTP.CD 名义GDP USD 当年美元
ppp NY.GDP.MKTP.PP.CD 购买力平价GDP Int$ 当年国际元
urban SP.URB.TOTL.IN.ZS 城市化率
trade NE.TRD.GNFS.ZS 进出口总额占GDP
life SP.DYN.LE00.IN 出生时预期寿命 years 岁
fertility SP.DYN.TFRT.IN 总和生育率 births/woman 孩/妇女
internet IT.NET.USER.ZS 互联网使用率
area AG.SRF.TOTL.K2 地表面积 km² 平方公里
elderly SP.POP.65UP.TO.ZS 65岁及以上人口占比
young SP.POP.0014.TO.ZS 0至14岁人口占比
labor SL.TLF.TOTL.IN 劳动力 people 人
unemployment SL.UEM.TOTL.ZS 失业率
inflation FP.CPI.TOTL.ZG 消费价格通胀率
exports NE.EXP.GNFS.CD 商品和服务出口额 USD 当年美元
imports NE.IMP.GNFS.CD 商品和服务进口额 USD 当年美元
education SE.XPD.TOTL.GD.ZS 政府教育支出占GDP
health SH.XPD.CHEX.GD.ZS 经常性卫生支出占GDP
research GB.XPD.RSDV.GD.ZS 研发支出占GDP
migration SM.POP.NETM 净迁移 people 人
mortality SP.DYN.CDRT.IN 粗死亡率 ‰ ‰
agriculture NV.AGR.TOTL.ZS 农林渔业增加值占GDP
industry NV.IND.TOTL.ZS 工业增加值占GDP（含建筑）
services NV.SRV.TOTL.ZS 服务业增加值占GDP
manufacturing NV.IND.MANF.ZS 制造业增加值占GDP
renewFinal EG.FEC.RNEW.ZS 可再生能源占终端消费
density EN.POP.DNST 人口密度 people/km² 人/平方公里
water ER.H2O.FWST.ZS 水资源压力
growth SP.POP.GROW 人口年增长率
gdpGrowth NY.GDP.MKTP.KD.ZG 实际GDP年增长率
electricity EG.ELC.ACCS.ZS 电力普及率"""
rows = [s.split() for s in spec.splitlines()]
wb = 'https://api.worldbank.org/v2/'
had = 'https://www.metoffice.gov.uk/hadobs/hadcrut5/'
urls = {k+'.json':wb+('zh/' if k=='zh' else '')+'country?format=json&per_page=500' for k in ['en','zh']}
urls.update({r[1]+'.zip':wb+'en/indicator/'+r[1]+'?downloadformat=csv' for r in rows})
urls.update({k+'.csv':f'https://raw.githubusercontent.com/owid/{k}-data/master/owid-{k}-data.csv' for k in ('energy','co2')})
urls['temp.csv']=had+'data/HadCRUT.5.2.0.0/analysis/diagnostics/HadCRUT.5.2.0.0.analysis.summary_series.global.annual.csv'
def fetch(name):
    path=cache/name
    if not path.exists():
        tmp=path.with_suffix('.partial')
        subprocess.run(['curl','-fsSL','--max-time','300','--retry','3',urls[name],'-o',str(tmp)],check=True)
        if name.endswith('.zip') and not zipfile.is_zipfile(tmp):
            subprocess.run(['curl','-fsSL','--max-time','300','--retry','3',urls[name]+'&x=1','-o',str(tmp)],check=True)
            if not zipfile.is_zipfile(tmp): raise ValueError('Incomplete ZIP: '+name)
        tmp.replace(path)
    return dict(url=urls[name],sha256=hashlib.sha256(path.read_bytes()).hexdigest(),
                acquired=datetime.datetime.fromtimestamp(path.stat().st_mtime,datetime.timezone.utc).isoformat())
with ThreadPoolExecutor(6) as pool:
    files=dict(zip(urls,pool.map(fetch,urls)))
metrics={}
countries={}
def metadata(lang):
    info,rows=json.loads((cache/(lang+'.json')).read_text())
    assert info['pages']==1
    return {r['id']:r for r in rows}
zh=metadata('zh')
for id,c in metadata('en').items():
    if c['region']['id']=='NA' and id!='WLD':continue
    z=zh.get(id,c)
    countries[id]=dict(id=id,iso2=c['iso2Code'],name=c['name'],zh=z['name'] or c['name'],
        region=c['region']['value'],regionZh=z['region']['value'],income=c['incomeLevel']['value'],
        incomeZh=z['incomeLevel']['value'],capital=c['capitalCity'],capitalZh={'TCA':'大特克','TUV':'富纳富提'}.get(id,z['capitalCity'].strip() or c['capitalCity']),
        lat=float(c['latitude']) if c['latitude'] else None,lon=float(c['longitude']) if c['longitude'] else None,years={})
def put(id,year,key,value,mult=1):
    if id not in countries or not 1960<=int(year)<=2025 or value in (None,'','..'):return
    n=float(value)*mult
    if not math.isfinite(n):raise ValueError((id,year,key,n))
    countries[id]['years'].setdefault(str(year),{})[key]=int(n) if n.is_integer() else float(f'{n:.10g}')
for key,code,label,*units in rows:
    with zipfile.ZipFile(cache/(code+'.zip')) as z:
        def read(prefix):
            return io.StringIO(z.read(next(s for s in z.namelist() if s.startswith(prefix))).decode('utf-8-sig'))
        meta=next(csv.DictReader(read('Metadata_Indicator')))
        en=meta['INDICATOR_NAME']
        m=metrics[key]=dict(zh=label,en=en,unit=units[0] if units else '%',unitZh=units[1] if units else '%',
            source='World Bank · WDI',url='https://data.worldbank.org/indicator/'+code,license='CC BY 4.0 · WDI terms',
            attribution=meta['SOURCE_ORGANIZATION'],file=code+'.zip')
        stream=read('API_')
        header=[stream.readline() for _ in range(4)]
        m['updated']=next(csv.reader([header[2]]))[1]
        for r in csv.DictReader(stream):
            assert r['Indicator Code']==code
            for y in range(1960,2026):put(r['Country Code'],y,key,r.get(str(y)))
assert '2015' in metrics['gdp']['en']
for k,title in dict(urban='Urban population share',trade='Trade / GDP',life='Life expectancy',fertility='Total fertility rate',internet='Internet users',elderly='Population aged 65+',young='Population aged 0–14',research='R&D / GDP',education='Public education spending / GDP',health='Health spending / GDP',density='Population density',water='Water stress',electricity='Electricity access',ppp='GDP at PPP',unemployment='Unemployment (ILO estimate)').items():
    metrics[k]['en']=title
metrics['gdp']['en']='Real GDP'
metrics['gdp']['unit']='2015 USD'
metrics['nominal']['en']='Nominal GDP'
metrics['pop']['en']='Population'
metrics['perCapita']=dict(zh='实际人均GDP',en='Real GDP per capita',unit='2015 USD',unitZh='2015年美元',source='World Bank · WDI (GDP / population)',url=metrics['gdp']['url'],license=metrics['gdp']['license'],inputs=['gdp','pop'])
for id,c in countries.items():
    for y,r in c['years'].items():
        if 'gdp' in r and r.get('pop',0)>0:put(id,y,'perCapita',r['gdp']/r['pop'])
e={'energy':('primary_energy_consumption','一次能源消费','Primary energy use'),'renew':('renewables_share_energy','可再生能源占一次能源','Renewable share of primary energy')}
for k,cn in zip('nuclear fossil coal gas oil hydro solar wind'.split(),'核能 化石能源 煤炭 天然气 石油 水电 太阳能 风能'.split()):
    e[k]=(k+'_share_energy',cn+'占一次能源',k.title()+' share of primary energy')
for key,(col,label,en) in e.items():
    unit='TWh' if key=='energy' else '%'
    metrics[key]=dict(zh=label,en=en,unit=unit,unitZh=unit,source='Our World in Data · Energy Institute / EIA',
        url='https://github.com/owid/energy-data',license='OWID CC BY 4.0 · upstream terms',file='energy.csv',column=col)
metrics['co2']=dict(zh='二氧化碳排放',en='CO₂ emissions',unit='t',unitZh='吨',source='Global Carbon Budget · Our World in Data',
    url='https://github.com/owid/co2-data',license='CC BY 4.0',file='co2.csv',column='co2')
for f in ('energy','co2'):
    with (cache/(f+'.csv')).open() as stream:
        for r in csv.DictReader(stream):
            id='WLD' if r['country']=='World' else r['iso_code']
            if f=='co2':put(id,r['year'],'co2',r['co2'],1e6)
            else:
                for k,(col,_,__) in e.items():put(id,r['year'],k,r[col])
metrics['temp']=dict(zh='全球平均升温',en='Global temperature anomaly',unit='°C',unitZh='°C',source='Met Office / UEA · HadCRUT5 (1850–1900)',
    url=had,license='OGL v3.0',file='temp.csv')
temperatures={int(r[0]):float(r[1]) for r in list(csv.reader((cache/'temp.csv').read_text().splitlines()))[1:]}
base=mean(temperatures[y] for y in range(1850,1901))
for y,t in temperatures.items():put('WLD',y,'temp',t-base)
for k,m in metrics.items():
    m.update(type='published series' if k!='perCapita' else 'derived',missing='omitted')
    if 'file' in m:m['retrieved']=files[m['file']]['acquired']
    years=[int(y) for c in countries.values() for y,r in c['years'].items() if k in r]
    m.update(count=len(years),first=min(years),last=max(years))
assert '2024' in countries['WLD']['years'] and all(k in countries['WLD']['years']['2024'] for k in ['pop','energy','gdp','temp','co2'])
out=dict(date=max(r['acquired'] for r in files.values())[:10],countries=list(countries.values()),metrics=metrics,files=files)
dest=root/'public/data.json'
tmp=dest.with_suffix('.tmp')
tmp.write_text(json.dumps(out,ensure_ascii=False,separators=(',',':'),allow_nan=False))
tmp.replace(dest)
print(len(countries),len(metrics),sum(m['count'] for m in metrics.values()),dest.stat().st_size)
print(countries['WLD']['years']['2025'])
