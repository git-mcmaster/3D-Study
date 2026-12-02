function finGetModel(blocks=fin.mode!=='ship',makeCurrent=true){
 const baseKey=[fin.form,fin.beam,fin.cheek,fin.stern,fin.bay,fin.shield].join('/');
 const key=blocks?baseKey:baseKey+'/ship-study';
 if(finCurrent?.key===key)return finCurrent;
 let e=finModels.get(key);if(!e){const authored=finDirection(finCity(unBuild(stMake(prModel(fin.form,fin.beam,fin.cheek,blocks?1:.43).all,fin.form,fin.beam,fin.stern,fin.shield),fin.form,fin.beam,fin.bay),fin.form,fin.beam,pixels,!blocks),fin.form,fin.beam,fin.shield,pixels,fin.cheek,fin.stern,fin.bay,!blocks);const mesh=finReflectedArchitecture(authored);finEngineRoom(mesh);finFinishDrives(mesh);
  for(const face of mesh)if(face.foreSided){const port=face.p.some(p=>p[2]<-.0001),side=port?'Port':'Starboard';
   face.inspectKey+='-'+side.toLowerCase();face.pickName=side+' '+face.inspectLabel[0].toLowerCase()+face.inspectLabel.slice(1);face.inspectLabel=face.pickName;
  }finAftRoofscape(mesh,fin.form,fin.beam);finLionReturns(mesh);finContinuity(mesh,fin.form,fin.beam,fin.bay,!blocks);if(!blocks){finSeatGalleryRelief(mesh);finRefitHullFittings(mesh,fin.shield==='wrap');finFinishHullSurfaces(mesh);}finArtFinish(mesh);if(!blocks)finBridgeFinish(mesh);
  const finished=blocks?mesh:finSculptArtwork(mesh,pixels);
  e={key,mesh:finished,b:finBounds(finished),visualBridge:!blocks};
  retain(finModels,key,e,2);
 }
 if(makeCurrent)finCurrent=e;
 return e;
}
function finSite(model=finCurrent){const base=fin.ground+1+fin.clear,n=320-base,b=model?.b??FIN_DEFAULT_FULL,scale=fin.size==='full'?1:Math.min(1,n/((b.hi[1]-b.lo[1])*FIN_MM));
 const dims=b.hi.map((v,i)=>Math.max(1,Math.ceil((v-b.lo[i])*FIN_MM*scale-.000012)));return {base,scale,n,dims,ok:fin.size==='full'||n>0};}
function finIsPart(){return fin.focus!=='all'&&fin.isolated;}
function finSectionGrid(model,site,partKey=fin.focus){
 const part=finPartEntry(model,partKey);
 if(!part.bounds)part.bounds=finBounds(part.mesh);
 const unit=site.scale*FIN_MM;
 const origin=model.b.lo.map(Math.fround);
 origin[2]=-site.dims[2]/(2*unit);
 const first=part.bounds.lo.map((n,i)=>amt(Math.floor((Math.fround(n)-origin[i])*unit-.001),0,site.dims[i]-1));
 const last=part.bounds.hi.map((n,i)=>amt(Math.ceil((Math.fround(n)-origin[i])*unit+.001),first[i]+1,site.dims[i]));
 return {offset:first,lo:first.map((v,i)=>origin[i]+v/unit),dims:last.map((v,i)=>v-first[i]),mirror:site.dims[2]-1-2*first[2]};
}
const finSizeKey=model=>[model.key,fin.style,finSite(model).scale.toFixed(12)].concat(finIsPart()?[fin.focus]:[]).join('|');
function finQueue(){if(!finFrame&&finRoot&&!finRoot.hidden&&!main.hidden)finFrame=requestAnimationFrame(finDraw);}
function finStatus(s){finBusyText=s||'';id('finBusy').textContent=finBusyText;id('finBusy').hidden=!finBusyText;}
function finCancel(){finSerial++;if(finAbort){finAbort();finAbort=null;}if(finWorker)finWorker.terminate();finWorker=null;finPending=null;finVolume=null;finMatKey='';finLayerRows=null;finFail='';finStatus('');}
// Packed blocks and the material schedule are valid only for the exact
// mesh, sampled materials, and voxelizer from which they were produced.
let finMaterialHash;
function finHashBytes(hash,bytes){
 for(let i=0;i<bytes.length;i++)hash=Math.imul(hash^bytes[i],16777619);
 return hash;
}
function finBuildSignature(model){
 if(model.buildSignature)return model.buildSignature;
 if(finMaterialHash===undefined){
  const program=new TextEncoder().encode(id('finWorkerSource').textContent);
  finMaterialHash=finHashBytes(finHashBytes(2166136261,program),finCombined(pixels));
 }
 let hash=finMaterialHash;
 const packet=finPacket(model.mesh);
 for(const array of Object.values(packet))hash=finHashBytes(hash,new Uint8Array(array.buffer,array.byteOffset,array.byteLength));
 model.buildSignature=(hash>>>0).toString(16).padStart(8,'0');
 return model.buildSignature;
}
async function finPrebuilt(){
 const bytes=await shipAssets.modelBuffer('survival-volume.gz');
 const lengths=new Uint32Array(bytes,0,3);let at=12;const f=(Type,len)=>{const a=new Type(bytes,at,len);at+=len*Type.BYTES_PER_ELEMENT;return a;};
 return {...FIN_DEFAULT_FIT,rows:f(Uint32Array,lengths[0]),runs:f(Uint32Array,lengths[1]),faces:f(Uint16Array,lengths[2])};
}
async function finLoad(){if(!pixels)return null;const model=finGetModel(true,false),site=finSite(model);if(!site.ok)throw Error('No buildable layers above this terrain and clearance.');const key=finSizeKey(model);
 if(finVolume?.key===key)return finVolume;const existing=finVolumes.get(key);if(existing){finVolume=existing;finRefresh();return existing;}if(finPending?.key===key)return finPending.p;
 const serial=++finSerial;finStatus('Preparing the placed blocks…');
 const part=finIsPart()?fin.focus:null;
 const installedGrid=part?finSectionGrid(model,site,part):null;
 const geometryKey=part==='aux-port'?'aux-starboard':part;
 const partGrid=part===geometryKey?installedGrid:{...finSectionGrid(model,site,geometryKey),reflect:true};
 const promise=(async()=>{let v=null;
  if(key==='aft/1/early/flat/outer/wing|faithful|'+FIN_DEFAULT_FIT.scale.toFixed(12)&&FIN_DEFAULT_FIT.signature===finBuildSignature(model))try{v=await finPrebuilt();}catch(e){console.warn('Embedded volume:',e);}
  if(!v){const req={...finPacket(part?finPartEntry(model,geometryKey).mesh:model.mesh),partGrid,scale:site.scale,style:fin.style,tex:new Uint8Array(finCombined(pixels))};const calculate=()=>finVoxelEngine(req,s=>finStatus(s+'…'));
   if(typeof Worker==='undefined')v=calculate();else {let url;try{url=URL.createObjectURL(new Blob([id('finWorkerSource').textContent],{type:'text/javascript'}));}catch(e){}
    let worker;try{worker=url&&new Worker(url);}catch(e){}if(url)URL.revokeObjectURL(url);
    if(!worker)v=calculate();else{finWorker=worker;v=await new Promise((resolve,reject)=>{finAbort=()=>reject(Error('Superseded configuration'));worker.onmessage=e=>{if(serial!==finSerial){reject(Error('Superseded configuration'));return;}if(e.data.progress){finStatus(e.data.progress+'…');return;}if(e.data.error){reject(Error(e.data.error));return;}resolve(e.data.value);};
     worker.onerror=e=>{e.preventDefault?.();reject(Error(e.message||'Block worker unavailable'));};worker.postMessage(req);}).catch(e=>{if(serial!==finSerial)throw e;return calculate();}).finally(()=>{worker.terminate();if(finWorker===worker){finWorker=null;finAbort=null;}});}
   }
  }
  if(serial!==finSerial)return null;v.key=key;if(part){v.part=part;v.offset=installedGrid.offset;v.lo=installedGrid.lo;v.hi=v.lo.map((n,i)=>n+v.dims[i]/v.unit);}finVolume=retain(finVolumes,key,v,2);finPending=null;finFail='';finStatus('');finMatKey='';finRefresh();finQueue();return v;
 })().catch(e=>{if(serial===finSerial){finPending=null;finFail=e.message;finStatus(finFail);}return null;});finPending={key,p:promise};return promise;
}
function finSectionAt(mesh,group,x){let a=Infinity,b=-Infinity;for(const t of mesh){if(t.group!==group||t.caseMoulding)continue;for(let k=0;k<3;k++){const p=t.p[k],q=t.p[(k+1)%3];if((p[0]-x)*(q[0]-x)>0||Math.abs(q[0]-p[0])<1e-8)continue;const z=p[2]+(q[2]-p[2])*(x-p[0])/(q[0]-p[0]);a=Math.min(a,z);b=Math.max(b,z);}}return Number.isFinite(a)?((b-a)*FIN_MM).toFixed(1):null;}
function finRefresh(){
 id('finAuditToggle').setAttribute('aria-pressed',String(!!finAuditValue()&&fin.mode==='ship'));
 const exploded=finExplodeActive();
 id('finExplodeTools').hidden=!exploded;
 id('finExplode').textContent=exploded?'Assemble ship':'Explode ship';
 id('finExplode').setAttribute('aria-pressed',String(exploded));
 if(exploded){
  id('finExplodeSpread').value=Math.round(fin.spread*100);
  finExplodeLevel();
 }
 const activePart=finParts[fin.focus],inspect=!!activePart && fin.mode!=='layer';
 id('finPinned').hidden=!finPinned||fin.mode!=='ship';
 id('finPartRail').hidden=!inspect;id('finPartSwitch').hidden=!activePart;id('finWhole').hidden=!activePart;id('finFocus').disabled=false;
 id('finOnly').setAttribute('aria-pressed',String(fin.isolated));id('finInShip').setAttribute('aria-pressed',String(!fin.isolated));
 if(inspect&&id('finPartRail').dataset.key!==fin.focus){
  id('finPartRail').dataset.key=fin.focus;
  id('finPartTitle').textContent=activePart.name;id('finPartNote').textContent=activePart.note;
  shipAssets.showCrop(id('finPartRef'),'original',activePart.crop);id('finPartRef').alt=activePart.name+' in the original broadside.';
 }
 const s=finSite(),v=finVolume,defaultShape=!finIsPart()&&finCurrent?.key==='aft/1/early/flat/outer/wing'&&fin.style==='faithful',saved=defaultShape?(fin.size==='full'?FIN_DEFAULT_FULL:Math.abs(s.scale-FIN_DEFAULT_FIT.scale)<1e-8?FIN_DEFAULT_FIT:null):null;
 const grid=finIsPart()&&finCurrent&&s.ok?finSectionGrid(finCurrent,s):null;
 const counts=v||(saved&&saved.signature===finBuildSignature(finCurrent)?saved:null),shape=grid?grid.dims:s.dims,base=s.base+(grid?.offset[1]||0),limit=s.ok?base+shape[1]-1:NaN;
 id('finBeamLabel').textContent=['263 m','345 m','427 m'][fin.beam];id('finBuildInfo').innerHTML=s.ok?'<b>'+shape[0]+' × '+shape[2]+' × '+shape[1]+' blocks</b>Length × span × height · '+(100*s.scale).toFixed(2)+'%<br>Lowest Y '+base+' · highest Y '+limit+(limit>319?' · exceeds Y=319':''):'This site leaves no buildable layers. Lower the terrain or clearance.';
 if(grid)id('finBuildInfo').append(document.createElement('br'),document.createTextNode('Hull offset (X, Y, Z) '+grid.offset.join(', ')));
 id('finSchem').textContent=grid?'Download section schematic':'Download schematic';
 id('finCSV').textContent=grid?'Section materials CSV':'Materials CSV';
 for(const k of ['finSchem','finCSV'])id(k).disabled=!s.ok;
 id('finStockSum').textContent=counts?finNum(counts.total)+' placed blocks':'';
 id('finFlyBar').hidden=!fin.fly||fin.mode==='layer';id('finLayerBar').hidden=fin.mode!=='layer';id('finRowPanel').hidden=fin.mode!=='layer';id('finView').disabled=fin.mode==='layer';id('finFocus').disabled=false;id('finOverlay').disabled=fin.mode==='layer';id('finOpacity').hidden=!fin.overlay||fin.mode==='layer';
 id('finPlay').textContent=fin.playing?'Pause flyby':'Play flyby';id('finCaption').textContent=fin.mode==='layer'?'Layer plan · north / port up, bow east →':(fin.partTitle||finNames[fin.view])+(fin.mode==='blocks'?' · Minecraft blocks':'');
 if(exploded)id('finCaption').textContent='Exploded view · '+(finExplodeFamilies[fin.explodedFamily]||'Whole ship');
 if(activePart&&fin.mode==='layer')id('finCaption').textContent=activePart.name+' · '+(fin.isolated?'isolated':'installed')+' · Layer plan';
 if(activePart&&fin.mode!=='layer')id('finCaption').textContent=activePart.name+' · '+(inspect&&fin.isolated?'isolated':'installed')+' · '+(finNames[fin.view]||'Orbit');
 id('finHint').textContent=fin.mode==='layer'?'Scroll to inspect individual blocks · Drag to pan · Click to identify':fin.fly?'Play or scrub the same path in either mode':matchMedia('(hover: none)').matches?(fin.mode==='ship'?'Tap to pin · Drag to orbit · Pinch to zoom':'Tap to identify · Drag to orbit · Pinch to zoom'):(fin.mode==='ship'?'Click to pin · Drag to orbit · Shift-drag to pan · Scroll to zoom here':'Hover to identify · Drag to orbit · Shift-drag to pan · Scroll to zoom here');
 finRoot.querySelectorAll('[data-finmode]').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.finmode===fin.mode)));
 for(const [k,on] of [['finModelCanvas',fin.mode==='ship'],['finBlockCanvas',fin.mode==='blocks'],['finLayerCanvas',fin.mode==='layer'],['finOverlayCanvas',fin.overlay&&fin.mode!=='layer']])id(k).hidden=!on;
 if(fin.mode!=='ship')id('finPoster').hidden=true;for(const k of ['finBlockCanvas','finLayerCanvas'])id(k).style.visibility=v?'visible':'hidden';
 if(s.ok){fin.layer=amt(fin.layer,0,shape[1]-1);id('finY').max=shape[1]-1;id('finGoto').max=shape[1]-1;id('finY').value=fin.layer;id('finGoto').value=fin.layer;id('finYLabel').textContent=fin.layer+' · world Y '+(base+fin.layer);}
 if(id('finStock').open||fin.mode==='layer')finMaterials();if(fin.mode==='layer')finLayerLegend();finArtUpdate();
}
function finMaterials(){const v=finVolume;if(!v){id('finMaterials').textContent='Preparing material counts…';if(pixels&&finSite().ok&&!finFail)finLoad();return;}
 const layer=fin.mode==='layer'?fin.layer:-1,key=v.key+'/'+layer;if(key===finMatKey)return;finMatKey=key;
 const sums=new Array(FIN_PALETTE.length).fill(0);if(layer>=0){const d=v.dims[2];for(let i=v.rows[layer*d];i<v.rows[(layer+1)*d];i++){const r=v.runs[i];sums[r>>>22]+=(r>>>11)&2047;}}
 let t='<table class="finMatTable"><thead><tr><th>Block</th><th>Build total</th><th>64-stacks + loose</th>'+(layer>=0?'<th>Layer '+layer+'</th>':'')+'</tr></thead><tbody>';
 for(let i=1;i<v.counts.length;i++){const n=v.counts[i];if(!n)continue;t+='<tr><td><i style="background:'+finMCColors[i]+'"></i>'+FIN_PALETTE[i][1]+'</td><td>'+finNum(n)+'</td><td>'+finNum(Math.floor(n/64))+' + '+n%64+'</td>'+(layer>=0?'<td>'+finNum(sums[i])+'</td>':'')+'</tr>';}
 id('finMaterials').innerHTML=t+'</tbody></table>';
}
let finRowZ=null,finPicked=null,finWorldX=0,finWorldZ=0,finCurrentLayerToken='';
function finLayerBounds(v,y){const token=v.key+'@'+y;if(finLayerRows?.token===token)return finLayerRows;
 const [W,H,D]=v.dims;let a=W,b=-1,c=D,d=-1,n=0,first=null;
 for(let z=0;z<D;z++){const i=v.rows[y*D+z],j=v.rows[y*D+z+1];if(i===j)continue;const f=v.runs[i],last=v.runs[j-1],xl=f&2047,xh=(last&2047)+((last>>>11)&2047)-1;a=Math.min(a,xl);b=Math.max(b,xh);c=Math.min(c,z);d=z;if(!first)first=[xl,z,f>>>22];for(let k=i;k<j;k++)n+=(v.runs[k]>>>11)&2047;}
 return finLayerRows={token,a,b,c,d,n,first};
}
function finFitLayer(){const v=finVolume;if(!v)return;const q=finLayerBounds(v,fin.layer);if(!q.first)return;
 const [W,H,D]=v.dims,r=finStage.getBoundingClientRect(),fit=Math.min((r.width-40)/W,(r.height-48)/D);
 fin.lz=amt(Math.min(r.width*.83/Math.max(7,q.b-q.a+1),r.height*.78/Math.max(7,q.d-q.c+1))/fit,1,160);fin.lx=(q.a+q.b+1)/2/W;fin.ly=(q.c+q.d+1)/2/D;finQueue();}
function finLayerLegend(){const v=finVolume;if(!v||fin.mode!=='layer')return;const y=fin.layer,D=v.dims[2],q=finLayerBounds(v,y);
 if(finCurrentLayerToken!==q.token){finCurrentLayerToken=q.token;finPicked=null;const prev=finRowZ;finRowZ=prev!==null&&prev<D&&v.rows[y*D+prev]<v.rows[y*D+prev+1]?prev:q.first?.[1]??0;
 id('finCell').textContent=q.first?'First placement X '+q.first[0]+' · Z '+q.first[1]+' · '+FIN_PALETTE[q.first[2]][1]:'Empty layer';}
 id('finRowZ').max=D-1;id('finRowZ').value=finRowZ??0;id('finLayerTotal').textContent=finNum(q.n)+' blocks on this layer';
 const z=finRowZ??0,k0=v.rows[y*D+z],k1=v.rows[y*D+z+1];
 const body=id('finRowBody');if(body.dataset.row===q.token+'/'+z+'/'+finWorldX+'/'+finWorldZ)return;body.dataset.row=q.token+'/'+z+'/'+finWorldX+'/'+finWorldZ;
 id('finWorldRow').textContent='World Y '+((finSite().base+(finVolume?.offset?.[1]||0))+y)+' · Z '+((finWorldZ+(finVolume?.offset?.[2]||0))+z);if(k0===k1){body.textContent='This row is all air.';return;}
 const rr=[];for(let k=k0;k<k1;k++){const e=v.runs[k],x=e&2047,n=(e>>>11)&2047,m=e>>>22;rr.push('<tr><td><i style="background:'+finMCColors[m]+'"></i>'+FIN_PALETTE[m][1]+'</td><td>'+x+(n>1?'–'+(x+n-1):'')+'</td><td>'+n+'</td><td>'+((finWorldX+(finVolume?.offset?.[0]||0))+x)+(n>1?'–'+((finWorldX+(finVolume?.offset?.[0]||0))+x+n-1):'')+'</td></tr>');}
 body.innerHTML='<table class="finMatTable"><thead><tr><th>Block</th><th>Local X</th><th>Count</th><th>World X</th></tr></thead><tbody>'+rr.join('')+'</tbody></table>';
 id('finWorldRow').textContent='World Y '+((finSite().base+(finVolume?.offset?.[1]||0))+y)+' · Z '+((finWorldZ+(finVolume?.offset?.[2]||0))+z);
}
id('finRowPanel').ontoggle=finQueue;id('finFitLayer').onclick=finFitLayer;id('finRowZ').onchange=e=>{if(!finVolume)return;finRowZ=amt(Math.round(Number(e.target.value)||0),0,finVolume.dims[2]-1);finLayerLegend();finQueue();};
for(const [key,isX] of [['finOriginX',true],['finOriginZ',false]])id(key).onchange=e=>{const n=Math.trunc(Number(e.target.value)||0);e.target.value=n;if(isX)finWorldX=n;else finWorldZ=n;finLayerLegend();if(finPicked)finCellLabel(finPicked);};
function finCellLabel(p){const [x,y,z,n]=p;id('finCell').textContent='Local '+[x,y,z].join(', ')+' · World '+[(finWorldX+(finVolume?.offset?.[0]||0))+x,(finSite().base+(finVolume?.offset?.[1]||0))+y,(finWorldZ+(finVolume?.offset?.[2]||0))+z].join(', ')+' · '+FIN_PALETTE[n][1];}

function finCanvasSize(cv,w,h){if(cv.width!==w)cv.width=w;if(cv.height!==h)cv.height=h;}
function finLayerDraw(cv,v){
 const w=cv.width,h=cv.height,[W,H,D]=v.dims,ct=cv.getContext('2d'),y=fin.layer;
 const step=Math.min((w-46)/W,(h-54)/D)*fin.lz,ox=w/2-fin.lx*W*step,oz=h/2-fin.ly*D*step;finLayerMap={step,ox,oz};
 ct.clearRect(0,0,w,h);ct.fillStyle='#f2eee2';ct.fillRect(ox,oz,W*step,D*step);
 const zl=Math.max(0,Math.floor(-oz/step)),zh=Math.min(D,Math.ceil((h-oz)/step)),xl=Math.max(0,Math.floor(-ox/step)),xh=Math.min(W,Math.ceil((w-ox)/step));
 for(let z=zl;z<zh;z++){const row=y*D+z;for(let i=v.rows[row];i<v.rows[row+1];i++){const r=v.runs[i],start=Math.max(xl,r&2047),end=Math.min(xh,(r&2047)+((r>>>11)&2047));if(end<=start)continue;ct.fillStyle=finMCColors[r>>>22];ct.fillRect(ox+start*step,oz+z*step,(end-start)*step+.12,step+.12);}}
 const stride=step>12?1:step>3?16:64;ct.lineWidth=1;ct.strokeStyle=step>12?'#77785764':'#70735746';ct.beginPath();
 for(let x=Math.ceil(xl/stride)*stride;x<=xh;x+=stride){const xx=ox+x*step;ct.moveTo(xx,Math.max(0,oz+zl*step));ct.lineTo(xx,Math.min(h,oz+zh*step));}for(let z=Math.ceil(zl/stride)*stride;z<=zh;z+=stride){const zz=oz+z*step;ct.moveTo(Math.max(0,ox+xl*step),zz);ct.lineTo(Math.min(w,ox+xh*step),zz);}ct.stroke();
 if(finPicked&&finPicked[1]===y){const [px,,pz]=finPicked;ct.strokeStyle='#ffab41';ct.lineWidth=Math.max(1.6,Math.min(3,step*.10));ct.strokeRect(ox+px*step,oz+pz*step,Math.max(2,step),Math.max(2,step));}
 if(id('finRowPanel').open&&finRowZ!==null){ct.fillStyle='#d88d2c44';ct.fillRect(ox,oz+finRowZ*step,W*step,Math.max(1,step));}
 ct.fillStyle='#293a3a';const fs=Math.max(12,Math.round(w/85));ct.font=fs+'px system-ui';ct.textBaseline='top';ct.fillText('N ↑  PORT',12,10);ct.textAlign='right';ct.fillText('BOW  /  +X EAST →',w-12,10);ct.textAlign='left';ct.textBaseline='bottom';ct.fillText('X '+xl+'–'+Math.max(xl,xh-1)+'  ·  Z '+zl+'–'+Math.max(zl,zh-1)+'  ·  grid '+stride+' block'+(stride===1?'':'s'),12,h-10);
}
function finGroundBackdrop(c,w,h,site){
 const cv=id('finSky');finCanvasSize(cv,w,h);const ctx=cv.getContext('2d'),horizon=h*.5*(1+c.sy*(c.look[1]/Math.max(.001,c.levelUpY)-c.lensY)),sky=ctx.createLinearGradient(0,0,0,Math.max(1,Math.min(h*1.4,horizon)));
 sky.addColorStop(0,'#849eab');sky.addColorStop(.7,'#becbc7');sky.addColorStop(1,'#e6dfc9');ctx.fillStyle=sky;ctx.fillRect(0,0,w,h);if(horizon>=h)return;
 const top=Math.max(0,horizon),land=ctx.createLinearGradient(0,top,0,h+1);land.addColorStop(0,'#b3b29c');land.addColorStop(1,'#77826f');ctx.fillStyle=land;ctx.fillRect(0,top,w,h-top);if(horizon<0)return;
 const plane=-(fin.clear/(site.ok?site.scale:1))/FIN_MM;
 const localHeight=Math.max(.04,c.eye[1]-plane),step=16/(FIN_MM*(site.ok?site.scale:1)),cell=h/Math.max(1,horizon);
 ctx.lineWidth=Math.max(.6,h/1200);ctx.strokeStyle='#5a655b35';ctx.beginPath();
 // Place the nearest ground courses at 16-block intervals. Projection uses the same camera as the vessel.
 for(let b=1;b<=14;b++){const distance=b*step;const rayY=-localHeight/distance;const yy=h*.5*(1-c.sy*((rayY-c.look[1])/Math.max(.001,c.levelUpY)+c.lensY));if(yy>top+1&&yy<h){ctx.moveTo(0,yy);ctx.lineTo(w,yy);}}
 ctx.stroke();
}


function finDraw(now){finFrame=0;if(finRoot.hidden||main.hidden||!pixels)return;const entry=finGetModel(),site=finSite();
 if(finInitialized!==entry.key){finInitialized=entry.key;
 const sailExtent=finBounds(finPartEntry(entry,'sails').mesh);
 id('finSailSpanLabel').textContent=Math.round((sailExtent.hi[2]-sailExtent.lo[2])*FIN_MM)+' m';
 const widths=[['artGun',1655],['spar',1742],['spar',1906]].map(([g,x])=>finSectionAt(entry.mesh,g,x));id('finSectionData').textContent='Across the modeled bow, the octagonal collar measures '+widths[0]+' m, the exposed shaft '+widths[1]+' m, and the beveled tip '+widths[2]+' m at its last full cross-section. The main drive sits on the centerline. Its two auxiliaries sit 37.1 m lower, each 72.4 m outboard. Their lips are about 1.7 m forward of the main bell.';finRefresh();}
 if(fin.playing){if(finClock)fin.pos=Math.min(1,fin.pos+Math.min(now-finClock,250)/42000);finClock=now;id('finPos').value=Math.round(fin.pos*1000);if(fin.pos>=1){fin.playing=false;finClock=0;finRefresh();}}
 if(!finExplodeActive()&&fin.focus==='all'&&fin.fitKey!==entry.key&&['aft','aftOther','stern','bow','side','sideOther','bottom','top','hero','low'].includes(fin.view)){
  const fitted=finPartFraming(entry,fin.yaw,fin.pitch);fin.zoomFocus=null;fin.panned=false;
  fin.target=fitted.target;fin.sectionFit=fitted;fin.fitKey=entry.key;fin.zoom=1.05;
 }
 if(fin.focus!=='all'&&fin.fitKey!==entry.key)finPartCamera(fin.focus,fin.yaw,fin.pitch);
 let exploded=null;
 if(finExplodeActive()&&!finIntro.open){
  finExplodeControls(entry);exploded=finExplodeScene(entry);
  if(fin.fitKey!==entry.key){
   const fit=finExplodeFrame(exploded,fin.yaw,fin.pitch);
   if(fit)Object.assign(fin,{fitKey:entry.key,sectionFit:fit,target:fit.target,zoom:1});
  }
 }
 const rect=finStage.getBoundingClientRect(),dpr=Math.min(window.devicePixelRatio||1,finIntro.open?1.25:1.65),w=Math.max(10,Math.round(rect.width*dpr)),h=Math.max(10,Math.round(rect.height*dpr));
 const cv=id(fin.mode==='ship'?'finModelCanvas':fin.mode==='blocks'?'finBlockCanvas':'finLayerCanvas');
 if(finIntro.open){
  if(finGpu===null)try{finGpu=unGPU(cv,finCombined(pixels))||false;}catch(e){console.warn(e);finGpu=false;}
  const ratio=finGpu?1:Math.min(1,880/w,450/h);
  const sw=Math.max(10,Math.round(w*ratio)),sh=Math.max(10,Math.round(h*ratio));
  const scene=finIntroFrame(now,entry,sw,sh,!!finGpu);
  if(scene){
   finCanvasSize(cv,sw,sh);
   if(finGpu)finGpu(scene.display,scene.camera,scene.ranges);
   else if(scene.redraw)unSoftware(cv,scene.display.mesh,finCombined(pixels),scene.camera,null,scene.ranges);
   id('finPoster').hidden=true;
   return;
  }
  const fit=finPartFraming(finOrbitBounds(entry),fin.yaw,fin.pitch);
  Object.assign(fin,{fitKey:entry.key,sectionFit:fit,target:fit.target});
 }
 finCanvasSize(cv,w,h);
 fin.clearance=(fin.clear-1.62)/(site.ok?site.scale:1);const c=finCamera(fin,w,h);const useGround=(fin.fly||fin.view==='ground')&&fin.mode!=='layer';id('finSky').hidden=!useGround;if(useGround)finGroundBackdrop(c,w,h,site);
 if(fin.mode==='ship'){if(finGpu===null)try{finGpu=unGPU(cv,finCombined(pixels))||false;}catch(e){console.warn(e);finGpu=false;}const visible=exploded?.display??(fin.focus!=='all'&&fin.isolated?finPartEntry(entry,fin.focus):entry);
 const ranges=exploded?.assembled?null:exploded?.ranges,audit=finAuditValue();
 if(finGpu)finGpu(visible,c,ranges,audit);else unSoftware(cv,visible.mesh,finCombined(pixels),c,null,ranges,audit);finSectionStrip(entry);id('finPoster').hidden=true;}
 else if(site.ok&&finVolume){if(fin.mode==='blocks')finSectionStrip(entry);if(fin.mode==='layer')finLayerDraw(cv,finVolume);else{if(finVGpu===null)try{finVGpu=finBlockGPU(cv)||false;}catch(e){console.warn(e);finVGpu=false;}if(finVGpu)finVGpu(finVolume,c);else finBlockSoft(cv,finVolume,c);}}
 else if(!finFail&&site.ok){finLoad();}else if(!site.ok)finStatus('This site has no buildable layers.');
 if(fin.overlay&&fin.mode!=='layer'){const ov=id('finOverlayCanvas');finCanvasSize(ov,w,h);const ctx=ov.getContext('2d'),a=finUV([-20,FOOT-79,0],c,w,h),b=finUV([1936,FOOT-79-627,0],c,w,h);ctx.clearRect(0,0,w,h);ctx.globalAlpha=+id('finOpacity').value/100;ctx.drawImage(atlasImg,a[0],a[1],b[0]-a[0],b[1]-a[1]);ctx.globalAlpha=1;}
 finInspectRecord(entry,c,w,h,exploded);finArtFrame();if(fin.fly)id('finFlyAt').textContent=Math.round(fin.pos*100)+'% · '+fin.clear+' blocks clear';if(fin.playing)finQueue();
}
function finStop(){fin.playing=false;finClock=0;}
function finPreset(v){if(v==='ground'||v==='fly')fin.explode=false;fin.panned=false;fin.lensX=0;fin.lensY=0;fin.zoomFocus=null;fin.partTitle='';finStop();fin.view=v;fin.fly=v==='fly';fin.overlay=false;id('finOverlay').checked=false;if(finIsPart())finCancel();fin.focus='all';fin.sectionFit=null;fin.fitKey='';id('finFocus').value='all';const end=['bow','stern'].includes(v),quarter=['aft','aftOther'].includes(v);fin.target=[quarter?948:950,end?282:quarter?252:236,0];fin.frame=end?830:quarter?1250:1930;fin.zoom=1;if(finPresets[v])[fin.yaw,fin.pitch]=finPresets[v];if(v==='fly')id('finPos').value=Math.round(fin.pos*1000);id('finView').value=v;finRefresh();finQueue();}
function finFocus(v){
 fin.explode=false;finPin('');
 if(v==='all'){finPreset('top');return;}
 finStop();fin.view='free';fin.fly=false;fin.overlay=false;fin.partTitle='';finCancel();fin.focus=v;
 fin.isolated=true;fin.fitKey='';fin.sectionFit=null;fin.zoom=1;
 [fin.yaw,fin.pitch]=finParts[v].angle;
 if(pixels)finPartCamera(v,fin.yaw,fin.pitch);
 id('finOverlay').checked=false;id('finView').value='free';id('finFocus').value=v;finRefresh();finQueue();
}
function finHide(){finIntroClose(false);finStop();finRoot.hidden=true;finTab.classList.remove('active');finTab.removeAttribute('aria-current');}
finTab.onclick=()=>{finIntroClose(false);hideUnder();hideST();pageP.hidden=true;beam.hidden=true;design.hidden=true;for(const b of [prTab,beamTab,designTab]){b.classList.remove('active');b.removeAttribute('aria-current');}finRoot.hidden=false;finTab.classList.add('active');finTab.setAttribute('aria-current','page');window.scrollTo(0,0);finRefresh();finQueue();};
for(const [el,k] of [['finForm','form'],['finBeam','beam'],['finCheek','cheek'],['finStern','stern'],['finBay','bay'],['finShield','shield'],['finSize','size'],['finStyle','style'],['finGround','ground'],['finClear','clear']])id(el).onchange=e=>{let v=e.target.value;if(['beam','ground','clear'].includes(k)){v=Number(v);if(!Number.isInteger(v)||e.target.validity&&!e.target.validity.valid){e.target.value=fin[k];return;}}const holdCamera=k==='shield'&&fin.shield!==v;
 fin[k]=v;finCancel();
 if(pixels){const model=finGetModel();if(holdCamera){fin.fitKey=model.key;fin.zoomFocus=null;}}
 finRefresh();finQueue();};
for(const b of finRoot.querySelectorAll('[data-finmode]'))b.onclick=()=>{fin.mode=b.dataset.finmode;if(fin.mode!=='ship')fin.explode=false;if(fin.mode==='layer'){finStop();id('finStock').open=true;}finStatus('');finMatKey='';finRefresh();finQueue();};
id('finOnly').onclick=()=>{if(!fin.isolated)finCancel();fin.isolated=true;finRefresh();finQueue();};
id('finInShip').onclick=()=>{if(fin.isolated)finCancel();fin.isolated=false;finRefresh();finQueue();};
id('finWhole').onclick=()=>finFocus('all');
id('finSideButton').onclick=()=>finSectionAngle('side');id('finRearButton').onclick=()=>finSectionAngle(finPartFacesBow()?'bow':'stern');
id('finView').onchange=e=>{
 const view=e.target.value;
 if(view==='top'&&fin.focus==='all'){finArtKey='deck';id('finArtChoice').value='deck';}
 finSectionAngle(view);
};id('finFocus').onchange=e=>finFocus(e.target.value);id('finReset').onclick=()=>{if(fin.mode==='layer'){fin.lx=fin.ly=.5;fin.lz=1;finQueue();}else if(fin.focus!=='all')finFocus(fin.focus);else finPreset('top');};
id('finOverlay').onchange=e=>{const on=e.target.checked;if(on){fin.explode=false;finPreset('side');}fin.overlay=on;e.target.checked=on;finRefresh();finQueue();};id('finOpacity').oninput=finQueue;
id('finPlay').onclick=()=>{if(fin.playing)finStop();else{if(fin.pos>=.999)fin.pos=0;fin.playing=true;}finRefresh();finQueue();};id('finPos').oninput=e=>{fin.pos=+e.target.value/1000;finStop();finRefresh();finQueue();};
function finLayer(y){fin.layer=Math.round(amt(y,0,finSite().dims[1]-1));finRefresh();finQueue();}
id('finY').oninput=e=>finLayer(+e.target.value);id('finGoto').onchange=e=>finLayer(+e.target.value);id('finPrev').onclick=()=>finLayer(fin.layer-1);id('finNext').onclick=()=>finLayer(fin.layer+1);
id('finStock').ontoggle=()=>{if(id('finStock').open){finMaterials();}};
let finDrag=null;const finPointers=new Map();
function finAperture(){
 const rect=finStage.getBoundingClientRect(),dpr=Math.min(devicePixelRatio||1,1.65);
 return {rect,w:Math.max(10,Math.round(rect.width*dpr)),h:Math.max(10,Math.round(rect.height*dpr))};
}
function finPointerPosition(point,rect){
 return [2*(point.clientX-rect.left)/rect.width-1,1-2*(point.clientY-rect.top)/rect.height];
}
function finTouchPair(){
 const [a,b]=finPointers.values();
 return {clientX:(a[0]+b[0])/2,clientY:(a[1]+b[1])/2,distance:Math.hypot(a[0]-b[0],a[1]-b[1])};
}
// Locate the actual surface below a zoomed detail on the first subsequent orbit.
// All depths on an orthographic ray share a projection, so wheel updates need no picking.
function finSetOrbitAnchor(){
 const lock=fin.zoomFocus;
 if(!lock||lock.point||!pixels)return;
 const aperture=finAperture(),cam=finCamera(fin,aperture.w,aperture.h);
 if(cam.persp)return;
 const [x,y]=lock.pointer,origin=cam.eye.map((v,i)=>v+cam.right[i]*x/cam.sx+cam.up[i]*y/cam.sy);
 const [dx,dy,dz]=cam.look,entry=finGetModel(),visible=finIsPart()?finPartEntry(entry,fin.focus):entry;
 const exploded=finExplodeActive()?finExplodeScene(entry):null;
 const surface=exploded?.display.mesh??visible.mesh;
 const ranges=exploded&&!exploded.assembled?exploded.ranges:[{start:0,count:surface.length*3,offset:[0,0,0]}];
 let depth=Infinity;
 for(const {start,count,offset:[ox,oy,oz]} of ranges)for(let i=start/3,end=(start+count)/3;i<end;i++){
  const [a,b,c]=surface[i].p;
  const e1x=b[0]-a[0],e1y=b[1]-a[1],e1z=b[2]-a[2],e2x=c[0]-a[0],e2y=c[1]-a[1],e2z=c[2]-a[2];
  const px=dy*e2z-dz*e2y,py=dz*e2x-dx*e2z,pz=dx*e2y-dy*e2x;
  const det=e1x*px+e1y*py+e1z*pz;
  if(Math.abs(det)<1e-9)continue;
  const tx=origin[0]-a[0]-ox,ty=origin[1]-a[1]-oy,tz=origin[2]-a[2]-oz;
  const u=(tx*px+ty*py+tz*pz)/det;
  if(u<0||u>1)continue;
  const qx=ty*e1z-tz*e1y,qy=tz*e1x-tx*e1z,qz=tx*e1y-ty*e1x;
  const v=(dx*qx+dy*qy+dz*qz)/det;
  if(v<0||u+v>1)continue;
  const t=(e2x*qx+e2y*qy+e2z*qz)/det;
  if(t>=0&&t<depth)depth=t;
 }
 // Empty sky keeps the chosen point on the current focal plane.
 if(!Number.isFinite(depth))depth=unDot(cam.look,fin.target.map((v,i)=>v-cam.eye[i]));
 lock.point=origin.map((v,i)=>v+depth*cam.look[i]);
}
function finOrbitBounds(entry){
  if(entry.orbitBounds)return entry.orbitBounds;
  const bins=new Map();
  for(const face of entry.mesh)for(const p of face.p){
   const key=Math.floor(p[0]/48)*100+Math.floor(p[1]/60);
   let box=bins.get(key);if(!box){box=[p.slice(),p.slice()];bins.set(key,box);}
   for(let i=0;i<3;i++){box[0][i]=Math.min(box[0][i],p[i]);box[1][i]=Math.max(box[1][i],p[i]);}
  }
  const points=[];
  for(const [lo,hi] of bins.values())for(let j=0;j<8;j++)points.push([j&1?hi[0]:lo[0],j&2?hi[1]:lo[1],j&4?hi[2]:lo[2]]);
  return entry.orbitBounds={mesh:[{p:points}]};
}
function finFollowOrbit(){
 if(fin.zoomFocus?.point){
  const {pointer:[x,y],point}=fin.zoomFocus,aperture=finAperture(),cam=finCamera(fin,aperture.w,aperture.h);
  fin.target=point.map((v,i)=>v-cam.right[i]*x/cam.sx-cam.up[i]*y/cam.sy);
  return;
 }
 if(fin.panned||fin.mode==='layer')return;
 const entry=finGetModel(),subject=fin.focus==='all'?entry:finPartEntry(entry,fin.focus);
 const fit=finExplodeActive()?finExplodeFrame(finExplodeScene(entry),fin.yaw,fin.pitch):finPartFraming(finOrbitBounds(subject),fin.yaw,fin.pitch);
 if(!fit)return;
 fin.target=fit.target;fin.sectionFit=fit;
}
function finFree(){fin.partTitle='';if(fin.view==='free'&&!fin.overlay)return;finStop();fin.view='free';fin.fly=false;fin.overlay=false;id('finView').value='free';id('finOverlay').checked=false;finRefresh();}
function finPick(e){if(!finVolume||!finLayerMap)return;const cv=id('finLayerCanvas'),bb=cv.getBoundingClientRect(),m=finLayerMap,x=Math.floor(((e.clientX-bb.left)*cv.width/bb.width-m.ox)/m.step),z=Math.floor(((e.clientY-bb.top)*cv.height/bb.height-m.oz)/m.step),y=fin.layer,[W,H,D]=finVolume.dims;if(x<0||x>=W||z<0||z>=D)return;
 const row=y*D+z;let n=0;for(let k=finVolume.rows[row];k<finVolume.rows[row+1];k++){const r=finVolume.runs[k],start=r&2047;if(x<start)break;if(x<start+((r>>>11)&2047)){n=r>>>22;break;}}finPicked=[x,y,z,n];finRowZ=z;finLayerLegend();finCellLabel(finPicked);finQueue();}
finStage.onpointerdown=e=>{if(finIntro.open||e.target.closest('#finPinned'))return;finStage.focus({preventScroll:true});finStage.setPointerCapture?.(e.pointerId);finPointers.set(e.pointerId,[e.clientX,e.clientY]);if(finPointers.size>1){finDrag=null;return;}finDrag={x:e.clientX,y:e.clientY,moved:0,pan:e.shiftKey||e.button===1||e.button===2};};
finStage.onpointermove=e=>{
 if(!finPointers.has(e.pointerId))return;
 const prior=finPointers.size===2?finTouchPair():null;
 finPointers.set(e.pointerId,[e.clientX,e.clientY]);
 if(prior){
  const current=finTouchPair();
  if(prior.distance>1&&current.distance>1)finZoom(current.distance/prior.distance,prior,current);
  return;
 }
 if(!finDrag)return;
 const dx=e.clientX-finDrag.x,dy=e.clientY-finDrag.y;finDrag.moved+=Math.abs(dx)+Math.abs(dy);finDrag.x=e.clientX;finDrag.y=e.clientY;if(fin.mode==='layer'&&finVolume&&finLayerMap){const s=finLayerMap.step,cv=id('finLayerCanvas'),r=cv.width/cv.clientWidth;fin.lx-=dx*r/s/finVolume.dims[0];fin.ly-=dy*r/s/finVolume.dims[2];}
 else if(finDrag.pan){fin.zoomFocus=null;finFree();const cam=finCamera(fin,finStage.clientWidth,finStage.clientHeight);fin.panned=true;fin.target=fin.target.map((q,i)=>q-(2*dx/finStage.clientWidth/cam.sx)*cam.right[i]+(2*dy/finStage.clientHeight/cam.sy)*cam.up[i]);}
 else{finSetOrbitAnchor();finFree();fin.yaw+=dx*.32;fin.pitch=amt(fin.pitch+dy*.29,-90,90);finFollowOrbit();}finQueue();};
finStage.onpointerup=e=>{if(fin.mode==='layer'&&finDrag?.moved<5)finPick(e);finReleasePointer(e);};function finReleasePointer(e){finPointers.delete(e.pointerId);finDrag=null;}finStage.onpointercancel=finStage.onlostpointercapture=finReleasePointer;finStage.oncontextmenu=e=>e.preventDefault();
function finZoom(f,from,to=from){
 const {rect,w,h}=finAperture();
 const prev=from?finPointerPosition(from,rect):[0,0],next=to?finPointerPosition(to,rect):prev;
 if(fin.mode==='layer'){
  const old=fin.lz;fin.lz=amt(old*f,.65,160);
  if(finVolume){
   const [W,,D]=finVolume.dims,step=Math.min((w-46)/W,(h-54)/D);
   // Derive both steps for this event; several wheel events can precede a redraw.
   fin.lx+=w/(2*W*step)*(prev[0]/old-next[0]/fin.lz);
   fin.ly-=h/(2*D*step)*(prev[1]/old-next[1]/fin.lz);
  }
 }else{
  const before=finCamera(fin,w,h);fin.zoom=amt(fin.zoom*f,.35,26);
  const after=finCamera(fin,w,h),mx=prev[0]/before.sx-next[0]/after.sx,my=prev[1]/before.sy-next[1]/after.sy;
  if(mx||my){
   if(before.persp){fin.lensX=(fin.lensX||0)-mx;fin.lensY=(fin.lensY||0)-my;}
   else{
    fin.target=fin.target.map((v,i)=>v+mx*before.right[i]+my*before.up[i]);
    fin.panned=true;
   }
  }
  fin.zoomFocus=from&&!before.persp?{pointer:next}:null;
 }
 finQueue();
}
finStage.addEventListener('wheel',e=>{
 if(finIntro.open)return;
 e.preventDefault();
 const delta=e.deltaY*(e.deltaMode===1?16:e.deltaMode===2?finStage.clientHeight:1);
 finZoom(Math.exp(-amt(delta,-180,180)*.004),e);
},{passive:false});
finStage.onkeydown=e=>{if(finIntro.open||e.target!==finStage)return;if(['+','=','-','ArrowLeft','ArrowRight','ArrowUp','ArrowDown'].includes(e.key)){e.preventDefault();if(['+','=','-'].includes(e.key))finZoom(e.key==='-'?.8:1.25);else if(fin.mode==='layer')finLayer(fin.layer+(['ArrowUp','ArrowRight'].includes(e.key)?1:-1));else{finSetOrbitAnchor();finFree();fin.yaw+=e.key==='ArrowRight'?8:e.key==='ArrowLeft'?-8:0;fin.pitch=amt(fin.pitch+(e.key==='ArrowUp'?8:e.key==='ArrowDown'?-8:0),-90,90);finFollowOrbit();finQueue();}}};
