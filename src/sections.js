const finRoot=id('finMain'),finTab=id('openFinal'),finStage=id('finStage');
const fin={...finDefault,mode:'ship',size:'fit',style:'faithful',ground:63,clear:48,yaw:0,pitch:90,zoom:1,frame:1930,target:[958,265,0],view:'top',focus:'all',isolated:true,audit:'',explode:false,spread:1,explodedFamily:'all',explodedPart:'',explodedOne:false,sectionFit:null,fitKey:'',fly:false,pos:.14,playing:false,overlay:false,layer:0,lz:1,lx:.5,ly:.5};
const finNames={hero:'Starboard bow quarter',side:'Broadside · original side',sideOther:'Broadside · opposite side',aftOther:'Stern quarter · opposite side',top:'Deck plan · bow to the right',bottom:'Underside · looking up',bow:'Bow · looking aft',stern:'Stern · looking forward',aft:'Stern quarter · original side',low:'Low bow quarter',ground:'Ground overview · level terrain',fly:'Ground flyby',free:'Free orbit'};
const finParts={
 stern:{name:'Stern engine bank',angle:[-42,5.4],crop:[77,307,154,158],note:'Three open bells share the stern bay. A short flanged lip steps back into each bronze housing. The two smaller bells sit below the shoulders of the center bell. Rotate to broadside to see how the nearer housing overlaps it.'},
 tail:{name:'Stern shields & mounts',angle:[-55,12],crop:[4,282,306,286],note:'The raked side shields frame the engine opening. The transverse bulkhead and its braces sit behind the three bell mouths.'},
 aftdeck:{name:'Aft turret & dish',angle:[-53,12],crop:[184,194,151,81],note:'The turret is farther aft and lower than the dish. Their side-to-side positions are reconstructed from a single broadside.'},
 cathedral:{name:'Bridge & cathedral',angle:[-38,14],crop:[292,100,290,255],note:'The augur spire and bridge dome occupy separate stations on the centerline. From directly astern the spire overlaps the dome.'},
 battery:{name:'Forecastle batteries',angle:[40,12],crop:[710,253,338,105],note:'The artist identifies the three descending forward gun positions as the Shard Cannon Battery. Each gun turns on its own mounting platform.'},
 midship:{name:'Main hull & keel',angle:[-30,-10],crop:[245,349,985,245],note:'The long side armor follows the rise into the gilded arch. The keel runs beneath the span between the stern and cargo bays.'},
 belly:{name:'Underside bays & cargo',angle:[-26,-23],crop:[193,450,1120,231],note:'The repair-deck hull projects deeper than I–III. Rotate underneath to trace the side-entry lighter berths, the centerline gun and the round-ended cargo housing.'},
 lion:{name:'Prow & axial gun',angle:[50,5],crop:[1191,345,723,194],note:'The axial gun lies between the heraldic cheeks. The broadside fixes the outline of the muzzle and the lion.'},
 sails:{name:'Gravity sails',angle:[23,9],crop:[1270,314,584,327],note:'The drawing shows 15 upper blades and 18 lower blades on the visible side. The short rear blades sit on a raised ledge. Farther forward, the rail steps down and the blades lean farther toward the bow. The spacing between the port and starboard rows is inferred.'}
};
Object.assign(finParts,{"main-drive":{"parent":"stern","name":"Main engine & flanged guard","angle":[-62,13],"crop":[78,310,141,155],"note":"The center bell has the largest opening. Follow the flutes from the bronze rim down to the small throat, then turn to the side to see the stepped shoulder and casing."},"aux-port":{"parent":"stern","name":"Port auxiliary engine & guard","angle":[-124,12],"crop":[78,310,141,155],"note":"The port auxiliary sits low beside the center bell. Rotate around its outer flank to see where the short guard meets the casing. The two auxiliaries overlap in the original side view."},"aux-starboard":{"parent":"stern","name":"Starboard auxiliary engine & guard","angle":[-56,12],"crop":[78,310,141,155],"note":"The starboard bell sits beneath the shoulder of the center housing. Its flanged rim and dark liner remain visible from the stern quarter."},"engine-bed":{"parent":"tail","name":"Engine mounting bed","angle":[-55,-15],"crop":[78,310,160,155],"note":"The low sill, mounting shoes and bulkhead carry the three engines into the hull. Their depth is reconstructed from the stern-quarter painting."},"aft-gun":{"parent":"aftdeck","name":"Aft gun & platform","angle":[-42,17],"crop":[168,232,109,57],"note":"The aft gun sits on the lower terrace behind the dish. Its lateral station is reconstructed. Rotate underneath to see its seating."},"dish":{"parent":"aftdeck","name":"Satellite dish & mount","angle":[-42,18],"crop":[278,192,72,81],"note":"The tilted reflector stands on the raised terrace just ahead of the aft gun. Its face, back and mount share one assembly."},"spire":{"parent":"cathedral","name":"Augur spire & tower","angle":[-42,15],"crop":[328,100,116,181],"note":"The augur tower rises above the bridge dome at its own station on the centerline. Its base and the spire stay together in isolation."},"dome":{"parent":"cathedral","name":"Bridge dome & drum","angle":[35,16],"crop":[438,134,131,148],"note":"The ribbed dome crowns a round bridge building. A pedimented pavilion projects outboard. The terrace at its bow end carries the right-hand ledge visible in broadside."},"battery-aft":{"parent":"battery","name":"Aft forecastle gun & platform","angle":[38,17],"crop":[756,251,111,59],"note":"The rearmost of the three forward guns occupies the highest forecastle terrace. Inspect the gun, its mounting ring and the platform beneath it."},"battery-mid":{"parent":"battery","name":"Middle forecastle gun & platform","angle":[38,17],"crop":[867,278,92,54],"note":"The middle forecastle emplacement sits one terrace below the aft mount and above the forward one."},"battery-fore":{"parent":"battery","name":"Forward forecastle gun & platform","angle":[38,17],"crop":[952,297,96,57],"note":"The foremost emplacement sits on the lowest of the three forecastle terraces. Its footing follows the slope into the exposed foredeck."},"lion-cheeks":{"parent":"lion","name":"Port & starboard lion cheeks","angle":[44,12],"crop":[953,344,678,173],"note":"The winged lion and decorated borders turn with the two cheek plates. The source shows one exterior face."},"axial-gun":{"parent":"lion","name":"Axial gun & collar","angle":[42,10],"crop":[1411,371,504,108],"note":"The axial barrel emerges between the cheeks and passes through the armored collar. The slot in the muzzle stays visible on an end view."},"sails-upper":{"parent":"sails","name":"Upper gravity-sail banks","angle":[45,20],"crop":[1318,306,530,91],"note":"Fifteen blade profiles follow the stepped brass rail. The first blades are short and nearly upright. The longest blades rake toward the bow."},"sails-lower":{"parent":"sails","name":"Lower gravity-sail banks","angle":[42,-16],"crop":[1258,493,590,151],"note":"Eighteen blades grow from the lower mounting strip. In the side drawing their tips sweep from a short aft rake through upright blades into the long forward fan."},"bay-i":{"parent":"belly","name":"Lighter bay I","angle":[-18,-14],"crop":[686,534,127,54],"note":"Bay I opens outboard on either side. The shutters retract into the jambs to clear the entrance, and floor guides lead into the berth."},"bay-ii":{"parent":"belly","name":"Lighter bay II","angle":[-18,-14],"crop":[806,534,122,54],"note":"Bay II opens outboard on either side. The shutters retract into the jambs to clear the entrance, and floor guides lead into the berth."},"bay-iii":{"parent":"belly","name":"Lighter bay III","angle":[-18,-14],"crop":[922,534,119,54],"note":"Bay III opens outboard on either side. The shutters retract into the jambs to clear the entrance, and floor guides lead into the berth."},"bay-iv":{"parent":"belly","name":"Bay IV \u00b7 deep paired housings","angle":[-32,-22],"crop":[292,537,266,104],"note":"Bay IV projects deeper than the three shallow pairs. The side view shows the taper of its lower housing."},"dome-cupola":{"parent":"cathedral","name":"Bridge cupola alone","angle":[35,16],"crop":[461,136,82,54],"note":"The radial dome, ribs, lantern and window ring lift clear of the stepped bridge building."},"spire-crown":{"parent":"cathedral","name":"Augur tower above its foundation","angle":[-42,15],"crop":[345,101,80,119],"note":"Inspect the center tower, its recessed windows and the smaller pinnacles independently of the lower gallery."},"turret-aft":{"parent":"aftdeck","name":"Aft gun alone","angle":[-42,17],"crop":[191,244,61,28],"note":"The aft turret and rotation skirt, with the supporting platform removed."},"turret-high":{"parent":"battery","name":"High forecastle gun alone","angle":[38,17],"crop":[776,255,72,36],"note":"The high forecastle turret and its skirt lifted from the platform."},"turret-middle":{"parent":"battery","name":"Middle forecastle gun alone","angle":[38,17],"crop":[865,284,77,32],"note":"The middle forecastle turret and its skirt lifted from the platform."},"turret-low":{"parent":"battery","name":"Low forecastle gun alone","angle":[38,17],"crop":[959,299,74,31],"note":"The low forecastle turret and its skirt lifted from the platform."}});
Object.assign(finParts,{"armor-wing":{"parent":"tail","name":"Aft armor plates","angle":[-58,-15],"crop":[5,302,565,266],"note":"The gold-edged plate follows the same rake in both versions. Projecting wings leave daylight between each plate and the side of the hull. The wrapped belt sweeps across the stern."},"bridge-pavilion":{"parent":"cathedral","name":"Bridge pavilion","angle":[40,19],"crop":[458,168,82,68],"note":"The pediment faces outboard on the drawn side. The square footprint and its return walls are reconstructed from the elevation."},"bridge-terrace":{"parent":"cathedral","name":"Forward bridge terrace","angle":[51,24],"crop":[490,178,77,62],"note":"The ledge extends toward the bow, to the right in the original broadside. Its depth, doors and railings are reconstructed as a walkout from the bridge."}});
Object.assign(finParts,{
 'gallery-upper':{parent:'cathedral',name:'Upper cathedral gallery',angle:[-21,19],crop:[131,245,592,72],note:'The upper arcade is stepped inward. Its stairs descend to the lower gallery and the walk continues past the bridge foundations.'},
 'gallery-lower':{parent:'cathedral',name:'Lower cathedral gallery',angle:[-25,13],crop:[78,268,975,95],note:'The broader gallery carries the upper arcade. Its modeled window jambs, glazing, sills and cornices have depth in the installed and isolated views.'},
 'cargo-hold':{parent:'belly',name:'Circular cargo housing',angle:[54,-31],crop:[1059,421,273,237],note:'The inclined housing ends in a circular hatch with a recessed face. Raised bronze scrollwork follows the curved cheek plates.'}
});
const finPartGroups={
 stern:['stHousing','stWell','stBack','stFrame'],
 tail:['stSteel','stLip','stRebate','stGroove','stBand','finShieldCore','finAftEave','artShield'],
 cathedral:['finGallery','finSpire','finDome','finArc','finEnd','finTurret','finRib','finButtress','artGallery','artBridge'],
 belly:['bays','cargo','pod','artPod','finDock','unBayIV','unBayI','unBayII','unBayIII','unBand','unPier','unBrace','finKeelWeb','finUnderPlate','fin'],
 lion:['cheek','lion','border','artLion','artGun','spar'],
 sails:['rail','sail','socket','finRoot']
};
const finGroupPart=new Map(Object.entries(finPartGroups).flatMap(([key,names])=>names.map(n=>[n,key])));
// Authored assemblies survive reflection, cross-section clipping and isolated views.
// A slash in the source label is a mirrored flank, resolved from the final triangle.
function finMarkObject(mesh,first,name){
 for(let i=first;i<mesh.length;i++)mesh[i].pickName=name;
}
const finHitLabels=new Map(),finHitKeys=new Map(),finLabelledModels=new WeakSet();
const finStructuralNames={
 'turret-aft':'Aft deck gun','turret-high':'Upper forecastle gun','turret-middle':'Middle forecastle gun','turret-low':'Lower forecastle gun',
 'aft-gun':'Aft gun platform','battery-aft':'Upper forecastle gun platform','battery-mid':'Middle forecastle gun platform','battery-fore':'Lower forecastle gun platform',
 'main-drive':'Main engine','aux-port':'Port auxiliary engine','aux-starboard':'Starboard auxiliary engine',
 'dome-cupola':'Bridge cupola','bridge-terrace':'Forward bridge terrace','bridge-pavilion':'/ bridge pavilion',
 'spire':'Augur tower','spire-crown':'Augur spire','dome':'Circular bridge building','dish':'Satellite dish'
};
function finUnmarkedPart(face,wrapped){
 const {assembly:a,group:g,piece:p}=face;
 if(p&&finStructuralNames[p])return finStructuralNames[p];
 if(a&&finStructuralNames[a])return finStructuralNames[a];
 if(a==='armor-wing')return wrapped?'Wrapped stern armor belt':'/ projecting stern armor';
 if(a==='lion-cheeks')return '/ heraldic prow cheek';
 if(a==='axial-gun')return g==='spar'?'Axial gun':'Axial gun receiver';
 if(a==='engine-bed')return 'Engine mounting bulkhead';
 if(a&&a.startsWith('bay-'))return '/ bay '+a.slice(4).toUpperCase();
 switch(g){
 case 'keel':case 'unKeel':case 'artBelly':return 'Longitudinal keel';
 case 'bays':return '/ '+(face.p[0][0]<400?'aft ventral housing':'ventral attachment');
 case 'fin':return '/ '+(face.p[0][0]>1000?'forward ventral fin':face.solid===20?'aft ventral fin':'deep ventral fin');
 case 'finUnderPlate':return '/ stern grille mounting web';
 case 'cargo':return '/ main cargo hold side casing';
 case 'pod':case 'artPod':return '/ inclined cargo pod';
 case 'unBrace':return '/ cargo pod brace';
 case 'finShieldCore':return 'Stern pressure hull';
 case 'armor':return '/ main hull armor';
 case 'finDeck':return '/ dorsal armor deck';
 case 'stSteel':case 'stLip':case 'stBand':case 'stGroove':case 'stRebate':case 'artShield':return wrapped?'Wrapped stern armor belt':'/ projecting stern armor';
 case 'finAftEave':return 'Engine bay canopy';
 case 'finRoot':case 'socket':return '/ gravity sail mounting';
 case 'finGallery':case 'finEnd':case 'finArc':case 'artGallery':return 'Cathedral gallery';
 case 'plates':return '/ hull armor plate';
 case 'finButtress':return '/ deck buttress';
 case 'artKeel':return 'Keel underplating';
 default:return face.section&&finParts[face.section]?finParts[face.section].name:'Main pressure hull';
 }
}
function finPartKeyFromName(name){
 let k=finHitKeys.get(name);
 if(!k){k=name.toLowerCase().replace(/[^a-z0-9]+/g,'-').replace(/^-|-$/g,'');finHitKeys.set(name,k);finHitLabels.set(k,name);}
 return k;
}
function finPrepareHitParts(entry){
 if(finLabelledModels.has(entry))return;
 const wrapped=entry.key.split('/')[5]==='wrap';
 for(const f of entry.mesh){
  let name=f.inspectLabel||f.pickName||finUnmarkedPart(f,wrapped);
  const side=f.p[0][2]+f.p[1][2]+f.p[2][2]<0?'Port':'Starboard';
  if(name.startsWith('/ '))name=side+name.slice(1);
  const key=f.inspectKey||finPartKeyFromName(name);
  if(f.inspectKey)finHitLabels.set(key,name);
  f.hitKey=key;
 }
 finLabelledModels.add(entry);
}
function finHitPart(face){return face.hitKey;}
// Keep the original object identifiers while displaying terminology from the artist’s cutaway.
const finArtistPartNames={
 'upper-forecastle-gun':'Upper forecastle shard cannon','middle-forecastle-gun':'Middle forecastle shard cannon','lower-forecastle-gun':'Lower forecastle shard cannon',
 'upper-forecastle-gun-platform':'Upper shard cannon platform','middle-forecastle-gun-platform':'Middle shard cannon platform','lower-forecastle-gun-platform':'Lower shard cannon platform',
 'main-engine':'Main engine · plasma drive','augur-spire':'Augur array spire'
};
function finHitName(key){
 const numbered=key.match(/^(port|starboard)-bay-(i|ii|iii|iv)$/);
 if(numbered){
  const [,side,number]=numbered,title=side[0].toUpperCase()+side.slice(1);
  return number==='iv'?title+' repair deck casing · IV':title+' lighter bay · '+number.toUpperCase();
 }
 return finArtistPartNames[key]||finHitLabels.get(key)||key;
}

function finPartEntry(entry,key){
 if(!entry.parts){
  const parts=new Map();
  for(const face of entry.mesh){
   const k=face.section||finGroupPart.get(face.group)||'midship';
   if(!parts.has(k))parts.set(k,{mesh:[]});
   parts.get(k).mesh.push(face);
   if(face.assembly&&face.assembly!==k){
    if(!parts.has(face.assembly))parts.set(face.assembly,{mesh:[]});
    parts.get(face.assembly).mesh.push(face);
   }
   if(face.piece){
    if(!parts.has(face.piece))parts.set(face.piece,{mesh:[]});
    parts.get(face.piece).mesh.push(face);
   }
   const gallery=face.pickName==='Upper cathedral gallery'||face.pickName?.includes('gallery walk')||face.pickName?.includes('gallery stair')?'gallery-upper':face.pickName==='Lower cathedral gallery'||face.pickName?.includes('gallery shoulder buttress')?'gallery-lower':null;
   if(gallery){
    if(!parts.has(gallery))parts.set(gallery,{mesh:[]});
    parts.get(gallery).mesh.push(face);
   }
  }
  entry.parts=parts;
 }
 return entry.parts.get(key);
}
function finPartFraming(entry,yaw,pitch){
 const [right,up,normal]=axes(yaw,pitch);
 const low=[Infinity,Infinity,Infinity],high=[-Infinity,-Infinity,-Infinity];
 const basis=[right,up,normal];
 for(const face of entry.mesh)for(const p of face.p)for(let i=0;i<3;i++){
  const q=unDot(basis[i],p);
  if(q<low[i])low[i]=q;
  if(q>high[i])high[i]=q;
 }
 const mid=low.map((n,i)=>(n+high[i])*.5);
 return {target:[0,1,2].map(i=>basis.reduce((sum,axis,j)=>sum+mid[j]*axis[i],0)),width:high[0]-low[0],height:high[1]-low[1]};
}
function finPartCamera(key,yaw,pitch){
 const framing=finPartFraming(finPartEntry(finGetModel(),key),yaw,pitch);
 Object.assign(fin,{yaw,pitch,panned:false,lensX:0,lensY:0,zoomFocus:null,target:framing.target,sectionFit:framing,zoom:1,fitKey:finCurrent.key});
}
function finSectionAngle(view){
 if(fin.focus==='all'||!finPresets[view]){finPreset(view);return;}
 finStop();fin.view=view;fin.fly=false;fin.overlay=false;fin.partTitle='';
 id('finView').value=view;id('finOverlay').checked=false;
 finPartCamera(fin.focus,...finPresets[view]);finRefresh();finQueue();
}
let finPairRenderer=null,finPairKey='';
function finPartFacesBow(){
 const parent=finParts[fin.focus]?.parent;
 return ['sails','lion'].includes(fin.focus)||['sails','lion'].includes(parent);
}
function finSectionStrip(entry){
 const p=finParts[fin.focus];if(!p||fin.mode==='layer')return;
 const key=entry.key+'/'+fin.focus;if(finPairKey===key)return;finPairKey=key;
 const part=finPartEntry(entry,fin.focus),cv=id('finPairCanvas'),registered=fin.focus==='dome';
 if(registered){cv.width=320;cv.height=250;}
 else if(cv.height!==205){cv.width=390;cv.height=205;}
 if(finPairRenderer===null)try{finPairRenderer=unGPU(cv,finCombined(pixels))||false;}catch(e){finPairRenderer=false;}
 const facesBow=finPartFacesBow();
 id('finRearButton').querySelector('span').textContent=facesBow?'Model head-on':'Model astern';
 for(const [target,yaw] of [['finSideThumb',0],['finRearThumb',facesBow?90:-90]]){
  const fit=finPartFraming(part,yaw,0),cam=finCamera({yaw,pitch:0,zoom:1,target:fit.target,sectionFit:fit},cv.width,cv.height);
  const matched=registered&&target==='finSideThumb';
  const photograph=matched?finCamera({yaw,pitch:0,zoom:1,target:[504,493,0],frame:128},cv.width,cv.height):cam;
  if(matched){photograph.sx=2/128;photograph.sy=photograph.sx*cv.width/cv.height;}
  const shown=matched?entry:part;
  if(finPairRenderer)finPairRenderer(shown,photograph);else unSoftware(cv,shown.mesh,finCombined(pixels),photograph);
  id(target).src=cv.toDataURL('image/png');
 }
}

