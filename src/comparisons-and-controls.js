const finPlates={
 deck:{
  source:'The broadside locates the aft gun, augur spire, domed bridge and three descending gun platforms. The artist labels those forward guns “Shard Cannon Battery” in the cutaway. The plan below shares the drawing’s horizontal scale.',
  decision:'The widths of the buildings and platforms, the roof pitches, and the passages between them are inferred. Both views use the same longitudinal scale, with the bow on the right.',
  primary:[[960,270,0],0,90,1930],detail:[[960,267,0],-19,51,1890],second:'See the deck in perspective',title:'Deck plan',detailTitle:'High stern quarter',alt:'The artist’s original broadside of Primus X, aligned with the reconstructed deck plan.'},

 stern:{
  source:'In broadside, the upper and lower bronze profiles overlap behind the raked side shield. Looking from astern separates the two outboard engines. The cutaway identifies the plasma drive and the void shield.',
  decision:'From the side, the nearer auxiliary overlaps the lower half of the main engine. From astern, both auxiliaries are visible. The painted quarter view sets the bell sizes, stepped bronze guards and casing profiles. The dark roof, supports and returned pipes are built in depth. The raked side plates stand off the hull, supported at the roots. Their exposed inner faces and lower gold edges can be seen from below. Switch Aft armor to compare both constructions at this angle.',
  alternate:'From the side, the nearer auxiliary overlaps the lower half of the main engine. From astern, both auxiliaries are visible. The painted quarter view sets the bell sizes, stepped bronze guards and casing profiles. The dark roof, supports and returned pipes are built in depth. Here the three trim layers carry across the aft face. Switch to projecting wings to open the central gap below the bells.',
  primary:[[146.6,292.1,49.3],-42,5.4,283],detail:[[110,275,0],-90,0,395],second:'Inspect directly astern',title:'Thrusters from the stern quarter',detailTitle:'Three engines directly astern',alt:'The stern and its armored corner in the original drawing.'},
 bow:{
  source:'The upper brass rail steps down alongside the lion’s mane. The gun housing is visible between the upper and lower sail rows. Each blade’s rake and length can be read in the side elevation.',
  decision:'A 110 m eight-sided collar and paired guards frame the 50 m shaft, which narrows to 17 m near the tip. The lion turns onto each cheek in relief. Each drawn blade sits on a separate port or starboard rail. The paired rows follow the shoulders of the prow. Their depth and slight outward lean are reconstructed.',
  primary:[[1588,199,0],0,0,550],detail:[[1566,218,0],52,12,535],second:'Inspect sail mountings',title:'Original-side broadside',detailTitle:'Sail mountings from the bow quarter',alt:'Vaseva’s side elevation of the lion, spar and gravity sails.'},
 bridge:{
  source:'The broadside fixes the narrow domed roof, short recessed lights, thin eave, shallow pavilion gable and projecting bow walkout. The lower bridge arcade has tall, closely spaced windows beneath the pavilion.',
  decision:'The blue-black cupola and olive glazing follow the drawing. The upper room opens onto the walkout. Stairs lead down to the gabled rooms, whose roofs meet the drum at fitted seams. The terrace brackets rest on paired piers, and the lower end windows are set into the armored wall. The interior plan is inferred.',
  primary:[[504,493,0],0,0,128],detail:[[505,492,0],31,19,145],second:'Inspect the bridge quarter',title:'Matched broadside',detailTitle:'Bridge from the bow quarter',alt:'The original domed bridge and the taller augur tower.'},
 belly:{
  source:'Vaseva labels the forward section Main Cargo Hold, the long section above I–III Assault Boat Hold + Lighter Bay, and the section farther aft Repair Deck + Heavy Metal Crafting.',
  decision:'Bays I–III open laterally into recessed berths with guide rails. Bay IV is the deeper repair deck. The adjacent gun is centered under the hull. A round-ended housing projects beneath the main cargo hold. The berth depths and the hatch interior are inferred.',
  primary:[[855,130,0],-33,-26,1530],detail:[[1196,89,0],54,-31,337],second:'Inspect the main cargo hold',title:'Recessed bays and continuous keel',detailTitle:'Circular cargo housing beneath the hold',alt:'The artist’s cutaway identifying the Main Cargo Hold, Assault Boat Hold and Repair Deck.'}
};
let finArtKey='deck',finArtStamp='',finArtRenderer=null,finArtVoxelRenderer=null;
function finArtFrame(){
 if(!pixels||!finCurrent)return;
 const k=finArtKey,part=finPlates[k],block=fin.mode==='blocks'&&finVolume&&!finVolume.part,cvs=id(block?'finArtBlocksCanvas':'finArtCanvas'),stamp=finCurrent.key+'/'+k+'/'+(block?finVolume.key:'solid');
 id('finArtCanvas').hidden=Boolean(block);id('finArtBlocksCanvas').hidden=!block;
 if(stamp===finArtStamp)return;finArtStamp=stamp;
 const [target,yaw,pitch,frame]=part.primary;
 const dims=k==='deck'?[1440,396]:k==='bow'?[650,336]:k==='stern'?[468,312]:k==='bridge'?[640,500]:[460,300];
 if(cvs.width!==dims[0]||cvs.height!==dims[1]){cvs.width=dims[0];cvs.height=dims[1];}
 // The original bow crop spans 650 by 336 drawing units. Register the second panel at the same scale.
 const sectionFit=k==='bow'?{width:650/1.16,height:336/1.16}:null;
 const cam=finCamera({target,yaw,pitch,frame,zoom:1,sectionFit},cvs.width,cvs.height);
 if(k==='bridge'){cam.sx=2/128;cam.sy=cam.sx*cvs.width/cvs.height;}
 if(k==='deck'){
  cam.sx=2/1920;cam.sy=cam.sx*cvs.width/cvs.height;
 }
 if(block){if(finArtVoxelRenderer===null)try{finArtVoxelRenderer=finBlockGPU(cvs)||false;}catch(e){finArtVoxelRenderer=false;}if(finArtVoxelRenderer)finArtVoxelRenderer(finVolume,cam);else finBlockSoft(cvs,finVolume,cam);return;}
 if(finArtRenderer===null)try{finArtRenderer=unGPU(cvs,finCombined(pixels))||false;}catch(e){finArtRenderer=false;}
 if(finArtRenderer)finArtRenderer(finCurrent,cam);else unSoftware(cvs,finCurrent.mesh,finCombined(pixels),cam);
}
const finArtworkRegions = {
  deck: null, stern: finParts.stern.crop, bow: [1260,296,662,361],
  bridge: finParts.cathedral.crop, belly: [990,0,930,282]
};
function finArtUpdate(){
 const k=finArtKey,p=finPlates[k],wing=fin.shield==='wing',source=id('finArtSource');
 if(source.dataset.plate!==k){
   source.dataset.plate=k;
   const gallery = source.closest('.finArtTriptych');
   gallery.classList.toggle('finPlanStudy', k === 'deck');
   gallery.classList.toggle('finCargoStudy', k === 'belly');
   gallery.classList.toggle('finBridgeStudy', k === 'bridge');
   shipAssets.showCrop(source,'original',finArtworkRegions[k]);
   source.alt=p.alt;
   source.closest('figure').querySelector('figcaption').textContent=k==='belly'?'Artist’s labeled cutaway':'Original elevation';
   id('finArtOrbit').textContent=k==='deck'?'Inspect the deck plan':'Orbit this detail';
 }
 id('finArtEvidence').textContent=p.source;id('finArtDecision').textContent=k==='stern'&&!wing?p.alternate:p.decision;
 id('finArtSecond').textContent=p.second;id('finArtVariant').hidden=k!=='stern';id('finArtVariant').textContent=wing?'Compare wrapped belt':'Compare projecting wings';
 id('finArtBuiltLabel').textContent=k==='deck'?(fin.mode==='blocks'&&finVolume&&!finVolume.part?'Deck plan · placed Minecraft blocks':'Reconstructed deck plan'):(fin.mode==='blocks'&&finVolume&&!finVolume.part?'Placed blocks':'Current model')+' · '+(k==='stern'?(wing?'projecting wings':'wrapped belt'):p.title);
}
function finArtOrbit(detail=false){
 const p=finPlates[finArtKey];if(fin.mode==='layer')fin.mode='ship';finPreset('free');const [t,a,b,f]=detail?p.detail:p.primary;
 fin.panned=true;fin.target=t.slice();fin.yaw=a;fin.pitch=b;fin.frame=f;fin.partTitle=detail?p.detailTitle:p.title;finRefresh();finQueue();finStage.scrollIntoView?.({block:'center',behavior:'smooth'});
}
id('finArtChoice').onchange=e=>{finArtKey=e.target.value;finArtUpdate();finArtFrame();};
id('finArtOrbit').onclick=()=>finArtOrbit(false);id('finArtSecond').onclick=()=>finArtOrbit(true);
id('finArtVariant').onclick=()=>{const s=id('finShield');s.value=fin.shield==='wing'?'wrap':'wing';s.onchange({target:s});finArtUpdate();finArtFrame();};
id('finArtHome').onclick=()=>{if(fin.mode==='layer')fin.mode='ship';finPreset(finArtKey==='deck'?'top':'aft');finStage.scrollIntoView?.({block:'center',behavior:'smooth'});};
id('finArtJump').onclick=()=>{id('finArt').scrollIntoView?.({block:'center',behavior:'smooth'});id('finArtChoice').focus({preventScroll:true});};

function finOpenLower(cargo=false){
 finTab.click();fin.mode='ship';finArtKey='belly';id('finArtChoice').value='belly';
 if(cargo){finFocus('cargo-hold');finRefresh();finQueue();}
 else finArtOrbit();
}
id('finOpenCurrentUnder').onclick=()=>finOpenLower();
// The introduction renders the existing model and translates its assemblies on the GPU.
const finIntro={
 open:false,playing:false,time:0,last:null,chapter:-1,drawKey:'',reduced:matchMedia('(prefers-reduced-motion: reduce)').matches
};
const finIntroChapters=[
 {start:0,hold:0,title:'The original broadside',copy:'Yana Vaseva’s Void Ship establishes the profile, ornament, and proportions.'},
 {start:3,hold:5.7,title:'From drawing to volume',copy:'Turn the broadside to see how the reconstructed hull, decks, and fittings sit in three dimensions.'},
 {start:6.7,hold:10.2,title:'How the sections fit',copy:'Follow the drive bank, upperworks, underside berths, and bow back to their positions on the hull.'},
 {start:13,hold:17.8,title:'The assembled ship',copy:'Explore the ship in 3D, compare it with the artwork, and study the Minecraft build plan.'}
];
// Timestamp, yaw, pitch, framing width and height, target height, spread, artwork opacity.
const finIntroKeys=[
 [0,0,0,2020,610,292,0,1],[2.85,0,0,2020,610,292,0,1],
 [3.78,0,0,2020,610,292,0,0],[5.7,29,18,2065,626,272,0,0],[6.7,29,18,2065,626,272,0,0],
 [9.25,23,19,2490,992,290,1,0],[10.7,23,19,2490,992,290,1,0],
 [13,31,19,2410,881,285,.63,0],[15,33,19,2065,674,270,0,0],
 [17.8,28,17,1984,623,270,0,0]
];
const finIntroParts=[
 {label:'Hull',offset:[0,0,0],anchor:[945,253,0]},
 {label:'Drive bank',offset:[-215,5,16],anchor:[116,223,0]},
 {label:'Upperworks',offset:[0,172,0],anchor:[587,482,0]},
 {label:'Underside berths',offset:[34,-150,10],anchor:[884,105,0]},
 {label:'Bow & sails',offset:[205,12,-15],anchor:[1646,272,0]}
];
const finIntroMeshes=new WeakMap();
function finIntroSplit(face,station){
 const z=face.p.map(p=>p[0]);
 if(z.every(x=>x<=station))return [[face],[]];
 if(z.every(x=>x>=station))return [[],[face]];
 const halves=[[],[]];
 for(let i=0;i<3;i++){
  const j=(i+1)%3,a=face.p[i],b=face.p[j],inside=a[0]<station;
  halves[inside?0:1].push([a,face.uv?.[i],face.vertexLight?.[i],face.vertexColor?.[i]]);
  if(inside===(b[0]<station))continue;
  const t=(station-a[0])/(b[0]-a[0]);
  const edge=[[station,mix(a[1],b[1],t),mix(a[2],b[2],t)],face.uv?.[i].map((u,k)=>mix(u,face.uv[j][k],t)),face.vertexLight?mix(face.vertexLight[i],face.vertexLight[j],t):undefined];
  if(face.vertexColor){
   const mixChannel=k=>Math.round(mix((face.vertexColor[i]>>k)&255,(face.vertexColor[j]>>k)&255,t));
   edge[3]=(mixChannel(16)<<16)|(mixChannel(8)<<8)|mixChannel(0);
  }
  halves[0].push(edge);halves[1].push(edge);
 }
 return halves.map(poly=>poly.slice(1,-1).map((point,i)=>{
  const trio=[poly[0],point,poly[i+2]];
  return {...face,p:trio.map(p=>p[0]),uv:face.uv?trio.map(p=>p[1]):undefined,vertexLight:face.vertexLight?trio.map(p=>p[2]):undefined,vertexColor:face.vertexColor?trio.map(p=>p[3]):undefined};
 }));
}
function finIntroBundle(entry){
 let bundled=finIntroMeshes.get(entry);
 if(bundled)return bundled;
 const parts=finIntroParts.map(()=>[]);
 for(const face of entry.mesh){
  const section=face.section||finGroupPart.get(face.group);
  if(section==='stern'||section==='tail')parts[1].push(face);
  else if(['cathedral','battery','aftdeck'].includes(section))parts[2].push(face);
  else if(['lion','sails'].includes(section)||face.group==='cargo')parts[4].push(face);
  else if(section==='belly')parts[3].push(face);
  else{
   // Split the base shell at the same two stations as its attached detail.
   // Keeping the artwork-bearing cheek and its substrate together avoids double profiles.
   const [aft,body]=finIntroSplit(face,264);
   parts[1].push(...aft);
   for(const tile of body){
    const [core,bow]=finIntroSplit(tile,1110);
    parts[0].push(...core);parts[4].push(...bow);
   }
  }
 }
 const mesh=[],ranges=[];
 for(const part of parts){
  ranges.push({start:mesh.length*3,count:part.length*3});
  for(const face of part)mesh.push(face);
 }
 bundled={mesh,ranges};finIntroMeshes.set(entry,bundled);return bundled;
}
const finIntroLabels=finIntroParts.map((part,i)=>{
 if(!i)return null;
 const label=document.createElement('span');label.textContent=part.label;
 id('finIntroLabels').append(label);return label;
});
const finIntroEnd=finIntroKeys.at(-1)[0],finIntroPlayed='primus-x-opening-v1';
const finIntroEase=t=>t*t*(3-2*t);
function finIntroUpdate(){
 const index=finIntroChapters.findLastIndex(c=>c.start<=finIntro.time+1e-6);
 if(index!==finIntro.chapter){
  finIntro.chapter=index;
  const chapter=finIntroChapters[index];
  id('finIntroChapter').textContent=chapter.title;
  id('finIntroDescription').textContent=chapter.copy;
  id('finIntroSteps').querySelectorAll('button').forEach((b,i)=>{
   if(i===index)b.setAttribute('aria-current','step');else b.removeAttribute('aria-current');
  });
 }
 id('finIntroPlay').textContent=finIntro.playing?'Pause':finIntro.time>=finIntroEnd?'Replay':'Play';
 id('finIntroProgress').value=finIntro.time/finIntroEnd;
}
function finIntroOpen(replay=false){
 if(finIntro.open)return;
 if(replay){fin.mode='ship';finPreset('hero');}
 Object.assign(finIntro,{open:true,playing:!finIntro.reduced,time:0,last:null,chapter:-1,drawKey:''});
 id('finIntroArt').src=images.original;
 id('finIntroArt').hidden=false;
 id('finIntroArt').style.cssText='';
 id('finIntroLayer').hidden=false;
 id('finIntroControls').hidden=false;
 finRoot.classList.add('finIntroOpen');
 finStage.tabIndex=-1;
 finInspectClear(true);
 finIntroUpdate();finQueue();
 if(replay)id('finIntroEnter').focus({preventScroll:true});
}
function finIntroClose(enter=true){
 if(!finIntro.open)return;
 Object.assign(finIntro,{open:false,playing:false,last:null});
 try{sessionStorage.setItem(finIntroPlayed,'1');}catch{}
 finRoot.classList.remove('finIntroOpen');
 finStage.tabIndex=0;
 id('finIntroLayer').hidden=true;
 id('finIntroControls').hidden=true;
 if(enter){
  finPreset('hero');
  finStage.focus({preventScroll:true});
 }else finQueue();
}
function finIntroJump(i){
 finIntro.playing=false;finIntro.last=null;finIntro.time=finIntroChapters[i].hold;
 finIntroUpdate();finQueue();
}
function finIntroFrame(now,entry,w,h,accelerated){
 if(finIntro.playing){
  if(finIntro.last!==null)finIntro.time=Math.min(finIntroEnd,finIntro.time+Math.min(accelerated?.18:.9,(now-finIntro.last)/1000));
  finIntro.last=now;
  if(finIntro.time>=finIntroEnd){finIntroClose(false);finPreset('hero');return null;}
 }
 const pose=accelerated||!finIntro.playing?finIntro.time:Math.min(finIntroEnd,Math.round(finIntro.time*2.5)/2.5);
 const i=finIntroKeys.findIndex(key=>key[0]>=pose),b=finIntroKeys[i],a=finIntroKeys[Math.max(0,i-1)];
 const t=a===b?1:finIntroEase((pose-a[0])/(b[0]-a[0]));
 const [yaw,pitch,width,height,center,spread,opacity]=b.slice(1).map((v,j)=>mix(a[j+1],v,t));
 const camera=finCamera({view:'free',target:[958,center,0],yaw,pitch,zoom:1,sectionFit:{width,height}},w,h);
 const art=id('finIntroArt');
 art.hidden=opacity<.003;
 if(!art.hidden){
  const tl=finUV([0,FOOT,0],camera,w,h),br=finUV([1920,FOOT-775,0],camera,w,h);
  Object.assign(art.style,{left:tl[0]/w*100+'%',top:tl[1]/h*100+'%',
   width:(br[0]-tl[0])/w*100+'%',height:(br[1]-tl[1])/h*100+'%',opacity});
 }
 let display=entry,ranges=null;
 if(spread>.001){
  display=finIntroBundle(entry);
  ranges=display.ranges.map((range,j)=>({...range,offset:finIntroParts[j].offset.map(v=>v*spread)}));
 }
 const showLabels=spread>.44;
 finIntroLabels.forEach((label,j)=>{
  if(!label)return;
  label.hidden=!showLabels;
  if(!showLabels)return;
  const point=finIntroParts[j].anchor.map((v,k)=>v+ranges[j].offset[k]);
  const [x,y]=finUV(point,camera,w,h);
  label.style.left=amt(x/w*100,9,91)+'%';label.style.top=amt(y/h*100+3,20,91)+'%';
 });
 if(finIntro.playing)finQueue();
 finIntroUpdate();
 const key=[pose,w,h].join('/');
 const redraw=accelerated||key!==finIntro.drawKey;
 finIntro.drawKey=key;
 return {camera,display,ranges,redraw};
}
id('finIntroSteps').querySelectorAll('button').forEach((b,i)=>b.onclick=()=>finIntroJump(i));
id('finIntroEnter').onclick=()=>finIntroClose();
id('finIntroReplay').onclick=()=>finIntroOpen(true);
id('finIntroPlay').onclick=()=>{
 if(finIntro.reduced){
  finIntroJump((finIntro.chapter+1)%finIntroChapters.length);return;
 }
 if(finIntro.time>=finIntroEnd)finIntroJump(0);
 finIntro.playing=!finIntro.playing;finIntro.last=null;
 finIntroUpdate();finQueue();
};
if(finIntro.reduced)id('finIntroPlay').hidden=true;
document.addEventListener('keydown',e=>{
 if(finIntro.open&&e.key==='Escape'){e.preventDefault();finIntroClose();}
});
document.addEventListener('visibilitychange',()=>{finIntro.last=null;});
function finIntroFirstVisit(){
 const params=new URLSearchParams(location.search);
 if(location.hash||params.has('view')||params.has('scene'))return;
 try{if(sessionStorage.getItem(finIntroPlayed))return;}catch{}
 finIntroOpen();
}

// Keep a selected structure stable as the camera orbits.
let finPinned='',finPinPending=null;
function finPin(key){
 finPinned=key;
 if(finExplodeActive()&&key&&fin.explodedPart!==key){fin.explodedPart=key;finExplodeSelection();}
 id('finPinned').hidden=!key||fin.mode!=='ship';
 id('finPinnedName').textContent=key?finHitName(key):'';
 if(!key)finInspectClear(false);
 if(finInspectScene)finInspectLater();
}
function finPickId(frame,x,y){
 const px=Math.min(frame.w-1,Math.max(0,Math.floor(x*frame.w)));
 const py=Math.min(frame.h-1,Math.max(0,Math.floor(y*frame.h)));
 const k=((frame.invert?frame.h-py-1:py)*frame.w+px)*4,p=frame.bytes;
 return p[k+3]?(p[k]|p[k+1]<<8|p[k+2]<<16):0;
}
id('finPinnedClear').onclick=()=>finPin('');
id('finPinnedFocus').onclick=()=>{
 if(!finPinned||!pixels||fin.mode!=='ship')return;
 if(finExplodeActive()){finExplodeFit(finPinned);finQueue();return;}
 const entry=finGetModel(),shown=finIsPart()?finPartEntry(entry,fin.focus):entry;
 finPrepareHitParts(entry);
 const mesh=shown.mesh.filter(face=>finHitPart(face)===finPinned);
 if(!mesh.length)return;
 const fit=finPartFraming({mesh},fin.yaw,fin.pitch);
 finFree();Object.assign(fin,{target:fit.target,sectionFit:fit,fitKey:entry.key,panned:true,zoom:1,lensX:0,lensY:0,zoomFocus:null});
 finRefresh();finQueue();
};
// Each inspection ID owns one rigid component. Keep the original mesh and UVs,
// and share the same translations between drawing, picking and camera framing.
const finExplodeFamilies={
 tail:'Stern armor & mounts',stern:'Engines',aftdeck:'Aft deck',
 cathedral:'Bridge & upperworks',battery:'Forecastle batteries',
 lower:'Lower hull systems',midship:'Hull & keel',belly:'Underside & cargo',lion:'Prow & axial gun',sails:'Gravity sails'
};
const finExplodeLanes={
 tail:[-100,8,80],stern:[-235,34,90],aftdeck:[-75,126,92],
 cathedral:[-28,165,116],battery:[38,115,103],midship:[0,-24,126],
 belly:[0,-137,106],lion:[155,26,127],sails:[213,48,151]
};
const finExplodePlans=new WeakMap();
const finExplodeMax=1.15;
let finExplodeCatalog=null,finExplodeCatalogFamily='',finExplodeVisibleCount=0;
const finExplodeActive=()=>fin.mode==='ship'&&fin.explode;
function finExplodePlan(entry){
 let cached=finExplodePlans.get(entry);
 if(cached)return cached;
 finPrepareHitParts(entry);
 const byKey=new Map(),mesh=[];
 for(const face of entry.mesh){
  const key=finHitPart(face);
  let part=byKey.get(key);
  if(!part){
   part={key,name:finHitName(key),faces:[],families:new Map(),lo:[Infinity,Infinity,Infinity],hi:[-Infinity,-Infinity,-Infinity]};
   byKey.set(key,part);
  }
  part.faces.push(face);
  if(face.lowerHullSystem||['finDock','cargo','pod','unBayIV','finUnderPlate'].includes(face.group)||
   (face.group==='fin'&&face.p.some(([x])=>x>=330&&x<=1150)))part.lowerHull=true;
  const family=face.section||finGroupPart.get(face.group)||'midship';
  part.families.set(family,(part.families.get(family)??0)+1);
  for(const p of face.p)for(let i=0;i<3;i++){
   part.lo[i]=Math.min(part.lo[i],p[i]);part.hi[i]=Math.max(part.hi[i],p[i]);
  }
 }
 const parts=[...byKey.values()];
 for(const part of parts){
  part.family=[...part.families].sort((a,b)=>b[1]-a[1])[0][0];
  part.center=part.lo.map((v,i)=>(v+part.hi[i])/2);
  part.half=part.lo.map((v,i)=>(part.hi[i]-v)/2);
  part.start=mesh.length*3;
  part.count=part.faces.length*3;
  for(const f of part.faces)mesh.push(f);
  delete part.faces;delete part.families;
 }
 finExplodeLayout(parts,entry.b);
 cached={display:{mesh},parts,byKey,origin:entry.b.lo.map((v,i)=>(v+entry.b.hi[i])/2)};
 finExplodePlans.set(entry,cached);
 return cached;
}
function finExplodeLayout(parts,bounds){
 const placed=[],middle=(bounds.lo[0]+bounds.hi[0])/2,gap=7;
 const size=p=>p.half.reduce((a,b)=>a*(b+8),1);
 const order=parts.slice().sort((a,b)=>size(b)-size(a)||a.key.localeCompare(b.key));
 // At full spread give each component its own bounding box clearance.
 // Prefer the direction it comes off the ship, then use the nearest open lane.
 for(const [rank,part] of order.entries()){
  const [x,y,z]=part.center,[fore,up,out]=finExplodeLanes[part.family]??finExplodeLanes.midship;
  const side=part.key.startsWith('port-')?-1:part.key.startsWith('starboard-')?1:Math.abs(z)>7?Math.sign(z):0;
  const lift=part.family==='sails'?(part.key.includes('lower-')?-84:86):up;
  const wanted=[x+fore+(x-middle)*.115+rank*.001,y+lift+(y-260)*.08,z+side*(out+Math.abs(z)*.19)];
  const overlaps=(p,axis)=>[0,1,2].every(i=>i===axis||Math.abs(wanted[i]-p.center[i])<part.half[i]+p.half[i]+gap);
  let center=wanted,best=Infinity;
  for(const axis of [0,1,2]){
   const intervals=[];
   for(const p of placed){
    if(!overlaps(p,axis))continue;
    const margin=part.half[axis]+p.half[axis]+gap+.001;
    intervals.push([p.center[axis]-margin,p.center[axis]+margin]);
   }
   intervals.sort((a,b)=>a[0]-b[0]);
   let low=wanted[axis],high=low;
   for(const [a,b] of intervals){
    if(a>high)break;
    if(b<low)continue;
    if(a<=low&&low<=b)low=a;
    high=Math.max(high,b);
   }
   // If a later interval contains the lower endpoint, take the beginning of
   // that connected interval (rather than landing between overlapping boxes).
   for(let i=intervals.length-1;i>=0;i--){
    const [a,b]=intervals[i];
    if(a<=low&&low<=b)low=a;
   }
   const sign=axis===2?side:axis===1?Math.sign(lift):Math.sign(fore);
   const weight=axis===0?1.18:axis===1?1:.86;
   for(const value of [low,high]){
    const delta=value-wanted[axis],cost=Math.abs(delta)*weight*(sign*delta<0?1.42:1);
    if(cost<best){
     best=cost;center=wanted.slice();center[axis]=value;
    }
   }
  }
  part.offset=center.map((v,i)=>v-part.center[i]);
  placed.push({center,half:part.half});
 }
}
function finExplodeFilter(plan,key){
 if(key==='all')return plan.parts;
 return plan.parts.filter(part=>key==='lower'?part.lowerHull:part.family===key);
}
function finExplodeScene(entry){
 const plan=finExplodePlan(entry),selected=plan.byKey.get(fin.explodedPart);
 const visible=fin.explodedOne&&selected?[selected]:finExplodeFilter(plan,fin.explodedFamily);
 const spread=fin.spread;
 // Beyond full separation, expand the cleared layout itself. Scaling the
 // original motions further can send adjacent components back into one another.
 const ranges=visible.map(({start,count,offset,center})=>({start,count,
  offset:offset.map((v,i)=>spread<=1?v*spread:v+(center[i]+v-plan.origin[i])*(spread-1))
 }));
 const assembled=spread===0&&visible===plan.parts;
 return {visible,ranges,display:assembled?entry:plan.display,assembled};
}
function finExplodeFrame(scene,yaw,pitch,key=''){
 const points=[];
 scene.visible.forEach((part,i)=>{
  if(key&&part.key!==key)return;
  const d=scene.ranges[i].offset;
  for(let k=0;k<8;k++)points.push(d.map((offset,axis)=>offset+((k>>axis)&1?part.hi[axis]:part.lo[axis])));
 });
 return points.length?finPartFraming({mesh:[{p:points}]},yaw,pitch):null;
}
function finExplodeControls(entry){
 const plan=finExplodePlan(entry);
 if(finExplodeCatalog!==plan){
  finExplodeCatalog=plan;finExplodeCatalogFamily='';
  if(!plan.byKey.has(fin.explodedPart)){fin.explodedPart='';fin.explodedOne=false;finPin('');}
  const family=id('finExplodeFamily');
  family.replaceChildren(new Option('Whole ship','all'));
  for(const [key,name] of Object.entries(finExplodeFamilies)){
   if(finExplodeFilter(plan,key).length)family.add(new Option(name,key));
  }
  if(!finExplodeFilter(plan,fin.explodedFamily).length)fin.explodedFamily='all';
 }
 id('finExplodeFamily').value=fin.explodedFamily;
 if(finExplodeCatalogFamily!==fin.explodedFamily){
  finExplodeCatalogFamily=fin.explodedFamily;
  const choice=id('finExplodePart');
  choice.replaceChildren(new Option('Select a component',''));
  const visible=finExplodeFilter(plan,fin.explodedFamily);
  for(const part of visible.slice().sort((a,b)=>a.name.localeCompare(b.name,undefined,{numeric:true})))choice.add(new Option(part.name,part.key));
  finExplodeVisibleCount=visible.length;
 }
 finExplodeSelection();
}
function finExplodeSelection(){
 id('finExplodePart').value=fin.explodedPart;
 const isolate=id('finExplodeIsolate'),count=id('finExplodeCount');
 const summary=(fin.explodedOne?'1 of ':'')+finExplodeVisibleCount+' components';
 if(count.textContent!==summary)count.textContent=summary;
 isolate.disabled=!fin.explodedPart;
 isolate.textContent=fin.explodedOne?'Show group':'Isolate part';
 isolate.setAttribute('aria-pressed',String(fin.explodedOne));
}
function finExplodeFit(key=''){
 if(!pixels||!finExplodeActive())return;
 const entry=finGetModel(),fit=finExplodeFrame(finExplodeScene(entry),fin.yaw,fin.pitch,key);
 if(!fit)return;
 Object.assign(fin,{target:fit.target,sectionFit:fit,fitKey:entry.key,panned:!!key,zoom:1,lensX:0,lensY:0,zoomFocus:null});
}
function finExplodeToggle(on,family='all',spread=1){
 finIntroClose(false);
 if(!on){
  fin.explode=false;finPin('');
  finPreset('hero');
  return;
 }
 Object.assign(fin,{mode:'ship',explode:true,spread,explodedFamily:family,explodedPart:'',explodedOne:false});
 finPin('');
 finPreset('hero');
}
function finExplodeLevel(){
 const level=fin.spread===0?'Assembled':Math.round(fin.spread*100)+'%';
 id('finExplodeLevel').value=level;
 id('finExplodeSpread').setAttribute('aria-valuetext',level);
}
id('finExplode').onclick=()=>finExplodeToggle(!finExplodeActive());
id('finExplodeSpread').oninput=e=>{
 fin.spread=Number(e.target.value)/100;
 finExplodeLevel();
 finExplodeFit(fin.panned?fin.explodedPart:'');finQueue();
};
id('finExplodeFamily').onchange=e=>{
 fin.explodedFamily=e.target.value;fin.explodedPart='';fin.explodedOne=false;finPin('');
 finExplodeFit();finRefresh();finQueue();
};
id('finExplodePart').onchange=e=>{
 fin.explodedPart=e.target.value;
 if(!fin.explodedPart)fin.explodedOne=false;
 finPin(fin.explodedPart);
 finExplodeSelection();finExplodeFit(fin.explodedPart);finQueue();
};
id('finExplodeIsolate').onclick=()=>{
 if(!fin.explodedPart)return;
 fin.explodedOne=!fin.explodedOne;
 finExplodeSelection();finExplodeFit(fin.explodedOne?fin.explodedPart:'');finQueue();
};
id('finExplodeFit').onclick=()=>{finExplodeFit();finQueue();};

const finShareOptions={
 mode:['ship','blocks','layer'],form:['aft','forward','baseline'],beam:[0,1,2],cheek:['early','short','original'],
 stern:['flat','facet'],bay:['inner','outer'],shield:['wing','wrap'],size:['fit','full'],style:['faithful','bold']
};
const finShareNumbers={
 yaw:[-1e6,1e6],pitch:[-90,90],zoom:[.35,26],frame:[1,10000],pos:[0,1],
 lensX:[-10000,10000],lensY:[-10000,10000],spread:[0,finExplodeMax],layer:[0,12000],lz:[.65,160],
 lx:[-100,100],ly:[-100,100],ground:[-64,318],clear:[0,382]
};
function finMakeViewLink(){
 const params=new URL(location.href);params.hash='';params.searchParams.delete('view');
 const scene={v:1,focus:fin.focus,view:fin.view,isolated:fin.isolated,overlay:fin.overlay,study:finArtKey,
  target:fin.target,fit:fin.sectionFit?[fin.sectionFit.width,fin.sectionFit.height]:null,pinned:fin.mode==='ship'?finPinned:'',
  opacity:+id('finOpacity').value,audit:fin.audit,explode:finExplodeActive(),explodedFamily:fin.explodedFamily,
  explodedPart:fin.explodedPart,explodedOne:fin.explodedOne};
 for(const key of [...Object.keys(finShareOptions),...Object.keys(finShareNumbers)])if(fin[key]!==undefined)scene[key]=fin[key];
 params.searchParams.set('scene',JSON.stringify(scene));return params.href;
}
function finRestoreScene(){
 const raw=new URLSearchParams(location.search).get('scene');
 if(!raw||raw.length>2500||!pixels)return false;
 let scene;
 try{scene=JSON.parse(raw);}catch{return false;}
 if(scene?.v!==1||!Array.isArray(scene.target)||scene.target.length!==3||!scene.target.every(n=>Number.isFinite(n)&&Math.abs(n)<10000))return false;
 finIntroClose(false);finTab.click();finCancel();finStop();
 for(const [key,values] of Object.entries(finShareOptions))if(values.includes(scene[key]))fin[key]=scene[key];
 for(const [key,[lo,hi]] of Object.entries(finShareNumbers))if(Number.isFinite(scene[key]))fin[key]=amt(scene[key],lo,hi);
 fin.view=Object.hasOwn(finNames,scene.view)?scene.view:'free';
 fin.focus=Object.hasOwn(finParts,scene.focus)?scene.focus:'all';
 fin.audit=scene.audit==='all'||Object.hasOwn(finSurfaceSections,scene.audit)?scene.audit:'';
 if(fin.audit)id('finAuditChoice').value=fin.audit;
 fin.target=scene.target.slice();
 fin.fly=fin.view==='fly'&&fin.mode!=='layer';
 fin.explode=scene.explode===true&&fin.mode==='ship'&&!fin.fly&&fin.view!=='ground';
 if(fin.explode){
  fin.focus='all';
  fin.explodedFamily=Object.hasOwn(finExplodeFamilies,scene.explodedFamily)?scene.explodedFamily:'all';
  fin.explodedPart=typeof scene.explodedPart==='string'?scene.explodedPart:'';
  fin.explodedOne=scene.explodedOne===true;
 }
 fin.isolated=scene.isolated===true;fin.overlay=scene.overlay===true&&fin.mode!=='layer';
 if(fin.explode)fin.overlay=false;
 fin.panned=true;fin.zoomFocus=null;fin.partTitle='';
 const fit=scene.fit;
 fin.sectionFit=Array.isArray(fit)&&fit.length===2&&fit.every(n=>Number.isFinite(n)&&n>=0&&n<10000)?
  {target:fin.target,width:fit[0],height:fit[1]}:null;
 const entry=finGetModel();
 fin.fitKey=entry.key;
 if(fin.focus!=='all'&&!finPartEntry(entry,fin.focus))fin.focus='all';
 if(Object.hasOwn(finPlates,scene.study))finArtKey=scene.study;
 for(const [control,key] of [['finView','view'],['finFocus','focus'],['finForm','form'],['finBeam','beam'],['finCheek','cheek'],
  ['finStern','stern'],['finBay','bay'],['finShield','shield'],['finSize','size'],['finStyle','style'],['finGround','ground'],['finClear','clear']])
  id(control).value=fin[key];
 id('finArtChoice').value=finArtKey;id('finOverlay').checked=fin.overlay;
 if(Number.isFinite(scene.opacity))id('finOpacity').value=amt(scene.opacity,0,100);
 id('finPos').value=Math.round(1000*fin.pos);
 finPrepareHitParts(entry);
 finPin(typeof scene.pinned==='string'&&entry.mesh.some(f=>finHitPart(f)===scene.pinned)?scene.pinned:'');
 finRefresh();finQueue();return true;
}
function finAuditSet(key){
 if(key&&fin.mode!=='ship'){fin.mode='ship';finPreset('hero');}
 fin.audit=key;
 if(key){
  id('finAuditChoice').value=key;
  id('finSurfaceAudit').open=true;
 }
 finRefresh();finQueue();
}
for(const [key,{id:code,title,detail}] of Object.entries(finSurfaceSections)){
 const term=document.createElement('dt'),description=document.createElement('dd');
 term.textContent=title;description.textContent=detail;
 id('finAuditList').append(term,description);
 if(code<10){
  const option=document.createElement('option');option.value=key;option.textContent=title;
  id('finAuditChoice').append(option);
 }
}
id('finAuditToggle').onclick=()=>finAuditSet(fin.audit?'':'all');
id('finAuditChoice').onchange=e=>finAuditSet(e.target.value);
id('finAuditLocate').onclick=()=>{
 const key=id('finAuditChoice').value,area=finSurfaceSections[key];
 if(area){
  finFocus(area.focus);
  if(key==='lower')fin.isolated=false;
 }else finPreset('hero');
 finAuditSet(key);finStage.focus({preventScroll:true});finStage.scrollIntoView?.({block:'nearest'});
};

id('finShare').onclick=async()=>{
 const url=finMakeViewLink(),feedback=id('finShareFeedback'),field=id('finShareField');
 field.value=url;
 try{
  await navigator.clipboard.writeText(url);
  id('finShareField').hidden=true;
  feedback.textContent='View link copied';
 }catch{
  field.hidden=false;field.focus();field.select();
  feedback.textContent='Select and copy the view link';
 }
};
id('finGuideJump').onclick=()=>{
 const guide=id('finGuide');guide.open=true;guide.scrollIntoView({block:'start',behavior:finIntro.reduced?'auto':'smooth'});
 guide.querySelector('summary').focus({preventScroll:true});
};

function finOpenDetail(){
 finIntroClose(false);
 const parts={'#stern-armor':'armor-wing','#bridge':'dome','#bridge-broadside':'dome','#bridge-pavilion':'bridge-pavilion','#bridge-terrace':'bridge-terrace','#sail-crown':'sails','#gravity-sails':'sails','#crown-head-on':'sails','#crown-broadside':'sails','#sails':'sails','#thrusters':'stern','#thrusters-astern':'stern'};
 const viewKey=location.hash||'#'+(new URLSearchParams(location.search).get('view')||'');
 if(pixels&&(viewKey==='#exploded'||viewKey==='#exploded-lower')){
  finTab.click();
  if(viewKey==='#exploded-lower')finExplodeToggle(true,'lower',finExplodeMax);else finExplodeToggle(true);
  return;
 }
 if(['#underside','#cargo-hold'].includes(viewKey)&&pixels){finOpenLower(viewKey==='#cargo-hold');return;}
 const bayLink=viewKey.match(/^#(bay-i|bay-ii|bay-iii)$/);
 if(bayLink&&pixels){
  finTab.click();fin.mode='ship';finArtKey='belly';id('finArtChoice').value='belly';
  finFocus(bayLink[1]);fin.isolated=false;finRefresh();finQueue();return;
 }
 if(['#deck-plan','#top'].includes(viewKey)&&pixels){
  finTab.click();fin.mode='ship';finArtKey='deck';id('finArtChoice').value='deck';finPreset('top');return;
 }
 const part=parts[viewKey];
 if(!part||!pixels)return;
 finTab.click();fin.mode='ship';finFocus(part);fin.isolated=false;
 if(viewKey==='#crown-head-on')finSectionAngle('bow');
 if(viewKey==='#crown-broadside'||viewKey==='#sails')finSectionAngle('side');
 if(viewKey==='#thrusters-astern')finSectionAngle('stern');
 if(viewKey==='#bridge'||viewKey==='#bridge-broadside')finSectionAngle('side');
 if(viewKey==='#thrusters'){
  const [target,yaw,pitch,frame]=finPlates.stern.primary;
  // Use the concept's close stern quarter on this link. Other section angles still auto-fit.
  Object.assign(fin,{target:target.slice(),yaw,pitch,frame,zoom:1,panned:true,sectionFit:null});
 }
 finArtKey=part==='sails'?'bow':['armor-wing','stern'].includes(part)?'stern':'bridge';id('finArtChoice').value=finArtKey;
 finRefresh();finQueue();
}
window.addEventListener('hashchange',finOpenDetail);
for(const link of [id('prCurrentCrown'),id('stCurrentBells')])link.onclick=()=>{
 if(location.hash===link.hash)finOpenDetail();
};
id('finSchem').onclick=()=>finExport('schem');id('finCSV').onclick=()=>finExport('csv');new ResizeObserver(finQueue).observe(finStage);finRefresh();


id('bsLen').textContent=meter(LENGTH*M);id('bsHt').textContent=meter((FOOT-TOP)*M);
id('bsRef').src=images.working;id('detailRef').src=images.working;id('origDetail').src=images.original;
cardsState();
// The packed RGBA source keeps texture sampling identical in the viewer and its build cache.
async function loadShipTexture(){
  const raw = await shipAssets.modelBuffer('atlas-rgba.gz');
  if (raw.byteLength !== 1956 * 627 * 4) throw new Error('Unexpected paint atlas size.');
  pixels = new Uint8ClampedArray(raw);
  id('bsLoad').hidden=true;draw();prQueue();stQueue();unQueue();
  if(!finRestoreScene()&&!finIntro.open)finOpenDetail();
  finQueue();new ResizeObserver(queue).observe(surface);
}
finIntroFirstVisit();
await loadShipTexture();
