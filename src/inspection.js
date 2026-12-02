// Repeat the surface assignment phase of the build voxelizer with structure
// IDs. Restrict the resulting draw list to the faces of this exact placed
// volume. The supplied palette, material counts and downloadable plan stay
// independent of inspection. The generated raster loop is shared at build time.
function finBuildInspectionQuads(req){
 const {xyz,color,uv,tex,twins,owners,mirrors,dims,lo,unit,faces,partGrid}=req;
 const [W,H,D]=dims,nx=Math.ceil(W/16),nz=Math.ceil(D/16);
 const tileId=(x,y,z)=>(x>>4)+((z>>4)+(y>>4)*nz)*nx;
 const local=(x,y,z)=>(x&15)+(z&15)*16+(y&15)*256;
 const tiles=new Map(),priority=[4,13,12,11,10,8,9,10,6,7],mirrorCell=partGrid?partGrid.mirror:D-1;
 function write(x,y,z,owner,rank){
  if(partGrid?.reflect)z=D-1-z;
  if(x<0||y<0||z<0||x>=W||y>=H||z>=D)return;
  const key=tileId(x,y,z);let t=tiles.get(key);
  if(!t){t=new Uint32Array(4096);tiles.set(key,t);}
  const k=local(x,y,z);
  if((t[k]>>>22)<=rank)t[k]=(rank<<22)|owner;
 }
 const coords=new Float64Array(9),indices=[0,1,2];
 for(let ti=0;ti<color.length/5;ti++){
  if(twins?.[ti]===-1)continue;
  const paired=twins?.[ti]===1;
  const off=9*ti,ci=ti*5,tag=color[ci],art=color[ci+1],red=color[ci+2],green=color[ci+3],blue=color[ci+4];
  for(let z=0;z<9;z++)coords[z]=(xyz[off+z]-lo[z%3])*unit;
  const ux=coords[3]-coords[0],uy=coords[4]-coords[1],uz=coords[5]-coords[2],vx=coords[6]-coords[0],vy=coords[7]-coords[1],vz=coords[8]-coords[2];
  const ns=[uy*vz-uz*vy,uz*vx-ux*vz,ux*vy-uy*vx],abs=ns.map(Math.abs);const k=abs[0]>=abs[1]&&abs[0]>=abs[2]?0:abs[1]>=abs[2]?1:2;
  if(abs[k]<1e-10)continue;
  const i=(k+1)%3,j=(k+2)%3;
  const a=coords[i],b=coords[j],c=coords[k],a1=coords[3+i],b1=coords[3+j],a2=coords[6+i],b2=coords[6+j],du=a1-a,dv=b1-b,eu=a2-a,ev=b2-b;
  const den=du*ev-dv*eu,orient=Math.sign(den),s1=-ns[i]/ns[k],s2=-ns[j]/ns[k],span=.499*(Math.abs(s1)+Math.abs(s2));
  const fringe=.43,loU=Math.max(0,Math.floor(Math.min(a,a1,a2)-.01)),hiU=Math.min(dims[i]-1,Math.floor(Math.max(a,a1,a2)+.01));
  const loV=Math.max(0,Math.floor(Math.min(b,b1,b2)-.01)),hiV=Math.min(dims[j]-1,Math.floor(Math.max(b,b1,b2)+.01));
  const e0=fringe*(Math.abs(du)+Math.abs(dv)),e1=fringe*(Math.abs(a2-a1)+Math.abs(b2-b1)),e2=fringe*(Math.abs(eu)+Math.abs(ev));
  const dlo=Math.min(c,coords[3+k],coords[6+k]),dhi=Math.max(c,coords[3+k],coords[6+k]);
  const normalRank=Math.floor(2.99*abs[k]/Math.hypot(...ns)),rank=priority[tag]*8+normalRank+(art?2:0);const p=[0,0,0];
  for(let v=loV;v<=hiV;v++){const V=v+.5,db=V-b;for(let u=loU;u<=hiU;u++){
   const U=u+.5,da=U-a;
   if(orient*(du*db-dv*da)<-e0||orient*((a2-a1)*(V-b1)-(b2-b1)*(U-a1))<-e1||orient*(ev*da-eu*db)<-e2)continue;
   const depth=c+s1*da+s2*db;let za=Math.max(0,Math.min(dims[k]-1,Math.floor(Math.max(dlo,Math.min(dhi,depth-span))-.000001))),zb=Math.max(0,Math.min(dims[k]-1,Math.floor(Math.min(dhi,Math.max(dlo,depth+span))-.000001)));
   if(za>zb){const q=za;za=zb;zb=q;}
   p[i]=u;p[j]=v;p[k]=Math.max(dlo,Math.min(dhi,depth))-.5;
   if(art){let x,y;if(art===2){const vb=(da*ev-db*eu)/den,vc=(du*db-dv*da)/den,ua=ti*6;let wb=Math.max(0,vb),wc=Math.max(0,vc);const sum=wb+wc;if(sum>1){wb/=sum;wc/=sum;}x=Math.max(0,Math.min(1955,Math.floor(uv[ua]+wb*(uv[ua+2]-uv[ua])+wc*(uv[ua+4]-uv[ua]))));y=Math.max(627,Math.min(tex.length/(1956*4)-1,Math.floor(uv[ua+1]+wb*(uv[ua+3]-uv[ua+1])+wc*(uv[ua+5]-uv[ua+1]))));}else{x=Math.max(0,Math.min(1955,Math.floor((p[0]+.5)/unit+lo[0]+20)));y=Math.max(0,Math.min(626,Math.floor(675-((p[1]+.5)/unit+lo[1])-79)));}const t=(y*1956+x)*4;if(tex[t+3]<67)continue;
    
   }
   for(let z=za;z<=zb;z++){p[k]=z;write(p[0],p[1],p[2],owners[ti],rank);if(paired)write(p[0],p[1],mirrorCell-p[2],mirrors[ti]||owners[ti],rank);}
  }}
 }
 function read(x,y,z){return (tiles.get(tileId(x,y,z))?.[local(x,y,z)]||0)&0x3fffff;}
 const faceChunks=[],idChunks=[],capacity=65536;
 let chunk=new Uint16Array(capacity*6),labels=new Uint32Array(capacity),n=0,count=0;
 function record(x,y,z,w,h,d,owner){
  if(n===capacity){faceChunks.push(chunk);idChunks.push(labels);chunk=new Uint16Array(capacity*6);labels=new Uint32Array(capacity);n=0;}
  let offset=n*6;chunk[offset++]=x;chunk[offset++]=y;chunk[offset++]=z;chunk[offset++]=w;chunk[offset++]=h;chunk[offset]=d<<5;
  labels[n++]=owner;count++;
 }
 const mask=new Uint32Array(256);
 for(let a=0;a<faces.length;a+=6){
  const x=faces[a],y=faces[a+1],z=faces[a+2],w=faces[a+3],h=faces[a+4],d=faces[a+5]>>5;
  const xx=x-(d===1),yy=y-(d===3),zz=z-(d===5);
  let same=true,first=0;
  for(let v=0;v<h;v++)for(let u=0;u<w;u++){
   const owner=d<2?read(xx,yy+v,zz+u):d<4?read(xx+u,yy,zz+v):read(xx+u,yy+v,zz);
   mask[v*w+u]=owner;if(!u&&!v)first=owner;else if(owner!==first)same=false;
  }
  if(same){record(x,y,z,w,h,d,first);continue;}
  for(let v=0;v<h;v++)for(let u=0;u<w;u++){
   const owner=mask[v*w+u];if(owner===0xffffffff)continue;let span=1,high=1;
   while(u+span<w&&mask[v*w+u+span]===owner)span++;
   row:while(v+high<h){for(let dx=0;dx<span;dx++)if(mask[(v+high)*w+u+dx]!==owner)break row;high++;}
   for(let j=0;j<high;j++)mask.fill(0xffffffff,(v+j)*w+u,(v+j)*w+u+span);
   record(x+(d<2?0:u),y+(d<2||d>=4?v:0),z+(d<2?u:d<4?v:0),span,high,d,owner);
  }
 }
 const output=new Uint16Array(count*6),ids=new Uint32Array(count);
 for(let i=0;i<faceChunks.length;i++){output.set(faceChunks[i],capacity*i*6);ids.set(idChunks[i],capacity*i);}
 output.set(chunk.subarray(0,n*6),capacity*faceChunks.length*6);ids.set(labels.subarray(0,n),capacity*idChunks.length);
 return {faces:output,ids};
}

function finInspectCancelBlocks(){
 if(finInspectBuild?.worker)finInspectBuild.worker.terminate();
 finInspectBuild=null;
}
function finInspectReflectedKeys(mesh,dict){
 const twins=new Map();
 // Reflected copies preserve vertex zero and reverse vertices one and two.
 // All three vertices distinguish coincident centroids on crossing panels.
 const token=(a,b,c,sign)=>[a[0],a[1],a[2]*sign,b[0],b[1],b[2]*sign,c[0],c[1],c[2]*sign].join('/');
 for(const face of mesh)if(face.twin===-1){
  const [a,b,c]=face.p;twins.set(token(a,c,b,-1),dict.number(face));
 }
 const result=new Uint32Array(mesh.length);
 for(let i=0;i<mesh.length;i++)if(mesh[i].twin===1){const [a,b,c]=mesh[i].p;result[i]=twins.get(token(a,b,c,1))||0;}
 return result;
}
const finInspectTwinCache=new WeakMap();
function finInspectRequestBlocks(scene,dict){
 const {volume,entry}=scene;if(finInspectBuild?.volume===volume)return;
 finInspectCancelBlocks();
 const pending={volume,entry,worker:null};finInspectBuild=pending;
 const prepare=()=>{
  if(finInspectBuild!==pending)return;
  const part=volume.part||null,source=part==='aux-port'?'aux-starboard':part;
  const mesh=source?finPartEntry(entry,source).mesh:entry.mesh;
  const isMirror=source!==part,partGrid=source?{...finSectionGrid(entry,finSite(),source),reflect:isMirror}:null;
  const owners=Uint32Array.from(mesh,f=>dict.number(f));
  let mirrors=finInspectTwinCache.get(mesh);
  if(!mirrors){
   if(source){
    const partMirrors=finInspectReflectedKeys(entry.mesh,dict);
    const faceMirror=new Map();for(let k=0;k<entry.mesh.length;k++)if(entry.mesh[k].twin===1)faceMirror.set(entry.mesh[k],partMirrors[k]);
    mirrors=Uint32Array.from(mesh,f=>faceMirror.get(f)||0);
   }else mirrors=finInspectReflectedKeys(mesh,dict);
   finInspectTwinCache.set(mesh,mirrors);
  }
  const other=mirrors.slice();
  if(isMirror){for(let i=0;i<owners.length;i++){const n=owners[i];owners[i]=other[i]||n;other[i]=n;}}
  const req={...finPacket(mesh),owners,mirrors:other,faces:volume.faces,dims:volume.dims,unit:volume.unit,lo:partGrid?partGrid.lo:volume.lo,partGrid,tex:finCombined(pixels)};
  function ready(result){
   if(finInspectBuild!==pending)return;
   pending.worker?.terminate();finInspectBuild=null;
   finInspectVolumes.set(volume,{...result,unit:volume.unit,lo:volume.lo,dictionary:dict});
   if(finInspectScene?.volume===volume){finInspectFrame=null;finInspectClear(false);finInspectLater();}
  }
  const runLocal=()=>{if(finInspectBuild===pending)ready(finBuildInspectionQuads(req));};
  if(typeof Worker==='undefined'){runLocal();return;}
  const body=finBuildInspectionQuads.toString()+';onmessage=e=>{const v=finBuildInspectionQuads(e.data);postMessage(v,[v.faces.buffer,v.ids.buffer]);};';
  let url;
  try{url=URL.createObjectURL(new Blob([body],{type:'text/javascript'}));pending.worker=new Worker(url);}
  catch(e){runLocal();return;}
  finally{if(url)URL.revokeObjectURL(url);}
  pending.worker.onmessage=e=>ready(e.data);
  pending.worker.onerror=e=>{e.preventDefault();pending.worker.terminate();runLocal();};
  pending.worker.postMessage(req);
 };
 // Leave the first Blocks frame responsive; only register ownership if the
 // pointer has actually entered this view.
 if(typeof requestIdleCallback==='function')requestIdleCallback(prepare,{timeout:180});else setTimeout(prepare,0);
}

// The label is deliberately separate from the material renderer. A stationary
// camera needs one ID pass, even when the pointer moves across hundreds of parts.
const finInspectCanvas=id('finInspectCanvas'),finInspectLabel=id('finInspectLabel');
const finInspectKey=id('finInspectKey'),finInspectLive=id('finInspectLive');
const finInspectNames=new WeakMap(),finInspectVolumes=new WeakMap();
let finInspectScene=null,finInspectPoint=null,finInspectFrame=null,finInspectSelection=0,finInspectTick=0;
let finInspectGesture=null,finInspectTouch=false,finInspectSoft=null,finInspectBuild=null;
function finInspectDictionary(entry){
 let result=finInspectNames.get(entry);if(result)return result;
 finPrepareHitParts(entry);
 const keys=[''],numbers=new Map();
 result={keys,numbers,number(face){const key=finHitPart(face);if(!key)return 0;let n=numbers.get(key);if(!n){n=keys.length;keys.push(key);numbers.set(key,n);}return n;}};
 finInspectNames.set(entry,result);return result;
}
function finInspectClear(forget){
 if(forget)finInspectPoint=null;
 finInspectSelection=0;finInspectCanvas.hidden=true;finInspectLabel.hidden=true;
 if(finInspectLive.textContent)finInspectLive.textContent='';
}
function finInspectPaint(scene,frame,idNumber){
 const {w,h,bytes,invert}=frame,context=finInspectCanvas.getContext('2d');
 finCanvasSize(finInspectCanvas,w,h);
 // One scan per camera, then only repaint the chosen object's screen bounds.
 // This keeps tiny sights and railings responsive even on a high-DPI monitor.
 if(!frame.bounds){
  frame.bounds=[];
  for(let y=0;y<h;y++){const src=(invert?h-1-y:y)*w*4;
   for(let x=0;x<w;x++){const i=src+x*4;if(!bytes[i+3])continue;
    const id=bytes[i]|bytes[i+1]<<8|bytes[i+2]<<16;if(!id)continue;
    const box=frame.bounds[id];if(!box){frame.bounds[id]=[x,y,x,y];continue;}
    if(x<box[0])box[0]=x;if(x>box[2])box[2]=x;box[3]=y;
   }
  }
 }
 const bound=frame.bounds[idNumber];if(!bound)return;
 const radius=Math.max(1,Math.round(w/Math.max(1,finStage.clientWidth)*1.45)),pad=radius+2;
 const x0=Math.max(0,bound[0]-pad),y0=Math.max(0,bound[1]-pad);
 const width=Math.min(w,bound[2]+pad+1)-x0,height=Math.min(h,bound[3]+pad+1)-y0;
 const image=context.createImageData(width,height),dst=new Uint32Array(image.data.buffer);
 const colors=new Uint32Array(bytes.buffer,bytes.byteOffset,w*h);
 const raw=b=>new Uint32Array(Uint8Array.from(b).buffer)[0];
 const code=raw([idNumber&255,(idNumber>>>8)&255,(idNumber>>>16)&255,255]);
 const stroke=raw([255,212,108,255]),shadow=raw([33,26,17,215]),tint=raw([253,204,91,29]);
 const edges=[];
 for(let y=bound[1];y<=bound[3];y++){
  const src=(invert?h-y-1:y)*w;
  for(let x=bound[0];x<=bound[2];x++){
   const idx=src+x;if(colors[idx]!==code)continue;
   const offset=(y-y0)*width+x-x0;dst[offset]=tint;
   if(!x||x+1===w||!y||y+1===h||colors[idx-1]!==code||colors[idx+1]!==code||colors[idx-w]!==code||colors[idx+w]!==code)edges.push(offset);
  }
 }
 // Trace both the outside silhouette and the visible holes through the part.
 for(const offset of edges){const x=offset%width,y=(offset-x)/width;
  for(let j=-radius-1;j<=radius+1;j++)for(let i=-radius-1;i<=radius+1;i++){
   const r2=i*i+j*j;if(r2>(radius+1)*(radius+1)||x+i<0||x+i>=width||y+j<0||y+j>=height)continue;
   const pos=offset+j*width+i;if(r2<=radius*radius)dst[pos]=stroke;else if(dst[pos]!==stroke)dst[pos]=shadow;
  }
 }
 if(finInspectCanvas._oldRect)context.clearRect(...finInspectCanvas._oldRect);
 context.putImageData(image,x0,y0);finInspectCanvas._oldRect=[x0,y0,width,height];finInspectCanvas.hidden=false;
}
function finInspectLabelAt(name,x,y){
 const rect=finStage.getBoundingClientRect();
 if(finInspectKey.textContent!==name)finInspectKey.textContent=name;
 finInspectLabel.hidden=false;
 const ww=finInspectLabel.offsetWidth,hh=finInspectLabel.offsetHeight;
 const left=x+16+ww<=rect.width?x+16:x-ww-14,top=y-hh-10>=0?y-hh-10:y+18;
 finInspectLabel.style.transform='translate('+Math.round(amt(left,5,Math.max(5,rect.width-ww-5)))+'px,'+Math.round(amt(top,5,Math.max(5,rect.height-hh-5)))+'px)';
 if(finInspectLive.textContent!==name)finInspectLive.textContent=name;
}
function finInspectRead(scene,dictionary){
 const {entry,shown,camera,w,h,volume,ranges}=scene;
 if(volume){
  const quads=finInspectVolumes.get(volume);
  if(!quads||quads.dictionary!==dictionary){finInspectRequestBlocks(scene,dictionary);return null;}
  if(finVGpu?.inspect)try{return finVGpu.inspect(quads,camera,w,h);}catch(error){console.warn('Block inspection is using the software renderer.',error);finVGpu.inspect=null;}
  if(!finInspectSoft)finInspectSoft=document.createElement('canvas');finCanvasSize(finInspectSoft,w,h);
  finBlockSoft(finInspectSoft,quads,camera);
 }else{
  if(finGpu?.inspect)try{return finGpu.inspect(shown,camera,dictionary,w,h,ranges);}catch(error){console.warn('Ship inspection is using the software renderer.',error);finGpu.inspect=null;}
  if(!finInspectSoft)finInspectSoft=document.createElement('canvas');finCanvasSize(finInspectSoft,w,h);
  unSoftware(finInspectSoft,shown.mesh,finCombined(pixels),camera,dictionary,ranges);
 }
 return {bytes:finInspectSoft.getContext('2d').getImageData(0,0,w,h).data,w,h,invert:false};
}
function finInspectUpdate(){
 finInspectTick=0;
 const scene=finInspectScene,point=finPinPending||finInspectPoint;
 if(finIntro.open||!scene||(!point&&!finPinned)||finRoot.hidden||main.hidden||fin.mode==='layer'||fin.playing||finPointers.size){finInspectClear(false);return;}
 const rect=finStage.getBoundingClientRect(),sx=point?point.x-rect.left:0,sy=point?point.y-rect.top:0;
 const inside=point&&sx>=0&&sy>=0&&sx<rect.width&&sy<rect.height;
 if(!inside&&!finPinned){finPinPending=null;finInspectClear(true);return;}
 const dict=finInspectDictionary(scene.entry);
 if(!finInspectFrame)finInspectFrame=finInspectRead(scene,dict);
 const frame=finInspectFrame;if(!frame){finInspectClear(false);return;}
 const hit=inside?finPickId(frame,sx/rect.width,sy/rect.height):0;
 if(finPinPending){finPinPending=null;finPin(dict.keys[hit]||'');}
 const n=finPinned&&fin.mode==='ship'?dict.numbers.get(finPinned):hit;
 if(!n||!dict.keys[n]){finInspectClear(false);return;}
 if(n!==finInspectSelection||finInspectCanvas.hidden){
  finInspectPaint(scene,frame,n);
  finInspectSelection=n;
  if(frame.bounds&&!frame.bounds[n])finInspectCanvas.hidden=true;
 }
 if(finPinned&&fin.mode==='ship')finInspectLabel.hidden=true;
 else finInspectLabelAt(finHitName(dict.keys[n]),sx,sy);
}
function finInspectLater(){if(!finInspectTick)finInspectTick=requestAnimationFrame(finInspectUpdate);}
function finInspectRecord(entry,cam,w,h,exploded){
 const visible=exploded?.display??(fin.focus!=='all'&&fin.isolated?finPartEntry(entry,fin.focus):entry);
 const volume=fin.mode==='blocks'?finVolume:null;
 if(fin.mode==='layer'||(fin.mode==='blocks'&&!volume)){
  finInspectScene=null;finInspectFrame=null;finInspectClear(false);return;
 }
 const token=[w,h,...cam.eye,...cam.right,...cam.up,...cam.look,cam.sx,cam.sy,+cam.persp,exploded?fin.spread:'',exploded?fin.explodedFamily:'',exploded&&fin.explodedOne?fin.explodedPart:''].join(',');
 const old=finInspectScene;
 if(old&&old.entry===entry&&old.shown===visible&&old.volume===volume&&old.token===token)return;
 finInspectScene={entry,shown:visible,volume,ranges:exploded?.assembled?null:exploded?.ranges,camera:cam,w,h,token};finInspectFrame=null;finInspectClear(false);
 if(finInspectBuild&&(finInspectBuild.volume!==volume||finInspectBuild.entry!==entry))finInspectCancelBlocks();
 if(finPinned&&old?.shown!==visible&&fin.mode==='ship'){
  finPrepareHitParts(entry);
  if(!visible.mesh.some(f=>finHitPart(f)===finPinned))finPin('');
 }
 if(finInspectPoint||finPinned)finInspectLater();
}
function finInspectAt(event){finInspectPoint={x:event.clientX,y:event.clientY};finInspectLater();}
finStage.addEventListener('pointermove',e=>{
 if(finIntro.open)return;
 if(finInspectGesture&&Math.hypot(e.clientX-finInspectGesture.x,e.clientY-finInspectGesture.y)>5)finInspectGesture.drag=true;
 if(e.pointerType!=='touch'&&!e.buttons){finInspectTouch=false;finInspectAt(e);}
});
finStage.addEventListener('pointerdown',e=>{
 if(finIntro.open||e.target.closest('#finPinned'))return;
 if(finInspectGesture){finInspectGesture.drag=true;}else finInspectGesture={x:e.clientX,y:e.clientY,id:e.pointerId,drag:false};
 finInspectTouch=e.pointerType==='touch';finInspectClear(true);
});
finStage.addEventListener('pointerup',e=>{
 if(finIntro.open)return;
 const tap=finInspectGesture&&!finInspectGesture.drag&&finInspectGesture.id===e.pointerId;
 if(!finPointers.size)finInspectGesture=null;
 if(tap&&e.button===0&&fin.mode==='ship')finPinPending={x:e.clientX,y:e.clientY};
 if((e.pointerType==='touch'&&tap)||(e.pointerType!=='touch'&&!e.buttons)||finPinned)finInspectAt(e);
});
finStage.addEventListener('pointercancel',()=>{finInspectGesture=null;finInspectClear(true);});
finStage.addEventListener('pointerleave',()=>{if(!finInspectTouch&&!finPinned)finInspectClear(true);});
finStage.addEventListener('keydown',e=>{
 if(finIntro.open||e.target!==finStage)return;
 if(e.key==='Escape'){finPin('');finInspectClear(true);return;}
 if(e.key==='Enter'&&fin.mode!=='layer'){
  const r=finStage.getBoundingClientRect(),clientX=r.left+r.width/2,clientY=r.top+r.height/2;
  if(fin.mode==='ship')finPinPending={x:clientX,y:clientY};
  finInspectTouch=true;finInspectAt({clientX,clientY});e.preventDefault();
 }
});
finStage.addEventListener('blur',()=>{if(!finPinned)finInspectClear(true);});
window.addEventListener('scroll',()=>{if(finInspectPoint)finInspectLater();},{passive:true,capture:true});

async function finExport(kind){const btn=id(kind==='schem'?'finSchem':'finCSV');btn.disabled=true;try{const v=await finLoad();if(!v)return;finStatus(kind==='schem'?'Compressing schematic…':'Preparing material list…');const blob=kind==='schem'?await finWriteSchem(v):new Blob([finMaterialsCSV(v)],{type:'text/csv'});const a=document.createElement('a'),url=URL.createObjectURL(blob);a.href=url;a.download='Primus-X-'+(v.part?v.part+'-':'')+[fin.size,fin.form,['263m','345m','427m'][fin.beam],fin.cheek,fin.stern,fin.bay,fin.shield,fin.style].join('-')+'.'+(kind==='schem'?'schem':'csv');a.click();setTimeout(()=>URL.revokeObjectURL(url),30000);finStatus('');}catch(e){finStatus('Export failed: '+e.message);}finally{btn.disabled=!finSite().ok;}}
