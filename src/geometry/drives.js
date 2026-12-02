const FIN_PALETTE=[
 ['air','Air','#000000'],['black_concrete','Black concrete','#14171c'],['polished_blackstone','Polished blackstone','#39343f'],['deepslate_tiles','Deepslate tiles','#34343a'],['polished_deepslate','Polished deepslate','#505056'],['gray_concrete','Gray concrete','#393d40'],['brown_terracotta','Brown terracotta','#51362b'],['mud_bricks','Mud bricks','#85654f'],['stripped_spruce_wood','Stripped spruce wood','#775b37'],['stripped_oak_wood','Stripped oak wood','#ad8b54'],['yellow_terracotta','Yellow terracotta','#b88124'],['cut_sandstone','Cut sandstone','#d7c494'],['bone_block','Bone block','#e3dfbf'],['smooth_quartz','Smooth quartz','#e8e3d9'],['shroomlight','Shroomlight','#e99a56'],['ochre_froglight','Ochre froglight','#f3d88d'],['raw_gold_block','Raw gold block','#d5ac4c'],['polished_tuff','Polished tuff','#626962'],['blackstone','Blackstone','#302d36']
];
const finMats=FIN_PALETTE.map(([key,name,color])=>({key:'minecraft:'+key,name,color}));
const FIN_MM=100/116;
function finTag(g){
 if(g==='stGroove'||g==='stRebate')return 1;if(g==='stLip')return 2;if(g==='stBand')return 3;if(['cheek','lion'].includes(g))return 4;
 if(['sail','rail','socket','border','finRoot'].includes(g))return 5;
 if(['finGallery','finDome','finSpire','finArc','finEnd','finTurret','finRib','finButtress'].includes(g))return 6;
 if(g==='finInlay'||g==='stFrame'||g==='unBand'||g==='unBrace'||g==='bayNumber')return 7;
 if(g==='artBridge'||g==='artGallery')return 6;if(g==='artDrive')return 9;if(g==='artShield'||g==='artBelly'||g==='artKeel')return 7;if(g==='artLion')return 4;if(g==='artGun'||g==='spar')return 8;if(g==='pod'||g==='cargo'||g==='stHousing'||g==='stWell'||g==='stBack')return 9;
 return 0;
}
function finPacket(mesh){
 const xyz=new Float32Array(mesh.length*9),color=new Uint8Array(mesh.length*5),uv=new Float32Array(mesh.length*6);
 for(let i=0;i<mesh.length;i++){const tr=mesh[i];for(let k=0;k<3;k++)xyz.set(tr.p[k],i*9+3*k);
  if(tr.uv)for(let k=0;k<3;k++)uv.set(tr.uv[k],i*6+2*k);const rgb=parseInt(tr.color.slice(1),16);color.set([finTag(tr.group),tr.uv?2:tr.paint?1:0,rgb>>16,(rgb>>8)&255,rgb&255],i*5);}
 return {xyz,color,uv,twins:Int8Array.from(mesh,face=>face.twin||0)};
}

const finMCTex=modelData['minecraft-texture'];
const finMCColors=["#000000", "#080a0f", "#353139", "#373737", "#484949", "#373a3e", "#4d3324", "#89684f", "#745a34", "#b19056", "#ba8523", "#dacea0", "#e5e2d0", "#ede6e0", "#f19347", "#f5e9b6", "#dea92f", "#626864", "#2a2429"];

const finDetailRGB=modelData['detail-rgb'];
let finFullAtlas=null;

// Two cylindrical UV strips share the unused part of the existing detail atlas.
// The cast casing has broad longitudinal plates. Fine grooves converge down the
// bell into an actual recessed throat, their warm reflection fading inward.
// Steel striations and cast-bronze grain are physically attached to the drive
// surfaces in angular/axial coordinates. The throat reflection has its own
// small radial atlas patch on the cap inside each actual well.
function finDriveAtlas(bytes,width){
 const clamp=(v,a=0,b=1)=>Math.max(a,Math.min(b,v)),tau=2*Math.PI;
 const brass=modelData['drive-brass'],well=modelData['drive-well'],tooth=modelData['drive-tooth'];
 const read=(data,w,h,u,v,c)=>{
  const px=clamp(u)*(w-1),py=clamp(v)*(h-1),ix=Math.floor(px),iy=Math.floor(py);
  const dx=px-ix,dy=py-iy,jx=Math.min(ix+1,w-1),jy=Math.min(iy+1,h-1);
  const p=(x,y)=>data[(y*w+x)*3+c];
  return (p(ix,iy)*(1-dx)+p(jx,iy)*dx)*(1-dy)+(p(ix,jy)*(1-dx)+p(jx,jy)*dx)*dy;
 };
 const gauss=(x,center,spread)=>Math.exp(-Math.pow((x-center)/spread,2));
 const ramp=(a,b,x)=>clamp((x-a)/(b-a));
 const hash=(x,y)=>{const i=Math.imul(x+31,1103515245)^Math.imul(y+43,1597334677);return ((i^(i>>>13))&255)/255-.5;};
 const put=(x,y,rgb)=>{const i=(y*width+x)*4;for(let k=0;k<3;k++)bytes[i+k]=clamp(Math.round(rgb[k]),0,255);bytes[i+3]=255;};
 for(let j=0;j<138;j++){
  const t=clamp((j-1)/135),d=t*2.80;
  for(let i=0;i<=898;i++){
   const u=((i+895)%896)/896,a=u*tau;
   const guard=d<.49,facets=guard?12:8,h=u*facets+.5,n=Math.floor(h)%facets,f=h-Math.floor(h),edge=Math.min(f,1-f);
   const angle=(Math.floor(h)%facets)*tau/facets;
   const up=-Math.sin(angle),shade=guard?(.77+.25*up):(.81+.21*up);
   const random=hash(i,j),lightSide=clamp(.47+.48*up+.08*Math.cos(angle));
   const seam=guard?(.39+.61*ramp(.005,.045,edge)):(.22+.78*ramp(.012,.043,edge));
   let rgb=[];
   if(!guard){
    // Broad rolled panels quickly lose the key light under the aft hood.
    const s=clamp((d-.49)/1.51), v=.08+.84*(n%2?f:1-f);
    const rearShade=.86+.12*ramp(.57,.75,d);
    for(let k=0;k<3;k++){
     const plate=read(brass,96,60,s,v,k);
     const rim=(.50+.5*lightSide)*gauss(edge,.052,.019)*[33,25,17][k];
     rgb[k]=(plate*shade+rim)*seam*rearShade;
    }
   }else{
    // Each jaw presents a bright outward bevel, a dark rear ledge, and one
    // taller bronze slope. Irregular wear marks stay on those machined edges.
    const litAcross=clamp(.52+(f-.50)*(.59+.18*up));
    const fine=read(brass,96,60,.14+.22*f,.17+.66*((n%2)?t/.22:1-t/.22),1)-92;
    const cast=55+56*lightSide+18*litAcross;
    const glow=23*gauss(d,.076,.046)+32*gauss(d,.315,.092);
    const shadow=.99-.81*gauss(d,.205,.040)-.85*gauss(d,.473,.019);
    const darkUnder=.56+.44*clamp(.62+.46*up);
    // Each guard's short castellated toe catches the reflection on its
    // own plane. Light runs up one bevel and stops at its lower ledge.
    const facetSweep=Math.cos(angle)>=0?f:1-f;
    const front=1-ramp(.16,.235,d);
    const directional=.48+.80*facetSweep+.23*facetSweep**4;
    const angular=((.78+.40*litAcross)*(1-front)+directional*front)*shade*seam;
    const polished=(.30+.70*lightSide)*(.77+.23*litAcross);
    const polish=(.92*gauss(d,.025,.014)+.62*gauss(d,.127,.017)+.53*gauss(d,.274,.021)+.22*gauss(d,.425,.014))*polished;
    const angGlint=gauss(edge,.052,.024)*(.21+.31*lightSide)*(.68+.32*Math.cos(d*19));
    const toe=(.55+.45*lightSide)*front*ramp(.47,.87,facetSweep)*gauss(facetSweep,.865,.115);
    const raw=(cast+glow+fine*.16+random*6)*angular*shadow*darkUnder;
    rgb=[raw*1.27+polish*123+angGlint*86+toe*63,raw*.85+polish*118+angGlint*71+toe*51,raw*.49+polish*96+angGlint*61+toe*32];
    const toeWear=ramp(.012,.040,d)*(1-ramp(.156,.220,d));
    if(toeWear>0){
     const across=clamp((d-.020)/.153);
     const brightEdge=gauss(facetSweep,.957,.035);
     for(let k=0;k<3;k++){
      const patina=read(tooth,48,50,across,facetSweep,k);
      const face=patina*(.70+.50*lightSide)+brightEdge*[65,58,40][k]*(.55+.45*lightSide);
      rgb[k]=rgb[k]*(1-.93*toeWear)+face*.93*toeWear;
     }
    }
   }
   put(520+i,628+j,rgb);
   const soot=clamp(Math.sin(a)*.11-.02);
   const groove=(.5+.5*Math.cos(87*a+.6*Math.sin(5*a)+t*.94))**5;
   rgb=[0,1,2].map(k=>{
    const p=read(well,512,90,u,t,k);
    const haze=Math.max(0,p-19);
    return Math.max(6,p+haze*(groove-.27)*(.17+.19*soot)+random*Math.max(1,p*.032));
   });
   put(520+i,769+j,rgb);
  }
 }
 for(let j=0;j<112;j++)for(let i=0;i<112;i++){
  const x=(i-55.5)/54,y=(j-55.5)/54,rr=x*x+y*y;
  const halo=Math.exp(-rr*3.5),bloom=Math.exp(-((x-.038)**2*5.7+(y+.042)**2*13));
  const glint=Math.exp(-((x-.065)**2*19+(y+.049)**2*39));
  put(1430+i,632+j,[9+24*halo+67*bloom+136*glint,12+35*halo+76*bloom+143*glint,17+43*halo+82*bloom+141*glint]);
 }
}

function finFinishDrives(mesh){
 for(const f of mesh){
  if(!f.driveSurface)continue;
  const main=f.assembly==='main-drive',sign=f.assembly==='aux-port'?-1:1;
  const z0=main?0:sign*84,y0=FOOT-(main?382:425),x0=main?92:94,r=main?59:40;
  if(f.driveSurface===3){
   f.uv=f.p.map(p=>[1485.5+54*(p[2]-z0)/(r*.093),687.5+54*(y0-p[1])/(r*.093)]);
  }else{
   const angles=f.p.map(p=>(Math.atan2(y0-p[1],(p[2]-z0)*(main?1:sign))/(2*Math.PI)+1)%1);
   if(Math.max(...angles)-Math.min(...angles)>.5)for(let j=0;j<3;j++)if(angles[j]<.5)angles[j]+=1;
   const outer=f.driveSurface===1;
   f.uv=f.p.map((p,j)=>{
    const d=f.driveDepth?.[j]??(p[0]-x0)/r;
    return [521+896*angles[j],(outer?629:770)+135*amt(d/(outer?2.80:1),0,1)];
   });
  }
  f.paint=true;f.light=1;
  if(f.driveSurface===1){
   const center=f.p[0].map((_,k)=>(f.p[0][k]+f.p[1][k]+f.p[2][k])/3);
   const axial=(center[0]-x0)/r;
   if(axial>=.54){f.light=main?.94:.88;}
   else {
    const l=f.p[1].map((v,k)=>v-f.p[0][k]),q=f.p[2].map((v,k)=>v-f.p[0][k]);
    const n=unNormal([l[1]*q[2]-l[2]*q[1],l[2]*q[0]-l[0]*q[2],l[0]*q[1]-l[1]*q[0]]);
    const orientation=n[1]*(center[1]-y0)+n[2]*(center[2]-z0)<0?-1:1;
    const ny=n[1]*orientation,nx=n[0]*orientation;
    // An axial face falls into shadow below the overhang; the slope looking
    // up toward the studio sky catches a sharp warm plane of light.
    f.light=amt(.97+.13*ny-.58*Math.abs(nx)+.14*Math.max(0,ny)*Math.max(0,-nx),.30,1.18);
   }
  }
 }
}

function finBayAtlas(buf,w){
 // Annealed steel, with long mill marks crossing slow variations in the rubbed finish.
 const hash=(x,y)=>{let i=Math.imul(x+6143,60493)^Math.imul(y+2531,19990303);i=Math.imul(i^(i>>>14),1274126177);return ((i^(i>>>16))>>>0)/4294967296;};
 const noise=(x,y)=>{const a=Math.floor(x),b=Math.floor(y);let s=x-a,t=y-b;s*=s*(3-2*s);t*=t*(3-2*t);return mix(mix(hash(a,b),hash(a+1,b),s),mix(hash(a,b+1),hash(a+1,b+1),s),t);};
 for(let j=0;j<280;j++)for(let i=0;i<388;i++){
  const grain=hash(i,j),mill=noise(i/34+j*.009,j*1.6),patina=noise(i/47,j/29);
  const scuff=mill>.84&&grain>.38?(mill-.84)*72:0;
  const c=35+patina*16+(noise(i/8,j/6)-.5)*6+(grain-.5)*5+(mill-.5)*6+scuff;
  const k=((630+j)*w+1561+i)*4;buf[k]=c*.98+1;buf[k+1]=c;buf[k+2]=c*1.07;buf[k+3]=255;
 }
}

// The aft web is already subdivided at each hole's top and bottom. Give the
// long side plates matching vertices at every bend of the local casting.
function finBendRows(mesh){
 const original=mesh.length;
 for(let i=0;i<original;i++){
  const face=mesh[i];if(face.assembly!=='engine-bed')continue;
  let parts=[face.p.map((p,j)=>({p,uv:face.uv?.[j]}))];
  for(const [axis,edge] of [[1,278],[1,293],[2,92],[2,-92],[0,222],[0,257]]){
   const split=[];
   for(const poly of parts){
    if(!poly.some(q=>q.p[axis]<edge-1e-7)||!poly.some(q=>q.p[axis]>edge+1e-7)){split.push(poly);continue;}
    const halves=[[],[]];
    for(let j=0;j<poly.length;j++){
     const a=poly[j],b=poly[(j+1)%poly.length],av=a.p[axis]-edge,bv=b.p[axis]-edge;
     if(av<=1e-7)halves[0].push(a);if(av>=-1e-7)halves[1].push(a);
     if(av*bv<0&&Math.abs(av)>1e-7&&Math.abs(bv)>1e-7){
      const t=av/(av-bv),q={p:a.p.map((v,k)=>mix(v,b.p[k],t)),uv:a.uv?.map((v,k)=>mix(v,b.uv[k],t))};
      halves[0].push(q);halves[1].push(q);
     }
    }
    split.push(...halves);
   }
   parts=split;
  }
  if(parts.length===1)continue;
  let replaced=false;
  for(const poly of parts)for(let j=1;j+1<poly.length;j++){
   const corners=[poly[0],poly[j],poly[j+1]],part={...face,p:corners.map(q=>q.p)};
   if(face.uv)part.uv=corners.map(q=>q.uv);
   if(!replaced){mesh[i]=part;replaced=true;}else mesh.push(part);
  }
 }
}

function finEngineRoom(mesh){
 finBendRows(mesh);
 const raw=mesh.length;
 let retained=0,solid=78100;let enginePart='Engine bay canopy';
 const normal=([a,b,c])=>{const u=b.map((v,i)=>v-a[i]),v=c.map((e,i)=>e-a[i]);return [u[1]*v[2]-u[2]*v[1],u[2]*v[0]-u[0]*v[2],u[0]*v[1]-u[1]*v[0]];};
 const steel=(f,light)=>{
  const n=normal(f.p).map(Math.abs),axis=n.indexOf(Math.max(...n));
  f.uv=f.p.map(([x,h,z])=>{
   const u=axis===0?(z+210)*.91:axis===1?(x-62)*1.48:(x-62)*1.4;
   const v=axis===0?(440-h)*.84:axis===1?(z+153)*.88:(440-h)*.91;
   return [1562+amt(u,0,385),631+amt(v,0,277)];
  });f.light=light;f.paint=true;
 };
 for(let i=0;i<raw;i++){
  const f=mesh[i];
  if(f.group==='finAftEave')continue;
  mesh[retained++]=f;
  if(f.assembly==='armor-wing'||f.wingBlade)continue;
  const x=f.p.reduce((v,p)=>v+p[0]/3,0);
  const h=f.p.reduce((v,p)=>v+p[1]/3,0);
  if(x<222&&['finGallery','finRib','artGallery','finEnd','finInlay'].includes(f.group)&&h<(x<197?405:389)){
   const light=h<375?.30:.58+.13*amt((h-375)/22,0,1);steel(f,light);
  }
  if(f.group==='finShieldCore'&&x<255&&!f.paint){steel(f,(.33+.14*amt((x-145)/105,0,1))*f.light);}
  if(f.assembly==='engine-bed'&&x<258){
   // The upper side walls of the older diaphragm were wider than its liner
   // at the cheek return. Neck this enclosed casting inward above the sockets.
   f.p=f.p.map(([u,v,z])=>{
    const taper=amt((v-278)/15,0,1)*amt((257-u)/35,0,1),az=Math.abs(z);
    return [u,v,Math.sign(z)*(az-Math.max(0,az-92)*.89*taper)];
   });
   if(!f.paint)steel(f,.40*f.light);
  }
 }
 mesh.length=retained;
 const black=.27,shadow=.36,steelGray=.80,cut=.99;
 function tr(a,b,c,tone){
  const p=[a,b,c];if(Math.hypot(...normal(p))<1e-6)return;
  const f={p,solid,pickName:enginePart,section:'stern',assembly:'engine-bed',piece:'tail',group:'stHousing',color:'#323037',paint:true,light:tone,edge:0};
  steel(f,tone);mesh.push(f);
 }
 function sweep(rows,tones,ends=[.45,.40]){
  solid++;
  for(let i=1;i<rows.length;i++)for(let j=0;j<rows[i].length;j++){
   const k=(j+1)%rows[i].length,a=rows[i-1],b=rows[i],tone=typeof tones==='number'?tones:tones[j%tones.length];
   tr(a[j],a[k],b[k],tone);tr(a[j],b[k],b[j],tone);
  }
  for(let i=1;i+1<rows[0].length;i++){const a=rows[0],b=rows.at(-1);tr(a[0],a[i+1],a[i],ends[0]);tr(b[0],b[i],b[i+1],ends[1]);}
 }
 // A shallow, single cantilever follows the narrowing cathedral base. A recessed
 // lower ring and separate shingle plates put a shadow line round the roof edge.
 const hood=[[84,62,381],[89,75,384],[117,80,386],[155,87,386],[194,96,385],[222,105,384],[248,109,377]];
 const width=x=>at(hood.map(p=>p.slice(0,2)),x);
 const deck=(x,f)=>at(hood.map(p=>[p[0],p[2]]),x)-1.0*Math.abs(f);
 function hoodRing(x,w,h){
  const y=(f,dh)=>[x,h-Math.abs(f)+dh,w*f];
  return [y(-1,-5.1),y(-1,-2.0),y(-.97,0),y(-.42,0),y(0,0),y(.42,0),y(.97,0),y(1,-2),y(1,-5.1),y(.97,-7.2),y(-.97,-7.2)];
 }
 sweep(hood.map(([x,w,h])=>hoodRing(x,w,h)),[.65,.98,.81,.80,.80,.81,.98,.65,.34,.18,.34],[.53,.36]);
 // The ceiling cassette is set back from the thin blade of the roof. Its deep shadow
 // masks the engine‐room junction without clipping the shoulders or their return pipes.
 sweep(hood.map(([x,w,h])=>hoodRing(x+4,w*.925,h-7.9)),[.31,.59,.40,.40,.40,.40,.59,.31,.25,.21,.25],[.27,.22]);
 // Raised cap plates have straight flanks, one long brushed surface per facet and a
 // narrow machined highlight at their edges. Overlapping joints step forward in plan.
 for(const [axis0,axis1] of [[88,141],[144,201],[204,242]])for(const side of [-1,1]){
  for(const [f0,f1] of [[.007,.43],[.448,.97]]){
   const plan=[[axis0+2,f0],[axis1-3,f0],[axis1,f0+.019],[axis1,f1-.022],[axis1-3,f1],[axis0+2.4,f1],[axis0,f1-.02],[axis0,f0+.02]];
   const xm=(axis0+axis1)/2,fm=(f0+f1)/2;
   const layer=(shrink,raise)=>plan.map(([ax,fr])=>{const x=mix(xm,ax,shrink),f=mix(fm,fr,shrink);return [x,deck(x,f)+raise,side*f*width(x)];});
   sweep([layer(1,0),layer(.991,1),layer(.955,1.65)],[.73,.64,.88,.58,1.20,.63,.83,1.14],[.3,.91]);
  }
 }
 // Square deck-to-casing rebate: no sloping eave crosses the bronze. The relief in
 // the lower edge clears the main cast shoulder and ends above each auxiliary.
 const brow=[-105,-99,-93,-80,-65,-55,-44,-28,0,28,44,55,65,80,93,99,105];
 function browRow(z){const az=Math.abs(z),h=at([[0,365],[28,364],[44,363],[55,363],[65,362],[80,363],[93,362],[99,360],[105,356]],az);
  const x=at([[0,145],[39,156],[55,175],[80,189],[105,208]],az);
  return [[x,h+1.5,z],[x+1.3,h,z],[216,h,z],[222,377,z],[x+7,377,z]];
 }
 sweep(brow.map(browRow),[.34,.19,.25,.27,.30],[.34,.27]);
 // Structural box sections. Each visible front arris, side fillet and dark back
 // is a separate surface; these castings also have a closed underside.
 function casting(x0,x1,z0,z1,h0,h1,bev,tones=[.53,.74,.70,.55,.34,.41,.43,.67]){
  const z=(z0+z1)/2,h=(h0+h1)/2;
  const hw=(z1-z0)/2,hh=(h1-h0)/2,b=Math.min(bev,hh*.65,hw*.65,(x1-x0)*.32);
  const ring=(x,inset)=>{const w=hw-inset,k=hh-inset,e=Math.max(.12,b*.68);
   return [[-w+e,-k],[w-e,-k],[w,-k+e],[w,k-e],[w-e,k],[-w+e,k],[-w,k-e],[-w,-k+e]].map(([a,v])=>[x,h+v,z+a]);};
  sweep([ring(x0,b),ring(x0+b,0),ring(x1-b,0),ring(x1,b)],tones,[.55,.39]);
 }
 // Lower sill and recessed accommodation for the three mounting shoes. The
 // top surface ends behind the rims. They remain visible down to their heels.
 enginePart='Engine bay lower sill';
 const floor=[[94,116,189.0],[99,131,190.0],[111,139,190.8],[160,135,193.4],[193,124,197.0],[225,116,201.0]];
 function deckRing([x,w,h]){return [[-w+5,h],[w-5,h],[w,h-2],[w,h-8],[w-5,h-12],[-w+5,h-12],[-w,h-8],[-w,h-2]].map(([z,h])=>[x,h,z]);}
 sweep(floor.map(deckRing),[.46,.89,.60,.43,.31,.43,.60,.89],[.61,.36]);
 // An additional continuous transom flange takes the bases of the visible uprights.
 function sillRow(x,w,h,d){return [[-w+4,h],[w-4,h],[w,h-2],[w,h-d+2],[w-4,h-d],[-w+4,h-d],[-w,h-d+2],[-w,h-2]].map(([z,y])=>[x,y,z]);}
 sweep([sillRow(94,116,189,8),sillRow(95.3,120,189.8,11),sillRow(98.5,132,190.6,11)],[.90,1.07,.61,.44,.30,.44,.61,.95],[.62,.33]);
 // A lower wall set well forward makes the visible pockets genuinely deep. A
 // single bottom crossmember supports each saddle, with bolted feet on the sill.
 // The transom has a scalloped upper edge that fits round the casings. A dark
 // transverse plate lies behind the shoes, with actual open space in front of it.
 enginePart='Engine bay scalloped crossmember';
 const zStations=[-134,-127,-120,-113,-106,-100,-94,-88,-84,-80,-74,-68,-62,-56,-52,-46,-40,-34,-28,-20,-10,0,10,20,28,34,40,46,52,56,62,68,74,80,84,88,94,100,106,113,120,127,134];
 function relief(z){
  let h=248;for(const [cz,cy,r] of [[0,293,67],[84,250,44],[-84,250,44]]){
   const d=z-cz;if(Math.abs(d)<r)h=Math.min(h,cy-Math.sqrt(r*r-d*d)-.45);
  }return h;
 }
 sweep(zStations.map(z=>{const h=relief(z);return [[146,193,z],[146,h-1.1,z],[147.2,h,z],[179,h,z],[185,193,z]];}),[.29,.40,.27,.25,.22],[.26,.26]);
 for(const sg of [-1,1]){
  const cross=(x0,x1,az,bz,h0,h1,bevel,tones)=>casting(x0,x1,sg>0?az:-bz,sg>0?bz:-az,h0,h1,bevel,tones);
  for(const [az,bz,y] of [[37.5,42,244],[82,87.1,209.5]]){
   enginePart='/ '+(az<45?'main engine mounting shoe':'auxiliary engine mounting shoe');
   cross(116,129,az-1.4,bz+1.4,190.8,193.6,1.0);
   cross(119,129.5,az,bz,193.4,y,1);
   cross(118.7,132,az-.75,bz+.75,y-2.4,y+.65,.72);
  }
  // Wide, arched back jamb. The cable returns have room to turn toward the bulkhead.
  enginePart='/ engine bay jamb';
  cross(202.5,215,80,88,273,362,2.4,[.30,.64,.52,.59,.70,.42,.30,.69]);
  cross(207,232,91,102,274,359,2.8,[.38,.56,.42,.50,.52,.38,.32,.55]);
  cross(205,224,93,99,268,335,2.3);
  cross(202,223,80,91,272,278,1.1);
  cross(201.5,222,80,92,352,359,1.3);
  // The cheek root disappears inside the approved armor wing. It stays behind the flanges.
  const knee=[[191,88,337],[207,94,336],[216,97,325],[221,97,312]];
  const rows=knee.map(([x,z,h])=>[[x-4,h+4,sg*(z-3)],[x+5,h+4,sg*(z-3)],[x+5,h+3,sg*(z+3)],[x+5,h-4,sg*(z+3)],[x-4,h-4,sg*(z+3)],[x-4,h-3,sg*(z-3)]]);
  sweep(rows,[.64,.88,.47,.36,.42,.47],[.49,.35]);
  // A second cheek lines the engine room. Its lower return lands on the actual
  // inboard edge of the existing wing. The exterior painting and geometry remain in place.
  enginePart='/ engine bay inner cheek';
  const crest=[[81,199,124],[88,213,126],[111,235,130],[131,255,131],[155,277,128],[181,300,125],[206,320,119],[232,340,111],[248,340,108]];
  const wingPoints=mesh.slice(0,retained).filter(f=>f.assembly==='armor-wing'&&f.group==='stSteel'&&f.color==='#4d515b').flatMap(f=>f.p).filter(q=>sg*q[2]>0);
  const wingSections=new Map();
  for(const [x,h,z] of wingPoints){
   if(x<68||x>277)continue;const v=wingSections.get(x),az=sg*z;
   if(!v||h>v.h+1e-4)wingSections.set(x,{h,lo:az,hi:az});
   else if(Math.abs(h-v.h)<1e-4){v.lo=Math.min(v.lo,az);v.hi=Math.max(v.hi,az);}
  }
  if(wingSections.size){
   const hs=[...wingSections].filter(([x,r])=>r.hi-r.lo>2.5).sort((a,b)=>a[0]-b[0]);
   const vals=(x,k)=>at(hs.map(([x,p])=>[x,p[k]]),x);
   function cheekRow([x,h,z]){
    const low=vals(x,'h'),lo=vals(x,'lo');
    z=Math.min(z,lo-8);h=Math.max(h,low+2.2);
    return [[x,low-8,sg*(z-1.8)],[x,h-1.7,sg*(z-1.8)],[x,h+.9,sg*z],[x,h,sg*(z+2.15)],[x,low-.25,sg*(lo+.65)],[x,low-6,sg*(lo+.65)],[x,low-8,sg*(z-.1)]];
   }
   const interpolate=(x,k)=>at(crest.map(p=>[p[0],p[k]]),x);
   const xs=[...new Set([...crest.map(p=>p[0]),...hs.map(p=>p[0]).filter(x=>x>81&&x<248)])].sort((a,b)=>a-b);
   const fitted=xs.map(x=>[x,interpolate(x,1),interpolate(x,2)]);
   sweep(fitted.map(cheekRow),[.50,.88,1.25,.76,.29,.35,.37],[.73,.55]);
   function railRow([x,h,z]){z=Math.min(z,vals(x,'lo')-8);h=Math.max(h,vals(x,'h')+2.2);return [[x,h-.04,sg*(z-.8)],[x,h+1.85,sg*(z-.75)],[x,h+2.15,sg*(z+.02)],[x,h+1.15,sg*(z+.86)],[x,h,sg*(z+.75)]];}
   sweep(fitted.map(railRow),[.70,1.32,1.11,.60,.43],[.60,.48]);
   // A separate fitted inset covers the unpainted top return. Its two edges
   // end inside the original rim and never run down the illustrated exterior.
   const inkTop=xs.map(x=>{
    const h=vals(x,'h'),lo=vals(x,'lo'),hi=vals(x,'hi');
    return [[x,h+.17,sg*(lo+.36)],[x,h+.23,sg*(hi-.42)],[x,h-.12,sg*(hi-.45)],[x,h-.22,sg*(lo+.39)]];
   });
   sweep(inkTop,[.88,.54,.39,.48],[.60,.47]);
  }
  // Stiffening channels behind the shoes read through the opening from below.
  enginePart='/ engine bay stiffening frame';
  cross(156,174,29,120,197.3,199.5,.7);
  cross(155,174,28,120,215.2,217.4,.7);
  for(const z of [37,64,97,117])cross(164,179,z-1.4,z+1.4,198.8,215.4,.7);
 }
}

function finCombined(base){if(finFullAtlas)return finFullAtlas;const w=1956,rows=627+288+128+128,bytes=finDetailRGB;const full=new Uint8Array(w*rows*4);full.set(base.subarray(0,1956*627*4));for(let y=0;y<288;y++)for(let x=0;x<512;x++){const a=(y*512+x)*3,b=((y+627)*1956+x)*4;full[b]=bytes[a];full[b+1]=bytes[a+1];full[b+2]=bytes[a+2];full[b+3]=255;}// The number belongs on the outward face of Bay IV. Clean its lettered patch
 // from the shared projected texture before fitting an independent inscription to each flank.
 for(let y=579;y<=598;y++)for(let x=418;x<=451;x++){
  const i=((y-79)*w+x+20)*4,l=((y-79)*w+417+20)*4,r=((y-79)*w+452+20)*4;
  for(let c=0;c<3;c++)full[i+c]=Math.round(mix(full[l+c],full[r+c],(x-417)/35));
 }
 finDriveAtlas(full,w);finBayAtlas(full,w);finLionReturnAtlas(full,w);finAftRoofAtlas(full,w);finContinuityAtlas(full,w);
 return finFullAtlas=full;}

