import React, {useEffect, useRef, useState} from 'react';
import Icon from './Icon.jsx';

const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
const TAU=Math.PI*2, REST={yaw:-.38,pitch:-.24,zoom:1};
const neutral=[.56,.70,.95], bright=[.94,1,.99];
const mix=(a,b,x)=>a+(b-a)*x;
const norm=(v)=>{const q=Math.hypot(...v)||1;return v.map(x=>x/q)};
const cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]];
const sub=(a,b)=>a.map((v,i)=>v-b[i]);
const dot=(a,b)=>a.reduce((v,x,i)=>v+x*b[i],0);
const center=t=>{const r=1.17+.39*Math.cos(3*t);return [r*Math.cos(2*t),r*Math.sin(2*t),.44*Math.sin(3*t)]};
function geometry(){
 const rows=108,cols=16,vertices=[],normals=[],faces=[];
 for(let i=0;i<rows;i++){
  const t=i*TAU/rows,c=center(t),u=norm(sub(center(t+.001),center(t-.001))),v=norm(cross(u,[0,0,1])),w=norm(cross(u,v));
  for(let j=0;j<cols;j++){
   const a=j*TAU/cols,n=v.map((x,k)=>x*Math.cos(a)+w[k]*Math.sin(a)),rad=.24+.06*Math.cos(3*t+1);
   vertices.push(c.map((x,k)=>x+rad*n[k])); normals.push(n);
  }
 }
 for(let i=0;i<rows;i++)for(let j=0;j<cols;j++){
  const ids=[i*cols+j,((i+1)%rows)*cols+j,((i+1)%rows)*cols+(j+1)%cols,i*cols+(j+1)%cols];
  const [a,b,c]=ids.map(k=>vertices[k]); const normal=norm(cross(sub(c,a),sub(b,a)));
  faces.push({ids,normal,band:i%9===0,stripe:j===3});
 }
 return {vertices,normals,faces};
}
const mesh=geometry();
const light=norm([-.44,-.69,1]);
const VERT="precision mediump float;\nattribute vec3 p; attribute vec3 n;\nuniform vec2 orbit,viewport; uniform float scale;\nvarying vec3 norm,world;\nvec3 rotate(vec3 v){\n float c=cos(orbit.x),s=sin(orbit.x),b=cos(orbit.y),d=sin(orbit.y);\n vec3 a=vec3(c*v.x+s*v.z,v.y,-s*v.x+c*v.z);\n return vec3(a.x,b*a.y-d*a.z,d*a.y+b*a.z);\n}\nvoid main(){vec3 q=rotate(p);float k=6.2/(6.2-q.z);\nnorm=rotate(n);world=q;\ngl_Position=vec4(q.x*k*2.0*scale/viewport.x,-q.y*k*2.0*scale/viewport.y+0.05,-q.z*.28,1.0);}", FRAG="precision mediump float;\nuniform vec2 viewport;\nuniform float material;\nvarying vec3 norm,world;\nfloat backdrop(vec2 uv){vec2 d=(uv-vec2(.61,.55))*vec2(.92,1.35);return .42*exp(-5.0*dot(d,d));}\nvoid main(){\n vec3 N=normalize(norm),V=normalize(vec3(.0,.0,6.2)-world);\n float fres=pow(1.0-clamp(abs(dot(N,V)),0.0,1.0),3.0);\n vec3 ray=reflect(-V,N); float broad=pow(max(dot(N,normalize(vec3(-.5,-.55,.72))),0.0),2.0);\n float spec=pow(max(dot(ray,normalize(vec3(-.45,-.60,1.0))),0.0),28.0)+.52*pow(max(dot(ray,normalize(vec3(.55,.37,1.0))),0.0),36.0);\n float iris=clamp(N.x*.4-ray.y*.21+.48,0.0,1.0);\n vec3 pale=mix(vec3(.56,.77,.69),vec3(.65,.67,.89),iris), edge=mix(vec3(.10,.29,.22),vec3(.24,.25,.48),iris);\n vec2 uv=gl_FragCoord.xy/viewport;\n float distortion=backdrop(uv+vec2(N.x,-N.y)*(.09+.025*fres))-backdrop(uv);\n vec3 color=mix(pale,edge,pow(fres,.65)*.78)+spec*.48+broad*.13-distortion*.55;\n float alpha=clamp(.20+.53*fres+.18*spec,0.0,.88);\n float matte=material;\n color=mix(color, mix(vec3(.17,.30,.27),vec3(.54,.70,.60),broad)+spec*.25,matte);\n alpha=mix(alpha,.98,matte);\n gl_FragColor=vec4(clamp(color,0.0,1.0),alpha);\n}";
function createGlass(canvas){
 let gl; try{gl=canvas.getContext('webgl',{alpha:true,premultipliedAlpha:false,antialias:true,powerPreference:'low-power'})}catch{}
 if(!gl)return null;
 function shader(type,src){const s=gl.createShader(type);gl.shaderSource(s,src);gl.compileShader(s);if(!gl.getShaderParameter(s,gl.COMPILE_STATUS))throw Error(gl.getShaderInfoLog(s));return s;}
 const program=gl.createProgram();const v=shader(gl.VERTEX_SHADER,VERT),f=shader(gl.FRAGMENT_SHADER,FRAG);
 gl.attachShader(program,v);gl.attachShader(program,f);gl.linkProgram(program);if(!gl.getProgramParameter(program,gl.LINK_STATUS))throw Error(gl.getProgramInfoLog(program));
 gl.deleteShader(v);gl.deleteShader(f);gl.useProgram(program);
 function attr(name,data){const b=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,b);gl.bufferData(gl.ARRAY_BUFFER,new Float32Array(data.flat()),gl.STATIC_DRAW);const i=gl.getAttribLocation(program,name);gl.enableVertexAttribArray(i);gl.vertexAttribPointer(i,3,gl.FLOAT,false,0,0);return b;}
 const p=attr('p',mesh.vertices),n=attr('n',mesh.normals),e=gl.createBuffer();gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,e);
 const idx=mesh.faces.flatMap(({ids:[a,b,c,d]})=>[a,b,c,a,c,d]);gl.bufferData(gl.ELEMENT_ARRAY_BUFFER,new Uint16Array(idx),gl.STATIC_DRAW);
 const u=Object.fromEntries(['orbit','viewport','scale','material'].map(k=>[k,gl.getUniformLocation(program,k)]));
 gl.enable(gl.DEPTH_TEST);gl.clearColor(0,0,0,0);gl.clearDepth(1);
 return {draw(w,h,yaw,pitch,scale,material){gl.viewport(0,0,w,h);gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);gl.useProgram(program);gl.uniform2f(u.orbit,yaw,pitch);gl.uniform2f(u.viewport,w,h);gl.uniform1f(u.scale,scale);gl.uniform1f(u.material,material);gl.drawElements(gl.TRIANGLES,idx.length,gl.UNSIGNED_SHORT,0);},dispose(){[p,n,e].forEach(b=>gl.deleteBuffer(b));gl.deleteProgram(program)}};
}

export default function OrbitalScene({lab=false}){
 const node=useRef(null),backup=useRef(null),viewport=useRef(null),api=useRef(null),idle=useRef(true);
 const [rotating,setRotating]=useState(true),[matte,setMatte]=useState(false);const material=useRef(0);
 useEffect(()=>{
  const glCanvas=node.current, fallbackCanvas=backup.current, box=viewport.current;let glass=null,ctx=null;
  try{glass=createGlass(glCanvas)}catch(err){console.warn('FORMA: alternate 3D renderer',err.message)}
  const c=glass?glCanvas:fallbackCanvas;
  if(!glass)ctx=c.getContext('2d',{alpha:true});
  if(!ctx&&!glass){box.dataset.fallback='true';return}
  box.dataset.renderer=glass?'webgl':'canvas';glCanvas.hidden=!glass;fallbackCanvas.hidden=!!glass;
  c.tabIndex=0;
  const media=matchMedia('(prefers-reduced-motion: reduce)');
  const target={...REST},actual={...REST};let leanX=0,leanY=0,drag=null,raf=0,last=0,w=0,h=0,spinClock=0,inside=true,shown=true;
  function refresh(){
   const r=c.getBoundingClientRect(),dpr=Math.min(1.5,window.devicePixelRatio||1);
   w=Math.round(r.width*dpr);h=Math.round(r.height*dpr);
   c.width=w;c.height=h;draw();
  }
  function draw(){
   if(!w||!h)return;
   const a=actual.yaw+spinClock,b=actual.pitch,scale=Math.min(w,h)*(c.clientWidth<410?.238:.260)*actual.zoom;
   if(glass){glass.draw(w,h,a,b,scale,material.current);return}
   ctx.clearRect(0,0,w,h);
   const ca=Math.cos(a),sa=Math.sin(a),cb=Math.cos(b),sb=Math.sin(b);
   const rotate=([x,y,z])=>{const A=x*ca+z*sa,B=-x*sa+z*ca;return [A,y*cb-B*sb,y*sb+B*cb]};
   const pts=mesh.vertices.map(v=>{let [x,y,z]=rotate(v);const s=5.8/(5.8-z);return [w/2+x*s*scale,h*.50+y*s*scale,z]});
   const fx=mesh.faces.map(f=>[f,f.ids.reduce((t,k)=>t+pts[k][2],0)]).sort((a,b)=>a[1]-b[1]);
   const glow=ctx.createRadialGradient(w*.5,h*.53,0,w*.5,h*.53,Math.min(w,h)*.45);
   glow.addColorStop(0,'rgba(100,121,226,.15)');glow.addColorStop(1,'rgba(100,121,226,0)');ctx.fillStyle=glow;ctx.fillRect(0,0,w,h);
   for(const [f,depth] of fx){
    const n=rotate(f.normal),d=Math.max(0,dot(n,light)),rim=(1-Math.abs(n[2]))**2.3;
    const spec=Math.max(0,dot(n,[.11,-.47,.875]))**22;
    const hue=(n[0]+1)/2, back=Math.max(0,dot(n,[.82,.22,.53]))**4;
    const rgb=neutral.map((v,i)=>Math.round(255*clamp(material.current ? mix([.12,.25,.20][i],[.53,.68,.58][i],d)+spec*.12 : .065+i*.10+v*(.22+.45*d)+bright[i]*(.48*spec+.29*rim)+back*[.08,.29,.22][i]+hue*[.12,-.08,.06][i],0,1)));
    ctx.beginPath();f.ids.forEach((i,k)=>{const q=pts[i];if(k)ctx.lineTo(q[0],q[1]);else ctx.moveTo(q[0],q[1])});ctx.closePath();
    const alpha=material.current ? .96 : clamp(.28+.28*rim+.25*spec,.28,.80);
    ctx.fillStyle='rgba('+rgb.join(',')+','+alpha+')';ctx.fill();ctx.strokeStyle=ctx.fillStyle;ctx.lineWidth=.55;ctx.stroke();
   }
  }
  function tick(now){
   raf=0;
   if(!inside||!shown||document.hidden)return;
   const dt=last?Math.min(.04,(now-last)*.001):.016;last=now;
   const k=media.matches?1:1-Math.exp(-8*dt); let unsettled=false;
   if(!media.matches&&!drag&&idle.current)spinClock+=dt*.075;
   for(const key of ['yaw','pitch','zoom']){const offset=media.matches?0:key==='yaw'?leanX:key==='pitch'?leanY:0;const diff=(target[key]+offset)-actual[key];actual[key]+=diff*k;if(Math.abs(diff)>.0005)unsettled=true}
   draw();
   if(!media.matches&&(idle.current||unsettled))raf=requestAnimationFrame(tick);
  }
  const update=()=>{if(!raf&&inside&&shown&&!document.hidden){last=0;raf=requestAnimationFrame(tick)}};
  const ro=new ResizeObserver(refresh);ro.observe(c);
  const io=new IntersectionObserver(([entry])=>{inside=entry.isIntersecting;if(inside)update();else if(raf){cancelAnimationFrame(raf);raf=0}},{rootMargin:'40px'});io.observe(box);
  const move=e=>{
   const r=box.getBoundingClientRect(),x=clamp((e.clientX-r.left)/r.width,0,1),y=clamp((e.clientY-r.top)/r.height,0,1);
   if(drag&&e.pointerId!==drag.id)return;
   if(!media.matches){box.style.setProperty('--pointer-x',x*100+'%');box.style.setProperty('--pointer-y',y*100+'%')}
   if(drag){target.yaw=drag.yaw+(e.clientX-drag.x)*.010;target.pitch=clamp(drag.pitch+(e.clientY-drag.y)*.010,-1.20,1.20)}
   else if(e.pointerType==='mouse'&&!media.matches){leanX=(x-.5)*.53;leanY=(y-.5)*.44;}
   update();
  };
  const down=e=>{if(!e.isPrimary||e.button!==0)return;leanX=leanY=0;drag={id:e.pointerId,x:e.clientX,y:e.clientY,yaw:actual.yaw,pitch:actual.pitch};target.yaw=actual.yaw;target.pitch=actual.pitch;c.setPointerCapture(e.pointerId);box.dataset.drag='true';update()};
  const end=e=>{if(drag?.id===e.pointerId){drag=null;delete box.dataset.drag;update()}};
  const leave=()=>{leanX=leanY=0;box.style.removeProperty('--pointer-x');box.style.removeProperty('--pointer-y');update()};
  const change=(key)=>{
   if(key==='reset'){Object.assign(target,REST);spinClock=0;leanX=leanY=0}
   if(key==='toggle'){idle.current=!idle.current;setRotating(idle.current)}
   if(key==='material'){material.current=1-material.current;setMatte(Boolean(material.current))}
   if(key==='left')target.yaw-=.27;if(key==='right')target.yaw+=.27;
   if(key==='up')target.pitch=clamp(target.pitch-.20,-1.20,1.20);
   if(key==='down')target.pitch=clamp(target.pitch+.20,-1.20,1.20);
   if(key==='in')target.zoom=clamp(target.zoom+.13,.65,1.42);
   if(key==='out')target.zoom=clamp(target.zoom-.13,.65,1.42);
   update();
  };
  api.current=change;
  const keys={ArrowLeft:'left',ArrowRight:'right',ArrowUp:'up',ArrowDown:'down','+':'in','=':'in','-':'out',Home:'reset'};
  const key=e=>{if(keys[e.key]){e.preventDefault();change(keys[e.key])}};
  const onMotion=()=>{if(raf){cancelAnimationFrame(raf);raf=0}if(media.matches){idle.current=false;setRotating(false)}leave()};
  if(media.matches){idle.current=false;setRotating(false)}
  const vis=()=>{if(document.hidden){if(raf){cancelAnimationFrame(raf);raf=0}}else update()};
  c.addEventListener('pointerdown',down);c.addEventListener('pointermove',move);c.addEventListener('pointerup',end);c.addEventListener('pointercancel',end);c.addEventListener('lostpointercapture',end);c.addEventListener('pointerleave',leave);c.addEventListener('keydown',key);
  media.addEventListener('change',onMotion);document.addEventListener('visibilitychange',vis);
  update();
  return ()=>{shown=false;glass?.dispose();if(raf)cancelAnimationFrame(raf);ro.disconnect();io.disconnect();api.current=null;c.removeEventListener('pointerdown',down);c.removeEventListener('pointermove',move);c.removeEventListener('pointerup',end);c.removeEventListener('pointercancel',end);c.removeEventListener('lostpointercapture',end);c.removeEventListener('pointerleave',leave);c.removeEventListener('keydown',key);media.removeEventListener('change',onMotion);document.removeEventListener('visibilitychange',vis)};
 },[]);
 const buttons=[['left','left','Повернуть влево'],['right','right','Повернуть вправо'],['out','minus','Уменьшить'],['in','plus','Увеличить'],['reset','reset','Восстановить ракурс']];
 return <div className="orbital" ref={viewport}>
  <div className="orbit-halo" aria-hidden="true"/><div className="orbit-fallback" aria-hidden="true"/>
  
  <canvas ref={node} hidden tabIndex={-1} role="group" aria-label="Объёмный объект. Стрелки поворачивают, плюс и минус меняют масштаб" aria-describedby="orbit-instruction"/>
  <canvas ref={backup} hidden tabIndex={-1} role="group" aria-label="Объёмный объект. Стрелки поворачивают, плюс и минус меняют масштаб" aria-describedby="orbit-instruction"/>
  <div className="orbit-foot"><small id="orbit-instruction">Потяните, чтобы повернуть объект</small><div className="orbit-controls"><button className="orbit-play" type="button" aria-pressed={rotating} aria-label={rotating?'Приостановить автовращение':'Запустить автовращение'} title={rotating?'Приостановить автовращение':'Запустить автовращение'} onClick={()=>api.current?.('toggle')}><Icon name={rotating?'pause':'play'}/></button>{buttons.map(([k,s,n])=><button type="button" key={k} aria-label={n} title={n} onClick={()=>api.current?.(k)}><Icon name={s} className={k==='left'||k==='right'?'arrow arrow-'+k:''}/></button>)}</div></div>
  {lab&&<button className="material-toggle" type="button" aria-pressed={matte} onClick={()=>api.current?.('material')}><Icon name="layers"/>Матовый режим</button>}
 </div>;
}
