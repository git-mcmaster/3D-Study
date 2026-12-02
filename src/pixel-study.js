
'use strict';
const $=id=>document.getElementById(id);
const canvas=$('viewport'), art=$('art'), detail=$('detail'), depth=$('depth');
const resolutions=[64,96,128,192,256,384,512,640,768,1909];
const cameras={side:[0,0],quarter:[.54,.28],top:[0,Math.PI/2],bow:[Math.PI/2,0]};
const cameraNames={side:'Side view',quarter:'Three-quarter view',top:'Top view',bow:'Bow view'};
const state={mode:'drawing',view:'side',yaw:0,pitch:0,zoom:1,panX:0,panY:0,beam:1};
const clamp=(n,a,b)=>Math.max(a,Math.min(b,n));
let sampled=null,mesh=null,glDriver=null,software=null,raf=0,alive=false;
const hullStations=[[0,11],[82,79],[165,139],[327,181],[482,196],[641,195],[801,186],[966,177],[1120,165],[1280,147],[1440,105],[1560,72],[1680,41],[1810,15],[1913,2]];
function interpolate(stations,x){for(let i=1;i<stations.length;i++){const a=stations[i-1],b=stations[i];if(x<=b[0])return a[1]+(b[1]-a[1])*clamp((x-a[0])/(b[0]-a[0]),0,1)}return stations.at(-1)[1]}
function towerWidth(x,y,base,step){
  if(y<226&&x>324&&x<433){const r=(y<172?10:24)+Math.max(0,y-170)*.11;return Math.sqrt(Math.max(0,1-((x-387)/(r+12))**2))*r+step}
  if(y<210&&x>443&&x<556){const r=44*Math.sqrt(clamp(1-((y-202)/62)**2,.04,1));return r*Math.sqrt(clamp(1-((x-499)/(r+6))**2,.035,1))+step}
  if(y<245)return Math.min(base*.36,Math.max(4,(y-174)*.46));
  if(y<270)return .46*base;if(y<292)return .59*base;if(y<313)return .71*base;return .81*base;
}
// Each sample stores a symmetric interval on each flank. A positive inner radius
// keeps the individual gravity sails open across the ship instead of filling the gap.
function sectionAt(x,y,base,step,col){
  if(state.mode==='flat')return [0,0];
  if(x>1308 && ((y<367&&x>1320)||(y>528&&x>1310))){
    const delta=y<367?(367-y)/46:(y-528)/111;
    const outer=base*.88+clamp(delta,0,1)*(62+36*(x-1310)/535);
    return [Math.max(0,outer-Math.max(step*1.4,13+6*(1-clamp(delta,0,1)))),outer];
  }
  if(x>1595&&y>378&&y<477){
    const mid=423,rad=Math.max(step,base*.57*Math.sqrt(clamp(1-((y-mid)/49)**2,.035,1)));
    return [0,rad];
  }
  if(y<348&&x<1050)return [0,towerWidth(x,y,base,step)];
  const middle=449, taper=clamp(1-((y-middle)/164)**2,.06,1);
  let r=base*(.4+.6*Math.sqrt(taper));
  if(y>569)r*=clamp(1-(y-569)/122,.14,1);
  if(x>1308&&x<1600&&y>366&&y<512&&col[0]-col[2]>38)r+=5;
  return [0,r];
}
const paper=$('paperCanvas'),paperContext=paper.getContext('2d');
const app=document.querySelector('.app');
const viewingDrawing=()=>state.mode==='drawing';
const nativePixels=()=>state.mode==='flat'&&Number(detail.value)===resolutions.length-1;
const plateSources={original:shipAssets.url(shipAssets.files.original),repaired:shipAssets.url(shipAssets.files.repaired)};
const plates={};let activePlate=null,fetchSerial=0,lastFocus='whole';
function loadPlate(key){
  if(!plates[key]){
    const img=new Image();img.src=plateSources[key];
    plates[key]=img.decode().then(()=>img).catch(err=>{delete plates[key];throw err});
  }
  return plates[key];
}
async function selectPlate(){
  const serial=++fetchSerial, key=$('version').value;$('export').disabled=true;
  try{const img=await loadPlate(key);if(serial!==fetchSerial)return;activePlate=img;updateLabels();invalidate()}
  catch(error){if(serial===fetchSerial)$('note').textContent='The selected image could not be decoded. Choose another drawing.'}
  finally{if(serial===fetchSerial)$('export').disabled=false}
}
function plateFit(w,h){
  const marginX=w<550?12:32, marginY=h<300?46:59;
  return Math.max(.01,Math.min((w-2*marginX)/1920,(h-2*marginY)/775));
}
function focusOn(key){
  if(!viewingDrawing())return;
  if(key==='whole'){fit();return}
  const r=canvas.getBoundingClientRect(),s=plateFit(r.width,r.height);
  const target=key==='lion'?[1448,435,365]:[490,245,470];
  state.zoom=clamp(Math.min(r.width*.85/target[2],r.height*.70/(target[2]*.73))/s,.15,16);
  state.panX=-(target[0]-960)*s*state.zoom;state.panY=-(target[1]-387.5)*s*state.zoom;
  lastFocus=key;updateLabels();invalidate();
}
function drawPaper(){
  const rect=canvas.getBoundingClientRect(),dp=Math.min(devicePixelRatio||1,2);
  const w=Math.max(1,Math.round(rect.width*dp)),h=Math.max(1,Math.round(rect.height*dp));
  if(paper.width!==w||paper.height!==h){paper.width=w;paper.height=h}
  const g=paperContext;g.resetTransform();g.clearRect(0,0,w,h);
  g.translate(w/2+state.panX*dp,h/2+state.panY*dp);
  if(viewingDrawing()){
    if(!activePlate)return;
    const s=plateFit(rect.width,rect.height)*state.zoom*dp;
    g.imageSmoothingEnabled=$('filter').value==='smooth';g.imageSmoothingQuality='high';
    const [x,y,w,h]=shipAssets.bounds[$('version').value];
    g.drawImage(activePlate,(x-960)*s,(y-387.5)*s,w*s,h*s);
  }else{
    const s=Math.min(w*.434,h*.91)*state.zoom;
    g.imageSmoothingEnabled=false;
    g.transform(Math.cos(state.yaw),Math.sin(state.pitch)*Math.sin(state.yaw),0,Math.cos(state.pitch),0,0);
    const hh=2*s*art.naturalHeight/art.naturalWidth;
    g.drawImage(art,-s,-hh/2,2*s,hh);
  }
}
function sampleArt(){
  const w=resolutions[+detail.value],h=Math.round(w*art.naturalHeight/art.naturalWidth);
  if(nativePixels()){sampled={w,h,mini:art};$('resout').textContent=w+' × '+h;detail.setAttribute('aria-valuetext','Native resolution, '+w+' pixels across');return}
  const mini=document.createElement('canvas');mini.width=w;mini.height=h;
  const ctx=mini.getContext('2d',{willReadFrequently:true});ctx.imageSmoothingEnabled=true;ctx.imageSmoothingQuality='high';ctx.drawImage(art,0,0,w,h);
  const frame=ctx.getImageData(0,0,w,h),p=frame.data;
  for(let i=3;i<p.length;i+=4)p[i]=p[i]<96?0:255;
  ctx.putImageData(frame,0,0);sampled={w,h,mini,p};$('resout').textContent=w+' × '+h;
  detail.setAttribute('aria-valuetext',w+' pixels across');
}
function makeMesh(){
  if(viewingDrawing()||nativePixels())return;
  const {w,h,p}=sampled,step=2/w,physical=1909/w,extent=2/1909;
  const lo=new Float32Array(w*h),hi=new Float32Array(w*h),filled=new Uint8Array(w*h);
  const bases=Array.from({length:w},(_,x)=>interpolate(hullStations,4+(x+.5)*physical));
  const columnColor=[0,0,0];
  for(let y=0;y<h;y++)for(let x=0;x<w;x++){
    const id=y*w+x,k=id*4;if(!p[k+3])continue;filled[id]=1;
    columnColor[0]=p[k];columnColor[2]=p[k+2];
    const radius=sectionAt(4+(x+.5)*physical,109+(y+.5)*physical,bases[x],physical*.48,columnColor);
    lo[id]=Math.round(radius[0]/physical)*step;
    hi[id]=Math.max(lo[id]+(state.mode==='flat'?0:step*.5),Math.round(radius[1]/physical)*step);
  }
  let records=new Float32Array(Math.max(160,w*h*25)),used=0;
  function face(x0,y0,z0,x1,y1,z1,type,k){
    if(used+10>records.length){const larger=new Float32Array(records.length*2);larger.set(records);records=larger}
    records[used++]=x0;records[used++]=y0;records[used++]=z0;records[used++]=x1;records[used++]=y1;records[used++]=z1;records[used++]=type;
    records[used++]=p[k]/255;records[used++]=p[k+1]/255;records[used++]=p[k+2]/255;
  }
  for(let y=0;y<h;y++)for(let x=0;x<w;x++){
    const id=y*w+x;if(!filled[id])continue;
    const k=id*4,a=lo[id],b=hi[id],x0=-1+x*step,x1=x0+step,y1=(h/2-y)*step,y0=y1-step;
    face(x0,y0,b,x1,y1,b,0,k);face(x0,y0,-b,x1,y1,-b,1,k);
    if(state.mode==='flat')continue;
    if(a>0){face(x0,y0,a,x1,y1,a,1,k);face(x0,y0,-a,x1,y1,-a,0,k)}
    function edge(nei,type,edgeX,edgeY){
      function strip(from,to){if(to-from<.000001)return;
        if(type<4){face(edgeX,y0,from,edgeX,y1,to,type,k);face(edgeX,y0,-to,edgeX,y1,-from,type,k)}
        else{face(x0,edgeY,from,x1,edgeY,to,type,k);face(x0,edgeY,-to,x1,edgeY,-from,type,k)}
      }
      if(nei<0||!filled[nei]){strip(a,b);return}
      strip(a,Math.min(b,lo[nei]));strip(Math.max(a,hi[nei]),b);
    }
    edge(x+1<w?id+1:-1,2,x1,0);edge(x>0?id-1:-1,3,x0,0);edge(y>0?id-w:-1,4,0,y1);edge(y+1<h?id+w:-1,5,0,y0);
  }
  mesh=records.subarray(0,used);if(glDriver)glDriver.upload(mesh);
}


function initGL(){
  const gl=canvas.getContext('webgl2',{alpha:true,antialias:false,premultipliedAlpha:false,preserveDrawingBuffer:true});if(!gl)return null;
  const vs=`#version 300 es
  precision highp float;
  layout(location=0) in vec3 a;layout(location=1) in vec3 b;layout(location=2) in float faceType;layout(location=3) in vec3 color;
  uniform vec4 rotation;uniform vec2 scale;uniform vec2 pan;uniform float beam;
  out vec3 shade;out float visibility;
  void main(){
    int f=int(faceType+.1);int v=gl_VertexID;float u=float(v%2),w=float(v/2);
    vec3 p=f<2?vec3(mix(a.x,b.x,u),mix(a.y,b.y,w),a.z):
       f<4?vec3(a.x,mix(a.y,b.y,w),mix(a.z,b.z,u)):vec3(mix(a.x,b.x,u),a.y,mix(a.z,b.z,w));
    p.z*=beam;
    float d=rotation.y*p.x+rotation.x*p.z;
    float sx=rotation.x*p.x-rotation.y*p.z;
    float sy=rotation.z*p.y-rotation.w*d;
    float z=rotation.w*p.y+rotation.z*d;
    gl_Position=vec4(vec2(sx,sy)*scale+pan,-z*.53,1.);
    vec3 view=vec3(rotation.y*rotation.z,rotation.w,rotation.x*rotation.z);
    visibility=f==0?view.z:f==1?-view.z:f==2?view.x:f==3?-view.x:f==4?view.y:-view.y;
    float lighting=f<2?1.:f==2?.88:f==3?.78:f==4?1.19:.74;
    shade=min(vec3(1.),color*lighting+(f==4?vec3(.025):vec3(0.)));
  }`;
  const fs=`#version 300 es
  precision highp float;in vec3 shade;in float visibility;out vec4 frag;
  void main(){if(visibility<=.00002)discard;frag=vec4(shade,1.);}`;
  function shader(type,src){const s=gl.createShader(type);gl.shaderSource(s,src);gl.compileShader(s);if(!gl.getShaderParameter(s,gl.COMPILE_STATUS))throw Error(gl.getShaderInfoLog(s));return s}
  const program=gl.createProgram();gl.attachShader(program,shader(gl.VERTEX_SHADER,vs));gl.attachShader(program,shader(gl.FRAGMENT_SHADER,fs));gl.linkProgram(program);
  if(!gl.getProgramParameter(program,gl.LINK_STATUS))throw Error(gl.getProgramInfoLog(program));gl.useProgram(program);
  const buffer=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,buffer);
  for(const [i,n,o] of [[0,3,0],[1,3,12],[2,1,24],[3,3,28]]){gl.enableVertexAttribArray(i);gl.vertexAttribPointer(i,n,gl.FLOAT,false,40,o);gl.vertexAttribDivisor(i,1)}
  const loc=name=>gl.getUniformLocation(program,name),rot=loc('rotation'),sc=loc('scale'),pan=loc('pan'),dep=loc('beam');
  gl.enable(gl.DEPTH_TEST);gl.depthFunc(gl.LEQUAL);gl.clearColor(0,0,0,0);
  return {upload(data){gl.bufferData(gl.ARRAY_BUFFER,data,gl.STATIC_DRAW)},draw(v){gl.viewport(0,0,v.W,v.H);gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);gl.uniform4f(rot,v.cy,v.sy,v.cp,v.sp);gl.uniform2f(sc,2*v.s/v.W,2*v.s/v.H);gl.uniform2f(pan,2*v.px/v.W,-2*v.py/v.H);gl.uniform1f(dep,state.beam);gl.drawArraysInstanced(gl.TRIANGLE_STRIP,0,4,mesh.length/10)}};
}
// An orthographic software renderer keeps the same orbit controls available without WebGL.
function softRenderer(){
  const ctx=canvas.getContext('2d',{alpha:true});if(!ctx)throw Error('Canvas unavailable');
  let pixels=null,zb=null;
  function draw(v){
    const {W,H,s,px,py,cy,sy,cp,sp}=v;
    if(!pixels||pixels.width!==W||pixels.height!==H){pixels=ctx.createImageData(W,H);zb=new Float32Array(W*H)}
    const buf=new Uint32Array(pixels.data.buffer);buf.fill(0);zb.fill(-1e8);
    const axisX=[s*cy,s*sp*sy,cp*sy],axisY=[0,-s*cp,sp],axisZ=[-s*sy*state.beam,s*sp*cy*state.beam,cp*cy*state.beam];
    const visibility=[cp*cy,-cp*cy,cp*sy,-cp*sy,sp,-sp],light=[1,1,.88,.78,1.19,.74];
    for(let i=0;i<mesh.length;i+=10){
      const f=mesh[i+6]|0;if(visibility[f]<.00002)continue;
      const x=mesh[i],y=mesh[i+1],z=mesh[i+2],dx=mesh[i+3]-x,dy=mesh[i+4]-y,dz=mesh[i+5]-z;
      const u=f<2?axisX:f<4?axisZ:axisX,uh=f<2?dx:f<4?dz:dx;
      const vv=f<4?axisY:axisZ,vh=f<4?dy:dz;
      const ux=u[0]*uh,uy=u[1]*uh,uz=u[2]*uh,vx=vv[0]*vh,vy=vv[1]*vh,vz=vv[2]*vh;
      const det=ux*vy-uy*vx;if(Math.abs(det)<1e-8)continue;
      const sx=W/2+px+axisX[0]*x+axisY[0]*y+axisZ[0]*z,sy0=H/2+py+axisX[1]*x+axisY[1]*y+axisZ[1]*z,sz=axisX[2]*x+axisY[2]*y+axisZ[2]*z;
      const l=Math.max(0,Math.floor(sx+Math.min(0,ux)+Math.min(0,vx))),r=Math.min(W-1,Math.ceil(sx+Math.max(0,ux)+Math.max(0,vx)));
      const t=Math.max(0,Math.floor(sy0+Math.min(0,uy)+Math.min(0,vy))),b=Math.min(H-1,Math.ceil(sy0+Math.max(0,uy)+Math.max(0,vy)));
      const rgb=j=>Math.min(255,Math.round(255*(mesh[i+j]*light[f]+(f===4?.025:0))));
      const color=(255<<24)|(rgb(9)<<16)|(rgb(8)<<8)|rgb(7);const inv=1/det;
      for(let yy=t;yy<=b;yy++){let du=((l+.5-sx)*vy-(yy+.5-sy0)*vx)*inv,dv=(ux*(yy+.5-sy0)-uy*(l+.5-sx))*inv;
        for(let xx=l;xx<=r;xx++,du+=vy*inv,dv-=uy*inv){if(du<0||du>1||dv<0||dv>1)continue;const depth=sz+du*uz+dv*vz,j=yy*W+xx;if(depth>=zb[j]){zb[j]=depth;buf[j]=color}}
      }
    }
    ctx.putImageData(pixels,0,0);
  }
  return {draw};
}
function viewport(){
  const rect=canvas.getBoundingClientRect();const dpr=glDriver?Math.min(window.devicePixelRatio||1,2):Math.min(1,1080/Math.max(1,rect.width));
  const W=Math.max(1,Math.round(rect.width*dpr)),H=Math.max(1,Math.round(rect.height*dpr));
  if(canvas.width!==W||canvas.height!==H){canvas.width=W;canvas.height=H}
  const s=Math.min(W*.434,H*.91)*state.zoom;
  return {W,H,s,px:state.panX*dpr,py:state.panY*dpr,cy:Math.cos(state.yaw),sy:Math.sin(state.yaw),cp:Math.cos(state.pitch),sp:Math.sin(state.pitch)};
}
function render(){
  raf=0;if(!alive)return;
  app.classList.toggle('nativePixels',nativePixels());
  if(viewingDrawing()||nativePixels())drawPaper();else if(mesh)(glDriver||software).draw(viewport());
  $('edge').hidden=!(state.mode==='flat'&&Math.abs(Math.cos(state.pitch)*Math.cos(state.yaw))<.027);
  $('zoomval').textContent=Math.round(100*state.zoom)+'%';
  $('out').disabled=state.zoom<=.151;$('in').disabled=state.zoom>=15.99;
}
function invalidate(){if(!raf)raf=requestAnimationFrame(render)}
function updateLabels(){
  document.querySelectorAll('[data-mode]').forEach(b=>b.setAttribute('aria-pressed',b.dataset.mode===state.mode));
  document.querySelectorAll('[data-view]').forEach(b=>b.setAttribute('aria-pressed',b.dataset.view===state.view));
  app.classList.toggle('drawing',viewingDrawing());
  $('viewport').setAttribute('aria-label',viewingDrawing()?'Zoomable drawing. Drag or use arrow keys to pan. Plus and minus zoom. Home fits the drawing.':'Rotatable pixel model. Arrow keys rotate, plus and minus zoom, Home fits the view.');
  document.querySelector('.desktopHint').textContent=viewingDrawing()?'Drag to pan · Scroll to zoom':'Drag to orbit · Shift-drag to pan · Scroll over a detail to zoom';
  document.querySelector('.mobilehint').textContent=viewingDrawing()?'Drag to pan · Pinch to zoom':'Drag to orbit · Pinch to zoom';
  document.querySelectorAll('[data-focus]').forEach(b=>b.setAttribute('aria-pressed',lastFocus===b.dataset.focus));
  if(viewingDrawing()){
    const key=$('version').value;
    $('viewname').textContent=key==='original'?'Original drawing':'Repaired broadside';
    $('note').textContent=key==='original'?'Yana Vaseva’s original sheet.':'Repaired working elevation.';
    return;
  }
  $('viewname').textContent=cameraNames[state.view]||'Free orbit';
  depth.disabled=state.mode==='flat';$('depthout').textContent=state.mode==='flat'?'Flat':Math.round(100*state.beam)+'%';
  $('note').textContent=state.mode==='flat'?'Side elevation sampled from the original artwork.':'Hull width, upper decks, and underside are inferred from the side elevation.';
}
function setView(key){state.view=key;[state.yaw,state.pitch]=cameras[key];state.panX=state.panY=0;updateLabels();invalidate()}
function changeMode(m){
  if(m===state.mode||!alive)return;
  state.mode=m;fit();
  if(m==='drawing'){updateLabels();return}
  detail.max=m==='flat'?'9':'8';
  if(Number(detail.value)>Number(detail.max))detail.value=detail.max;
  sampleArt();makeMesh();setView(m==='flat'?'side':'quarter');
}
function orbit(dx,dy){state.view='free';state.yaw=(state.yaw+dx)%(Math.PI*2);state.pitch=clamp(state.pitch+dy,-Math.PI/2,Math.PI/2);updateLabels();invalidate()}
function changeZoom(factor,cx=0,cy=0){
  const next=clamp(state.zoom*factor,.15,16),q=next/state.zoom;
  state.panX=cx+(state.panX-cx)*q;state.panY=cy+(state.panY-cy)*q;state.zoom=next;invalidate();
}
function fit(){state.zoom=1;state.panX=state.panY=0;lastFocus='whole';updateLabels();invalidate()}
document.querySelectorAll('[data-view]').forEach(b=>b.onclick=()=>setView(b.dataset.view));
document.querySelectorAll('[data-mode]').forEach(b=>b.onclick=()=>changeMode(b.dataset.mode));
document.querySelectorAll('[data-focus]').forEach(b=>b.onclick=()=>focusOn(b.dataset.focus));
$('filter').onchange=invalidate;$('version').onchange=selectPlate;
detail.oninput=()=>{if(!alive)return;sampleArt();makeMesh();invalidate()};
depth.oninput=()=>{state.beam=+depth.value/100;depth.setAttribute('aria-valuetext',depth.value+' percent');updateLabels();invalidate()};
$('in').onclick=()=>changeZoom(1.25);$('out').onclick=()=>changeZoom(.8);$('fit').onclick=fit;
canvas.onwheel=e=>{e.preventDefault();const rect=canvas.getBoundingClientRect(),dy=e.deltaY*(e.deltaMode===1?16:e.deltaMode===2?rect.height:1);changeZoom(Math.exp(-clamp(dy,-400,400)*.0025),e.clientX-rect.left-rect.width/2,e.clientY-rect.top-rect.height/2)};
canvas.oncontextmenu=e=>e.preventDefault();
const pointers=new Map();let panDrag=false;
function pair(){const [a,b]=pointers.values();return {x:(a.x+b.x)/2,y:(a.y+b.y)/2,d:Math.hypot(a.x-b.x,a.y-b.y)}}
canvas.onpointerdown=e=>{canvas.focus({preventScroll:true});canvas.setPointerCapture(e.pointerId);pointers.set(e.pointerId,{x:e.clientX,y:e.clientY});if(pointers.size===1)panDrag=e.shiftKey||e.button===1||e.button===2};
canvas.onpointermove=e=>{const old=pointers.get(e.pointerId);if(!old)return;const previous=pointers.size===2?pair():null;pointers.set(e.pointerId,{x:e.clientX,y:e.clientY});
  if(previous){const n=pair(),r=canvas.getBoundingClientRect();if(previous.d>0)changeZoom(n.d/previous.d,previous.x-r.left-r.width/2,previous.y-r.top-r.height/2);state.panX+=n.x-previous.x;state.panY+=n.y-previous.y;invalidate()}
  else if(pointers.size===1){const dx=e.clientX-old.x,dy=e.clientY-old.y;if(viewingDrawing()||panDrag||e.shiftKey){state.panX+=dx;state.panY+=dy;invalidate()}else orbit(-dx*.008,dy*.008)}
};
function release(e){pointers.delete(e.pointerId)}canvas.onpointerup=release;canvas.onpointercancel=release;canvas.onlostpointercapture=release;
canvas.onkeydown=e=>{if(viewingDrawing() && ['ArrowLeft','ArrowRight','ArrowUp','ArrowDown'].includes(e.key)){state.panX+=e.key==='ArrowLeft'?40:e.key==='ArrowRight'?-40:0;state.panY+=e.key==='ArrowUp'?40:e.key==='ArrowDown'?-40:0;e.preventDefault();invalidate();return}if(e.key==='ArrowLeft')orbit(-.09,0);else if(e.key==='ArrowRight')orbit(.09,0);else if(e.key==='ArrowUp')orbit(0,.09);else if(e.key==='ArrowDown')orbit(0,-.09);else if(e.key==='+'||e.key==='=')changeZoom(1.25);else if(e.key==='-')changeZoom(.8);else if(e.key==='Home'){if(!viewingDrawing())setView(state.mode==='flat'?'side':'quarter');fit()}else return;e.preventDefault()};
function saveCanvasPNG(bitmap,name){
  return new Promise((resolve,reject)=>bitmap.toBlob(blob=>{
    if(!blob){reject(Error('PNG encoding failed'));return}
    const link=document.createElement('a'),url=URL.createObjectURL(blob);
    link.download=name;link.href=url;document.body.appendChild(link);link.click();link.remove();
    setTimeout(()=>URL.revokeObjectURL(url),60000);resolve();
  },'image/png'));
}
$('export').onclick=async()=>{
  if(!alive)return;
  const button=$('export');button.disabled=true;let temporary=null;
  try{
    render();let bitmap,name;
    if(viewingDrawing()){
      const source=await loadPlate($('version').value),factor=Number($('factor').value);
      temporary=document.createElement('canvas');temporary.width=source.naturalWidth*factor;temporary.height=source.naturalHeight*factor;
      const ctx=temporary.getContext('2d');if(!ctx)throw Error('Canvas unavailable');
      ctx.imageSmoothingEnabled=$('filter').value==='smooth';ctx.imageSmoothingQuality='high';
      ctx.drawImage(source,0,0,temporary.width,temporary.height);bitmap=temporary;
      name='Voidship-'+$('version').value+'-'+factor+'x-'+bitmap.width+'x'+bitmap.height+'.png';
    }else{
      const profile=state.mode==='flat'&&state.view==='side';
      bitmap=profile?sampled.mini:(nativePixels()?paper:canvas);
      if(bitmap===art){temporary=document.createElement('canvas');temporary.width=art.naturalWidth;temporary.height=art.naturalHeight;temporary.getContext('2d').drawImage(art,0,0);bitmap=temporary}
      name='Voidship-'+(profile?'profile':state.mode+'-view')+'-'+sampled.w+'px.png';
    }
    await saveCanvasPNG(bitmap,name);
  }catch(err){$('note').textContent='Export could not finish. A smaller PNG size uses less memory.'}
  finally{if(temporary){temporary.width=1;temporary.height=1}button.disabled=false}
};
async function start(){
  try{
    art.src=await shipAssets.pixelCutout();
    await Promise.all([art.decode(),selectPlate()]);if(!art.naturalWidth)throw Error('Missing image');
    try{glDriver=initGL()}catch(err){console.warn('GPU renderer unavailable',err.message)}
    if(!glDriver)software=softRenderer();
    sampleArt();makeMesh();alive=true;updateLabels();render();art.hidden=true;art.style.display='none';
    new ResizeObserver(invalidate).observe(canvas);
  }catch(err){$('note').textContent='The interactive canvas could not start. Open this HTML file in a browser with JavaScript and canvas enabled.';$('note').classList.add('error');console.error(err)}
}
window.startLegacyStudy=start;
