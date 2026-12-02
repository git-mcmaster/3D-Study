const images = {working: shipAssets.url(shipAssets.files.repaired), original: shipAssets.url(shipAssets.files.original)};
/* Sheet coordinates in the mesh builders use original pixels, with y down.
   World points convert to y-up once. z is the transverse model coordinate. */
const X0=6, X1=1910, TOP=110, FOOT=675, LENGTH=X1-X0, M=100/116;
const variants=[{label:'Slender',fraction:.16},{label:'Middle',fraction:.21},{label:'Broad',fraction:.26}];
const baselineWidths=[[6,.43],[70,.55],[157,.76],[250,.88],[410,.965],[615,1],[752,.978],[920,.927],[1100,.83],[1210,.73],[1325,.59],[1440,.44],[1530,.31],[1633,.14]];
const formTables={baseline:baselineWidths,aft:[[6, 0.43], [90, 0.6], [250, 0.91], [400, 0.985], [500, 1], [620, 0.99], [752, 0.94], [920, 0.84], [1100, 0.7], [1210, 0.6], [1325, 0.5], [1440, 0.4], [1500, 0.34], [1530, 0.3], [1633, 0.14]],forward:[[6, 0.43], [90, 0.57], [250, 0.78], [400, 0.89], [500, 0.92], [620, 0.95], [752, 0.98], [920, 1], [1100, 0.96], [1210, 0.89], [1325, 0.77], [1440, 0.62], [1500, 0.52], [1530, 0.46], [1633, 0.14]]};
let activeForm="baseline";
const widestX=()=>formTables[activeForm].reduce((a,b)=>a[1]>=b[1]?a:b)[0];
const mix=(a,b,t)=>a+(b-a)*t;
function at(p,x){if(x<=p[0][0])return p[0][1];for(let i=1;i<p.length;i++){if(x<=p[i][0])return mix(p[i-1][1],p[i][1],(x-p[i-1][0])/(p[i][0]-p[i-1][0]));}return p.at(-1)[1];}
function buildModel(variant,sailSpan,atlas,form=activeForm){
 const widths=formTables[form];let group="armor",solid=0;
 const tris=[];const half=(form!=="baseline"&&variant.fraction===.21?345/M:LENGTH*variant.fraction)/2, hw=x=>half*at(widths,x);
 const upper=[[6,540],[30,521],[95,465],[165,407],[224,354],[344,353],[1150,352],[1350,352],[1440,364],[1505,397],[1580,462],[1633,495]];
 const lower=[[6,555],[18,565],[200,565],[306,564],[336,587],[410,584],[515,582],[615,576],[697,580],[930,580],[1037,580],[1087,575],[1225,576],[1310,556],[1420,545],[1535,545],[1610,538],[1633,515]];
 const hulltop=x=>at(upper,x),hullbottom=x=>at(lower,x);
 const P=(x,y,z)=>[x,FOOT-y,z];
 function tri(a,b,c,color,paint=false,edge=0){
  const ux=b[0]-a[0],uy=b[1]-a[1],uz=b[2]-a[2],vx=c[0]-a[0],vy=c[1]-a[1],vz=c[2]-a[2];
  let nx=uy*vz-uz*vy,ny=uz*vx-ux*vz,nz=ux*vy-uy*vx;const l=Math.hypot(nx,ny,nz);if(l<.001)return;
  // Same light rig for all variants. Use the exterior direction of the wound face.
  nx/=l;ny/=l;nz/=l;const diff=Math.max(0,-.25*nx+.78*ny+.57*nz);
  tris.push({group,solid,p:[a,b,c],color,paint,light:(paint?.88:.76)+.37*diff,edge});
 }
 function quad(a,b,c,d,col,art=false){tri(a,b,c,col,art);tri(a,c,d,col,art);}
 function rings(xvals,ringAt,mats,textureFaces=[],cap='#323638'){
  solid++;const paint=new Set(textureFaces);let prev=null;
  for(const x of xvals){const curr=ringAt(x).map(([y,z])=>P(x,y,z));const n=curr.length;
   if(prev){for(let i=0;i<n;i++){const j=(i+1)%n;quad(prev[i],prev[j],curr[j],curr[i],mats[i%mats.length],paint.has(i));}}
   else{for(let j=1;j<n-1;j++)tri(curr[0],curr[j+1],curr[j],cap);}
   prev=curr;
  }
  if(prev)for(let i=1;i<prev.length-1;i++)tri(prev[0],prev[i],prev[i+1],cap);
 }
 // Clockwise in the visible image from the +X end. Top starboard shoulder,
 // broad vertical wall, undercut, keel and opposite side each have their own face.
 function cross(top,bot,w,deck=.78,foot=.64){
  const h=bot-top,hi=top+Math.min(h*.14,12),lo=bot-Math.min(h*.19,17);
  return [[top,-w*deck],[top,w*deck],[hi,w],[lo,w],[bot,w*foot],[bot,-w*foot],[lo,-w],[hi,-w]];
 }
 const hullXs=[...new Set([...widths,...upper,...lower].map(a=>a[0]))].sort((a,b)=>a-b);
 rings(hullXs,x=>cross(hulltop(x),hullbottom(x),hw(x)),['#303944','#59616a','#232731','#353c48','#29323e','#343c47','#20252d','#4a5260'],[1,2,3,5,6,7],'#323944');
 // Closed custom silhouette with a different transverse position on each side.
 function poly(profile,sideA,sideB,sideColor,edgeColor,art=true){
  solid++;const n=profile.length;if(n<3)return;
  const a=profile.map(([x,y])=>P(x,y,sideA(x,y))),b=profile.map(([x,y])=>P(x,y,sideB(x,y)));
  // Ear clipping supports the wing, curled belt and the recessed pod outlines.
  const idx=profile.map((_,i)=>i),cross2=(a,b,c)=>(b[0]-a[0])*(c[1]-a[1])-(b[1]-a[1])*(c[0]-a[0]);
  const orientation=Math.sign(profile.reduce((v,p,i)=>v+p[0]*profile[(i+1)%n][1]-profile[(i+1)%n][0]*p[1],0))||1;
  let guard=n*n;
  while(idx.length>2&&guard--){let ok=false;
   for(let j=0;j<idx.length;j++){let i0=idx[(j+idx.length-1)%idx.length],i1=idx[j],i2=idx[(j+1)%idx.length];
    if(cross2(profile[i0],profile[i1],profile[i2])*orientation<.001)continue;
    if(idx.some(k=>k!==i0&&k!==i1&&k!==i2&&[cross2(profile[i0],profile[i1],profile[k]),cross2(profile[i1],profile[i2],profile[k]),cross2(profile[i2],profile[i0],profile[k])].every(c=>c*orientation>.001)))continue;
    tri(a[i2],a[i1],a[i0],sideColor,art);tri(b[i0],b[i1],b[i2],sideColor,art);idx.splice(j,1);ok=true;break;}
   if(!ok)break;
  }
  for(let i=0;i<n;i++){const j=(i+1)%n;quad(a[i],a[j],b[j],b[i],edgeColor);}
 }
 const cm=v=>()=>v;
 function symmetric(pr,dep,col,edge,art=true){poly(pr,(x,y)=>-dep(x,y),dep,col,edge,art);}
 function lozenge(x0,x1,y0,y1,z,hx,colors){
  rings([x0,x1],()=>cross(y0,y1,hx,.76,.72).map(([y,zz])=>[y,z+zz]),colors,[],colors[0]);
 }
  group="transom";
// Aft housing is a volumetric transom with two fixed octagonal drive faces.
 symmetric([[92,343],[129,322],[174,321],[207,351],[199,375],[94,459]],x=>hw(x)*.68,'#605950','#3b4148');
 function endcap(x,y,z,ry,rz){
  for(const [back,scale,col] of [[0,1,'#9a7e4a'],[-1.4,.89,'#323942'],[-2,.71,'#53585a'],[-2.6,.49,'#222a33']]){
   const pts=[];for(let i=0;i<8;i++){const q=(i+.5)*Math.PI/4;pts.push(P(x+back,y+ry*scale*Math.sin(q),z+rz*scale*Math.cos(q)));}
   for(let i=1;i<7;i++)tri(pts[0],pts[i],pts[i+1],col);
  }
 }
 for(const sg of [-1,1])endcap(91.5,371,sg*hw(92)*.30,21,17);
  group="palace";
// Each architectural tier samples the real side skyline, while its roof
 // and returns are solid. Tier widths and all window pixels stay fixed.
 const first=[];for(let x=77;x<=1053;x++){let y=106;while(y<357&&atlas[((y-79)*1956+(x+20))*4+3]<130)y++;first[x]=y;}
 function deckTier(x0,x1,ceiling,floor,width,roofCol,breaks=[],step=5){
  const xs=[...new Set([x0,x1,...Array.from({length:Math.ceil((x1-x0)/step)},(_,i)=>x0+i*step),...breaks])].filter(x=>x>=x0&&x<=x1).sort((a,b)=>a-b);
  let run=[];
  function flush(){if(run.length>=2)rings(run.map(p=>p[0]),x=>{const f=typeof floor==='function'?floor(x):floor;const crown=Math.min(Math.max(ceiling,first[Math.round(x)]??357),f-.18), w=width(x), h=f-crown;
    const fall=Math.min(h*.38,w*.24,11),e=crown+fall,foot=f-Math.min(h*.1,3);
    return [[e,-w*.90],[crown,-w*.17],[crown,w*.17],[e,w*.90],[e+Math.min(h*.07,2),w],[foot,w],[f,w*.94],[f,-w*.94],[foot,-w],[e+Math.min(h*.07,2),-w]];
   },['#404a52','#857858',roofCol,'#907956','#555053','#67563f','#353638','#67563f','#555053','#736746'],[3,4,5,7,8,9],'#4c4539');run=[];}
  for(const x of xs){const f=typeof floor==='function'?floor(x):floor;if((first[Math.round(x)]??357)<f){run.push([x]);}else flush();}flush();
 }
 const palaceBase=x=>at([[77,36],[160,64],[290,88],[430,104],[600,101],[720,87],[830,69],[960,53],[1053,34]],x);
 const deckFloor=x=>at([[77,311],[143,311],[181,331],[222,355],[1053,355]],x);
 deckTier(79,1050,273,deckFloor,palaceBase,'#444a53',[290,345,710,720,900,1017]);
 deckTier(162,751,220,275,x=>Math.min(76,palaceBase(x)*.74),'#454953',[336,423,547,556,645,710],4);
 deckTier(275,570,185,221,x=>at([[275,19],[333,35],[420,37],[451,43],[540,41],[570,31]],x),'#514f50',[],3);
 // Spires and dome have circular/octagonal footprints and changing cross section.
 function tower(levels,seg=12){solid++;
  let prev=null;
  for(const [y,cx,rx,rz] of levels){
   const ring=[];for(let k=0;k<seg;k++){const q=2*Math.PI*k/seg;ring.push(P(cx+rx*Math.cos(q),y,rz*Math.sin(q)));}
   if(prev)for(let k=0;k<seg;k++){const j=(k+1)%seg;quad(prev[k],ring[k],ring[j],prev[j],'#665947',true);}
   prev=ring;
  }
 }
 tower([[217,386,44,38],[207,386,44,38],[201,386,32,29],[192,386,30,26],[178,386,16,16],[164,388,12,12],[145,388,10,10],[139,388,9,9],[131,388,8,8],[120,388,4,4],[110,388,.5,.5]]);
 for(const [cx,b,h,r] of [[355,215,58,4],[371,201,47,3.5],[403,211,65,4.5],[413,212,37,3]])tower([[b,cx,r*1.45,r*1.45],[b-h*.72,cx,r,r],[b-h,cx,.5,.5]],8);
 tower([[218,501,48,43],[208,501,46,41],[197,501,38,36],[191,501,36,33],[185,500,28,25],[173,500,25,24],[168,500,25,24],[158,500,18,17],[151,500,10,9],[147,500,4,4],[142,500,.5,.5]],18);
 deckTier(622,741,146,223,x=>14,'#383b40',[],2);
 // Architectural roofs and gable faces keep their width in every variant.
 function plaque(x,y0,y1,z0,z1,col){quad(P(x,y0,z0),P(x,y0,z1),P(x,y1,z1),P(x,y1,z0),col);}
 for(const [x,yt,bot,w] of [[711,256,273,42],[547,208,219,29],[421,203,218,29],[724,277,299,55],[1050,347,351,23]]){
  const lev=first[x];if(!(lev<bot))continue;const a=Math.max(yt,lev);
  for(let z=-w+4;z<w;z+=9){
   if(bot-a>5){plaque(x+.25,a+2,bot-2.5,z,z+3.2,'#76674c');plaque(x+.29,a+3.2,bot-3,z+.65,z+2.5,'#a79153');}
  }
 }
 for(const sg of [-1,1])for(const x of [310,328,346,364,382,400,418,436,454,472,490,508,526,544,562,580,598,616,634,652,670,688,706]){
  if(first[x]>=273)continue;
  const w=palaceBase(x),t=Math.max(first[x],273);const falling=Math.min((deckFloor(x)-t)*.38,w*.24,11);
  quad(P(x,t+.12,sg*w*.17),P(x+1.4,t+.12,sg*w*.17),P(x+1.4,t+falling-.35,sg*w*.90),P(x,t+falling-.35,sg*w*.90),'#80755f');
 }
  group="transom";
// Recessed rings and lintels form the back face of the aft drive housing.
 for(const y of [343,353,393,405])plaque(91.8,y,y+2,-hw(92)*.48,hw(92)*.48,'#716a55');
 for(const sg of [-1,1])plaque(91.5,343,401,sg*hw(92)*.52-1.4,sg*hw(92)*.52+1.4,'#7d7158');
  group="bays";
// Underbody bays, fin, angled cargo pod and repair fittings terminate separately.
 const underParts=[
 [[[204,558],[318,554],[299,599],[277,632],[250,643],[229,633],[216,609]],.83],
 [[[300,551],[551,551],[521,589],[507,627],[367,628],[345,586],[310,586]],.94],
 [[[508,572],[552,568],[565,600],[551,601],[554,669],[548,649],[542,616],[522,616]],.63],
 [[[557,561],[636,558],[628,609],[628,648],[614,647],[621,675],[592,652],[579,624],[579,598]],.71],
 [[[645,557],[700,558],[691,593],[648,612]],.67],
 [[[1036,548],[1104,552],[1090,610],[1060,650],[1056,647],[1071,620],[1053,629],[1047,625]],.79],
 [[[1089,555],[1323,528],[1312,553],[1278,579],[1262,620],[1247,648],[1232,655],[1140,624],[1121,600]],.71]];
 for(const [index,[pr,ratio]] of underParts.entries()){
  group=index===6?"pod":([2,3,5].includes(index)?"fin":"bays");const thickness=[18,28,4,8,9,6,24][index];
  const underStart=tris.length;
  for(const sg of [-1,1])poly(pr,x=>sg*(hw(x)*ratio-thickness),x=>sg*hw(x)*ratio,'#37383b',index===6?'#7e6747':'#3d4751',true);
  finMarkObject(tris,underStart,'/ '+['aft ventral housing','bay IV','aft ventral fin','deep ventral fin','ventral fairing','forward ventral fin','inclined cargo pod'][index]);
 }
  group="keel";
// A shallow continuous ventral spine and inset, transverse panel joints.
 const keelX=[180,246,332,418,510,614,708,811,911,1035,1145,1225,1310,1410];
 rings(keelX,x=>{
  const w=hw(x)*at([[180,.12],[360,.32],[880,.31],[1145,.22],[1410,.08]],x);
  const y=hullbottom(x);
  return cross(y-11,y+1.0,w,.96,.55);
 },['#293541','#414b55','#4e5860','#525c63','#39444f','#4b565d','#49545f','#34404d']);
 for(const sg of [-1,1]){
  for(const x of [282,374,485,598,707,816,923,1036,1144,1230]){
   const y=hullbottom(x)+.18;const w=hw(x);
   quad(P(x,y,sg*w*.27),P(x+3,y,sg*w*.27),P(x+3,y,sg*w*.62),P(x,y,sg*w*.62),'#617079');
  }
 }
  group="cargo";
// The cargo arch and gold sash are mounted to either flank.
 const cargo=[[1012,427],[1194,427],[1243,436],[1280,471],[1312,524],[1287,554],[1257,574],[1067,574],[1030,548]];
 const wing=[[964,373],[978,364],[1100,374],[1287,368],[1302,356],[1461,356],[1477,363],[1510,403],[1550,445],[1595,480],[1628,499],[1613,506],[1303,506],[1253,458],[1207,430],[1105,422],[1028,398],[978,379]];
 for(const sg of [-1,1]){
  for(const [pr,extra,thick] of [[cargo,2,4],[wing,5,4.5]]){
   group=pr===cargo?"cargo":"lion";const z=x=>hw(Math.min(x,1633))+extra;
   poly(pr,x=>sg*(z(x)-thick),x=>sg*z(x),'#bd9852','#745d3e',true);
  }
 }
 group="spar";
 function axial(xs,upperP,lowerP,wP,mats){rings(xs,x=>cross(at(upperP,x),at(lowerP,x),at(wP,x),.73,.7),mats,[2,6],mats[2]);}
 const receiverFaces=tris.length;
 axial([1415,1470,1555,1655,1693,1698],[[1415,376],[1698,386]],[[1415,477],[1644,474],[1698,451]],[[1415,44],[1555,47],[1655,39],[1698,37]],['#343c4c','#515663','#292d37','#414552','#262c34','#38404c','#30353f','#626067']);
 finMarkObject(tris,receiverFaces,'Axial gun receiver');
 axial([1648,1680,1752,1782,1878,1910],[[1648,409],[1782,414],[1910,415]],[[1648,449],[1752,446],[1782,436],[1874,436],[1910,417]],[[1648,30],[1752,29],[1782,17],[1878,14],[1910,9]],['#454e61','#57606e','#303541','#393f49','#222731','#353c4c','#292f38','#575c63']);
 for(const sg of [-1,1]){
  const topRails=[[1440,368,33],[1510,374,36],[1600,382,31],[1690,386,26]];
  for(let i=0;i<topRails.length-1;i++){const [x,y,z]=topRails[i],[X,Y,Z]=topRails[i+1];
   quad(P(x,y,sg*z),P(X,Y,sg*Z),P(X,Y+.7,sg*(Z+2)),P(x,y+.7,sg*(z+2)),'#8e805e');}
 }
  group="sail";
// Paired fixed-spacing sail blades, individually swept back in section. Depth
 // is dimensioned by outermost tip; changing the armored beam never scales a blade.
 const sailTip=sailSpan/(2*M);
 for(const sg of [-1,1])for(const upperBlade of [true,false]){
  const count=upperBlade?17:18;
  for(let j=0;j<count;j++){
   solid++;const t=j/(count-1),root=upperBlade?1344+293*t:1315+313*t;
   const tipX=upperBlade?1342+485*t:1307+526*t;
   const rootY=upperBlade?352+24*t:508+22*t;
   const tipY=upperBlade?349-26*Math.min(1,t*5):578+54*Math.sin(t*2.52)-12*t;
   const z0=upperBlade?29+16*(1-t):31+15*(1-t);
   const end=z0+(sailTip-z0)*(.27+.73*Math.pow(t,.82));
   const strip=[];for(const f of [0,.47,.83,1]){
    const xx=mix(root,tipX,f)+Math.sin(f*Math.PI)*(-11+7*t);
    const yy=mix(rootY,tipY,f)+Math.sin(f*Math.PI)*(upperBlade?-2:5);
    const z=mix(z0,end,f);const wid=(upperBlade?12:14)*(f===1?.62:1);const dz=f===1?0:1.6;
    strip.push([P(xx-wid*.5,yy,sg*(z-dz)),P(xx+wid*.5,yy,sg*(z-dz)),P(xx+wid*.5,yy+3.3,sg*(z+dz)),P(xx-wid*.5,yy+3.3,sg*(z+dz))]);
   }
   const mat=['#b5995e','#675338','#8b713f','#ddbb6c'];for(let h=0;h<strip.length-1;h++)for(let k=0;k<4;k++){const q=(k+1)%4;quad(strip[h][k],strip[h+1][k],strip[h+1][q],strip[h][q],mat[k]);}
   quad(...strip.at(-1),'#997b43');
  }
 }
  group="plates";
// Dark deck and belly surfaces are broken by restrained longitudinal plates;
 // hatches and brass ribs have fixed metre-scale sections for all three options.
 for(const [x0,x1] of [[284,386],[434,548],[642,755],[790,896],[931,1034],[1065,1169],[1195,1264]]){
  for(const sg of [-1,1]){
   const z=sg*hw((x0+x1)/2)*.53,ym=hullbottom((x0+x1)/2);
   const pr=[[x0+7,ym-.6],[x1-6,ym-.6],[x1,ym+2],[x1-8,ym+5],[x0+8,ym+5],[x0,ym+2]];
const lowerFirst=tris.length;
    poly(pr,cm(z-13),cm(z+13),'#424956','#444c57',false);
finMarkObject(tris,lowerFirst,'/ lower hull doubler '+([284,434,642,790,931,1065,1195].indexOf(x0)+1));
   }
 }
 for(const sg of [-1,1]){
  for(const x of [238,282,325,369,413,457,575,620,665,746,790,835,880,925,970,1015,1060,1105,1150,1195,1240]){
   const y=hulltop(x);const z=sg*(hw(x)*.68);
const ribFirst=tris.length;
    lozenge(x,x+2.3,y-1.1,y+.2,z,Math.min(10,hw(x)*.07),['#857758','#444952','#323a45']);
finMarkObject(tris,ribFirst,'/ hull shoulder rib '+([238,282,325,369,413,457,575,620,665,746,790,835,880,925,970,1015,1060,1105,1150,1195,1240].indexOf(x)+1));
   }
 }
 return tris;
}

const cameras={
 low:{name:'Low bow quarter',yaw:38,pitch:-18},top:{name:'Top',yaw:0,pitch:90},bow:{name:'Bow',yaw:90,pitch:0},stern:{name:'Stern',yaw:-90,pitch:0},bottom:{name:'Underside',yaw:0,pitch:-90},side:{name:'Broadside',yaw:0,pitch:0}
};
const amt=(v,lo,hi)=>Math.max(lo,Math.min(hi,v)), hexCache=new Map();
function tint(s){if(!hexCache.has(s)){const c=parseInt(s.slice(1),16);hexCache.set(s,[c>>16,(c>>8)&255,c&255]);}return hexCache.get(s);}
function axes(yaw,pitch){const a=yaw*Math.PI/180,b=pitch*Math.PI/180,c=Math.cos(a),s=Math.sin(a),t=Math.cos(b),u=Math.sin(b);return [[c,0,-s],[-s*u,t,-c*u],[s*t,u,c*t]];}
function project(p,axes){return axes.map(k=>k[0]*(p[0]-958)+k[1]*(p[1]-266)+k[2]*p[2]);}
function fitScene(models,axes){
 const r=[Infinity,-Infinity,Infinity,-Infinity];
 for(const m of [models[0],models[2]])for(const t of m)for(const p of t.p){
  const [x,y]=project(p,axes);if(x<r[0])r[0]=x;if(x>r[1])r[1]=x;if(y<r[2])r[2]=y;if(y>r[3])r[3]=y;
 }
 return r;
}
// Deterministic textured triangles and depth buffer work offline, in the HTML
// preview sandbox and in browsers without a hardware 3D context.
// Use viewport fractions so both comparison panels keep the same framing.
function studyZoom(view,factor,min,max,x=0,y=0){
 const next=amt(view.zoom*factor,min,max),ratio=next/view.zoom;
 view.shiftX=x+(view.shiftX-x)*ratio;
 view.shiftY=y+(view.shiftY-y)*ratio;
 view.zoom=next;
}
function resetStudyZoom(view){view.zoom=1;view.shiftX=0;view.shiftY=0;}
function studyWheel(canvas,view,min,max,redraw){
 canvas.addEventListener('wheel',event=>{
  const rect=canvas.getBoundingClientRect();
  if(!rect.width||!rect.height)return;
  event.preventDefault();
  const delta=event.deltaY*(event.deltaMode===1?16:event.deltaMode===2?rect.height:1);
  studyZoom(view,Math.exp(-amt(delta,-400,400)*.0018),min,max,
   (event.clientX-rect.left)/rect.width-.5,(event.clientY-rect.top)/rect.height-.5);
  redraw();
 },{passive:false});
}
function renderShip(canvas,triangles,tex,axes,fit,zoom=1,lens=null,view=null){
 const rect=canvas.getBoundingClientRect();if(rect.width<1||rect.height<1)return;
 const ratio=Math.min(devicePixelRatio||1,canvas.classList.contains('miniShip')?1.4:1.55);
 const W=Math.max(1,Math.round(rect.width*ratio)),H=Math.max(1,Math.round(rect.height*ratio));
 if(canvas.width!==W||canvas.height!==H){canvas.width=W;canvas.height=H;}
 const ctx=canvas.getContext('2d');let frame=canvas.__frame;
 if(!frame||frame.width!==W||frame.height!==H){frame=ctx.createImageData(W,H);canvas.__frame=frame;canvas.__z=new Float32Array(W*H);}
 const data=frame.data,zb=canvas.__z;data.fill(0);zb.fill(-1e7);
 const margin=canvas.classList.contains('miniShip')?.10:.075;
 const scale=Math.min(W*(1-2*margin)/Math.max(1,fit[1]-fit[0]),H*.84/Math.max(1,fit[3]-fit[2]))*zoom;
 const ox=W*(.5+(view?.shiftX||0))-scale*(fit[0]+fit[1])/2,oy=H*(.5+(view?.shiftY||0))+scale*(fit[2]+fit[3])/2;
 for(const tr of triangles){
  const p=tr.p;let q0=project(p[0],axes),q1=project(p[1],axes),q2=project(p[2],axes);if(lens){q0=stPerspective(q0,lens);q1=stPerspective(q1,lens);q2=stPerspective(q2,lens);}
  const x0=q0[0]*scale+ox,y0=oy-q0[1]*scale,x1=q1[0]*scale+ox,y1=oy-q1[1]*scale,x2=q2[0]*scale+ox,y2=oy-q2[1]*scale;
  const det=(x1-x0)*(y2-y0)-(x2-x0)*(y1-y0);if(Math.abs(det)<.02)continue;
  const minX=Math.max(0,Math.floor(Math.min(x0,x1,x2))),maxX=Math.min(W-1,Math.ceil(Math.max(x0,x1,x2)));
  const minY=Math.max(0,Math.floor(Math.min(y0,y1,y2))),maxY=Math.min(H-1,Math.ceil(Math.max(y0,y1,y2)));
  const dx1=(y2-y0)/det,dy1=(x0-x2)/det,dx2=(y0-y1)/det,dy2=(x1-x0)/det;
  const dz1=q1[2]-q0[2],dz2=q2[2]-q0[2],tu=p[0][0]+20,tv=FOOT-p[0][1]-79;
  const du1=p[1][0]-p[0][0],du2=p[2][0]-p[0][0],dv1=p[0][1]-p[1][1],dv2=p[0][1]-p[2][1];
  const pigment=tint(tr.color),shade=tr.light,c0=pigment[0]*shade,c1=pigment[1]*shade,c2=pigment[2]*shade;
  for(let y=minY;y<=maxY;y++){let b=(minX+.5-x0)*dx1+(y+.5-y0)*dy1,c=(minX+.5-x0)*dx2+(y+.5-y0)*dy2;
   for(let x=minX;x<=maxX;x++,b+=dx1,c+=dx2){
    if(b<-.00001||c<-.00001||b+c>1.00001)continue;
    const i=y*W+x,z=q0[2]+b*dz1+c*dz2;if(z<zb[i]-.00013)continue;
    let r=c0,g=c1,blue=c2;
    if(tr.paint){
     const u=Math.floor(tu+b*du1+c*du2),v=Math.floor(tv+b*dv1+c*dv2);
     if(u<0||u>=1956||v<0||v>=627)continue;
     const k=(v*1956+u)*4;if(tex[k+3]<82)continue;
     r=tex[k]*shade;g=tex[k+1]*shade;blue=tex[k+2]*shade;
    }
    const j=i*4;data[j]=r;data[j+1]=g;data[j+2]=blue;data[j+3]=255;zb[i]=z;
   }
  }
 }
 ctx.putImageData(frame,0,0);
}

const id=s=>document.getElementById(s), main=id('beamStudy'), legacy=id('pixelLegacy');
const cardBox=main.querySelector('.bsCards'), angleBox=main.querySelector('.bsAngles');
const meter=n=>Math.round(n).toLocaleString('en-US')+' m';
const selected={i:1,span:470,camera:'low',yaw:cameras.low.yaw,pitch:cameras.low.pitch,zoom:1,shiftX:0,shiftY:0};
let models=[],pixels=null,rafId=0,fitKey='',extent=null,loadedLegacy=false,needsMesh=true;
const cams=['low','top','bow','stern','bottom','side'];
for(const k of cams){const b=document.createElement('button');b.textContent=cameras[k].name;b.dataset.beamcam=k;b.addEventListener('click',()=>setCamera(k));angleBox.append(b);}
variants.forEach((v,i)=>{
 const b=document.createElement('button');b.className='bsCard';b.dataset.variant=i;
 b.innerHTML='<div class="bsCardHead"><strong><i></i>'+v.label+'</strong><b>'+Math.round(v.fraction*100)+'%</b></div><canvas class="miniShip" aria-hidden="true"></canvas><dl><div><dt>Hull beam</dt><dd>'+meter(LENGTH*M*v.fraction)+'</dd></div><div><dt>Sail span</dt><dd class="cardSpan">470 m</dd></div><div><dt>Widest at X</dt><dd>'+meter((widestX()-X0)*M)+'</dd></div></dl>';
 b.addEventListener('click',()=>choose(i));cardBox.append(b);
});
const cardList=[...cardBox.children];
function choose(i){selected.i=i;cardsState();queue();}
function cardsState(){
 cardList.forEach((b,j)=>{b.setAttribute('aria-pressed',String(j===selected.i));b.setAttribute('aria-label',variants[j].label+' hull, '+meter(LENGTH*M*variants[j].fraction)+' beam, '+meter(selected.span)+' sail span, widest '+meter((widestX()-X0)*M)+' from stern');b.querySelector('.cardSpan').textContent=meter(selected.span);b.querySelector('dl div:last-child dd').textContent=meter((widestX()-X0)*M);});
 id('sailOut').textContent=meter(selected.span);
 id('bsAngle').textContent=(cameras[selected.camera]?.name??'Free orbit')+' · '+variants[selected.i].label;
 angleBox.querySelectorAll('button').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.beamcam===selected.camera)));
}
function setCamera(k){Object.assign(selected,{camera:k,yaw:cameras[k].yaw,pitch:cameras[k].pitch,zoom:1,shiftX:0,shiftY:0});cardsState();queue();}
function queue(){if(!rafId)rafId=requestAnimationFrame(()=>{rafId=0;draw();});}
function draw(){
 if(!pixels||main.hidden||main.querySelector('.bsMain').hidden)return;
 if(needsMesh){models=variants.map(v=>buildModel(v,selected.span,pixels));needsMesh=false;fitKey='';}
 const dir=axes(selected.yaw,selected.pitch),key=[selected.yaw,selected.pitch,selected.span].join('/');
 if(key!==fitKey){extent=fitScene(models,dir);fitKey=key;}
 renderShip(id('bsCanvas'),models[selected.i],pixels,dir,extent,selected.zoom,null,selected);
 cardList.forEach((b,j)=>renderShip(b.querySelector('canvas'),models[j],pixels,dir,extent,selected.zoom));
}
function setSpan(v){selected.span=amt(Number(v),360,560);id('sailControl').value=String(selected.span);needsMesh=true;cardsState();queue();}
id('sailControl').oninput=e=>setSpan(e.target.value);id('sailReset').onclick=()=>setSpan(470);
id('showMiddle').onclick=()=>{choose(1);setCamera('low');};id('showSlender').onclick=()=>{choose(0);setCamera('top');};
function zoom(f){studyZoom(selected,f,.62,3.5);queue();}
id('bMinus').onclick=()=>zoom(1/1.2);id('bPlus').onclick=()=>zoom(1.2);
id('bReset').onclick=()=>{resetStudyZoom(selected);queue();};
const surface=id('bsCanvas');let drag=null;
function orbit(dx,dy){selected.camera='free';selected.yaw=(selected.yaw+dx+360)%360;selected.pitch=amt(selected.pitch+dy,-90,90);cardsState();queue();}
surface.onpointerdown=e=>{drag={x:e.clientX,y:e.clientY};surface.setPointerCapture(e.pointerId);};
surface.onpointermove=e=>{if(!drag)return;orbit((drag.x-e.clientX)*.34,(e.clientY-drag.y)*.31);drag={x:e.clientX,y:e.clientY};};
surface.onpointerup=surface.onpointercancel=surface.onlostpointercapture=()=>{drag=null;};
studyWheel(surface,selected,.62,3.5,queue);
surface.onkeydown=e=>{
 const actions={ArrowLeft:()=>orbit(-5,0),ArrowRight:()=>orbit(5,0),ArrowUp:()=>orbit(0,5),ArrowDown:()=>orbit(0,-5),'+':()=>zoom(1.2),'=':()=>zoom(1.2),'-':()=>zoom(1/1.2),Home:()=>setCamera('low'),'1':()=>choose(0),'2':()=>choose(1),'3':()=>choose(2)};
 if(actions[e.key]){e.preventDefault();actions[e.key]();}
};
const dlg=id('bsDialog');
function showDialog(isRef){id('dialogTitle').textContent=isRef?'Repaired working elevation':'Scale & measurements';id('refDetail').hidden=!isRef;id('measureDetail').hidden=isRef;if(typeof dlg.showModal==='function')dlg.showModal();else dlg.setAttribute('open','');}
id('measureOpen').onclick=()=>showDialog(false);id('openReference').onclick=()=>showDialog(true);id('closeMeasure').onclick=()=>dlg.close();
dlg.addEventListener('click',e=>{if(e.target===dlg){const r=dlg.getBoundingClientRect();if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)dlg.close();}});
id('openPixel').onclick=()=>{hideUnder();main.hidden=true;legacy.hidden=false;document.body.classList.add('bsLegacy');window.scrollTo(0,0);if(!loadedLegacy){loadedLegacy=true;window.startLegacyStudy();}window.dispatchEvent(new Event('resize'));id('pixelReturn').focus();};
id('pixelReturn').onclick=()=>{legacy.hidden=true;main.hidden=false;document.body.classList.remove('bsLegacy');window.scrollTo(0,0);queue();id('openPixel').focus();};
const design=id('drMain'),beam=main.querySelector('.bsMain'),designTab=id('openDesign'),beamTab=id('openBeam');
function showStudy(wantDesign){hideUnder();hideST();
 pageP.hidden=true;prTab.classList.remove("active");prTab.removeAttribute("aria-current");
 design.hidden=!wantDesign;beam.hidden=wantDesign;
 for(const [button,on] of [[designTab,wantDesign],[beamTab,!wantDesign]]){
  button.classList.toggle('active',on);
  if(on)button.setAttribute('aria-current','page');else button.removeAttribute('aria-current');
 }
 window.scrollTo(0,0);if(!wantDesign)queue();
}
function designPage(key){
 for(const panel of design.querySelectorAll('.drPanel')) panel.hidden=panel.id!=='dr-'+key;
 for(const button of design.querySelectorAll('[data-page]'))button.setAttribute('aria-pressed',String(button.dataset.page===key));
}
designTab.onclick=()=>showStudy(true);beamTab.onclick=()=>showStudy(false);
for(const b of design.querySelectorAll('[data-page]'))b.onclick=()=>designPage(b.dataset.page);
function setForm(key){
 if(!Object.hasOwn(formTables,key))return;
 activeForm=key;id('drForm').value=key;needsMesh=true;cardsState();queue();
}
id('drForm').onchange=e=>setForm(e.target.value);
for(const b of design.querySelectorAll('[data-form]'))b.onclick=()=>{
 showStudy(false);setForm(b.dataset.form);choose(1);setSpan(470);setCamera(b.dataset.angle||'low');beamTab.focus();
};
const zoomDialog=id('drDialog');
for(const b of design.querySelectorAll('[data-enlarge]'))b.onclick=()=>{
 const drawing=b.firstElementChild.cloneNode(true);
 if(drawing.tagName.toLowerCase()==='img')drawing.loading='eager';
 id('drBig').replaceChildren(drawing);id('drBigTitle').textContent=b.getAttribute('aria-label').replace(/^Enlarge /i,'');
 zoomDialog.showModal();
};
id('drClose').onclick=()=>zoomDialog.close();
zoomDialog.addEventListener('click',e=>{if(e.target===zoomDialog){const r=zoomDialog.getBoundingClientRect();if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)zoomDialog.close();}});
const oldReturn=id('pixelReturn');const returnFromPixel=oldReturn.onclick;
oldReturn.onclick=()=>{returnFromPixel();showStudy(false);beamTab.focus();};


// The transverse design coordinate is z; x and sheet-y come from the original drawing.
const prowStations=[1450,1500];
const prowWing=[[964,373],[978,364],[1100,374],[1287,368],[1302,358],[1460,359],[1477,364],[1510,403],[1550,445],[1595,480],[1617,491],[1628,499],[1613,506],[1303,506],[1253,458],[1207,430],[1105,422],[1028,398],[978,379]];
const housingWidth=x=>at([[1415,44],[1555,47],[1655,39],[1698,37]],x);
function prowHalf(form,beamIndex,x){
 const half=(form!=='baseline'&&beamIndex===1?345/M:LENGTH*variants[beamIndex].fraction)/2;
 return half*at(formTables[form],x);
}
function wingLimits(x){
 const hits=[];
 for(let i=0;i<prowWing.length;i++){
  const a=prowWing[i],b=prowWing[(i+1)%prowWing.length];
  if(a[0]===b[0]||x<Math.min(a[0],b[0])||x>Math.max(a[0],b[0]))continue;
  hits.push(mix(a[1],b[1],(x-a[0])/(b[0]-a[0])));
 }
 return [Math.min(...hits),Math.max(...hits)];
}
const panelCurves={
 short:[[1302,1],[1360,.947],[1390,.91],[1460,.76],[1510,.654],[1570,.49],[1585,.44],[1614,0]],
 early:[[1302,1],[1360,.947],[1390,.91],[1410,.80],[1450,.56],[1490,.32],[1520,.205],[1570,.125],[1585,.086],[1614,0]]
};
function cheekBase(form,beamIndex,treatment,x){
 const hw=t=>prowHalf(form,beamIndex,t);
 const start=hw(1302)+21, end=Math.max(hw(1614)+2.3,housingWidth(1614)+.85);
 if(x<1302)return hw(x)+5+16*Math.max(0,(x-1260)/42);
 if(x>1614)return mix(end,Math.max(hw(1628)+1.2,housingWidth(1628)),Math.min(1,(x-1614)/14));
 return Math.max(hw(x)+2.3,mix(end,start,at(panelCurves[treatment],x)));
}
function reliefAt(field,x,y){
 const xx=x-1280,yy=y-350;
 if(xx<0||yy<0||xx>=249||yy>=155)return 0;
 const ix=Math.floor(xx),iy=Math.floor(yy),u=xx-ix,v=yy-iy,i=iy*250+ix;
 return mix(mix(field[i],field[i+1],u),mix(field[i+250],field[i+251],u),v)*8/(255*M);
}
function sailsAt(upper,index){
 const n=upper?17:18,t=index/(n-1);
 return {x:upper?1344+293*t:1315+313*t,y:upper?352+24*t:508+22*t,z:upper?45-16*t:46-15*t,w:upper?12:14,t};
}
function makeProw(original,form,beamIndex,treatment,field,reliefScale=1){
 const result=original.filter(tr=>tr.group!=='lion');
 let solid=9000;
 const pt=(x,y,z)=>[x,FOOT-y,z];
 function face(a,b,c,color,paint,group,light=1){
  result.push({p:[a,b,c],color,paint,light,group,solid,edge:0});
 }
 function quad(a,b,c,d,color,paint,group,light=1){face(a,b,c,color,paint,group,light);face(a,c,d,color,paint,group,light);}
 const base=x=>cheekBase(form,beamIndex,treatment,x);
 const out=(x,y)=>base(x)+reliefScale*reliefAt(field,x,y);
 // A raking light travels forward and up the side elevation. March the actual relief surface.
 // One symmetric rim light per cheek keeps both carvings readable in the paired bow view.
 function shade(x,y){
  const z=out(x,y),dx=(out(x+1,y)-out(x-1,y))*.5,dy=(out(x,y+1)-out(x,y-1))*.5;
  let excess=0;
  for(const d of [2.5,5,8,12,17,23])excess=Math.max(excess,out(x+d*.75,y-d*.66)-z-.39*d);
  const diffuse=Math.min(1,Math.max(-.6,(.57-.67*dx+.48*dy)/Math.hypot(1,dx,dy)));
  return (.84+.29*diffuse)*(1-Math.min(.36,excess*.11));
 }
 const xs=[...new Set([...prowWing.map(p=>p[0]),...panelCurves[treatment].map(p=>p[0]),...Array.from({length:108},(_,i)=>1280+i*3),...Array.from({length:18},(_,i)=>969+18*i),1614,1628])].filter(x=>x>=964&&x<=1628).sort((a,b)=>a-b);
 for(const sg of [-1,1]){
  solid++;let last;
  for(const x of xs){
   const [lo,hi]=wingLimits(x),levels=48,outer=[],inner=[],under=Math.min(base(x)-2.2/M,prowHalf(form,beamIndex,x)*.77);
   for(let j=0;j<=levels;j++){
    const y=mix(lo,hi,j/levels);outer.push(pt(x,y,sg*out(x,y)));inner.push(pt(x,y,sg*under));
   }
   if(last){
    for(let j=0;j<levels;j++){
     const y=(2*FOOT-last.outer[j][1]-outer[j+1][1])*.5;
     quad(last.outer[j],outer[j],outer[j+1],last.outer[j+1],'#c4a56f',true,'cheek',shade((x+last.x)*.5,y));
    }
    quad(last.inner[0],inner[0],inner.at(-1),last.inner.at(-1),'#77664f',false,'cheek',.79);
    for(const j of [0,levels])quad(last.outer[j],outer[j],inner[j],last.inner[j],j===0?'#987c48':'#845e32',false,'cheek',j===0?1.07:.84);
   }else{quad(outer[0],outer.at(-1),inner.at(-1),inner[0],'#9a8056',false,'cheek');}
   if(x===xs.at(-1))quad(outer[0],inner[0],inner.at(-1),outer.at(-1),'#a38855',false,'cheek');
   last={x,outer,inner};
  }
  // Brass strips follow both outer contours and fold across the forward return.
  for(const edge of [0,1]){
   solid++;let previous;
   for(const x of xs.filter(v=>v>=1302)){
    const y=wingLimits(x)[edge],sign=edge===0?1:-1,z=base(x);
    const ring=[[y,z-.7],[y+sign*.35,z+.6],[y+sign*1.95,z+.72],[y+sign*2.5,z-.7]].map(([yy,zz])=>pt(x,yy,sg*zz));
    if(previous){for(let k=0;k<4;k++)quad(previous[k],ring[k],ring[(k+1)%4],previous[(k+1)%4],['#68512f','#c8a363','#95773f','#675238'][k],false,'border',1);}
    else quad(...ring,'#aa8d52',false,'border');
    previous=ring;
   }
   quad(...previous,'#967d50',false,'border');
  }
  for(const upper of [true,false]){
   const n=upper?17:18;
   function railRing(x,y,z,halfZ,halfY){
    return [[-halfY,-halfZ],[-halfY,halfZ-.9],[-halfY+.9,halfZ],[halfY,halfZ],[halfY,-halfZ]].map(([dy,dz])=>pt(x,y+dy,sg*(z+dz)));
   }
   function sweep(rings,colors,group){
    solid++;const r0=rings[0],r1=rings.at(-1);
    for(let k=1;k<r0.length-1;k++){face(r0[0],r0[k+1],r0[k],colors[0],false,group);face(r1[0],r1[k],r1[k+1],colors[0],false,group);}
    for(let j=1;j<rings.length;j++)for(let k=0;k<r0.length;k++){
     const q=(k+1)%r0.length;quad(rings[j-1][k],rings[j][k],rings[j][q],rings[j-1][q],colors[k%colors.length],false,group);
    }
   }
   const roots=Array.from({length:n},(_,j)=>sailsAt(upper,j));
   const ends=[{...roots[0],x:roots[0].x-8},...roots,{...roots.at(-1),x:roots.at(-1).x+8}];
   const railColors=['#b09559','#bba06b','#826a40','#665332','#534735'];
   sweep(ends.map(r=>railRing(r.x,r.y+1.65,r.z-5,6,3)),railColors,'rail');
   for(const r of roots){
    const a=r.x-r.w/2-1,b=r.x+r.w/2+1;
    sweep([a,b].map(x=>railRing(x,r.y+1.65,r.z,.01+3.6,3.4)),['#dbc089','#e1c992','#9c8152','#685632','#4a4439'],'socket');
   }
  }
 }
 return result;
}
function localProw(mesh){
 // Slice the scene on a real plane. Long triangles which cross it are clipped too.
 const x=1260,out=[];
 for(const tr of mesh){
  const poly=[];for(let i=0;i<3;i++){
   const a=tr.p[i],b=tr.p[(i+1)%3],ia=a[0]>=x,ib=b[0]>=x;
   if(ia)poly.push(a);
   if(ia!==ib){const t=(x-a[0])/(b[0]-a[0]);poly.push([x,mix(a[1],b[1],t),mix(a[2],b[2],t)]);}
  }
  for(let j=1;j<poly.length-1;j++)out.push({...tr,p:[poly[0],poly[j],poly[j+1]]});
 }
 return out;
}


const prowCams={bow:[90,0],top:[0,90],low:[61,-16],side:[0,0]};
const sectionColors={armor:'#809196',keel:'#4d6970',pod:'#967c53',cargo:'#928367',bays:'#65727c',fin:'#56636d',spar:'#343f51',sail:'#c1a161',rail:'#8f7546',socket:'#e3c481',lion:'#bd9b59',cheek:'#dbccac',border:'#b18a48',plates:'#62717b'};
function prowFit(ax,range){
 const bounds=[Infinity,-Infinity,Infinity,-Infinity];
 const corners=range==='whole'?[[6,555,86],[95,310,128],[250,562,215],[388,110,10],[500,142,30],[620,675,139],[850,354,240],[1285,505,160],[1833,625,273],[1827,323,273],[1910,415,9]]:
 [[1260,350,167],[1260,580,138],[1430,319,108],[1637,376,31],[1827,323,273],[1833,625,273],[1310,590,85],[1500,637,178],[1910,415,9]];
 for(const [x,y,z] of corners)for(const s of [-1,1]){const [a,b]=project([x,FOOT-y,s*z],ax);bounds[0]=Math.min(bounds[0],a);bounds[1]=Math.max(bounds[1],a);bounds[2]=Math.min(bounds[2],b);bounds[3]=Math.max(bounds[3],b);}
 return bounds;
}
function sideFit(){return [1260-958,1922-958,FOOT-657-266,FOOT-296-266];}
function sliceMesh(mesh,x){
 const groups=new Map();
 for(const tr of mesh){
  if(!sectionColors[tr.group])continue;
  const q=[];
  for(let i=0;i<3;i++){
   const a=tr.p[i],b=tr.p[(i+1)%3];
   if((a[0]<x)===(b[0]<x))continue;
   const t=(x-a[0])/(b[0]-a[0]);
   q.push([mix(a[2],b[2],t)*M,(FOOT-mix(a[1],b[1],t)-310)*M]);
  }
  if(q.length!==2)continue;
  const key=tr.group+'_'+tr.solid;
  if(!groups.has(key))groups.set(key,{group:tr.group,lines:[]});
  groups.get(key).lines.push(q);
 }
 let grid='';
 for(let n=-200;n<=200;n+=25)grid+='<path d="M'+n+' 0v290" stroke="#ccd0c5" stroke-width=".7"/>';
 for(let n=0;n<290;n+=25)grid+='<path d="M-200 '+n+'h400" stroke="#ccd0c5" stroke-width=".7"/>';
 const key=p=>p.map(x=>Math.round(x*500)).join('/');
 const items=[...groups.values()].sort((a,b)=>Object.keys(sectionColors).indexOf(a.group)-Object.keys(sectionColors).indexOf(b.group));
 for(const item of items){
  const adj=new Map(),positions=new Map(),remaining=new Set(),edges=[];
  const edgeKey=new Set();
  for(const [a,b] of item.lines){
   const A=key(a),B=key(b),k=[A,B].sort().join('|');
   if(A===B||edgeKey.has(k))continue;edgeKey.add(k);
   const ix=edges.length;edges.push([A,B]);remaining.add(ix);
   for(const [n,p] of [[A,a],[B,b]]){if(!adj.has(n))adj.set(n,[]);adj.get(n).push(ix);positions.set(n,p);}
  }
  while(remaining.size){
   const start=edges[remaining.values().next().value][0];let k=start;
   const coords=[];do{coords.push(positions.get(k));const i=adj.get(k).find(i=>remaining.has(i));
    if(i===undefined)break;remaining.delete(i);const e=edges[i];k=e[0]===k?e[1]:e[0];
   }while(k!==start);
   const closed=k===start&&coords.length>2;
   grid+='<path d="M'+coords.map(p=>p.map(v=>v.toFixed(2)).join(' ')).join('L')+(closed?'Z':'')+'" fill="'+(closed?sectionColors[item.group]:'none')+'" stroke="'+(closed?'#465753':sectionColors[item.group])+'" stroke-width=".85" stroke-linejoin="round"/>';
  }
 }
 return grid+'<path d="M0 0v290" fill="none" stroke="#a76446" stroke-width=".8" stroke-dasharray="3 4"/>';
}


function rootMap(upper,index,port){
 const n=upper?17:18, sg=port?-1:1;
 const rings=Array.from({length:n},(_,j)=>sailsAt(upper,j)),unit=v=>v.toFixed(2);
 const path=p=>p.map(([x,y])=>unit(x)+','+unit(y)).join(' ');
 const screen=(x,z)=>[16+(x-1300)*.98,port?18+z*.73:234-z*.73];
 const a=rings[0],b=rings.at(-1);
 let s='<g stroke="#bfc9bc" stroke-width=".6">';
 for(let y=25;y<250;y+=35)s+='<path d="M12 '+y+'h535"/>';
 s+='</g>';
 const strip=(verts,fill,stroke,width=1)=>'<polygon points="'+path(verts)+'" fill="'+fill+'" stroke="'+stroke+'" stroke-width="'+width+'"/>';
 s+=strip([[a.x-8,a.z-11],[b.x+8,b.z-11],[b.x+8,b.z+1],[a.x-8,a.z+1]].map(p=>screen(...p)),'#66573b','#594a32');
 for(const [j,r] of rings.entries()){
  const t=r.t,end=r.z+(470/(2*M)-r.z)*(.27+.73*Math.pow(t,.82)),tx=upper?1342+485*t:1307+526*t;
  const vertices=[0,.47,.83,1].map(f=>[mix(r.x,tx,f)+Math.sin(f*Math.PI)*(-11+7*t),mix(r.z,end,f),r.w*(f===1?.62:1)/2]);
  const coords=[...vertices.map(([x,z,w])=>screen(x-w,z)),...vertices.slice().reverse().map(([x,z,w])=>screen(x+w,z))];
  s+=strip(coords,j===index?'#ad602e':'#c9b78e',j===index?'#773f28':'#8d805e',j===index?1.7:.9);
  s+=strip([[r.x-r.w/2-1,r.z-3.6],[r.x+r.w/2+1,r.z-3.6],[r.x+r.w/2+1,r.z+3.6],[r.x-r.w/2-1,r.z+3.6]].map(p=>screen(...p)),j===index?'#f4cd78':'#a58a51','#65563b');
 }
 const r=rings[index],[px,py]=screen(r.x,r.z),labelY=port?py-18:py+23;
 s+='<path d="M'+px+' '+py+'V'+(labelY+(port?4:-11))+'" stroke="#813f29"/><text x="'+px+'" y="'+labelY+'" text-anchor="middle" font-size="11" fill="#663f29">'+(index+1)+'</text>';
 return s;
}


const pageP=id('prMain'),prTab=id('openProw');
const pr={form:'aft',beam:1,treatment:'early',mode:'pair',range:'close',angle:'bow',yaw:90,pitch:0,zoom:1,shiftX:0,shiftY:0,opacity:.38,tab:'cuts',bank:'upper',side:'starboard',blade:8};
const field=modelData['prow-height'];
const pCache=new Map(),pBase=new Map(),sectionCache=new Map();
const prRef=id('prMaster');prRef.addEventListener('load',prQueue);
let prowFrame=0;
const pNames={short:'Short bevel',early:'Early turn',original:'Existing cheek'};
const formNames={aft:'Cathedral breadth',forward:'Forward breadth',baseline:'Original taper'};
const viewNames={bow:'Head-on',top:'Above',low:'Low bow quarter',side:'Broadside overlay',free:'Free orbit'};
function retain(cache,key,val,limit){if(cache.size>=limit)cache.delete(cache.keys().next().value);cache.set(key,val);return val;}
function prModel(form,index,profile,reliefScale=1){
 const key=[form,index,profile,reliefScale].join('/');
 if(pCache.has(key))return pCache.get(key);
 const bk=form+'/'+index,base=pBase.get(bk)||retain(pBase,bk,buildModel(variants[index],470,pixels,form),3);
 const all=profile==='original'?base:makeProw(base,form,index,profile,field,reliefScale);
 return retain(pCache,key,{all,local:localProw(all),key},5);
}
function sceneSlots(){
 if(pr.mode==='forward')return [['aft',1,'early'],['forward',1,'original']];
 if(pr.mode==='solo')return [[pr.form,pr.beam,pr.treatment]];
 return [[pr.form,pr.beam,'short'],[pr.form,pr.beam,'early']];
}
function prQueue(){if(!prowFrame&&!pageP.hidden)prowFrame=requestAnimationFrame(()=>{prowFrame=0;prPaint();});}
function overlaySide(cv,ax,fit,zoom){
 if(!prRef.complete||!prRef.naturalWidth)return;
 const w=cv.width,h=cv.height,sz=Math.min(w*.85/(fit[1]-fit[0]),h*.84/(fit[3]-fit[2]))*zoom;
 const ox=w*(.5+pr.shiftX)-sz*(fit[0]+fit[1])/2,oy=h*(.5+pr.shiftY)+sz*(fit[2]+fit[3])/2;
 const a=project([1260,FOOT-296,0],ax),ctx=cv.getContext('2d');ctx.save();ctx.globalAlpha=pr.opacity;
 ctx.drawImage(prRef,ox+sz*a[0],oy-sz*a[1],662*sz,361*sz);ctx.restore();
}
function prPaint(){
 if(pageP.hidden||!pixels)return;
 const ax=axes(pr.yaw,pr.pitch),fit=pr.angle==='side'&&pr.range==='close'?sideFit():prowFit(ax,pr.range);
 sceneSlots().forEach(([f,i,t],n)=>{
  const model=prModel(f,i,t),cv=id('prCanvas'+n);
  renderShip(cv,pr.range==='whole'?model.all:model.local,pixels,ax,fit,pr.zoom,null,pr);
  if(pr.angle==='side')overlaySide(cv,ax,fit,pr.zoom);
 });
 if(pr.tab==='cuts')drawPSections();
}
function highlight(group,value){for(const el of pageP.querySelectorAll('[data-'+group+']'))el.setAttribute('aria-pressed',String(el.getAttribute('data-'+group)===value));}
function setPCamera(key){
 const [yaw,pitch]=prowCams[key];Object.assign(pr,{yaw,pitch,angle:key,zoom:1,shiftX:0,shiftY:0});syncP();
}
function displayProw(){hideUnder();hideST();
 design.hidden=true;beam.hidden=true;pageP.hidden=false;
 for(const a of [designTab,beamTab]){a.classList.remove('active');a.removeAttribute('aria-current');}
 prTab.classList.add('active');prTab.setAttribute('aria-current','page');window.scrollTo(0,0);prQueue();
}
prTab.onclick=displayProw;
function showCutFor(slot,x,target){
 const [f,i,t]=slot,model=prModel(f,i,t),key=model.key+'/'+x;
 const html=sectionCache.get(key)||retain(sectionCache,key,sliceMesh(model.local,x+.001),48);
 if(target.dataset.key!==key){target.innerHTML=html;target.dataset.key=key;}
}
function drawPSections(){
 const slots=sceneSlots();for(let j=0;j<2;j++){
  let [f,i,t]=slots[j]||slots[0];id('prSect'+j).hidden=j>=slots.length;
  if(j>=slots.length)continue;
  id('prCutName'+j).textContent=pNames[t]+' · '+formNames[f];
  for(let k=0;k<2;k++)showCutFor([f,i,t],prowStations[k],id('prSec'+j+k));
 }
}
function setPTab(tab){pr.tab=tab;for(const x of pageP.querySelectorAll('[data-ppanel]'))x.hidden=x.dataset.ppanel!==tab;highlight('ptab',tab);prQueue();}
function rootUpdate(){
 const upper=pr.bank==='upper',n=upper?17:18;pr.blade=Math.min(n-1,Math.max(0,pr.blade));
 id('prBlade').max=n;id('prBlade').value=pr.blade+1;id('prBladeOut').textContent=(pr.blade+1)+' / '+n;
 id('prRootSVG').innerHTML=rootMap(upper,pr.blade,pr.side==='port');
 const r=sailsAt(upper,pr.blade),pitch=(upper?293:313)/(n-1);
 id('prRootInfo').textContent='Socket '+(pr.blade+1)+' · '+Math.round((r.x-X0)*M).toLocaleString('en-US')+' m forward of the stern · '+(r.z*M).toFixed(1)+' m off center. Neighboring collars leave '+((pitch-r.w-2)*M).toFixed(1)+' m of rail visible between them.';
}
function syncP(){
 const fixed=pr.mode==='forward',slots=sceneSlots();
 id('prForm').value=fixed?'aft':pr.form;id('prBeam').value=fixed?1:pr.beam;id('prRange').value=pr.range;id('prMode').value=pr.mode;
 id('prForm').disabled=id('prBeam').disabled=fixed;
 for(const b of pageP.querySelectorAll('[data-profile]'))b.disabled=fixed;
 highlight('profile',fixed?'early':pr.treatment);highlight('pangle',pr.angle);
 id('prOverlay').hidden=pr.angle!=='side';id('prAlphaOut').textContent=Math.round(pr.opacity*100)+'%';
 pageP.classList.toggle('prSolo',slots.length===1);
 for(let n=0;n<2;n++){const shot=id('prShot'+n),slot=slots[n];shot.hidden=!slot;if(!slot)continue;
  const [form,i,profile]=slot;id('prName'+n).textContent=pNames[profile];
  id('prSpec'+n).textContent=formNames[form]+' · '+(i===1&&form!=='baseline'?345:Math.round(LENGTH*M*variants[i].fraction))+' m';
  shot.classList.toggle('prSelected',profile===(fixed?'early':pr.treatment));
 }
 id('prViewStatus').textContent=(viewNames[pr.angle]||'Free orbit')+' · '+(pr.range==='close'?'Prow detail':'Whole ship')+' · '+Math.round(pr.zoom*100)+'%';
 const f=fixed?'aft':pr.form,i=fixed?1:pr.beam;
 id('prHullDim').textContent=(2*prowHalf(f,i,1500)*M).toFixed(1)+' m';
 id('prOtherDim').textContent=fixed?' · Forward breadth '+(2*prowHalf('forward',1,1500)*M).toFixed(1)+' m':'';
 prQueue();
}
id('prForm').onchange=e=>{pr.form=e.target.value;syncP();};id('prBeam').onchange=e=>{pr.beam=Number(e.target.value);syncP();};
id('prMode').onchange=e=>{pr.mode=e.target.value;if(pr.mode==='forward'){setPCamera('bow');}else syncP();};
id('prRange').onchange=e=>{pr.range=e.target.value;resetStudyZoom(pr);syncP();};
for(const b of pageP.querySelectorAll('[data-profile]'))b.onclick=()=>{pr.treatment=b.dataset.profile;pr.mode='solo';syncP();};
for(const b of pageP.querySelectorAll('[data-pangle]'))b.onclick=()=>setPCamera(b.dataset.pangle);
for(const b of pageP.querySelectorAll('[data-ptab]'))b.onclick=()=>setPTab(b.dataset.ptab);
id('prAlpha').oninput=e=>{pr.opacity=Number(e.target.value)/100;syncP();};
id('prMinus').onclick=()=>{studyZoom(pr,1/1.25,.6,4);syncP();};id('prPlus').onclick=()=>{studyZoom(pr,1.25,.6,4);syncP();};id('prFit').onclick=()=>{resetStudyZoom(pr);syncP();};
function orbitP(dx,dy){pr.yaw=(pr.yaw+dx+360)%360;pr.pitch=amt(pr.pitch+dy,-90,90);pr.angle='free';syncP();}
for(const cv of [id('prCanvas0'),id('prCanvas1')]){
 studyWheel(cv,pr,.6,4,syncP);
 let drag=null;
 cv.onpointerdown=e=>{drag=[e.clientX,e.clientY];cv.setPointerCapture(e.pointerId);};
 cv.onpointermove=e=>{if(!drag)return;orbitP((drag[0]-e.clientX)*.40,(e.clientY-drag[1])*.36);drag=[e.clientX,e.clientY];};
 cv.onpointerup=cv.onpointercancel=cv.onlostpointercapture=()=>drag=null;
 cv.onkeydown=e=>{const k={ArrowLeft:()=>orbitP(-6,0),ArrowRight:()=>orbitP(6,0),ArrowUp:()=>orbitP(0,6),ArrowDown:()=>orbitP(0,-6),Home:()=>setPCamera('bow'),'+':()=>id('prPlus').click(),'-':()=>id('prMinus').click()}[e.key];if(k){e.preventDefault();k();}};
}
for(const b of pageP.querySelectorAll('[data-trace]'))b.onchange=()=>{id('prTrace'+b.dataset.trace).style.display=b.checked?'':'none';};
id('prRootBank').onchange=e=>{pr.bank=e.target.value;rootUpdate();};id('prRootSide').onchange=e=>{pr.side=e.target.value;rootUpdate();};
id('prBlade').oninput=e=>{pr.blade=Number(e.target.value)-1;rootUpdate();};
id('prCheckForward').onclick=()=>{pr.mode='forward';pr.range='close';setPCamera('bow');pageP.scrollIntoView({block:'start'});};
id('prCheckWhole').onclick=()=>{pr.range='whole';pr.mode='pair';pr.form='aft';pr.beam=1;setPCamera('low');pageP.scrollIntoView({block:'start'});};
for(const b of pageP.querySelectorAll('[data-pzoom]'))b.onclick=()=>{
 const copy=b.querySelector('svg,img').cloneNode(true);copy.removeAttribute('id');id('drBig').replaceChildren(copy);id('drBigTitle').textContent=b.getAttribute('aria-label');zoomDialog.showModal();
};
new ResizeObserver(prQueue).observe(id('prStage'));rootUpdate();highlight('ptab',pr.tab);syncP();


// Native drawing coordinates (sheet y increases down). The working file supplies M in metres/pixel.
const stJoin=515, stTop=353.8, stBottom=565.5;
const stTrace=[
 [0,539.75,544.5,549,560],[285,539.75,544.5,549,560],[292,539.5,544.5,548.75,560],[296,539,543.75,548.25,560],[298,537.5,543.25,548,560],[300,534.5,542.25,547.25,560],[302,530.75,540.5,546.5,560],[306,523.25,534.5,543.25,560],[310,516.25,527,537,559.5],[315,508,518,527.5,557.75],[320,500.75,509,517.75,554],[325,494.25,501,508.25,544.75],[330,487.5,494,500.75,534.25],[335,481.5,487.75,494,524],[340,475.25,481.5,487.25,513.75],[345,469.5,475,481,505.5],[350,464.25,469.5,475.5,498.25],[355,459,463.75,470,491.5],[360,454,459,465,485.25],[365,449.5,454.25,460,479.25],[370,445.5,450.5,455.5,473.75],[375,441.75,446.25,451.25,468.75],[380,438.25,442.75,447.5,464.75],[385,435,439.5,443.75,460.75],[390,432.25,436.25,441,457.5],[395,429.75,434.25,438.25,454.5],[400,427.75,432.25,436.5,451.5],[405,426,430.25,434.5,449],[410,424.5,428.5,432.25,447],[415,423.75,427.5,431.5,445.75],[420,423.5,426.75,430.75,444.5],[430,423.5,426.25,430.25,443.75],[515,423.5,426.25,430.25,443.75]
];
const stRake=[[353.8,224],[360,215],[385,186.3],[410,157],[435,127.5],[455,104],[475,80.5],[490,63],[509,41],[520,28.5],[528,20],[532,15.5],[536,11.5],[539,9.5],[542,7.5],[545,6.5],[548,6],[551,6],[554,6.5],[557,7.5],[560,9],[562,10.5],[564,13.5],[565.5,18]];
const stSections=stTrace[0].slice(1).map((_,i)=>stTrace.map(r=>[r[0],r[i+1]]));
const stBlackDepth=1.6/M,stReturn=15/M;
const stP=(x,y,z)=>[x,FOOT-y,z];
const stXY=(p)=>[p[0],FOOT-p[1],p[2]];
const stUpper=x=>at([[224,354],[344,353],[1150,352]],x);
const stLower=x=>at([[18,565],[200,565],[306,564],[336,587],[410,584],[515,582]],x);
const stHeightRefs=[stTop,539.75,544.5,549,560,stBottom];
function stAtSide(x,y){
 const shape=[stUpper(x),...stSections.map(s=>at(s,x)),stLower(x)];
 return at(stHeightRefs.map((v,i)=>[v,shape[i]]),y);
}
function stWidth(form,bi,x,y){
 const w=prowHalf(form,bi,x),top=stUpper(x),bottom=stLower(x);
 const orig=at([[top,.78],[top+12,1],[bottom-17,1],[bottom,.64]],y);
 const fy=at([[stTop,.80],[371,.92],[420,.99],[459,1],[560,1],[stBottom,.92]],y);
 const restore=amt((x-180)/180,0,1);
 return w*mix(fy,orig,restore);
}
function stPath(form,bi,kind,y,recess=0,shield='legacy'){
 const base=at(stRake,y),end=base+stReturn,w=stWidth(form,bi,end,y),breaker=.77;
 const aft=t=>base+stReturn*(kind==='flat'?Math.max(0,(t-breaker)/(1-breaker)):t);
 const sideXs=[46,65,90,122,160,180,200,224,236,250,275,285,...stTrace.map(p=>p[0]),336,360,410,450,485,515,...formTables[form].map(q=>q[0])];
 const sorted=[...new Set(sideXs.filter(v=>v>end+1e-5&&v<=stJoin))].sort((a,b)=>a-b);
 const wing=shield==='wing',stations=wing?[0,.17,.30,.39,.45,.49,.53,.56,.59,.62,.67,.70,breaker,.88,1]:[0,.24,.50,breaker,1];
 const star=stations.map(t=>{
  if(!wing){
   // Locally dish the inner sheet into the ship around the two lower drive
   // seats. Every fitted tile, pin and rib follows this same backing surface.
   // The outer return at the flank still meets the original raked profile.
   const z=t*w;
   const bed=shield==='wrap'&&kind==='flat'
    ? at([[376,0],[398,2],[420,9],[438,12],[452,8],[470,0]],y)
      *at([[0,.60],[31,.74],[58,1],[108,1],[144,.66],[194,0]],z)
      *at([[0,1],[.77,1],[1,0]],t) : 0;
   return {x:aft(t)+bed,z,y,side:false};
  }
  const c=at([[0,1],[.30,1],[.39,.98],[.45,.94],[.49,.81],[.53,.64],[.56,.44],[.59,.19],[.62,.06],[.67,0],[1,0]],t);
  const advance=at([[stTop,45],[390,62],[445,90],[500,120],[543,155],[stBottom,149]],y);
  const lift=at([[stTop,0],[420,2],[467,7],[507,20],[541,44],[stBottom,52]],y);
  const cutX=base+advance*c+(kind==='flat'?stReturn*Math.max(0,(t-breaker)/(1-breaker)):stReturn*Math.min(1,Math.abs(t-.67)/.33));
  return {x:cutX,z:t*w,y:y-lift*c,side:false,frac:t};});

 for(const x of sorted){
  const a=amt((x-end)/Math.max(1,250-end),0,1),Y=mix(y,stAtSide(x,y),a);
  star.push({x,z:stWidth(form,bi,x,Y),y:Y,side:true});
 }
 const chain=star.slice(1).reverse().map(p=>({...p,z:-p.z})).concat(star);
 // Offset the full polyline into the steel. A bisector miter preserves the normal
 // groove setback on both faces of every corner, including the center ridge.
 return chain.map((p,k)=>{
  const prev=chain[k?k-1:k],next=chain[Math.min(k+1,chain.length-1)];
  const normal=(a,b)=>{const dx=b.x-a.x,dz=b.z-a.z,h=Math.hypot(dx,dz)||1;return [dz/h,-dx/h];};
  let u=normal(prev,p),v=normal(p,next);if(!k)u=v;if(k===chain.length-1)v=u;
  const den=1+u[0]*v[0]+u[1]*v[1],depth=recess*amt((stJoin-p.x)/55,0,1)*(wing&&p.frac!==undefined?amt((p.frac-.47)/.07,0,1):1);
  return {...p,x:p.x+(u[0]+v[0])*depth/den,z:p.z+(u[1]+v[1])*depth/den};
 });
}
function clipSternTris(mesh,limit,below){
 const out=[];for(const t of mesh){
  const inside=p=>below?p[0]<=limit:p[0]>=limit;
  if(t.p.every(inside)){out.push(t);continue;}if(t.p.every(p=>!inside(p)))continue;
  const poly=[];for(let i=0;i<3;i++){const a=t.p[i],b=t.p[(i+1)%3],ia=inside(a),ib=inside(b);
   if(ia)poly.push(a);if(ia!==ib){const f=(limit-a[0])/(b[0]-a[0]);poly.push([limit,mix(a[1],b[1],f),mix(a[2],b[2],f)]);}
  }
  for(let i=1;i<poly.length-1;i++)out.push({...t,p:[poly[0],poly[i],poly[i+1]]});
 }return out;
}
function stMake(baseModel,form,bi,kind,shield='legacy'){
 const result=baseModel.filter(t=>t.group!=='armor'&&t.group!=='transom');
 result.push(...clipSternTris(baseModel.filter(t=>t.group==='armor'),stJoin,false));
 let solid=18000;
 function tri(a,b,c,color,group,paint=false,normalHint=[-1,0,0]){
  const u=b.map((v,i)=>v-a[i]),v=c.map((v,i)=>v-a[i]);
  let n=[u[1]*v[2]-u[2]*v[1],u[2]*v[0]-u[0]*v[2],u[0]*v[1]-u[1]*v[0]],h=Math.hypot(...n);if(h<1e-7)return;
  if(n.reduce((r,k,i)=>r+k*normalHint[i],0)<0)n=n.map(e=>-e);
  const diffuse=Math.max(0,(-.48*n[0]+.53*n[1]+.70*n[2])/h);
  result.push({p:[a,b,c],group,color,solid,paint,light:(paint?.90:.73)+diffuse*(paint?.20:.42),edge:0});
 }
 const quad=(a,b,c,d,...rest)=>{tri(a,b,c,...rest);tri(a,c,d,...rest);};
 const T=p=>stP(p.x,p.y,p.z);
 function pair(lo,hi,group,col){
  // Rows share matching samples even when the rake crosses a longitudinal station.
  const n=lo.length;for(let j=0;j<n-1;j++){
   const a=lo[j],b=lo[j+1],c=hi[j+1],d=hi[j];const sx=(a.x+b.x+c.x+d.x)*.25;
   const flank=(a.side||b.side)&&(c.side||d.side),sideSign=Math.sign(a.z+b.z+c.z+d.z);
   const useArt=flank&&(group==='stSteel'||(sx>36&&group!=='stRebate'));
   const core=shield==='wing'&&!flank&&[a,b,c,d].every(p=>p.frac!==undefined&&p.frac<=.49);
   quad(T(a),T(b),T(c),T(d),core?(group==='stSteel'?'#363c43':'#3b3d41'):col,core?'finShieldCore':group,core?false:useArt,flank?[0,.08,sideSign]:[-1,.2,sideSign*.20]);
  }
 }
 // Fixed station count with collapsing rings avoided by using normalized side spans.
 const ring=(y,depth)=>{
  const raw=stPath(form,bi,kind,y,depth,shield),m=(raw.length-1)/2,star=raw.slice(m);
  const cut=star.findIndex(p=>p.side),aft=star.slice(0,cut),beg=aft.at(-1),path=[beg,...star.slice(cut)];
  const stations=[...new Set([0,.07,.14,.22,.3,.4,.5,.58,.68,.8,.9,1])].map(f=>mix(beg.x,252,f));
  const fixed=[260,275,285,...stTrace.map(p=>p[0]).filter(x=>x>285),336,360,450,485,515];
  const xs=[...new Set([...stations.slice(1),...fixed])].sort((a,b)=>a-b);
  function interp(x){let k=1;while(k<path.length-1&&path[k].x<x)k++;const l=path[k-1],r=path[k],t=amt((x-l.x)/(r.x-l.x||1),0,1);return {x,y:mix(l.y,r.y,t),z:mix(l.z,r.z,t),side:true};}
  const half=aft.concat(xs.map(interp));return half.slice(1).reverse().map(p=>({...p,z:-p.z})).concat(half);
 };

 // Only the elevation is known. In the wing treatment the lower black-and-gold edge
 // is the outboard edge of a swept plate, carried on discrete roots beside a separate hull.
 if(shield==='wing'){
  const beam=prowHalf(form,bi,500)/200, half=x=>prowHalf(form,bi,x);
  const U=stRake.slice(0,stRake.findIndex(v=>v[1]===6)+1).map(([y,x])=>[x,y]).reverse();
  const L=stRake.slice(stRake.findLastIndex(v=>v[1]===6)).map(([y,x])=>[x,y]);
  const roof=x=>x<224?at(U,x):stUpper(x);
  const hem=x=>x<18?at(L,x):at(stSections[3],x)+at([[18,5.5],[285,5.5],[350,4],[420,2.4],[515,2.4]],x);
  const tspan=x=>at([[6,208],[33,205],[91,186],[162,158],[224,135],[280,147],[355,155],[430,161],[515,160]],x)*beam;
  const reach=x=>at([[6,208],[28,221],[92,240],[190,254],[271,255],[307,249],[365,231],[420,217],[468,205],[515,200]],x)*beam;
  const smooth=t=>{t=amt(t,0,1);return t*t*(3-2*t);};
  const sideZ=(x,y)=>{
   const v=amt((y-roof(x))/Math.max(.001,hem(x)-roof(x)),0,1);
   const sweep=Math.pow(v,.82);
   return mix(mix(tspan(x),reach(x),sweep),stWidth(form,bi,x,y),smooth((x-395)/120));
  };
  const thickness=(x,y)=>{
   const v=amt((y-roof(x))/Math.max(.001,hem(x)-roof(x)),0,1);
   const blade=mix(at([[6,6],[38,9],[115,16],[225,22],[312,23],[390,19],[515,12]],x),at([[6,5],[82,11],[260,13],[515,8]],x),v);
   return blade*beam;
  };
  const marks=[...new Set([6,6.5,7.5,9,10.5,13.5,15.5,18,24,32,42,59,75,95,117,140,165,186,205,224,235,253,266,280,294,305,338,357,383,407,445,468,487,503,515,...stTrace.map(row=>row[0]).filter(x=>x>=6&&x<=515)])].sort((a,b)=>a-b);
  const rowY=x=>{
   const top=roof(x),foot=hem(x),edge=stSections.map(ref=>amt(at(ref,x),top,foot));
   return [top,mix(top,edge[0],.33),mix(top,edge[0],.68),edge[0],edge[1],edge[2],edge[3],foot];
  };
  const bands=['stSteel','stSteel','stSteel','stLip','stGroove','stBand','stSteel'];
  const colors=['#272c38','#272b37','#262a34','#d6b575','#25262b','#9c7950','#36363a'];
  const inner=['#383e48','#333942','#31363d','#b09463','#20252c','#806442','#303139'];
  const handed=(x,y,z,sg)=>stP(x,y,sg*z);
  // The broadside face, its inner skin and the exposed edge returns all use the same outline.
  // The width of the casing increases toward the root and tapers at the swept tip.
  for(const sg of [-1,1]){
   const first=result.length;
   let last=null;solid++;
   for(const x of marks){
    const ys=rowY(x),out=ys.map((y,j)=>handed(x,y,sideZ(x,y)-(j===5?1.15*beam:0),sg));
    const ins=ys.map(y=>handed(x,y,sideZ(x,y)-thickness(x,y),sg));
    if(last){
     for(let j=0;j<7;j++){
      quad(last.out[j],out[j],out[j+1],last.out[j+1],colors[j],bands[j],j!==4,[0,.12,sg]);
      quad(last.ins[j+1],ins[j+1],ins[j],last.ins[j],inner[j],bands[j],false,[0,-.3,-sg]);
     }
     quad(last.ins[0],ins[0],out[0],last.out[0],'#4d515b','stSteel',false,[0,1,0]);
     quad(last.out[7],out[7],ins[7],last.ins[7],'#866d4d','stBand',false,[0,-1,0]);
    }
    if(!last||x===stJoin)for(let j=0;j<7;j++)quad(ins[j],out[j],out[j+1],ins[j+1],colors[j],bands[j],false,[x===stJoin?1:-1,0,0]);
    last={out,ins};
   }
   // Internal stiffeners are on the inboard face. They follow the plate camber and
   // stop short of the bright edge, which remains one uninterrupted molding.
   for(const [x0,x1,v,wide] of [[50,435,.32,4.0],[110,458,.72,3.2]]){
    let prev=null;solid++;
    for(let x=x0;;x=Math.min(x+9,x1)){
     const y=mix(roof(x),at(stSections[0],x),v),d=4.6*beam;
     const r=[[-wide,1],[-wide*.50,-d],[wide*.50,-d],[wide,1]].map(([dy,z])=>handed(x,y+dy,sideZ(x,y+dy)-thickness(x,y+dy)+z,sg));
     if(prev)for(let i=0;i<4;i++){const j=(i+1)%4;quad(prev[i],prev[j],r[j],r[i],i===1?'#666253':'#424851','artShield',false,[0,-.42,-sg]);}
     if(!prev||x===x1)quad(r[0],r[1],r[2],r[3],'#383c40','artShield');
     prev=r;if(x===x1)break;
    }
   }
   for(let i=first;i<result.length;i++){result[i].section='tail';result[i].wingBlade=sg;result[i].assembly='armor-wing';}
  }

  // The ship's stern narrows below the engine bed. Its sloped aft face remains
  // forward of all three exhaust mouths. The forward ring meets the intact hull at station 515.
  const coreStart=result.length;
  const coreStations=[151,166,183,207,225,238,250,265,288,316,345,375,411,449,482,503,515];
  const coreUpper=x=>at([[151,504],[166,482],[183,469],[207,460],[225,445],[238,397],[250,354],[515,stUpper(stJoin)]],x);
  const coreLower=x=>at([[151,529],[166,545],[225,559],[284,565],[336,579],[412,584],[515,stLower(stJoin)]],x);
  const coreW=x=>Math.min(half(x)*.94,at([[151,54],[180,71],[225,99],[280,115],[342,126],[406,143],[485,168],[515,200]],x)*beam);
  const coreOutside=(x,y)=>{
   const t=coreUpper(x),b=coreLower(x);
   const base=coreW(x)*at([[t,.78],[t+Math.min(12,(b-t)*.14),1],[b-Math.min(17,(b-t)*.19),1],[b,.62]],y);
   const atFlank=stWidth(form,bi,x,y),outline=hem(x);
   // The illustrated lower machinery remains further outboard than the recessed
   // pressure wall immediately behind the wing. The forward joint sits beneath its root.
   const lowerRestore=smooth((x-284)/65)*smooth((y-outline-1)/17);
   const upperWidth=Math.min(mix(base,atFlank,smooth((x-394)/121)),sideZ(x,y)-thickness(x,y)-8*beam);
   return mix(upperWidth,atFlank,lowerRestore);
  };
  const pos=(x,y,sg)=>handed(x,y,coreOutside(x,y),sg);
  let old=null;solid++;
  for(const x of coreStations){
   const t=coreUpper(x),b=coreLower(x),a=t+Math.min(12,(b-t)*.14),e=b-Math.min(17,(b-t)*.19);
   const cut=amt(hem(x)+.5,a,e);
   const heights=[t,a,amt(382,a,cut),amt(418,a,cut),cut,amt(cut+20,cut,e),amt(540,cut,e),e,b].sort((l,r)=>l-r);
   const q=heights.map(y=>pos(x,y,1)),p=heights.map(y=>pos(x,y,-1));
   if(old){
    for(const [s,l,r] of [[1,old.q,q],[-1,old.p,p]])for(let j=0;j<r.length-1;j++){
     const by=FOOT-(r[j][1]+l[j][1]+r[j+1][1]+l[j+1][1])*.25;
     const exposed=x>305&&by>hem((x+old.x)*.5)+.75;
     quad(l[j],r[j],r[j+1],l[j+1],j===0?'#4c5158':j===7?'#46494b':'#383f48','finShieldCore',exposed,[0,.06,s]);}
    quad(old.p[0],p[0],q[0],old.q[0],'#454b50','finShieldCore',false,[0,1,0]);
    quad(old.q.at(-1),q.at(-1),p.at(-1),old.p.at(-1),'#343b44','finShieldCore',false,[0,-1,0]);
   }
   if(!old)for(let j=0;j<q.length-1;j++)quad(q[j],p[j],p[j+1],q[j+1],'#393f47','finShieldCore',false,[-1,0,0]);
   if(x===stJoin){
    for(let j=0;j<q.length-1;j++)for(const sign of [-1,1]){
     const a=heights[j],b=heights[j+1];
     quad(pos(x,a,sign),handed(x,a,stWidth(form,bi,x,a),sign),handed(x,b,stWidth(form,bi,x,b),sign),pos(x,b,sign),'#383c42','finShieldCore',false,[-1,0,0]);
    }
   }
   old={q,p,x};
  }
  // Recessed cooling grilles fill two raked faces of the pressure hull below the drives.
  // Each is clipped to the transom and follows the changes of slope at its stations.
  for(const [x0,x1] of [[167,183],[185,205],[208,224]])for(const sign of [-1,1]){
   const layer=(x,v,offset)=>handed(x,coreUpper(x)-offset,coreOutside(x,coreUpper(x))*(.12+.67*v),sign);
   const outline=[[x0+1.4,0],[x1-1.6,0],[x1,.10],[x1,.86],[x1-1.6,1],[x0+1.4,1],[x0,.90],[x0,.10]];
   const ring=(inset,offset)=>outline.map(([x,v])=>layer(mix(x,(x0+x1)*.5,inset),mix(v,.5,inset),offset));
   const rim=ring(0,1.4),opening=ring(.11,1.5),well=ring(.11,.60);solid++;
   for(let j=0;j<8;j++){const k=(j+1)%8;quad(rim[j],rim[k],opening[k],opening[j],'#706b5d','finShieldCore',false,[-.6,.8,0]);quad(opening[j],opening[k],well[k],well[j],'#252a2e','finShieldCore',false,[-1,.5,0]);}
   for(let j=1;j<7;j++)tri(well[0],well[j],well[j+1],'#232930','finShieldCore',false,[-1,.5,0]);
   for(let j=1;j<6;j++){
    const v=j/6;quad(layer(x0+2,v-.025,.85),layer(x1-2,v-.025,.85),layer(x1-2,v+.025,1.6),layer(x0+2,v+.025,1.6),'#555a5d','finShieldCore',false,[-1,.3,0]);
   }
  }
  for(let i=coreStart;i<result.length;i++)result[i].wingCore=true;
  // Separate brackets carry the two armor blades. Their chamfered upper and lower
  // feet penetrate the two skins; the longitudinal bays between brackets stay open.
  for(const sg of [-1,1])for(const [x,off,v,drop,width] of [[241,-38,.48,17,12],[310,-28,.58,23,15],[384,-16,.52,15,12]]){
   const rootX=x+off,wingY=mix(roof(rootX),hem(rootX),v),hullY=wingY-drop;
   const z0=coreOutside(x,hullY)-3*beam,z1=sideZ(rootX,wingY)-thickness(rootX,wingY)+1.5*beam;
   const partStart=result.length;
   const ring=(f,r,h)=>{const xx=mix(x,rootX,f),yy=mix(hullY,wingY,f),zz=mix(z0,z1,f);
    return [[-r,-h*.6],[-r*.76,-h],[r*.76,-h],[r,-h*.6],[r,h*.60],[r*.76,h],[-r*.76,h],[-r,h*.60]].map(([dx,dy])=>handed(xx+dx,yy+dy,zz,sg));};
   const path=[[0,width+4,13],[.13,width+4,13],[.19,width,9.1],[.34,width*.67,7.5],[.72,width*.67,7.5],[.82,width,9],[.90,width+3.6,12],[1,width+3.6,12]];
   let prev=null;solid++;
   for(const [f,r,h] of path){
    const row=ring(f,r,h);
    if(prev)for(let j=0;j<8;j++){const n=(j+1)%8;
     quad(prev[j],prev[n],row[n],row[j],(f===.19||f===.90)?'#8a795b':(j===1?'#62646a':j===5?'#343941':'#4c5158'),'artShield',false,[0,j===5?-1:1,sg*.2]);
    }
    if(!prev||f===1)for(let j=1;j<7;j++)tri(row[0],row[j],row[j+1],'#383e47','artShield');
    prev=row;
   }
   for(let i=partStart;i<result.length;i++){result[i].section='tail';result[i].assembly='armor-wing';}
  }
 }

 else {
 const beltStart=result.length;
 const top=stUpper(stJoin),bottom=stLower(stJoin);
 const joinInverse=y=>{const vals=[top,...stSections.map(s=>at(s,stJoin)),bottom];return at(vals.map((v,i)=>[v,stHeightRefs[i]]),y);};
 let ys=[...new Set([stTop,joinInverse(top+12),366,376,390,410,432,455,475,490,509,520,528,532,536,539,539.75,541,544.5,548,549,551,554,557,560,562,564,565.5,joinInverse(bottom-17)])].sort((a,b)=>a-b);
 let prev=null,prevDepth=0;
 for(let k=0;k<ys.length-1;k++){
  const y0=ys[k],y1=ys[k+1],mid=(y0+y1)/2;
  const [group,col,depth]=mid<539.75?['stSteel','#28313c',0]:mid<544.5?['stLip',mid<541?'#e9cb80':'#c6a35e',0]:mid<549?['stGroove','#1b2025',stBlackDepth]:mid<560?['stBand',mid<551?'#ad8a50':'#907042',0]:['stSteel','#29313a',0];
  const upper=ring(y0,depth),lower=ring(y1,depth);
  if(prev&&depth!==prevDepth)pair(prev,upper,'stRebate','#332e27');
  pair(upper,lower,group,col);prev=lower;prevDepth=depth;
 }
 for(const [y,sg,color] of [[stTop,1,'#303946'],[stBottom,-1,'#333d49']]){
  const row=ring(y,0),m=(row.length-1)/2;
  if(shield==='wing'){
   // Cap the concave wing outline with transverse strips. The aft edge follows both inner returns.
   const aft=row.slice(m).filter(p=>!p.side),tail=row.slice(m).filter(p=>p.side),last=aft.at(-1),xAnchor=Math.max(last.x+2,...aft.map(p=>p.x))+3;
   for(const sign of [-1,1])for(let j=1;j<aft.length;j++){const a=aft[j-1],b=aft[j];quad(stP(a.x,a.y,sign*a.z),stP(b.x,b.y,sign*b.z),stP(xAnchor,y,sign*b.z),stP(xAnchor,y,sign*a.z),color,'stSteel',false,[0,sg,0]);}
   const line=[{x:xAnchor,y,z:last.z},...tail.filter(p=>p.x>xAnchor)];for(let j=1;j<line.length;j++){const a=line[j-1],b=line[j];quad(stP(a.x,a.y,a.z),stP(b.x,b.y,b.z),stP(b.x,b.y,-b.z),stP(a.x,a.y,-a.z),color,'stSteel',false,[0,sg,0]);}
   for(const sign of [-1,1]){const edge=[last,...tail.filter(p=>p.x<xAnchor),{x:xAnchor,y,z:last.z}];for(let j=1;j+1<edge.length;j++)tri(stP(edge[0].x,y,sign*edge[0].z),stP(edge[j].x,y,sign*edge[j].z),stP(edge[j+1].x,y,sign*edge[j+1].z),color,'stSteel',false,[0,sg,0]);}
  }else for(let j=0;j<m;j++)quad(T(row[m+j]),T(row[m+j+1]),T(row[m-j-1]),T(row[m-j]),color,'stSteel',false,[0,sg,0]);
 }

 if(shield==='wrap')for(let i=beltStart;i<result.length;i++)result[i].assembly='armor-wing';
 }
 // All three drive axes run along X. Dimensions are in original broadside pixels.
 // The side view superimposes the two outboard engines. The mouth stays round
 // while its bronze casting has planar faces and a short, reverse-tapered shoulder.
 // The shared bulkhead sits past the blind ends. Its top and bottom rails
 // tie into the aft deck and shield core; neither crosses an exhaust opening.

 const mountStart=result.length;
 // Keep the source elevation and lateral spacing as the reference for every interface.
 const drives=[
  {face:92,y:382,z:0,radius:59,key:'main-drive'},
  {face:94,y:425,z:-84,radius:40,key:'aux-port'},
  {face:94,y:425,z:84,radius:40,key:'aux-starboard'}
 ];
 const bedMaterial='#25272b',socketMaterial='#524b40';
 const bedRing=(x,top,bottom,w)=>[[.72*w,top],[w,top+22],[w,bottom-17],[.78*w,bottom],[-.78*w,bottom],[-w,bottom-17],[-w,top+22],[-.72*w,top]].map(([z,y])=>stP(x,y,z));
 const rack=[bedRing(166,328,462,115),bedRing(183,315,470,119),bedRing(250,326,472,109)];
 const circle=(x,y,z,r,n=36,offset=0)=>Array.from({length:n},(_,i)=>{
  const a=offset+2*Math.PI*i/n;return stP(x,y+r*Math.sin(a),z+r*Math.cos(a));
 });
 const join=(a,b,finish,g='stHousing')=>{
  for(let i=0;i<a.length;i++){const j=(i+1)%a.length,c=typeof finish==='function'?finish(i):finish;
   quad(a[i],a[j],b[j],b[i],c,g,false,[-1,(a[i][1]-a[(i+a.length/2)%a.length][1]),a[i][2]-a[(i+a.length/2)%a.length][2]]);}
 };
 const seal=(ring,color,forward=true)=>{const n=[forward?1:-1,0,0];
  for(let j=1;j+1<ring.length;j++)tri(ring[0],ring[j],ring[j+1],color,'stHousing',false,n);
 };
 for(let k=1;k<rack.length;k++)join(rack[k-1],rack[k],i=>i%2?'#373b42':'#484a50');
 seal(rack.at(-1),'#43474b');
 // Split the aft diaphragm at the outer polygon and all three hole extrema.
 // Between successive levels each boundary is a straight edge; paired crossings
 // give the solid web on either side of each opening with no face across its mouth.
 const holes=drives.map(d=>circle(166,d.y,d.z,d.radius*.60+2.1));
 const rings=[rack[0],...holes],levels=Array.from(new Set(rings.flatMap(poly=>poly.map(p=>Math.round(p[1]*1e7)/1e7)))).sort((a,b)=>a-b);
 for(let k=1;k<levels.length;k++){
  const y0=levels[k-1],y1=levels[k],ym=(y0+y1)*.5,edges=[];
  for(const poly of rings)for(let j=0;j<poly.length;j++){
   const a=poly[j],b=poly[(j+1)%poly.length];if((a[1]>ym)===(b[1]>ym))continue;
   const Z=y=>mix(a[2],b[2],(y-a[1])/(b[1]-a[1]));
   edges.push([Z(ym),Z(y0),Z(y1)]);
  }
  edges.sort((a,b)=>a[0]-b[0]);for(let j=0;j+1<edges.length;j+=2){
   const l=edges[j],r=edges[j+1];quad([166,y0,l[1]],[166,y0,r[1]],[166,y1,r[2]],[166,y1,l[2]],bedMaterial,'stHousing');
  }
 }
 for(const d of drives){
  const bore=.60*d.radius+2.1,stop=d.face+1.90*d.radius+4.7,roll=(x,r)=>circle(x,d.y,d.z,r);
  let a=roll(166,bore);for(const [x,r,col] of [
   [164.5,bore+.30,'#655b4a'],[164.5,bore+3.6,'#aa8b60'],[166,bore+4.5,'#6b5c47']
  ]){const b=roll(x,r);join(a,b,col);a=b;}
  a=roll(166,bore);for(const [x,r,col] of [[169,bore-.15,'#716453'],[172,bore-.2,'#34373c'],[stop,bore+.85,'#2b3035']]){
   const b=roll(x,r);join(a,b,col);a=b;
  }
  const base=roll(stop,bore*.63);join(a,base,'#44494d');seal(base,'#353c40',false);
 }
 // Removable forward keeper with a stepped gasket and physically modelled fasteners.
 let lastKeeper=rack.at(-1);
 for(const [x,t,b,w,col] of [[250.4,330,468,105,'#282d32'],[251.6,332,467,104,'#827459'],[252.5,335,464,101,'#454a4e']]){
  const row=bedRing(x,t,b,w);join(lastKeeper,row,col);lastKeeper=row;
 }
 seal(lastKeeper,'#44494c');
 for(const z of [-86,-52,52,86])for(const yy of [351,447]){
  const a=circle(252.45,yy,z,2.45,6),b=circle(253.6,yy,z,2.08,6);
  join(a,b,'#5a5143');seal(b,'#9b8864');
 }
 // Two side castings stiffen the chamber wall between the aft web and forward keeper.
 const sideWidth=x=>at([[166,115],[183,119],[250,109]],x);
 const wallPlate=(plan,sg)=>{
  const center=plan.reduce((s,p)=>[s[0]+p[0]/plan.length,s[1]+p[1]/plan.length],[0,0]);
  let a;
  for(const [scale,raise,col] of [[1,0,'#363b40'],[.97,.90,'#736650'],[.83,1.10,'#535759'],[.79,.8,'#9a825c']]){
   const b=plan.map(([X,Y])=>{const x=mix(center[0],X,scale),y=mix(center[1],Y,scale);return stP(x,y,sg*(sideWidth(x)+raise));});
   if(a)join(a,b,col);a=b;
  }
  seal(a,'#3b4146');
 };
 for(const sg of [-1,1]){
  wallPlate([[185,366],[189,356],[201,353],[206,357],[206,428],[201,435],[188,438],[185,434]],sg);
  wallPlate([[211,357],[215,352],[238,354],[244,361],[244,433],[239,439],[215,435],[211,427]],sg);
 }
 const keeper=(x,w,y0,y1,ch)=>[[w-ch,y0],[w,y0+ch],[w,y1-ch],[w-ch,y1],[-w+ch,y1],[-w,y1-ch],[-w,y0+ch],[-w+ch,y0]].map(([z,y])=>stP(x,y,z));
 let hatch=keeper(252.45,48,355,439,7);
 for(const [x,w,t,b,c] of [[253.5,47,356,438,'#272d32'],[255,45.8,357.3,436.8,'#857357'],[255.8,43.2,360,434,'#545a5c']]){
  const next=keeper(x,w,t,b,6);join(hatch,next,c);hatch=next;
 }
 seal(hatch,'#444a4d');
 for(const yy of [377,388,399,410]){const a=keeper(255.75,28,yy,yy+3,1),b=keeper(257,27.6,yy+.25,yy+2.4,.85);join(a,b,'#232a30');seal(b,'#767269');}
 function driveBrace(stations,sign,w,color){
  // Beveled beams have a finite cross-section in every view, including underneath.
  const centers=stations.map(([x,y,z])=>stP(x,y,sign*z));
  const normal=v=>{const h=Math.hypot(...v);return v.map(u=>u/h);};
  const cross=(u,v)=>[u[1]*v[2]-u[2]*v[1],u[2]*v[0]-u[0]*v[2],u[0]*v[1]-u[1]*v[0]];
  const profile=[[-1,-.54],[-.62,-.85],[.62,-.85],[1,-.54],[1,.54],[.62,.85],[-.62,.85],[-1,.54]];
  const rows=centers.map((p,i)=>{
   const before=centers[Math.max(0,i-1)],after=centers[Math.min(centers.length-1,i+1)],axis=normal(after.map((v,k)=>v-before[k]));
   const side=normal(cross(axis,[0,0,1])),up=cross(axis,side);
   return profile.map(([u,v])=>p.map((c,k)=>c+w*(u*side[k]+v*up[k])));
  });
  solid++;
  for(let j=1;j<rows.length;j++)join(rows[j-1],rows[j],i=>i===1||i===5?color:'#3d4247');
  seal(rows[0],color,false);seal(rows.at(-1),color);
 }
 for(const sign of [-1,1]){
  driveBrace([[208,319,54],[199,331,57],[193,343,64],[182,358,71],[177,374,76]],sign,3.9,'#524a3f');
  driveBrace([[217,327,65],[207,340,70],[195,349,77],[190,365,81],[186,380,85]],sign,2.7,'#53483b');
  driveBrace([[182,465,64],[155,450,70],[139,442,79]],sign,4.1,'#545459');
 }
 for(let i=mountStart;i<result.length;i++){
  const face=result[i];face.section='tail';face.assembly='engine-bed';
  // The black rear diaphragm seats farther inside the engine room. The forward
  // keeper and the steel brackets attached to the hull stay at their stations.
  face.p=face.p.map(([x,h,z])=>[x+20*amt((248-x)/65,0,1),h,z]);
 }

 // Cast nacelles have three different transverse sections. The long body has
 // broad planes, the removable guard has twelve jaws, and the hot liner is round.
 const steps=12,angleCount=12*steps,tau=2*Math.PI;
 const angles=Array.from({length:angleCount},(_,i)=>tau*i/angleCount);
 const blend=(lo,hi,v)=>amt((v-lo)/(hi-lo),0,1);
 const shoulderRad=(a,n)=>{const period=tau/n,off=(a+tau+.5*period)%period-.5*period;return 1/Math.cos(off);};
 const matingStations=[[94,0],[108,0],[112,-.7],[118,-.7],[123,2.4],[133,2.4],[140,-1.6],[149,-1.6],[156,.4],[164,0],[184,0]];
 for(const drive of drives.filter(d=>d.z>=0)){
  const driveStart=result.length;solid++;
  const {face:x0,y:cy,z:cz,radius:r}=drive;
  const socketDepth=(208-x0)/r,stationByPoint=new WeakMap();
  // d is axial distance from the lip in radii. All outlets have a rolled dark
  // metal lip at one station. The two shoulders step forward behind that lip.
  // Profile order is continuous from the inboard installation to the throat.
  const courses=[
   [1.90+(cz===0?20:46)/r,.60,1,'#343536'],[socketDepth-.04,.60,1,'#403c37'],
   [socketDepth-.12,.76,1,'#514234'],[socketDepth-.23,.92,1,'#6f5038'],
   [socketDepth-.34,.988,1,'#946940'],[.83,1.005,1,'#9d7147'],
   [.526,1.005,1,'#916942'],[.508,1.002,1,'#4e372a'],[.49,.979,1,'#2c2825'],
   [.462,.979,1,'#3c2e23'],[.444,1.027,1,'#9c734a'],[.423,1.055,1,'#b38c5c'],
   [.292,1.055,1,'#b38757'],[.270,1.042,1,'#b99160'],[.218,.951,1,'#705238'],
   [.195,.94,1,'#493925'],[.174,.941,1,'#493b2d'],[.154,.984,1,'#8b6946'],
   [.132,.989,1,'#ac8252'],[.072,.989,1,'#ac8051'],[.035,.958,1,'#be9764'],
   [.020,.921,1,'#8c6a4b'],
   [.010,.906,0,'#493a2a'],[-.017,.887,0,'#675647'],[-.032,.868,0,'#393738'],
   [-.032,.849,0,'#232427'],[-.018,.837,0,'#463c35'],[.010,.833,0,'#605346'],
   [.054,.831,0,'#59483b'],[.097,.826,0,'#473e3a'],[.16,.802,0,'#443739'],
   [.245,.753,0,'#393034'],[.34,.680,0,'#322d31'],[.49,.550,0,'#282830'],
   [.63,.426,0,'#25262e'],[.758,.296,0,'#1c2229'],[.868,.181,0,'#141b22'],
   [.939,.092,0,'#13191f'],[.959,.038,0,'#212830']
  ];
  const rings=[];
  for(const [depth,scale,cast,col] of courses){
   const old=rings.at(-1);
   if(old&&old[2]&&cast){
    for(const [x] of [...matingStations].reverse()){
     const d=(x-x0)/r;
     if(d<old[0]-1e-6&&d>depth+1e-6)
      rings.push([d,mix(scale,old[1],(d-depth)/(old[0]-depth)),cast,col]);
    }
   }
   rings.push([depth,scale,cast,col]);
  }
  function driveRing(d,scale,cast){
   return angles.map(a=>{
    const ny=Math.sin(a),nz=Math.cos(a),unit=a*12/tau+.5,within=unit-Math.floor(unit);
    const corner=Math.min(within,1-within),atSeam=1-blend(0,.095,corner);
    let x=x0+d*r,rad=r*scale,lift=0;
    if(cast){
     // The flats of the main sleeve run uninterrupted inboard. Behind the
     // guard the main case and two smaller cases meet at complementary,
     // staggered sloping flats. A real seam follows the change of section.
     const g=shoulderRad(a,12);
     const box=Math.min(1.004/Math.max(.001,Math.abs(ny)),1.028/Math.max(.001,Math.abs(nz)),1.422/(Math.abs(ny)+Math.abs(nz)));
     const toCase=blend(.266,.505,d)*(1-blend(socketDepth-.32,socketDepth-.06,d));
     const toRound=blend(socketDepth-.25,socketDepth-.05,d);
     rad*=mix(mix(g,box,toCase),1,toRound);
     const crown=at([[.015,0],[.070,.13],[.155,.22],[.220,.46],[.270,.98],[.34,1],[.44,1],[.49,.86],[.72,.81],[socketDepth-.32,.81],[socketDepth-.08,0]],d);
     lift=(cz===0?9.2:7.5)*crown*blend(-.12,.83,-ny);
     const guard=blend(.021,.074,d)*(1-blend(.145,.198,d));
     const carrier=blend(.215,.286,d)*(1-blend(.430,.478,d));
     rad-=r*atSeam*(.027*guard+.007*carrier);
     // Each front guard has an angular nose. The rear heel is a much broader
     // unbroken shoulder. On the underside the bronze guard recedes slightly
     // behind the dark bezel, as it does in the rear-quarter painting.
     const underside=blend(-.08,.93,ny);
     const nose=1-blend(.027,.213,d);
     const tooth=nz>=0?1-within:within;
     const rake=at([[.02,.69],[.035,1],[.072,1],[.132,.77],[.174,.20],[.197,0]],d)*(d<.198?1:0);
     rad+=r*.038*guard*(.52-tooth);
     x+=r*(nose*(.121*underside+.020)+rake*(.048-.111*tooth));
     for(const mate of drives){
      if(mate===drive||mate.z*cz<0)continue;
      const dy=mate.y-cy,dz=mate.z-cz,dist=Math.hypot(dy,dz),dot=(ny*dy+nz*dz)/dist;
      if(dot<.68)continue;
      const limit=(dist+r-mate.radius)*.5-.55+(cz===0?1:-1)*at(matingStations,x);
      const plane=limit/dot,seat=blend(101,118,x)*(1-blend(159,184,x));
      const fill=blend(.69,.94,dot)*seat;
      rad=Math.min(plane,rad+Math.max(0,plane-rad)*fill);
     }
    }else{
     // Flutes are shallow facets pressed into the lining. They die down before
     // the throat. The front rolled lip remains a clean, continuous dark circle.
     const flute=.5+.5*Math.cos(48*a);
     rad-=r*.0064*flute*blend(.050,.15,d)*(1-blend(.67,.95,d));
    }
    const point=stP(x,cy+ny*rad-lift,cz+nz*rad);stationByPoint.set(point,d);return point;
   });
  }
  let prev=null;
  for(const [d,scale,cast,col] of rings){
   const row=driveRing(d,scale,cast);
   if(!prev){for(let j=1;j+1<row.length;j++)tri(row[0],row[j],row[j+1],col,'stHousing');}
   else for(let i=0;i<row.length;i++){
    const j=(i+1)%row.length,mid=angles[i]+Math.PI/row.length,flip=cast?1:-1,begin=result.length;
    quad(prev[i],prev[j],row[j],row[i],col,cast?'stHousing':'stWell',false,[0,-flip*Math.sin(mid),flip*Math.cos(mid)]);
    for(let k=begin;k<result.length;k++){
     const f=result[k];
     f.driveDepth=f.p.map(p=>stationByPoint.get(p));
     if(cast&&d<socketDepth-.1)f.driveSurface=1;
     else if(!cast&&d>=.054)f.driveSurface=2;
    }
   }
   prev=row;
  }
  const blind=stP(x0+r*.966,cy,cz);
  for(let j=0;j<prev.length;j++)tri(prev[j],prev[(j+1)%prev.length],blind,'#20272e','stBack');
  const throat=(d,scale)=>circle(x0+d*r,cy,cz,r*scale,48);
  let pilotRim=throat(.965,.037);
  for(const [d,scale,col] of [[.761,.045,'#14191d'],[.689,.073,'#1e262a'],[.670,.095,'#151c22'],[.655,.095,'#182329']]){
   const row=throat(d,scale);join(pilotRim,row,col,'stBack');pilotRim=row;
  }
  const lightStart=result.length,lightCenter=stP(x0+r*.655,cy,cz);
  for(let j=0;j<pilotRim.length;j++)tri(pilotRim[j],pilotRim[(j+1)%pilotRim.length],lightCenter,'#7994ab','stBack',false,[-1,0,0]);
  for(let j=lightStart;j<result.length;j++)result[j].driveSurface=3;
  if(cz>0){
   // The inboard half of the auxiliary's roof keys into the main casting.
   // Two offsets in its plan carry the saddle around the return pipes.
   const shoulder=[
    [114,0,0],[120,.35,0],[132,1.02,-1],[139,1.22,-1],[148,.99,-1],
    [154,.92,3.5],[157,.92,3.5],[163,1.65,-3],[181,1.73,-3],[194,.72,-3],[199,.12,-3]
   ];
   let prior;
   for(const [x,height,shift] of shoulder){
    const top=cy-1.14*r;
    const points=[[-.83,10],[-.75,-1.0*height],[-.53,-6.2*height],[-.47,-6.8*height],
     [-.31,-6.8*height],[-.27,-6.1*height],[-.18,-2.9*height],[-.12,-2.3*height],
     [-.105,.5],[-.08,4.5]];
    const row=points.map(([z,dy])=>stP(x,top+dy,cz+z*r+shift));
    if(prior){const colors=['#302a25','#58412d','#967143','#926c46','#bc956b','#775336','#6d5039','#291f19','#332921','#45382d'];
     for(let i=0;i<row.length;i++){
      const k=(i+1)%row.length,start=result.length;
      quad(prior[i],prior[k],row[k],row[i],colors[i],'stHousing',false,[0,.7,.7]);
      if(i===3||i===5)for(let j=start;j<result.length;j++){const f=result[j];f.driveSurface=1;
       f.driveDepth=f.p.map(p=>(p[0]-x0)/r);}
     }
    }
    else seal(row,'#674d34',false);
    prior=row;
   }
   seal(prior,'#554330');
  }
  const keeperStart=result.length;
  // Forward end of the removable drive. The exhaust well ends at the opposite end.
  // These flanges, longitudinal ribs and the terminal coupling occupy the shared socket.
  const collar=(d,s,n=36)=>circle(x0+d*r,cy,cz,s*r,n);
  for(const d of [1.27,1.68]){
   let a=collar(d,.595);
   for(const [dd,rr,c] of [[.016,.624,'#625a49'],[.042,.624,'#978365'],[.058,.597,'#443e37']]){
    const b=collar(d+dd,rr);join(a,b,c);a=b;
   }
  }
  for(let i=0;i<8;i++){
   const angle=Math.PI*i/4,point=(d,s,delta)=>stP(x0+d*r,cy+(s*r)*Math.sin(angle+delta),cz+(s*r)*Math.cos(angle+delta));
   const rows=[[1.33,.614],[1.39,.626],[1.62,.626],[1.68,.614]].map(([d,s])=>
    [point(d,.57,-.065),point(d,s,-.040),point(d,s,.040),point(d,.57,.065)]);
   for(let j=1;j<rows.length;j++)for(let k=0;k<4;k++){const n=(k+1)%4;
    quad(rows[j-1][k],rows[j-1][n],rows[j][n],rows[j][k],k===1?'#71634e':'#404449','stHousing');}
   seal(rows[0],'#484741',false);seal(rows.at(-1),'#484741');
  }
  let capRing=collar(1.899,.565);for(const [d,s,c] of [
   [1.91,.557,'#85765c'],[1.92,.475,'#464b4d'],[1.916,.418,'#a18a65'],[1.939,.381,'#252d32'],
   [1.939,.291,'#676053'],[1.932,.265,'#a38b64'],[1.951,.223,'#393f43']
  ]){const b=collar(d,s);join(capRing,b,c);capRing=b;}
  seal(capRing,'#3c4446');
  for(let j=0;j<8;j++){const a=Math.PI*(j+.5)/4;const by=cy+r*.49*Math.sin(a),bz=cz+r*.49*Math.cos(a);
   const p=circle(x0+1.917*r,by,bz,r*.035,6),q=circle(x0+1.937*r,by,bz,r*.031,6);
   join(p,q,'#625642');seal(q,'#ae9971');
  }
  for(let j=keeperStart;j<result.length;j++){
   result[j].p=result[j].p.map(([x,h,z])=>[x+(cz===0?20:46),h,z]);
  }

  if(cz===0)for(const sign of [-1,1])for(let line=0;line<2;line++){

   const o=line*8.2,v=line*4.5;
   const path=[[141+o,391+v,77.0],[141.2+o,380+v,76.5],[143.0+o,374.3+v,73.8],
    [146+o,370.2+v,70.7],[149.6+o,368.3+v,68.8],[157+o,368.3+v,67.7],
    [160.8+o,367.3+v,67.5],[163.3+o,364.7+v,67.3],[164.4+o,360.8+v,67.2],
    [164.7+o,347.4+v,67.1],[165.7+o,343.4+v,67.1],[168.3+o,340+v,67.0],
    [172.3+o,338.4+v,66.9],[185+o*.50,338.2+v,66.7],[195.4,338.2+v,66.0],
    [202.5,338.2+v,65.4]].map(([x,y,z])=>stP(x,y,sign*z));
   const axes=path.map((p,i)=>{
    const a=path[Math.max(0,i-1)],b=path[Math.min(i+1,path.length-1)];
    const v=unNormal(b.map((q,k)=>q-a[k])),u=unNormal([-v[1],v[0],0]);
    const w=unNormal([v[1]*u[2]-v[2]*u[1],v[2]*u[0]-v[0]*u[2],v[0]*u[1]-v[1]*u[0]]);
    return [u,w];
   });
   const tubeSides=20,rr=line?1.92:2.18;
   const normal=(i,a)=>axes[i][0].map((u,k)=>Math.cos(a)*u+Math.sin(a)*axes[i][1][k]);
   const ringAt=(i,rad,center=path[i])=>Array.from({length:tubeSides},(_,j)=>{
    const n=normal(i,tau*j/tubeSides);return center.map((v,k)=>v+n[k]*rad);
   });
   function tubeSkin(a,b,i,type){
    for(let j=0;j<tubeSides;j++){
     const k=(j+1)%tubeSides,n=normal(i,(j+.5)*tau/tubeSides);
     const light=[-.67,.53,.56*sign],component=axis=>light.reduce((sum,v,k)=>sum+v*axis[k],0);
     const projected=Math.hypot(component(axes[i][0]),component(axes[i][1]));
     const spec=Math.max(0,component(n)/Math.max(projected,.0001));
     const soft=Math.max(0,-.21*n[0]+.65*n[1]+.60*sign*n[2]);
     const lit=Math.pow(spec,28),bounce=Math.pow(Math.max(0,.79*n[0]-.30*n[1]+.49*sign*n[2]),9);
     const base=type? [39,29,23]:[22,20,21];
     const c='#'+base.map((v,h)=>Math.min(255,Math.round(v+soft*[34,29,26][h]+lit*[146,131,111][h]+bounce*[40,26,17][h])).toString(16).padStart(2,'0')).join('');
     const start=result.length;
     quad(a[j],a[k],b[k],b[j],c,'stHousing',false,n);
     for(let f=start;f<result.length;f++)result[f].light=1;
    }
   }
   let prior;
   solid++;
   for(let j=0;j<path.length;j++){
    const row=ringAt(j,rr);
    if(prior)tubeSkin(prior,row,j,0);else seal(row,'#2a2522',false);
    if(j===path.length-1)seal(row,'#292524');
    prior=row;
   }
   // Rolled ferrules at the lower socket, midway round the bend, and on the
   // upper manifold. Their rubbed edges pick up only a narrow warm reflection.
   for(const [j,depth,wide] of [[1,1.35,.55],[6,.57,.28],[9,.71,.41],[13,.75,.42],[14,1.38,.70]]){
    const p=path[j],q=path[Math.max(0,j-1)],k=path[Math.min(j+1,path.length-1)],v=unNormal(k.map((h,i)=>h-q[i]));
    const rings=[[-depth,rr*.988],[-depth*.68,rr+wide],[depth*.62,rr+wide],[depth,rr*.988]].map(([d,rad])=>ringAt(j,rad,p.map((h,i)=>h+d*v[i])));
    for(let i=1;i<rings.length;i++)tubeSkin(rings[i-1],rings[i],j,1);
   }
   // Both outlets disappear into a common iron header, bolted to the forward
   // shoulder. Its narrow aft face is visible beside the copper return bends.
   if(line===0){
    const head=(x,outer,ymin,ymax)=>[[37,ymin],[outer-2.5,ymin],[outer,ymin+2.3],
     [outer,ymax-1.9],[outer-2.1,ymax],[39,ymax],[37,ymax-2],[37,ymin+2]].map(([z,y])=>stP(x,y,sign*z));
    const rows=[head(196.2,68.5,323.4,350.4),head(198.7,70.7,321.6,352.5),head(210,70.7,321.6,352.5)];
    seal(rows[0],'#282626',false);
    for(let i=1;i<rows.length;i++)join(rows[i-1],rows[i],k=>['#353337','#4f4a46','#423e3c','#29282a','#423a33','#302d2c','#262327','#2b292a'][k]);
    seal(rows.at(-1),'#242327');
   }
  }

  const driveEnd=result.length;
  for(let i=driveStart;i<driveEnd;i++){result[i].section='stern';result[i].assembly=drive.key;}
  if(cz>0){
   // Use the same tool geometry for the opposite auxiliary, including the
   // notched mating cheek, rivets, liner and its own fastened forward coupling.
   solid++;
   for(let i=driveStart;i<driveEnd;i++){const face=result[i],[a,b,c]=face.p;face.twin=1;
    const flip=p=>[p[0],p[1],-p[2]];
    const twin={...face,solid,twin:-1,assembly:'aux-port',p:[flip(a),flip(c),flip(b)]};
    if(face.driveDepth)twin.driveDepth=[face.driveDepth[0],face.driveDepth[2],face.driveDepth[1]];
    result.push(twin);
   }
  }
 }
 return result;
}


const stViews={low:[-53,-17],aft:[-90,0],top:[-90,90],side:[0,0]};
const stCrop=[-8,280,435,651];
function stPerspective(q,cam){
 if(!cam)return q;const s=cam.distance/(cam.distance-(q[2]-cam.aim[2]));return [cam.aim[0]+(q[0]-cam.aim[0])*s,cam.aim[1]+(q[1]-cam.aim[1])*s,q[2]];
}
function stLens(ax,mode,key){return mode==='ground'&&key!=='side'?{distance:2400/M,aim:project(stP(920,441,0),ax)}:null;}
function stFit(ax,mode,key,form='aft',beamIndex=1){
 const fit=[Infinity,-Infinity,Infinity,-Infinity],cam=stLens(ax,mode,key);
 if(key==='side'&&mode==='stern')return [stCrop[0]-958,stCrop[2]-958,FOOT-stCrop[3]-266,FOOT-stCrop[1]-266];
 let pts;
 if(mode==='corner'){
  const w=prowHalf(form,beamIndex,26);pts=[[6,518,.05*w],[24,501,w],[35,565,w],[111,533,w*1.25],[113,582,w*1.25],[6,568,-.20*w]];
  if(key==='aft')pts.push([8,540,-w],[8,540,w]);
 }else if(mode==='ground'){
  pts=[];for(const [x,y,w] of [[6,550,90],[205,312,112],[230,628,140],[388,110,16],[501,142,40],[621,675,132],[920,352,230],[1295,553,170],[1827,324,273],[1833,628,273],[1910,415,9]])for(const sg of [-1,1])pts.push([x,y,w*sg]);
 }else{
  pts=[];for(const [x,y,w] of [[6,550,88],[92,342,82],[148,325,82],[183,308,65],[290,349,110],[300,549,149],[255,642,115],[80,560,110],[335,513,139]])for(const sg of [-1,1])pts.push([x,y,w*sg]);
 }
 for(const p of pts){const q=stPerspective(project(stP(...p),ax),cam);fit[0]=Math.min(fit[0],q[0]);fit[1]=Math.max(fit[1],q[0]);fit[2]=Math.min(fit[2],q[1]);fit[3]=Math.max(fit[3],q[1]);}
 return fit;
}
function stInk(mesh,key){
 if(key==='all')return mesh;
 const hue={stLip:'#ffdb60',stGroove:'#49d4ef',stBand:'#ff9b55'}[key];
 return mesh.map(t=>t.group===key?{...t,paint:false,color:hue,light:1.1}:{...t,light:t.light*.51});
}
function stCrossLines(mesh,normal,level){
 const paths=new Map();
 for(const t of mesh){
  if(!t.group.startsWith('st'))continue;
  const pts=t.p.map(stXY),hit=[];
  for(let j=0;j<3;j++){
   const a=pts[j],b=pts[(j+1)%3];if((a[normal]<level)===(b[normal]<level))continue;
   const f=(level-a[normal])/(b[normal]-a[normal]);hit.push(a.map((v,k)=>mix(v,b[k],f)));
  }
  if(hit.length===2){const key=t.group;if(!paths.has(key))paths.set(key,[]);paths.get(key).push(hit);}
 }
 return paths;
}
function stCuts(mesh,kind,form,beamIndex){
 const palette={stSteel:'#525e68',stLip:'#c5a158',stGroove:'#405157',stBand:'#79582e',stRebate:'#32291f',stHousing:'#696253',stFrame:'#987e4f',stWell:'#947348',stBack:'#293c43'};
 const render=(normal,level)=>{const result=[];for(const [key,lines] of stCrossLines(mesh,normal,level)){
  const p=lines.map(l=>l.map((v,i)=>(i?'L':'M')+v[0].toFixed(2)+' '+v[normal===1?2:1].toFixed(2)).join('')).join('');
  result.push('<path d="'+p+'" fill="none" stroke="'+palette[key]+'" stroke-width="'+(key==='stBand'?2.1:1.5)+'" stroke-linecap="round"/>');
 }return result.join('');};
 const band=stPath(form,beamIndex,kind,554),m=(band.length-1)/2,center=band[m],side=band[m+4];
 const plan='M'+band.map(v=>v.x.toFixed(2)+' '+v.z.toFixed(2)).join('L');
 const grid=(left,right,top,bot)=>{let d='';const n=25/M;for(let x=Math.ceil(left/n)*n;x<right;x+=n)d+='M'+x+' '+top+'v'+(bot-top);for(let y=Math.ceil(top/n)*n;y<bot;y+=n)d+='M'+left+' '+y+'h'+(right-left);return '<path d="'+d+'" stroke="#cbd2c6" stroke-width=".55" fill="none"/>';};
 const planSvg=grid(-30,350,-197,197)+'<path d="'+plan+'Z" fill="#dbe0d3"/>'+render(1,554.001)+'<path d="M'+center.x+' -142V143M'+side.x+' -142V143" fill="none" stroke="#a65d43" stroke-width=".8" stroke-dasharray="4 3"/><path d="M'+center.x+' 125H'+side.x+'" stroke="#a65d43" stroke-width="1.5"/><text x="'+(side.x+5)+'" y="129" font-size="10" fill="#78432d">15.0 m return</text><path d="M-15 0h395" stroke="#889489" stroke-width=".7" stroke-dasharray="4 4"/>';
 const vertical=grid(63,244,310,470)+render(2,.03);
 return {plan:planSvg,housing:vertical};
}


const stMain=id('stMain'), stTab=id('openStern');
const st={form:'aft',beam:1,cheek:'early',mode:'pair',view:'low',yaw:-53,pitch:-17,range:'stern',ink:'all',zoom:1,shiftX:0,shiftY:0,alpha:.35,tab:'cuts'};
const stTitles={flat:'Beveled transom',facet:'Faceted transom'},stViewNames={low:'Low stern quarter',aft:'Directly astern',top:'Above',side:'Broadside overlay',free:'Free orbit'};
let stFrameId=0;
const stCache=new Map();
function stEntry(kind){
 const key=[st.form,st.beam,st.cheek,kind].join('/');
 if(stCache.has(key))return stCache.get(key);
 const raw=stMake(prModel(st.form,st.beam,st.cheek).all,st.form,st.beam,kind);
 return retain(stCache,key,{raw,local:clipSternTris(raw,860,true),cuts:null,ink:null,mesh:null},4);
}
function stOverlay(canvas,ax,fit){
 const img=id('stMaster');if(!img.complete||!img.naturalWidth)return;
 const w=canvas.width,h=canvas.height,s=Math.min(w*.85/(fit[1]-fit[0]),h*.84/(fit[3]-fit[2]))*st.zoom;
 const p=project(stP(stCrop[0],stCrop[1],0),ax),ctx=canvas.getContext('2d');
 ctx.save();ctx.globalAlpha=st.alpha;ctx.drawImage(img,w*(.5+st.shiftX)+s*(p[0]-(fit[0]+fit[1])/2),h*(.5+st.shiftY)-s*(p[1]-(fit[2]+fit[3])/2),s*443,s*371);ctx.restore();
}
function stPaint(){
 if(stMain.hidden||main.hidden||!pixels)return;
 const ax=axes(st.yaw,st.pitch),fit=stFit(ax,st.range,st.view,st.form,st.beam),lens=stLens(ax,st.range,st.view);
 for(const kind of ['flat','facet']){
  if(st.mode!==kind&&st.mode!=='pair')continue;
  const e=stEntry(kind),canvas=id('stCanvas'+kind),k=st.range+'/'+st.ink;
  if(e.ink!==k){e.mesh=stInk(st.range==='ground'?e.raw:e.local,st.ink);e.ink=k;}
  renderShip(canvas,e.mesh,pixels,ax,fit,st.zoom,lens,st);
  if(st.view==='side')stOverlay(canvas,ax,fit);
 }
 if(st.tab==='cuts')for(const kind of ['flat','facet']){
  const e=stEntry(kind);if(!e.cuts)e.cuts=stCuts(e.raw,kind,st.form,st.beam);
  const plan=id('stPlan'+kind);if(plan._cuts!==e.cuts){plan._cuts=e.cuts;plan.innerHTML=e.cuts.plan;if(kind==='flat')id('stVertical').innerHTML=e.cuts.housing;}
 }
}
function stQueue(){if(!stFrameId&&!stMain.hidden&&!main.hidden)stFrameId=requestAnimationFrame(()=>{stFrameId=0;stPaint();});}
function hideST(){stMain.hidden=true;stTab.classList.remove('active');stTab.removeAttribute('aria-current');}
stTab.onclick=()=>{hideUnder();
 design.hidden=true;beam.hidden=true;pageP.hidden=true;stMain.hidden=false;
 for(const b of [designTab,beamTab,prTab]){b.classList.remove('active');b.removeAttribute('aria-current');}
 stTab.classList.add('active');stTab.setAttribute('aria-current','page');window.scrollTo(0,0);stQueue();
};
function stSync(){
 const mark=(q,value)=>stMain.querySelectorAll('[data-'+q+']').forEach(b=>b.setAttribute('aria-pressed',String(b.getAttribute('data-'+q)===value)));
 mark('stangle',st.view);mark('stink',st.ink);mark('sttab',st.tab);
 id('stSheets').classList.toggle('stSolo',st.mode!=='pair');for(const k of ['flat','facet'])id('stCard'+k).hidden=st.mode!=='pair'&&st.mode!==k;
 for(const k of ['cuts','trace','findings'])id('stPanel'+k).hidden=k!==st.tab;
 id('stAlphaLabel').hidden=st.view!=='side';id('stOrbit').value=amt(-st.yaw,0,90);id('stZoomText').textContent=Math.round(st.zoom*100)+'%';
 id('stCameraName').textContent=stViewNames[st.view]+' · '+(st.range==='ground'&&st.view!=='side'?'2.4 km perspective':'Orthographic');
 const svg=id('stTraceSvg');svg.querySelectorAll('[data-slice]').forEach(g=>g.style.display=st.ink==='all'||st.ink===g.dataset.slice?'':'none');
 stQueue();
}
function stCamera(key){[st.yaw,st.pitch]=stViews[key];st.view=key;resetStudyZoom(st);stSync();}
function stOrbit(dx,dy){st.yaw=((st.yaw+dx+540)%360)-180;st.pitch=amt(st.pitch+dy,-90,90);st.view='free';stSync();}
for(const [el,k] of [['stForm','form'],['stBeam','beam'],['stCheek','cheek'],['stMode','mode'],['stRange','range']])id(el).onchange=e=>{st[k]=k==='beam'?Number(e.target.value):e.target.value;if(k==='range')resetStudyZoom(st);stSync();};
for(const b of stMain.querySelectorAll('[data-stangle]'))b.onclick=()=>stCamera(b.dataset.stangle);
for(const b of stMain.querySelectorAll('[data-stink]'))b.onclick=()=>{st.ink=b.dataset.stink;stSync();};
for(const b of stMain.querySelectorAll('[data-sttab]'))b.onclick=()=>{st.tab=b.dataset.sttab;stSync();};
for(const b of stMain.querySelectorAll('[data-inspect]'))b.onclick=()=>{st.mode='pair';id('stMode').value=st.mode;st.range=b.dataset.range;id('stRange').value=st.range;st.ink='all';stCamera(b.dataset.inspect);id('stStage').scrollIntoView({block:'center'});};
id('stOrbit').oninput=e=>{st.yaw=-Number(e.target.value);st.pitch=0;st.view=st.yaw===-90?'aft':st.yaw===0?'side':'free';stSync();};
id('stAlpha').oninput=e=>{st.alpha=Number(e.target.value)/100;stSync();};
id('stPlus').onclick=()=>{studyZoom(st,1.22,.55,3.8);stSync();};id('stMinus').onclick=()=>{studyZoom(st,1/1.22,.55,3.8);stSync();};id('stReset').onclick=()=>{resetStudyZoom(st);stSync();};
for(const cv of [id('stCanvasflat'),id('stCanvasfacet')]){
 studyWheel(cv,st,.55,3.8,stSync);
 let last=null;
 cv.onpointerdown=e=>{last=[e.clientX,e.clientY];cv.setPointerCapture(e.pointerId);};
 cv.onpointermove=e=>{if(!last)return;stOrbit((last[0]-e.clientX)*.35,(e.clientY-last[1])*.35);last=[e.clientX,e.clientY];};
 cv.onpointerup=cv.onpointercancel=cv.onlostpointercapture=()=>{last=null;};
 cv.onkeydown=e=>{const d={ArrowLeft:[-5,0],ArrowRight:[5,0],ArrowUp:[0,5],ArrowDown:[0,-5]}[e.key];if(d){e.preventDefault();stOrbit(...d);}if(e.key==='Home')stCamera('low');};
}
for(const b of stMain.querySelectorAll('[data-stzoom]'))b.onclick=()=>{
 const copy=b.querySelector('svg,img').cloneNode(true);copy.removeAttribute('id');copy.style.cssText='width:100%;height:auto;max-height:73vh;object-fit:contain;';id('drBig').replaceChildren(copy);id('drBigTitle').textContent=b.getAttribute('aria-label');zoomDialog.showModal();
};
new ResizeObserver(stQueue).observe(id('stStage'));id('stMaster').addEventListener('load',stQueue);stSync();

// Drawing coordinates stay in the original sheet system. All displayed values use M metres per unit.
const unStations=[{key:'IV',x:434},{key:'II',x:865},{key:'Pod',x:1205}];
const unProfiles=[
 {name:'IV',at:434,t:24,seats:[341,532],profile:[[300,551],[551,551],[521,589],[507,627],[367,628],[345,586],[310,586]]},
 {name:'I',at:749,t:18,profile:[[693,548],[803,548],[808,553],[808,577],[803,581],[695,581],[690,576],[690,553]]},
 {name:'II',at:865,t:18,profile:[[812,548],[920,548],[925,553],[925,577],[920,581],[814,581],[809,576],[809,553]]},
 {name:'III',at:980,t:18,profile:[[930,548],[1031,548],[1037,553],[1037,576],[1032,581],[932,581],[926,576],[926,553]]}
];
const unFloor=[[6,555],[18,565],[200,565],[306,564],[336,587],[410,584],[515,582],[615,576],[697,580],[930,580],[1037,580],[1087,575],[1225,576],[1310,556],[1420,545]];
const unKeelFrac=[[180,.12],[360,.32],[880,.31],[1145,.22],[1410,.08]];
const unRaise=[[639,0],[675,15],[689,36],[1041,36],[1065,17],[1090,0]];
const unShade={roof:'#344050',pier:'#505964',bay:'#404851',band:'#a08651',bottom:'#333b41',seam:'#202831',center:'#485560'};
const unColor={armor:'#42525f',stSteel:'#42525f',pod:'#82734f',fin:'#54677a',keel:'#687d87',unKeel:'#687d87',unPier:'#8a9a9a',unBay:'#b18d54',unBand:'#c6ab70',unBrace:'#987d50',cargo:'#73766f',plates:'#616b71',bays:'#5e696b'};
const unKeelX=[180,246,332,418,510,614,708,811,911,1035,1145,1225,1310,1410];
function unKeelEdge(form,bi,x){return at(unKeelX.map(q=>[q,prowHalf(form,bi,q)*at(unKeelFrac,q)]),x);}
function unBounds(form,bi,b,layout){
 const half=b.t/(2*M),kh=x=>unKeelEdge(form,bi,x);
 const xs=[...(b.seats||b.profile.map(p=>p[0])),b.at],lo=Math.min(...xs),hi=Math.max(...xs);
 for(const x of [...unKeelX,...formTables[form].map(q=>q[0])])if(x>lo&&x<hi)xs.push(x);
 const nearest=Math.max(...xs.map(kh))+half+6/M;
 const shoulder=Math.max(nearest,Math.min(...xs.map(x=>prowHalf(form,bi,x)))*.87-half);
 const c=layout==='inner'?nearest:shoulder;
 return {c,half,gap:(c-half-kh(b.at))*M,offset:c*M,minimum:(c-half-Math.max(...xs.map(kh)))*M};
}
function unBuild(src,form,bi,layout){
 const result=[],ivIds=new Set(src.filter(t=>t.group==='bays'&&t.p.some(p=>p[0]===551)).map(t=>t.solid));
 const raise=x=>x<639||x>1090?0:at(unRaise,x);
 const bellyCenters=new Map();
 for(const tr of src)if(tr.group==='plates'&&tr.p.every(p=>FOOT-p[1]>500)){
  const q=bellyCenters.get(tr.solid)||[Infinity,-Infinity];for(const p of tr.p){q[0]=Math.min(q[0],p[2]);q[1]=Math.max(q[1],p[2]);}bellyCenters.set(tr.solid,q);
 }
 const shiftP=p=>{let [x,h,z]=p,y=FOOT-h;return [x,h+raise(x)*amt((y-504)/Math.max(1,at(unFloor,x)-504),0,1),z];};
 for(const tr of src){
  if(ivIds.has(tr.solid)&&tr.group==='bays')continue;
  // Keep inherited lower-edge plates at their original height. Where the deck
  // rises over I–III, seat these fixed plates against the center web.
  const bounds=bellyCenters.get(tr.solid);
  if(bounds&&tr.group==='plates'&&tr.p.some(p=>p[0]>=639&&p[0]<=1090)){
   const z=(bounds[0]+bounds[1])/2;result.push({...tr,p:tr.p.map(p=>[p[0],p[1],p[2]-z+Math.sign(z)*10])});continue;
  }
  if(tr.group==='keel'&&tr.p.every(p=>Math.abs(p[1]-tr.p[0][1])<.00001)&&Math.max(...tr.p.map(p=>p[0]))-Math.min(...tr.p.map(p=>p[0]))<=3.001){
   result.push({...tr,p:tr.p.map(shiftP)});continue;
  }
  if(!['armor','plates'].includes(tr.group)||tr.p.every(p=>p[0]<=639)||tr.p.every(p=>p[0]>=1090)||tr.p.every(p=>FOOT-p[1]<504)){result.push(tr);continue;}
  let chunks=[tr];
  for(const [x] of unRaise){
   const next=[];for(const t of chunks){if(t.p.some(p=>p[0]<x)&&t.p.some(p=>p[0]>x)){next.push(...clipSternTris([t],x,true),...clipSternTris([t],x,false));}else next.push(t);}chunks=next;
  }
  for(const t of chunks) result.push({...t,p:t.p.map(shiftP)});
 }
 let solid=24000;
 const pt=(x,y,z)=>[x,FOOT-y,z];
 function tri(a,b,c,col,group,art=false){
  const u=b.map((v,i)=>v-a[i]),v=c.map((w,i)=>w-a[i]);const n=[u[1]*v[2]-u[2]*v[1],u[2]*v[0]-u[0]*v[2],u[0]*v[1]-u[1]*v[0]],len=Math.hypot(...n);if(len<.00001)return;
  const dif=Math.max(0,(-.30*n[0]-.48*n[1]+.49*n[2])/len);
  result.push({p:[a,b,c],color:col,solid,group,paint:art,light:(art?.88:.84)+.36*dif,edge:0});
 }
 function quad(a,b,c,d,col,group,art=false){tri(a,b,c,col,group,art);tri(a,c,d,col,group,art);}
 // Ear-clipped broadside profile. Each solid is closed on the two flanks and along its perimeter.
 function prism(profile,z1,z2,col,edge,g,art=false,lowerStripe=false){
  solid++;const a=profile.map(([x,y])=>pt(x,y,z1)),b=profile.map(([x,y])=>pt(x,y,z2));
  const idx=profile.map((_,i)=>i),cross=(a,b,c)=>(b[0]-a[0])*(c[1]-a[1])-(b[1]-a[1])*(c[0]-a[0]);
  const orient=Math.sign(profile.reduce((acc,p,i)=>{const q=profile[(i+1)%profile.length];return acc+p[0]*q[1]-q[0]*p[1];},0))||1;
  while(idx.length>2){let cut=false;for(let j=0;j<idx.length;j++){
   const l=idx[(j+idx.length-1)%idx.length],m=idx[j],n=idx[(j+1)%idx.length];if(cross(profile[l],profile[m],profile[n])*orient<=.000001)continue;
   if(idx.some(k=>k!==l&&k!==m&&k!==n&&[cross(profile[l],profile[m],profile[k]),cross(profile[m],profile[n],profile[k]),cross(profile[n],profile[l],profile[k])].every(v=>v*orient>.000001)))continue;
   tri(a[l],a[m],a[n],col,g,art);tri(b[l],b[n],b[m],col,g,art);idx.splice(j,1);cut=true;break;
  }if(!cut)break;}
  for(let i=0;i<a.length;i++){
   const j=(i+1)%a.length;
   if(lowerStripe&&Math.min(profile[i][1],profile[j][1])>=580&&Math.abs(profile[i][1]-profile[j][1])<2&&Math.abs(profile[i][0]-profile[j][0])>75){
    const onFloor=(t,u,d=0)=>pt(mix(profile[i][0],profile[j][0],t),mix(profile[i][1],profile[j][1],t)-d,mix(z1,z2,u));
    const slab=(t0,t1,u0,u1,d,finish)=>quad(onFloor(t0,u0,d),onFloor(t1,u0,d),onFloor(t1,u1,d),onFloor(t0,u1,d),finish,g);
    slab(0,.065,0,1,0,'#655d4c');slab(.935,1,0,1,0,'#655d4c');
    slab(.065,.935,0,.105,0,'#655d4c');slab(.065,.935,.895,1,0,'#655d4c');
    const ring=[[.065,.105],[.935,.105],[.935,.895],[.065,.895]];
    for(let n=0;n<4;n++){const v=ring[n],w=ring[(n+1)%4];quad(onFloor(...v),onFloor(...w),onFloor(...w,3),onFloor(...v,3),'#3a3d3c',g);}
    const span=.87/4;
    for(let n=0;n<4;n++){
     const l=.065+n*span,r=l+span;
     slab(l,r-.007,.105,.475,2.35,n%2?'#49505a':'#414951');
     slab(l,r-.007,.525,.895,2.35,n%2?'#414951':'#49505a');
     slab(r-.007,r,.105,.895,2.35,'#2d3237');
     slab(l,r-.007,.475,.525,2.35,'#33383e');
    }
    continue;
   }
   quad(a[j],a[i],b[i],b[j],lowerStripe&&Math.abs(profile[j][1]-profile[i][1])<2&&i>2?'#514a3d':edge,g);
  }
 }
 // A fixed center web closes the old spine against the raised common deck.
 const rxs=[639,675,689,697,750,809,865,925,980,1037,1041,1065,1090];
 for(let i=0;i<rxs.length-1;i++){
  const l=rxs[i],r=rxs[i+1],bl=at(unFloor,l),br=at(unFloor,r);
  prism([[l,bl-raise(l)-3],[r,br-raise(r)-3],[r,br-.2],[l,bl-.2]],-8/M,8/M,unShade.center,'#434f59','unKeel');
 }
 for(const b of unProfiles){
  const bayStart=result.length;
  const {c,half}=unBounds(form,bi,b,layout),isIV=b.name==='IV',seats=b.seats||b.profile.map(p=>p[0]),lo=Math.min(...seats),hi=Math.max(...seats);
  for(const sg of [-1,1]){
   const a=sg*c-half,d=sg*c+half,g='unBay'+b.name;
   prism(b.profile,a,d,unShade.bay,'#4b514f',g,true,true);
   for(const [j,v0] of b.profile.entries()){
    const v1=b.profile[(j+1)%b.profile.length];
    if(Math.abs(v1[1]-v0[1])<21||Math.abs(v1[0]-v0[0])>32)continue;
    const side=Math.sign((v0[0]+v1[0])*.5-b.at);
    const shell=(u,t,lift)=>pt(mix(v0[0],v1[0],t)+side*lift,mix(v0[1],v1[1],t),mix(a,d,u));
    const bezel=[[.16,.12],[.84,.12],[.885,.18],[.885,.81],[.83,.88],[.17,.88],[.115,.82],[.115,.18]];
    const ring=(sz,h)=>bezel.map(([u,t])=>shell(.5+(u-.5)*sz,.5+(t-.5)*sz,h));
    let ringA=ring(1,.03);
    for(const [sz,h,c] of [[1,.62,'#4a4a47'],[.89,.66,'#756d5d'],[.83,.20,'#33393d']]){
     const next=ring(sz,h);
     for(let n=0;n<8;n++)quad(ringA[n],ringA[(n+1)%8],next[(n+1)%8],next[n],c,g);
     ringA=next;
    }
    for(let n=1;n+1<8;n++)tri(ringA[0],ringA[n],ringA[n+1],'#40464b',g);
    for(const t of [.40,.55,.70])quad(shell(.25,t,.23),shell(.75,t,.23),shell(.75,t+.045,.23),shell(.25,t+.045,.23),'#282d32',g);
   }
   const roof=isIV?549:548,base=x=>isIV?628-(x-367)/140:581;
   const floorL=isIV?382:lo+7,floorR=isIV?498:hi-7;
   // Bottom runners and transverse joint strips stay within the traced lower edge.
   for(const zz of [a+1.1,d-3.3])prism([[floorL,base(floorL)-1],[floorR,base(floorR)-1],[floorR,base(floorR)+(isIV?0:.025)],[floorL,base(floorL)+(isIV?0:.025)]],zz,zz+2.2,'#9a8151','#b19860','unBand');
   for(const f of [.25,.50,.75]){const x=mix(floorL,floorR,f);prism([[x,base(x)-.8],[x+1.9,base(x+1.9)-.8],[x+1.9,base(x+1.9)+(isIV?0:.018)],[x,base(x)+(isIV?0:.018)]],a+4.3,d-4.3,'#657071','#696e69','unBand');}
   // Two recessed saddle blocks enter both the deck and the housing.
   for(const fx of [.18,.82]){
    const x=mix(lo,hi,fx),yTop=Math.min(at(unFloor,x)-raise(x)-5,roof-5),z0=sg*c-half*.76,z1=sg*c+half*.76;
    const seatBottom=isIV?Math.max(roof+6,at(unFloor,x)+10):roof+7;
    prism([[x-6,yTop],[x+6,yTop],[x+6,seatBottom],[x-6,seatBottom]],z0,z1,unShade.pier,unShade.pier,'unPier');
    // Two clamp lips lap the exposed housing faces. The stem reaches the common carrier deck.
    for(const [l,r] of [[a-.8/M,a+1.1],[d-1.1,d+.8/M]]){
     prism([[x-5,yTop],[x+5,yTop],[x+5,seatBottom-3],[x+2,seatBottom],[x-3,seatBottom],[x-5,seatBottom-2]],l,r,'#677273','#776f5b','unPier');
    }
   }
  }
  for(let i=bayStart;i<result.length;i++)result[i].assembly='bay-'+b.name.toLowerCase();
 }
 // Independent diagonal fitting within the repaired pod silhouette, on both flanks.
 for(const sg of [-1,1]){
  const k=sg*prowHalf(form,bi,1270)*.715;
  prism([[1253,599],[1250,594],[1253,582],[1316,526],[1321,529],[1317,538],[1267,592],[1261,599]].map(([x,y])=>[x,y-2.4]),k-2.3,k+2.3,'#9b8557','#5b5949','unBrace',true);
 }
 return result;
}

const unNormal=v=>{const s=Math.hypot(...v);return v.map(q=>q/s);};
const unDot=(a,b)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2];
const unPoint=(p,c)=>{const v=[p[0]-c.eye[0],p[1]-c.eye[1],p[2]-c.eye[2]];return [unDot(v,c.right),unDot(v,c.up),unDot(v,c.look)];};
function unCam(view,station,zoom,w,h){
 const ratio=w/h,foot=FOOT-579;
 if(view==='pass'||view==='along'){
  const walk=view==='pass',eye=walk?[station-122,-185/M,51/M]:[-420,-240/M,0],aim=walk?[station,foot,0]:[550,foot,0];
  const look=unNormal(aim.map((v,i)=>v-eye[i])),right=unNormal([-look[2],0,look[0]]),up=[-right[2]*look[1],right[2]*look[0]-right[0]*look[2],right[0]*look[1]];
  return {eye,right,up,look,persp:true,sx:zoom/(ratio*Math.tan((walk?72:54)*Math.PI/360)),sy:zoom/Math.tan((walk?72:54)*Math.PI/360)};
 }
 const [right,up,n]=axes(view==='below'?0:-22,view==='below'?-90:-30),look=n.map(v=>-v);
 const corners=[];
 for(const [x,y,z] of [[6,550,84],[162,315,120],[388,110,8],[500,145,35],[435,628,200],[615,675,160],[900,345,210],[1320,550,145],[1840,630,274],[1840,324,274],[1910,416,9]])for(const s of [-1,1])corners.push([x,FOOT-y,z*s]);
 const r=corners.map(p=>unDot(p,right)),u=corners.map(p=>unDot(p,up)),a=Math.min(...r),b=Math.max(...r),e=Math.min(...u),f=Math.max(...u);
 const cx=(a+b)/2,cy=(e+f)/2,eye=right.map((x,i)=>x*cx+up[i]*cy-look[i]*2400);
 const hy=Math.max((f-e)/2,(b-a)/(2*ratio))*1.07/zoom;
 return {eye,right,up,look,persp:false,sx:1/(hy*ratio),sy:1/hy};
}
function unPacked(mesh,atlasH=627){
 const data=new Float32Array(mesh.length*3*10);let j=0;
 for(const tr of mesh){const rgb=tint(tr.color),v=tr.light;
  for(let index=0;index<3;index++){
   const p=tr.p[index],uv=tr.uv?.[index],shade=tr.vertexLight?.[index]??v,metal=tr.vertexColor?.[index];
   data[j++]=p[0];data[j++]=p[1];data[j++]=p[2];
   data[j++]=(metal===undefined?rgb[0]:metal>>16)*shade/255;
   data[j++]=(metal===undefined?rgb[1]:(metal>>8)&255)*shade/255;
   data[j++]=(metal===undefined?rgb[2]:metal&255)*shade/255;
   data[j++]=tr.surfaceAudit?-tr.surfaceAudit:tr.paint?1:0;data[j++]=shade;
   data[j++]=(uv?uv[0]:p[0]+20)/1956;data[j++]=(uv?uv[1]:FOOT-p[1]-79)/atlasH;
  }
 }return data;
}
// Read object IDs from a single-sample target. Using the existing context lets
// the ID pass share geometry, camera transforms, clipping and the alpha atlas.
function finInspectionTarget(gl){
 let w=0,h=0,tex=null,depth=null,frame=null;
 return (width,height,paint)=>{
  const prev=gl.getParameter(gl.FRAMEBUFFER_BINDING),oldTex=gl.getParameter(gl.TEXTURE_BINDING_2D),oldRB=gl.getParameter(gl.RENDERBUFFER_BINDING),dither=gl.isEnabled(gl.DITHER);
  try{
   if(w!==width||h!==height||!frame){
    if(frame){gl.deleteFramebuffer(frame);gl.deleteRenderbuffer(depth);gl.deleteTexture(tex);}
    const bits=gl.getParameter(gl.DEPTH_BITS);
    w=width;h=height;frame=gl.createFramebuffer();depth=gl.createRenderbuffer();tex=gl.createTexture();
    gl.bindTexture(gl.TEXTURE_2D,tex);
    gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.NEAREST);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,gl.NEAREST);
    gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE);
    gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,w,h,0,gl.RGBA,gl.UNSIGNED_BYTE,null);
    gl.bindRenderbuffer(gl.RENDERBUFFER,depth);
    const packed=bits>16&&!gl.DEPTH_COMPONENT24,attachment=packed?gl.DEPTH_STENCIL_ATTACHMENT:gl.DEPTH_ATTACHMENT;
    gl.renderbufferStorage(gl.RENDERBUFFER,packed?gl.DEPTH_STENCIL:bits>16?gl.DEPTH_COMPONENT24:gl.DEPTH_COMPONENT16,w,h);
    gl.bindFramebuffer(gl.FRAMEBUFFER,frame);gl.framebufferTexture2D(gl.FRAMEBUFFER,gl.COLOR_ATTACHMENT0,gl.TEXTURE_2D,tex,0);
    gl.framebufferRenderbuffer(gl.FRAMEBUFFER,attachment,gl.RENDERBUFFER,depth);
    if(gl.checkFramebufferStatus(gl.FRAMEBUFFER)!==gl.FRAMEBUFFER_COMPLETE){
     gl.framebufferRenderbuffer(gl.FRAMEBUFFER,attachment,gl.RENDERBUFFER,null);
     gl.renderbufferStorage(gl.RENDERBUFFER,gl.DEPTH_COMPONENT16,w,h);
     gl.framebufferRenderbuffer(gl.FRAMEBUFFER,gl.DEPTH_ATTACHMENT,gl.RENDERBUFFER,depth);
    }
    if(gl.checkFramebufferStatus(gl.FRAMEBUFFER)!==gl.FRAMEBUFFER_COMPLETE)throw Error('Unavailable inspection buffer');
    gl.bindTexture(gl.TEXTURE_2D,oldTex);
   }else gl.bindFramebuffer(gl.FRAMEBUFFER,frame);
   gl.disable(gl.DITHER);paint();
   const bytes=new Uint8Array(w*h*4);gl.readPixels(0,0,w,h,gl.RGBA,gl.UNSIGNED_BYTE,bytes);
   return {bytes,w,h,invert:true};
  }finally{
   gl.bindFramebuffer(gl.FRAMEBUFFER,prev);gl.bindRenderbuffer(gl.RENDERBUFFER,oldRB);gl.bindTexture(gl.TEXTURE_2D,oldTex);
   if(dither)gl.enable(gl.DITHER);
  }
 };
}
function unGPU(canvas,texture){
 const gl=canvas.getContext('webgl',{alpha:true,antialias:true,premultipliedAlpha:false,preserveDrawingBuffer:true});if(!gl)return null;
 const vs='attribute vec3 p,col,sid;attribute vec2 mode,uv;uniform vec3 eye,r,u,k,offset;uniform vec2 sc;uniform float perspective;varying vec3 C;varying lowp vec3 objectID;varying vec2 T,V;void main(){objectID=sid;vec3 d=p+offset-eye;float z=dot(d,k);float w=mix(1.0,z,perspective);float depth=mix(z/3500.0-1.0,1.0002*z-1.0001,perspective);gl_Position=vec4(dot(d,r)*sc.x,dot(d,u)*sc.y,depth,w);C=col;T=uv;V=mode;}';
 const fs='precision mediump float;uniform sampler2D atlas;uniform bool inspection;uniform float audit;varying vec3 C;varying lowp vec3 objectID;varying vec2 T,V;void main(){vec3 c=C;if(V.x>.5){vec4 t=texture2D(atlas,T);if(t.a<.321)discard;c=t.rgb*V.y;}if(audit>.5&&V.x<-.5&&(audit<1.5||abs(V.x+audit)<.25))c=mix(c,vec3(1.,.65,.18),.64);gl_FragColor=vec4(inspection?objectID:c,1.0);}';
 function shader(type,src){const s=gl.createShader(type);gl.shaderSource(s,src);gl.compileShader(s);if(!gl.getShaderParameter(s,gl.COMPILE_STATUS))throw Error(gl.getShaderInfoLog(s));return s;}
 const program=gl.createProgram();gl.attachShader(program,shader(gl.VERTEX_SHADER,vs));gl.attachShader(program,shader(gl.FRAGMENT_SHADER,fs));gl.linkProgram(program);if(!gl.getProgramParameter(program,gl.LINK_STATUS))throw Error('Unable to link the underside renderer.');
 gl.useProgram(program);const buffer=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,buffer);for(const [name,count,offset] of [['p',3,0],['col',3,12],['mode',2,24],['uv',2,32]]){const loc=gl.getAttribLocation(program,name);gl.enableVertexAttribArray(loc);gl.vertexAttribPointer(loc,count,gl.FLOAT,false,40,offset);}
 const tex=gl.createTexture();gl.bindTexture(gl.TEXTURE_2D,tex);for(const [a,b] of [[gl.TEXTURE_MIN_FILTER,gl.LINEAR],[gl.TEXTURE_MAG_FILTER,gl.LINEAR],[gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE],[gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE]])gl.texParameteri(gl.TEXTURE_2D,a,b);
 const atlasH=texture.length/(1956*4);gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,1956,atlasH,0,gl.RGBA,gl.UNSIGNED_BYTE,new Uint8Array(texture.buffer,texture.byteOffset,texture.byteLength));
 const U=Object.fromEntries(['eye','r','u','k','sc','perspective','offset','audit'].map(k=>[k,gl.getUniformLocation(program,k)]));
 gl.enable(gl.DEPTH_TEST);gl.depthFunc(gl.LEQUAL);gl.clearColor(0,0,0,0);
 let current=null,idEntry=null,idBuffer=null,readTarget=null;
 const idLoc=gl.getAttribLocation(program,'sid'),pass=gl.getUniformLocation(program,'inspection');
 const draw=(entry,cam,ranges=null,audit=0)=>{if(entry!==current){if(!entry.packed)entry.packed=unPacked(entry.mesh,atlasH);gl.bufferData(gl.ARRAY_BUFFER,entry.packed,gl.STATIC_DRAW);current=entry;}
  gl.viewport(0,0,canvas.width,canvas.height);gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);
  for(const [a,v] of [['eye',cam.eye],['r',cam.right],['u',cam.up],['k',cam.look]])gl.uniform3fv(U[a],v);
  gl.uniform2f(U.sc,cam.sx,cam.sy);gl.uniform1f(U.perspective,cam.persp?1:0);gl.uniform1f(U.audit,audit);
  if(ranges)for(const {start,count,offset} of ranges){
   gl.uniform3fv(U.offset,offset);gl.drawArrays(gl.TRIANGLES,start,count);
  }else{gl.uniform3f(U.offset,0,0,0);gl.drawArrays(gl.TRIANGLES,0,entry.mesh.length*3);}
 };
 draw.inspect=(entry,cam,dictionary,w,h,ranges=null)=>{
  if(!readTarget)readTarget=finInspectionTarget(gl);
  if(!idBuffer)idBuffer=gl.createBuffer();
  // Ensure the geometry is bound before the ID attribute is installed.
  if(current!==entry){gl.bindBuffer(gl.ARRAY_BUFFER,buffer);if(!entry.packed)entry.packed=unPacked(entry.mesh,atlasH);gl.bufferData(gl.ARRAY_BUFFER,entry.packed,gl.STATIC_DRAW);current=entry;}
  gl.bindBuffer(gl.ARRAY_BUFFER,idBuffer);
  if(idEntry!==entry){const ids=new Uint8Array(entry.mesh.length*9);let offset=0;
   for(const f of entry.mesh){const n=dictionary.number(f);
    for(let j=0;j<3;j++){ids[offset++]=n&255;ids[offset++]=(n>>>8)&255;ids[offset++]=(n>>>16)&255;}
   }
   gl.bufferData(gl.ARRAY_BUFFER,ids,gl.STATIC_DRAW);idEntry=entry;
  }
  gl.enableVertexAttribArray(idLoc);gl.vertexAttribPointer(idLoc,3,gl.UNSIGNED_BYTE,true,3,0);gl.uniform1i(pass,1);
  try{return readTarget(w,h,()=>draw(entry,cam,ranges));}finally{
   gl.disableVertexAttribArray(idLoc);gl.uniform1i(pass,0);gl.bindBuffer(gl.ARRAY_BUFFER,buffer);
  }
 };
 return draw;
}
// Software path uses the same camera and near-plane clipping when a hardware context is unavailable.
function unSoftware(canvas,mesh,texture,cam,inspection=null,ranges=null,audit=0){
 const atlasH=texture.length/(1956*4),w=canvas.width,h=canvas.height,ctx=canvas.getContext('2d');
 if(!canvas._unFrame||canvas._unFrame.width!==w||canvas._unFrame.height!==h){canvas._unFrame=ctx.createImageData(w,h);canvas._unZ=new Float32Array(w*h);}
 const frame=canvas._unFrame,data=frame.data,depth=canvas._unZ;data.fill(0);depth.fill(-1e8);
 const {eye,right:r,up:u,look:k,sx,sy,persp}=cam;
 function raster(a,b,c,tr){
  const p=[a,b,c].map(q=>{const inv=persp?1/q[2]:1;return [(q[0]*sx*inv+1)*w*.5,(1-q[1]*sy*inv)*h*.5,persp?inv:-q[2],q[3]*inv,q[4]*inv,q[5]*inv,q[6]*inv,q[7]*inv,q[8]*inv];});
  const [A,B,C]=p,dx=B[0]-A[0],dy=B[1]-A[1],ex=C[0]-A[0],ey=C[1]-A[1],det=dx*ey-dy*ex;if(Math.abs(det)<.025)return;
  const x0=Math.max(0,Math.floor(Math.min(A[0],B[0],C[0]))),x1=Math.min(w-1,Math.ceil(Math.max(A[0],B[0],C[0]))),y0=Math.max(0,Math.floor(Math.min(A[1],B[1],C[1]))),y1=Math.min(h-1,Math.ceil(Math.max(A[1],B[1],C[1])));if(x1<x0||y1<y0)return;
  const rgb=tint(tr.color),v=tr.light,db=ey/det,dc=-dy/det,owner=inspection?inspection.number(tr):0;for(let y=y0;y<=y1;y++){
   let b=((x0+.5-A[0])*ey-(y+.5-A[1])*ex)/det,c=(dx*(y+.5-A[1])-dy*(x0+.5-A[0]))/det;
   for(let x=x0;x<=x1;x++,b+=db,c+=dc){const a=1-b-c;if(Math.min(a,b,c)<-.00001)continue;const i=y*w+x,z=a*A[2]+b*B[2]+c*C[2];if(z<depth[i])continue;
    let red=rgb[0],green=rgb[1],blue=rgb[2];if(tr.paint){const f=persp?1/z:1,tx=Math.floor((a*A[3]+b*B[3]+c*C[3])*f),ty=Math.floor((a*A[4]+b*B[4]+c*C[4])*f);if(tx<0||tx>=1956||ty<0||ty>=atlasH)continue;const j=(ty*1956+tx)*4;if(texture[j+3]<82)continue;red=texture[j];green=texture[j+1];blue=texture[j+2];}
    const inverse=persp?1/z:1,light=tr.vertexLight?(a*A[5]+b*B[5]+c*C[5])*inverse:v;
    if(tr.vertexColor){
     red=(a*A[6]+b*B[6]+c*C[6])*inverse;
     green=(a*A[7]+b*B[7]+c*C[7])*inverse;
     blue=(a*A[8]+b*B[8]+c*C[8])*inverse;
    }else{red*=light;green*=light;blue*=light;}
    if(audit&&tr.surfaceAudit&&(audit===1||audit===tr.surfaceAudit)){
     red=mix(red,255,.64);green=mix(green,166,.64);blue=mix(blue,46,.64);
    }
    const j=i*4;data[j]=inspection?owner&255:red;data[j+1]=inspection?(owner>>>8)&255:green;data[j+2]=inspection?(owner>>>16)&255:blue;data[j+3]=255;depth[i]=z;}
  }
 }
 const drawing=ranges??[{start:0,count:mesh.length*3}];
 for(const {start,count,offset} of drawing)for(let i=start/3,end=(start+count)/3;i<end;i++){
  const t=mesh[i];
  const pts=t.p.map((p,ii)=>{
   const uv=t.uv?.[ii],shade=t.vertexLight?.[ii]??t.light,metal=t.vertexColor?.[ii]??0;
   const x=p[0]-eye[0]+(offset?.[0]??0),y=p[1]-eye[1]+(offset?.[1]??0),z=p[2]-eye[2]+(offset?.[2]??0);
   return [x*r[0]+y*r[1]+z*r[2],x*u[0]+y*u[1]+z*u[2],x*k[0]+y*k[1]+z*k[2],
    uv?uv[0]:p[0]+20,uv?uv[1]:FOOT-p[1]-79,shade,(metal>>16)*shade,((metal>>8)&255)*shade,(metal&255)*shade];
  });
  const near=.52;if(pts.every(q=>q[2]<near))continue;
  if(pts.some(q=>q[2]<near)){const poly=[];for(let j=0;j<3;j++){const a=pts[j],b=pts[(j+1)%3],ai=a[2]>=near,bi=b[2]>=near;if(ai)poly.push(a);if(ai!==bi){const f=(near-a[2])/(b[2]-a[2]);poly.push(a.map((v,k)=>mix(v,b[k],f)));}}for(let i=1;i+1<poly.length;i++)raster(poly[0],poly[i],poly[i+1],t);}
  else raster(...pts,t);
 }
 ctx.putImageData(frame,0,0);
}

function unSection(mesh,station){
 const x=station+.013,segments=new Map();let left=Infinity,right=-Infinity,maxY=-Infinity;
 const bucket=mesh._unBuckets&&mesh._unBuckets.get(Math.floor(x/32))||mesh;
 for(const t of bucket){
  if(t.p.every(p=>p[0]<x)||t.p.every(p=>p[0]>=x))continue;
  const hit=[];for(let i=0;i<3;i++){const a=t.p[i],b=t.p[(i+1)%3];if((a[0]<x)===(b[0]<x))continue;const f=(x-a[0])/(b[0]-a[0]);hit.push([mix(a[2],b[2],f),FOOT-mix(a[1],b[1],f)]);}
  if(hit.length!==2)continue;
  for(const p of hit){left=Math.min(left,p[0]);right=Math.max(right,p[0]);maxY=Math.max(maxY,p[1]);}
  const g=t.group.startsWith('st')?'armor':t.group.startsWith('unBay')?'unBay':t.group;
  const k=t.solid+' '+g;if(!segments.has(k))segments.set(k,{g,segs:[]});segments.get(k).segs.push(hit);
 }
 const sy=Number.isFinite(maxY)?Math.min(503,Math.max(290,maxY-130)):502,W=285,H=186;
 const zstep=1.6, bands=new Map(),skin=[],grid=[],backs=[];
 const add=(g,z,y1,y2)=>{if(y2<=sy||y1>=sy+H)return;if(!bands.has(g))bands.set(g,[]);bands.get(g).push('M'+z.toFixed(1)+' '+Math.max(0,y1-sy).toFixed(1)+'v'+(Math.min(sy+H,y2)-Math.max(sy,y1)).toFixed(1));};
 const focusColors={...unColor,lion:'#827752',sail:'#b59961',spar:'#3d525c'};
 const ordering=['palace','spar','armor','cargo','lion','sail','plates','keel','unKeel','bays','unPier','pod','fin','unBrace','unBay','unBand'];
 const pts=Array.from(segments.values());
 for(let z=-W+zstep/2;z<W;z+=zstep){
  let covered=false;
  for(const {g,segs} of pts){
   const y=[];for(const [[za,ya],[zb,yb]] of segs){if((za<z)===(zb<z))continue;y.push(mix(ya,yb,(z-za)/(zb-za)));}
   if(!y.length)continue;covered=true;
   y.sort((a,b)=>a-b);const v=y.filter((a,i)=>!i||Math.abs(a-y[i-1])>.0008);
   for(let j=0;j+1<v.length;j+=2)add(g,z,v[j],v[j+1]);
  }if(covered)backs.push('M'+z.toFixed(1)+' 0v'+H);
 }
 for(const {g,segs} of pts){if(!['unBay','unPier','keel','unKeel','unBrace','fin','pod'].includes(g))continue;
  for(const [[z,a],[k,b]] of segs){if(Math.max(a,b)<sy||Math.min(a,b)>sy+H)continue;skin.push('M'+z.toFixed(1)+' '+(a-sy).toFixed(1)+'L'+k.toFixed(1)+' '+(b-sy).toFixed(1));}
 }
 for(let z=0;z<=W;z+=25/M){grid.push('M'+z+' 0v'+H);if(z)grid.push('M'+(-z)+' 0v'+H);}
 for(let y=H;y>0;y-=25/M)grid.push('M-'+W+' '+y+'h'+2*W);
 const layer=g=>bands.has(g)?'<path d="'+bands.get(g).join('')+'" fill="none" stroke="'+(focusColors[g]||'#566572')+'" stroke-width="1.72"/>':'';
 const sorted=[...new Set([...Array.from(bands.keys()).filter(k=>!ordering.includes(k)),...ordering])];
 const sky=(Number.isFinite(right)?Math.min(W-10,right+12):W-12).toFixed(1);
 const skyRay='<path d="M'+sky+' 179V21m-3 6 3-6 3 6" fill="none" stroke="#257a7c" stroke-width="1.3"/>';
 const bits='<rect x="-285" width="570" height="'+H+'" fill="#c0dfe0"/><path d="'+backs.join('')+'" stroke="#ece1c8" stroke-width="1.72"/><path d="'+grid.join('')+'" stroke="#687a722a" fill="none" stroke-width=".8"/>'+sorted.map(layer).join('')+'<path d="'+skin.join('')+'" fill="none" stroke="#233846" stroke-width=".65"/><path d="M0 0v186" stroke="#899680" stroke-width=".9" stroke-dasharray="4 4"/>'+skyRay+'<path d="M-274 177h'+(25/M)+'m0 -2v4m-'+(25/M)+' -4v4" stroke="#394e54" stroke-width="1.2" fill="none"/><text x="-274" y="171" font-size="9" fill="#304850">25 m</text>';
 return {svg:'<svg xmlns="http://www.w3.org/2000/svg" viewBox="-285 0 570 186" role="img" aria-label="Transverse slice with vertical sky visibility">'+bits+'</svg>',left,right,sy};
}
function unIndex(mesh){
 const groups=new Map();for(const t of mesh){const xs=t.p.map(p=>p[0]);for(let k=Math.floor(Math.min(...xs)/32);k<=Math.floor(Math.max(...xs)/32);k++){if(!groups.has(k))groups.set(k,[]);groups.get(k).push(t);}}
 mesh._unBuckets=groups;
}

const unMain=id('unMain'),unTab=id('openUnder');
const un={form:'aft',bi:1,cheek:'early',stern:'flat',layout:'pair',view:'pass',x:434,zoom:1,shiftX:0,shiftY:0,trace:'none',panel:'measure',guides:true,playing:false};
const unNames={pass:'Ground pass · 185 m below the lowest fin',below:'Directly below · orthographic',quarter:'Low broadside quarter · whole ship',along:'Ground level · looking forward along the keel'};
const unTraceNames={none:'The vertical mark locates the active transverse cut.',all:'Solid outlines follow visible features. The dashed keel alignment is a reconstruction.',keel:'The continuous keel is inferred in depth. The dashed line follows its projected broadside alignment.',iv:'The deep aft panel carries the numeral IV.',run:'The visible run reads I, II, III from stern toward prow.',center:'The central projection has a stepped, hanging outline. Its individual function is unresolved.',pod:'The forward pod hangs below the main cargo hold named in the inset.',fin:'The blue-black fin and its projecting tip sit immediately aft of the pod.',brace:'The narrow diagonal fitting slopes upward from the pod to the hull.'};
const uCache=new Map(),uBases=new Map();let unFrame=0,unLast=0,unLastDraw=0,unShownRef='aft/1/early/flat',unDimKey='',unTally=0;
const unMeters=x=>Math.round((x-X0)*M),unDist=x=>x.toFixed(1)+' m';
function unBase(){const k=[un.form,un.bi,un.cheek,un.stern].join('/');return uBases.get(k)||retain(uBases,k,stMake(prModel(un.form,un.bi,un.cheek).all,un.form,un.bi,un.stern),2);}
function unEntry(layout){
 const key=[un.form,un.bi,un.cheek,un.stern,layout].join('/');if(uCache.has(key))return uCache.get(key);
 const mesh=unBuild(unBase(),un.form,un.bi,layout);unIndex(mesh);return retain(uCache,key,{mesh,packed:null,cuts:new Map()},4);
}
function unBayAt(x){return unProfiles.find(b=>x>=Math.min(...b.profile.map(p=>p[0]))&&x<=Math.max(...b.profile.map(p=>p[0])));}
function unStationName(x){const bay=unBayAt(x);if(bay)return 'Bay '+bay.name;if(x>=1110&&x<=1312)return 'Cargo pod';if(x>=1047&&x<=1099)return 'Forward fin';if(x>=562&&x<=635)return 'Central projection';return 'Transverse';}
function unQueue(){if(!unFrame&&!main.hidden&&!unMain.hidden)unFrame=requestAnimationFrame(unDraw);}
function unStop(){un.playing=false;unLast=0;id('unPlay').textContent='▶ Play pass';id('unPlay').setAttribute('aria-label','Play ground pass');}
function unSet(x,view=un.view){unStop();un.x=amt(x,X0,X1);un.view=view;unSync();}
function unToggle(){
 if(un.playing){unStop();unQueue();return;}un.view='pass';if(un.x>=X1-.05)un.x=X0;
 un.playing=true;unLast=0;id('unPlay').textContent='Ⅱ Pause';id('unPlay').setAttribute('aria-label','Pause ground pass');unSync();
}
function unOverlay(sg,canvas,cam){
 const overlay=id('unOv'+sg),w=canvas.clientWidth,h=canvas.clientHeight;overlay.setAttribute('viewBox','0 0 '+w+' '+h);
 const b=unBayAt(un.x);if(!b||!un.guides||un.view==='along'){overlay.replaceChildren();return;}
 const bo=unBounds(un.form,un.bi,b,sg),kh=unKeelEdge(un.form,un.bi,un.x),inside=bo.c-bo.half,yy=at(unFloor,un.x)+4;
 const points=[kh,inside].map(z=>{const q=unPoint([un.x,FOOT-yy,z],cam),mult=cam.persp?1/q[2]:1;return [(q[0]*cam.sx*mult+1)*w/2,(1-q[1]*cam.sy*mult)*h/2];});
 const [[x1,y1],[x2,y2]]=points;if(!points.every(p=>p.every(Number.isFinite))||Math.min(x1,x2)>w||Math.max(x1,x2)<0){overlay.replaceChildren();return;}
 const xx=amt((x1+x2)/2,30,w-31),yy1=amt((y1+y2)/2-11,17,h-8);
 const line='M'+x1+' '+y1+'L'+x2+' '+y2;
 overlay.innerHTML='<path d="'+line+'" stroke="#1a3036" stroke-width="4"/><path d="'+line+'" stroke="#f9dfa0" stroke-width="1.6"/>'+points.map(([x,y])=>'<circle cx="'+x+'" cy="'+y+'" r="2.4" fill="#ffe6aa" stroke="#294348" stroke-width="1"/>').join('')+'<rect x="'+(xx-23)+'" y="'+(yy1-10)+'" width="46" height="15" rx="3" fill="#21353a" opacity=".92"/><text x="'+xx+'" y="'+(yy1+1)+'" text-anchor="middle" font-family="system-ui,sans-serif" fill="#fff4d4" font-size="10">'+unDist((inside-kh)*M)+'</text>';
}
function unRef(){
 const key=[un.form,un.bi,un.cheek,un.stern].join('/');if(unShownRef===key)return;
 const cv=document.createElement('canvas');cv.getBoundingClientRect=()=>({width:1178,height:184});const fit=[747-958-1178*.85/2,747-958+1178*.85/2,675-592-266-184*.84/2,675-592-266+184*.84/2];
 renderShip(cv,unBase(),pixels,axes(0,0),fit,1);id('unPriorImage').setAttribute('href',cv.toDataURL('image/webp',.90));unShownRef=key;
}
function unDraw(ts){
 unFrame=0;if(unMain.hidden||main.hidden||!pixels)return;
 if(un.playing){if(!unLast)unLast=ts;un.x=Math.min(X1,un.x+Math.min(170,ts-unLast)*.054);unLast=ts;if(un.x>=X1)unStop();if(ts-unLastDraw<72){unQueue();return;}}
 unLastDraw=ts;
 const x=Math.round(un.x*10)/10,sectionName=unStationName(x),station=unMeters(x)+' m from stern';
 id('unTrack').value=x;id('unProgress').textContent=station;id('unCutAt').textContent=station;id('unCutName').textContent=sectionName+' section';
 id('unCutDesc').textContent=sectionName.startsWith('Bay')?'Looking toward the bow. The gap beside the keel has a roof. Teal marks a clear vertical sightline.':sectionName==='Cargo pod'?'The fixed pod sections coincide. The adjacent fin sits farther aft, outside this cut.':sectionName==='Forward fin'?'The fixed fin sits aft of the pod. Look beyond the hull edge for a clear vertical sightline.':'Looking toward the bow. Pale ochre marks space with structure overhead.';
 for(const b of unMain.querySelectorAll('[data-ustation]'))b.setAttribute('aria-pressed',String(Math.abs(Number(b.dataset.ustation)-x)<.1));
 for(const l of ['inner','outer']){
  if(un.layout!=='pair'&&un.layout!==l)continue;
  const e=unEntry(l),cv=id('unCanvas'+l),rect=cv.getBoundingClientRect();if(!rect.width||!rect.height)continue;
  if(cv._unDraw===undefined)cv._unDraw=unGPU(cv,pixels)||false;
  const dpr=cv._unDraw?Math.min(devicePixelRatio||1,1.65):Math.min(devicePixelRatio||1,un.playing?.9:1.3),w=Math.max(1,Math.round(rect.width*dpr)),h=Math.max(1,Math.round(rect.height*dpr));
  if(cv.width!==w)cv.width=w;if(cv.height!==h)cv.height=h;
  const cam=unCam(un.view,x,un.zoom,rect.width,rect.height);
  // Shift the projection centre before drawing the mesh and its registered guides.
  const dx=2*un.shiftX/cam.sx,dy=-2*un.shiftY/cam.sy;
  if(cam.persp){
   cam.right=cam.right.map((r,i)=>r+dx*cam.look[i]);
   cam.up=cam.up.map((u,i)=>u+dy*cam.look[i]);
  }else cam.eye=cam.eye.map((v,i)=>v-dx*cam.right[i]-dy*cam.up[i]);
  if(cv._unDraw)cv._unDraw(e,cam);else unSoftware(cv,e.mesh,pixels,cam);
  unOverlay(l,cv,cam);
  const cut=id('unCut'+l);if(cut._entry!==e||cut._x!==x){const key=x.toFixed(1),svg=e.cuts.get(key)||retain(e.cuts,key,unSection(e.mesh,x).svg,14);cut.innerHTML=svg;cut._entry=e;cut._x=x;}
 }
 for(const marker of unMain.querySelectorAll('.unMarker')){marker.setAttribute('transform','translate('+x+' 0)');marker.style.display=x>=158&&x<=1336?'':'none';}
 unRef();if(un.playing)unQueue();
}
function unDims(){
 const key=un.form+'/'+un.bi;if(key===unDimKey)return;unDimKey=key;
 id('unDims').innerHTML=unProfiles.map(b=>{const a=unBounds(un.form,un.bi,b,'inner'),d=unBounds(un.form,un.bi,b,'outer');return '<tr><td><button data-ubay="'+b.at+'">'+b.name+'</button></td><td>'+unMeters(b.at)+' m</td><td>'+b.t+' m</td>'+[a.offset,a.gap,d.offset,d.gap].map(v=>'<td>'+unDist(v)+'</td>').join('')+'</tr>';}).join('');
}
function unSync(){
 for(const [attr,v] of [['ucam',un.view],['unpanel',un.panel]])for(const b of unMain.querySelectorAll('[data-'+attr+']'))b.setAttribute('aria-pressed',String(b.getAttribute('data-'+attr)===v));
 for(const l of ['inner','outer'])for(const pre of ['unCard','unCutwrap'])id(pre+l).hidden=un.layout!==l&&un.layout!=='pair';
 id('unCards').classList.toggle('unSolo',un.layout!=='pair');id('unTraceNote').textContent=unTraceNames[un.trace];id('unLens').textContent=unNames[un.view];id('unScaleReset').textContent=Math.round(un.zoom*100)+'%';
 for(const e of unMain.querySelectorAll('[data-ut]'))e.style.display=un.trace==='all'||un.trace===e.dataset.ut?'':'none';
 for(const k of ['measure','source','judge'])id('unpanel'+k).hidden=k!==un.panel;
 id('unSetupName').textContent=(un.bi===1&&un.form!=='baseline'?345:Math.round(LENGTH*variants[un.bi].fraction*M))+' m · '+formNames[un.form];unDims();unQueue();
}
function hideUnder(){finHide();unStop();unMain.hidden=true;unTab.classList.remove('active');unTab.removeAttribute('aria-current');}
unTab.onclick=()=>{finHide();hideST();pageP.hidden=true;beam.hidden=true;design.hidden=true;unMain.hidden=false;for(const b of [prTab,beamTab,designTab]){b.classList.remove('active');b.removeAttribute('aria-current');}unTab.classList.add('active');unTab.setAttribute('aria-current','page');window.scrollTo(0,0);unSync();};
for(const [name,k] of [['unForm','form'],['unBeam','bi'],['unCheek','cheek'],['unStern','stern'],['unLayout','layout'],['unTrace','trace']])id(name).onchange=e=>{unStop();un[k]=k==='bi'?Number(e.target.value):e.target.value;unSync();};
for(const b of unMain.querySelectorAll('[data-ucam]'))b.onclick=()=>{unStop();un.view=b.dataset.ucam;resetStudyZoom(un);unSync();};
for(const b of unMain.querySelectorAll('[data-ustation]'))b.onclick=()=>unSet(Number(b.dataset.ustation),'pass');
id('unMount').onclick=()=>{const b=unBayAt(un.x)||unProfiles[0],xs=b.seats||b.profile.map(p=>p[0]);unSet(mix(Math.min(...xs),Math.max(...xs),.82),'pass');};
id('unDims').onclick=e=>{const b=e.target.closest('[data-ubay]');if(b)unSet(Number(b.dataset.ubay),'pass');};
for(const b of unMain.querySelectorAll('[data-unpanel]'))b.onclick=()=>{un.panel=b.dataset.unpanel;unSync();};
id('unPlay').onclick=unToggle;id('unTrack').oninput=e=>unSet(Number(e.target.value),'pass');
id('unGuides').onchange=e=>{un.guides=e.target.checked;unQueue();};id('unScaleMinus').onclick=()=>{studyZoom(un,1/1.2,.55,3);unSync();};id('unScalePlus').onclick=()=>{studyZoom(un,1.2,.55,3);unSync();};id('unScaleReset').onclick=()=>{resetStudyZoom(un);unSync();};
for(const layout of ['inner','outer'])studyWheel(id('unCanvas'+layout),un,.55,3,unSync);
const unInspect={iv:[434,'pass'],below:[865,'below'],quarter:[1205,'quarter'],pod:[1205,'pass'],fin:[1068,'pass']};
for(const b of unMain.querySelectorAll('[data-uproof]'))b.onclick=()=>{const [x,v]=unInspect[b.dataset.uproof];Object.assign(un,{zoom:1,shiftX:0,shiftY:0,layout:'pair',form:'aft',bi:1,cheek:'early',stern:'flat'});for(const [k,v] of [['unLayout','pair'],['unForm','aft'],['unBeam','1'],['unCheek','early'],['unStern','flat']])id(k).value=v;unSet(x,v);id('unCards').scrollIntoView({block:'center'});};
for(const b of unMain.querySelectorAll('[data-unzoom]'))b.onclick=()=>{unStop();const svg=b.querySelector('svg,img').cloneNode(true);svg.removeAttribute('id');svg.style.cssText='width:100%;max-height:72vh;object-fit:contain';id('drBig').replaceChildren(svg);id('drBigTitle').textContent=b.getAttribute('aria-label');zoomDialog.showModal();};
document.addEventListener('visibilitychange',()=>{if(document.hidden)unStop();else unQueue();});
new ResizeObserver(unQueue).observe(id('unCards'));unSync();

