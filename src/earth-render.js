// Analytic orthographic ray/sphere intersection. Same inverse transform is used for picking.
export const rad=Math.PI/180
export const wrap=d=>((d+180)%360+360)%360-180
export const clamp=(v,a,b)=>Math.max(a,Math.min(b,v))
export function location(x,y,view,flat){
  if(flat){
    const lat=view.lat+y*180
    return Math.abs(lat)<=90?[wrap(view.lon+x*180),lat]:null
  }
  const z2=1-x*x-y*y
  if(z2<0)return null
  const z=Math.sqrt(z2),s=Math.sin(view.lat*rad),c=Math.cos(view.lat*rad)
  return [wrap(view.lon+Math.atan2(x,z*c-y*s)/rad),Math.asin(clamp(y*c+z*s,-1,1))/rad]
}
const ramp=[[40,74,147],[20,148,190],[38,208,189],[255,220,116],[255,120,83]]
export function color(v){
  const x=clamp(v,0,1)*4,i=Math.min(3,Math.floor(x))
  return 'rgb('+ramp[i].map((a,j)=>Math.round(a+(ramp[i+1][j]-a)*(x-i))).join(',')+')'
}
export function shapes(rows){
  return rows.map(([id,rings])=>{
    const path=new Path2D()
    let west=180,east=-180,south=90,north=-90
    for(const ring of rings){
      ring.forEach(([a,b],i)=>{
        const x=a/10000,y=b/10000
        west=Math.min(west,x);east=Math.max(east,x);south=Math.min(south,y);north=Math.max(north,y)
        if(i)path.lineTo(x,y);else path.moveTo(x,y)
      })
      path.closePath()
    }
    return {id,path,west,east,south,north}
  })
}
export function paint(canvas,land,{values={},opacity=.65,borders=true,selected}){
  const ctx=canvas.getContext('2d'),s=canvas.width/360
  ctx.save();ctx.clearRect(0,0,canvas.width,canvas.height)
  ctx.setTransform(s,0,0,-s,180*s,90*s)
  ctx.lineJoin='round'
  for(const {path,id} of land){
    if(Number.isFinite(values[id])){
      ctx.globalAlpha=opacity;ctx.fillStyle=color(values[id]);ctx.fill(path,'evenodd');ctx.globalAlpha=1
    }
    if(borders){ctx.strokeStyle='rgba(155,207,255,.47)';ctx.lineWidth=1.35/s;ctx.stroke(path)}
  }
  for(const {path,id} of land)if(id===selected){
    ctx.fillStyle='rgba(52,192,255,.21)';ctx.fill(path,'evenodd')
    ctx.strokeStyle='#78ebff';ctx.lineWidth=3.6/s;ctx.stroke(path)
  }
  ctx.restore()
}
const vertex=`#version 300 es
void main(){
 vec2 p=vec2((gl_VertexID<<1)&2,gl_VertexID&2);
 gl_Position=vec4(p*2.-1.,0.,1.);
}`
const fragment=`#version 300 es
precision highp float;
uniform vec2 size,center;
uniform float radius,time;
uniform sampler2D nightMap,dayMap,cloudMap,overlayMap;
out vec4 outputColor;
const float pi=3.14159265359;
void main(){
 vec2 p=(gl_FragCoord.xy-.5*size)/radius;
 float r=length(p),d=max(0.,r-1.);
 vec3 sun=normalize(vec3(-.66,.77,-.66+.13*sin(time*.013)));
 float light=clamp(.63+dot(p,sun.xy)*.54,.15,1.);
 vec3 haze=vec3(.055,.33,.94)*exp(-d*12.)*.48+
           vec3(.13,.46,1.)*exp(-d*57.)*.72+
           vec3(.56,.84,1.)*exp(-d*260.);
 if(r>1.){
   if(d>.45)discard;
   float a=exp(-d*13.)*light;
   outputColor=vec4(clamp(haze*light/max(a,.0001),0.,1.),a);return;
 }
 vec3 n=vec3(p,sqrt(max(0.,1.-r*r)));
 float c=cos(center.y),s=sin(center.y);
 float lon=atan(n.x,n.z*c-n.y*s)+center.x;
 float lat=asin(clamp(n.y*c+n.z*s,-1.,1.));
 vec2 uv=vec2(.5+lon/(2.*pi),.5-lat/pi);
 float nd=dot(n,sun),day=smoothstep(-.18,.47,nd);
 vec3 night=texture(nightMap,uv).rgb,land=texture(dayMap,uv).rgb;
 vec3 daylight=land*vec3(.84,.94,1.02)+vec3(.025,.075,.14);
 night+=vec3(.19,-.025,-.13)*max(0.,night.r-.18);
 vec3 surface=mix(night,daylight,day);
 float cloud=texture(cloudMap,uv-vec2(time*.00019,0.)).r;
 surface=mix(surface,vec3(.72,.83,.97),cloud*(.042+.43*day));
 vec4 layer=texture(overlayMap,uv);
 surface=surface*(1.-layer.a)+layer.rgb;
 float rim=1.-n.z;
 surface+=light*(vec3(.025,.19,.44)*pow(rim,2.5)+vec3(.13,.40,.82)*pow(rim,8.)+vec3(.64,.8,1.)*pow(rim,26.));
 outputColor=vec4(surface,1.);
}`
export function renderer(canvas){
  const gl=canvas.getContext('webgl2',{alpha:true,premultipliedAlpha:false,antialias:false,powerPreference:'low-power'})
  if(!gl)throw Error('WebGL 2')
  const program=gl.createProgram()
  for(const [type,source] of [[gl.VERTEX_SHADER,vertex],[gl.FRAGMENT_SHADER,fragment]]){
    const shader=gl.createShader(type);gl.shaderSource(shader,source);gl.compileShader(shader)
    if(!gl.getShaderParameter(shader,gl.COMPILE_STATUS))throw Error(gl.getShaderInfoLog(shader))
    gl.attachShader(program,shader);gl.deleteShader(shader)
  }
  gl.linkProgram(program)
  if(!gl.getProgramParameter(program,gl.LINK_STATUS))throw Error(gl.getProgramInfoLog(program))
  gl.useProgram(program)
  const u=name=>gl.getUniformLocation(program,name)
  const size=u('size'),center=u('center'),radius=u('radius'),time=u('time')
  const textures=['nightMap','dayMap','cloudMap','overlayMap'].map((name,i)=>{
    gl.uniform1i(u(name),i)
    const t=gl.createTexture()
    gl.activeTexture(gl.TEXTURE0+i);gl.bindTexture(gl.TEXTURE_2D,t)
    gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE)
    gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR_MIPMAP_LINEAR)
    return t
  })
  return {
    max:gl.getParameter(gl.MAX_TEXTURE_SIZE),
    upload(i,img){
      gl.activeTexture(gl.TEXTURE0+i);gl.bindTexture(gl.TEXTURE_2D,textures[i])
      gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL,i===3)
      gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,img)
      gl.generateMipmap(gl.TEXTURE_2D)
    },
    draw(view,r,t){
      gl.viewport(0,0,canvas.width,canvas.height)
      gl.clear(gl.COLOR_BUFFER_BIT)
      gl.uniform2f(size,canvas.width,canvas.height);gl.uniform2f(center,view.lon*rad,view.lat*rad)
      gl.uniform1f(radius,r);gl.uniform1f(time,t)
      gl.drawArrays(gl.TRIANGLES,0,3)
    },
    dispose(){textures.forEach(t=>gl.deleteTexture(t));gl.deleteProgram(program)}
  }
}
