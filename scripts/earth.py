"""Rebuild local textures and generalised polygons. Run with Python, Pillow, NumPy, pyshp."""
import json, tempfile, urllib.request, zipfile, os
from pathlib import Path
import numpy as np
from PIL import Image,ImageFilter,ImageDraw
import shapefile
out=Path(__file__).resolve().parents[1]/'public'/'earth'
out.mkdir(parents=True,exist_ok=True)
tmp=Path(os.environ.get('EARTH_CACHE',tempfile.mkdtemp()))
base='https://assets.science.nasa.gov/content/dam/science/esd/eo/images/'
def fetch(name,url):
 p=tmp/name
 if not p.exists(): urllib.request.urlretrieve(url,p)
 return p
day=Image.open(fetch('day.jpg',base+'bmng/bmng-topography-bathymetry/july/world.topo.bathy.200407.3x5400x2700.jpg'))
Image.MAX_IMAGE_PIXELS=100000000
night=Image.open(fetch('BlackMarble_2016_3km_gray.jpg.more',base+'imagerecords/144000/144897/BlackMarble_2016_3km_gray.jpg'))
ne=fetch('ne_50m_admin_0_countries.zip','https://naturalearth.s3.amazonaws.com/50m_cultural/ne_50m_admin_0_countries.zip')
with zipfile.ZipFile(ne) as z:
 for ext in ('shp','shx','dbf'): z.extract(ne.stem+'.'+ext,tmp)
features=[]
for f in shapefile.Reader(str(ne.with_suffix('.shp'))).iterShapeRecords():
 r=f.record
 code=r.ISO_A3_EH if r.ISO_A3_EH!='-99' else {'KOS':'XKX','SOL':'SOM','CYN':'CYP'}.get(r.ADM0_A3,r.ADM0_A3)
 g=f.shape.__geo_interface__
 for poly in ([g['coordinates']] if g['type']=='Polygon' else g['coordinates']):
  rings=[[[round(x*10000),round(y*10000)] for x,y in ring] for ring in poly]
  features.append([code,rings])
(out/'land.json').write_text(json.dumps(features,separators=(',',':')))
rng=np.random.default_rng(9494)
def noise(w,h,stretch=1):
 arr=0
 for n in range(8):
  a=rng.normal(size=(8*2**n,16*2**n//stretch)).astype('f')
  arr=arr+np.asarray(Image.fromarray(a).resize((w,h),Image.Resampling.BICUBIC))*0.72**n
 return arr
# Decorative cirrus and dust band, never data overlays.
w,h=2048,1024
y,x=np.mgrid[:h,:w]
a=noise(w,h,2)
v=noise(w,h)
cloud=a[np.clip((y+30*v+26*np.sin(x/50)).astype(int),0,h-1),(x+50*v).astype(int)%w]
cloud=np.clip((cloud-0.55)*0.45,0,1)*np.clip(np.minimum(x,w-1-x)/90,0,1)
Image.fromarray((cloud*255).astype('uint8')).save(out/'mist.webp',quality=84)
d=(y-h*.54+.34*(x-w*.5)+v*22)/145
dust=np.exp(-d*d)*np.maximum(0,a*.42+1)
sky=np.array([3.,7.,16.])+dust[...,None]*[6,12,22]
for i in range(16000):
 X=rng.integers(w);Y=rng.integers(h)
 if i>5400 and dust[Y,X]<.5: continue
 s=25+155*rng.random()**5
 sky[Y,X]+=s*np.array([.8,.9,1])
 if s>157 and X>1 and Y>1: sky[Y-1:Y+2,X-1:X+2]+=s*.17
Image.fromarray(np.clip(sky,0,255).astype('uint8')).save(out/'sky.webp',quality=93)
# Preserve small light clusters while downsampling. Separate broad and local bloom.
lights=night.point(lambda p:255*(p/255)**.55)
for w in [4096,2048]:
 size=(w,w//2)
 surface=day.resize(size,Image.Resampling.LANCZOS)
 surface.save(out/f'day{w}.webp',quality=90)
 l=lights.resize(size,Image.Resampling.LANCZOS)
 f=lambda im:np.asarray(im,dtype='f')/255
 a=f(l);b=f(l.filter(ImageFilter.GaussianBlur(w/1700)));c=f(l.filter(ImageFilter.GaussianBlur(w/340)))
 glow=np.stack([a*1.65+b*.42+c*.62,a*1.18+b*.28+c*.30,a*.68+b*.09+c*.09],axis=-1)
 ocean=np.array([.016,.051,.115],dtype='f')
 t=f(surface)
 land=np.clip((t[:,:,0]-.45*t[:,:,2])*7,0,1)[...,None]
 terrain=ocean+t*[.15,.22,.32]+land*[.034,.052,.068]
 result=np.clip(terrain+glow,0,1)
 Image.fromarray((result*255).astype('uint8')).save(out/f'night{w}.webp',quality=95)
