// Trace the registered drawing into relief with baked metal and enamel colors.
// World geometry, including selected cast pieces, carries the former profile details.
let finReliefSource;
const finReliefFaces=new Set([
 'artGun','spar','bays','cheek','fin','finGallery','finPlanAft','finArc','finEnd','finUnderPlate','unBayIV'
]);
function finEndStamp(f){
 return f.uv?.every(([u,v])=>u>=349&&u<508&&v>=627&&v<700);
}
function finSourceFace(f){
 return f.paint&&(!f.uv||f.uv.every(([,v])=>v<627));
}
function finReliefField(pixels){
 if(finReliefSource)return finReliefSource;
 const w=1956,h=627,n=w*h,light=new Float32Array(n),bronze=new Float32Array(n),opacity=new Uint8Array(n);
 for(let i=0;i<n;i++){
  const k=i*4,r=pixels[k],g=pixels[k+1],b=pixels[k+2],a=pixels[k+3];
  opacity[i]=a;
  light[i]=a>112?.26*r+.56*g+.18*b:0;
  bronze[i]=a>112?amt((r-b-9)/52,0,1):0;
 }
 function blur(values,radius){
  const row=new Float32Array(n),out=new Float32Array(n),diameter=2*radius+1;
  for(let y=0;y<h;y++){
   const first=y*w,end=first+w-1;let sum=0;
   for(let k=-radius;k<=radius;k++)sum+=values[amt(first+k,first,end)];
   for(let x=first;x<=end;x++){
    row[x]=sum/diameter;
    sum+=values[Math.min(end,x+radius+1)]-values[Math.max(first,x-radius)];
   }
  }
  for(let x=0;x<w;x++){
   let sum=0;
   for(let k=-radius;k<=radius;k++)sum+=row[x+Math.max(0,k)*w];
   for(let y=0;y<h;y++){
    out[x+y*w]=sum/diameter;
    sum+=row[x+Math.min(h-1,y+radius+1)*w]-row[x+Math.max(0,y-radius)*w];
   }
  }
  return out;
 }
 const local=blur(light,5),warm=blur(bronze,1),coverage=blur(opacity,2);
 const metal=warm.slice();
 // Separate brass scrollwork from warm ivory and discard isolated ink specks.
 const [left,top,right,bottom]=[984,281,1649,421];
 for(let y=top;y<bottom;y++)for(let x=left;x<right;x++){
  const i=y*w+x,k=i*4,r=pixels[k],g=pixels[k+1],b=pixels[k+2];
  metal[i]*=amt((g-b-2)/8,0,1)*(1-amt((b-136)/70,0,.94)*amt((48-r+b)/24,0,1));
 }
 const visited=new Uint8Array(n);
 for(let y=top;y<bottom;y++)for(let x=left;x<right;x++){
  const start=y*w+x;
  if(visited[start]||metal[start]<=.25)continue;
  const island=[start];
  visited[start]=1;
  for(let j=0;j<island.length;j++){
   const i=island[j],xx=i%w,yy=Math.floor(i/w);
   for(const next of [xx>left?i-1:-1,xx+1<right?i+1:-1,yy>top?i-w:-1,yy+1<bottom?i+w:-1]){
    if(next<0||visited[next]||metal[next]<=.25)continue;
    visited[next]=1;
    island.push(next);
   }
  }
  if(island.length<52)for(const i of island)metal[i]=0;
 }
 const body=new Float32Array(n),cast=new Float32Array(n);
 for(let i=0;i<n;i++){
  const edge=amt((coverage[i]-155)/84,0,1),level=light[i],chroma=warm[i];
  const stroke=amt(.23+(level-local[i])/63,0,.84);
  const plate=amt((level-27)/185,0,.72);
  body[i]=edge*(stroke*.38+plate*.34+chroma*.35);
  // Treat the warm lion, feathers, scrolls and blade spines as raised bronze.
  // The pale enamel behind them stays close to the ground of the relief.
  cast[i]=edge*(stroke*.28+chroma*(.44+.37*plate)+plate*.05);
 }
 function read(map,u,v){
  const x=amt(u,0,w-1.001),y=amt(v,0,h-1.001),i=Math.floor(y)*w+Math.floor(x),s=x%1,t=y%1;
  return mix(mix(map[i],map[i+1],s),mix(map[i+w],map[i+w+1],s),t);
 }
 return finReliefSource={read,body:blur(body,1),cast:blur(cast,2),metal,opacity};
}
const finSurfaceSections={
 tail:{id:2,title:'Stern armor & pressure hull',focus:'tail',detail:'Smooth armor surrounds a continuous gold edge and a detachable gilt sheer strip.'},
 midship:{id:3,title:'Main hull armor',focus:'midship',detail:'The straight sheer molding and sweeping lower edge are continuous bronze sections fitted to the steel armor.'},
 lower:{id:4,title:'Lower hull & cargo',focus:'belly',detail:'The lower hull has plain steel backing, separate cargo plates, and window and grille openings recessed into their frames.'},
 cathedral:{id:5,title:'Bridge, augur & galleries',focus:'cathedral',detail:'Rebuilt the remaining small façade details as relief. End windows use recessed frames and glazing.'},
 aftdeck:{id:6,title:'Aft gun & dish terraces',focus:'aftdeck',detail:'Converted the remaining façade trim on the terraces to shaped surfaces.'},
 prow:{id:7,title:'Heraldic prow cheeks',focus:'lion-cheeks',detail:'The winged-lion castings lift off the cheek plates on both sides. The relief has separate backs and shaped edges.'},
 axial:{id:8,title:'Axial gun & receiver',focus:'axial-gun',detail:'Rebuilt the remaining collar and barrel linework as small steps in the steel.'},
 sails:{id:9,title:'Gravity sails & roots',focus:'sails',detail:'Each blade has a smooth sweep, a beveled cross-section and a raised spine. Stepped rails seat the blades at their roots.'},
 battery:{id:10,title:'Forecastle batteries',focus:'battery',detail:'Checked the three gun platforms. Their bronze friezes and access hatches are already modeled.'},
 stern:{id:11,title:'Engine bank',focus:'stern',detail:'Checked the bells, flanged guards and throats. The concept-derived metal finish still supplies their surface tone.'}
};
function finAuditSection(face){
 const {group:g,section,assembly}=face;
 if(g==='rail'||g==='sail'||section==='sails')return finSurfaceSections.sails.id;
 if(assembly==='lion-cheeks'||g==='cheek')return finSurfaceSections.prow.id;
 if(assembly==='axial-gun'||g==='artGun'||g==='spar')return finSurfaceSections.axial.id;
 if(face.lowerHullSystem||['bays','cargo','fin','unBayIV','finUnderPlate'].includes(g))return finSurfaceSections.lower.id;
 if(section==='battery')return finSurfaceSections.battery.id;
 if(section==='aftdeck'||['Aft gun terrace','Dish terrace'].includes(face.pickName))return finSurfaceSections.aftdeck.id;
 if(['stSteel','stLip','stBand','finShieldCore'].includes(g)||section==='tail')return finSurfaceSections.tail.id;
 if(section==='stern')return finSurfaceSections.stern.id;
 if(g==='finGallery'||g==='finPlanAft'||g==='finEnd'||g==='finArc'||section==='cathedral')return finSurfaceSections.cathedral.id;
 if(g==='armor'&&face.p.every(p=>FOOT-p[1]>437))return finSurfaceSections.lower.id;
 return finSurfaceSections.midship.id;
}
function finAuditValue(){
 return fin.audit==='all'?1:finSurfaceSections[fin.audit]?.id??0;
}

function finFinishHullSurfaces(mesh){
 const skinGroups=new Set(['armor','plates','cargo','finShieldCore','stSteel','stLip','stBand']);
 // Fit the sweep to the installed skin, after the hull and projecting
 // shields have been shaped. Use the outermost triangle of the given plate.
 const pitch=16,bins=new Map();
 for(const f of mesh){
  if(f.lowerHullSystem||!['armor','stSteel'].includes(f.group)||f.uv)continue;
  const [a,b,c]=f.p;
  if(a[2]+b[2]+c[2]<=0)continue;
  const ux=b[0]-a[0],uy=b[1]-a[1],vx=c[0]-a[0],vy=c[1]-a[1],det=ux*vy-uy*vx;
  if(Math.abs(det)<1e-6)continue;
  const x0=Math.max(244,Math.min(a[0],b[0],c[0])),x1=Math.min(1310,Math.max(a[0],b[0],c[0]));
  const y0=Math.max(381,FOOT-Math.max(a[1],b[1],c[1])),y1=Math.min(538,FOOT-Math.min(a[1],b[1],c[1]));
  if(x0>x1||y0>y1)continue;
  const face={a,ux,uy,vx,vy,det,uz:b[2]-a[2],vz:c[2]-a[2],group:f.group};
  for(let j=Math.floor(y0/pitch);j<=Math.floor(y1/pitch);j++)for(let i=Math.floor(x0/pitch);i<=Math.floor(x1/pitch);i++){
   const key=j*128+i;
   if(!bins.has(key))bins.set(key,[]);
   bins.get(key).push(face);
  }
 }
 function depth(x,y,group){
  let z=-Infinity;
  const column=Math.floor(x/pitch),row=Math.floor(y/pitch);
  for(const {a,ux,uy,vx,vy,uz,vz,det,group:source} of bins.get(row*128+column)??[]){
   if(source!==group)continue;
   const px=x-a[0],py=FOOT-y-a[1],u=(px*vy-py*vx)/det,v=(ux*py-uy*px)/det;
   if(u>=-1e-5&&v>=-1e-5&&u+v<=1.00001)z=Math.max(z,a[2]+u*uz+v*vz);
  }
  return z;
 }
 for(const f of mesh){
  if(!skinGroups.has(f.group)||!finSourceFace(f))continue;
  f.paint=false;f.uv=undefined;f.surfaceAudit=finAuditSection(f);
  if(f.group==='armor'&&!f.lowerHullSystem&&!f.pickName){
   // The shading transition into the unplated machinery wall follows the
   // architecture. The original image's ink strokes are excluded here.
   f.color='#343944';
   f.vertexLight=f.p.map(([x,h])=>{
    const t=amt((FOOT-h-420)/38,0,1),u=amt((x-515)/530,0,1);
    return .80+.052*u-.12*t;
   });
  }else if(f.group==='stSteel'&&f.wingBlade){
   f.color='#292e39';
   f.vertexLight=f.p.map(([x,h])=>.86+.08*amt((h-115)/178,0,1)+.06*amt(x/stJoin,0,1));
  }else{
   f.light=amt(f.light,.81,1.09);
  }
 }
 // An uninterrupted closed profile for each molding, including dark heel,
 // polished bevel, bronze face and the return that sits inside the plate.
 const colors=['#403125','#d4ae67','#a7854e','#85643e','#4f3a2b','#392b22'];
 const section=[[-1,-.35],[-1,.45],[-.65,1.95],[.65,1.95],[1,.56],[1,-.35]];
 function sweep(label,group,first,last,center,width,shade,serial){
  const steps=Math.ceil((last-first)/3);
  for(const side of [-1,1]){
   const key=group==='stSteel'?'tail':'midship';
   const append=(a,b,c,color,light)=>{
    if(side<0)[b,c]=[c,b];
    mesh.push({p:[a,b,c],group,section:key,solid:serial,pickName:'/ '+label,paint:false,
     color,light,edge:0,surfaceAudit:finSurfaceSections[key].id,surfaceKind:'machined'});
   };
   const cap=(row,back)=>{
    for(let k=1;k+1<row.length;k++)append(row[0],row[back?k+1:k],row[back?k:k+1],colors[4],.88);
   };
   let before=null;
   for(let i=0;i<=steps;i++){
    const x=mix(first,last,i/steps),y=center(x),half=width(x);
    const row=section.map(([v,out])=>{
     const h=y+v*half;
     return [x,FOOT-h,side*(depth(x,h,group)+out*shade)];
    });
    if(!row.every(p=>Number.isFinite(p[2]))){if(before)cap(before,false);before=null;continue;}
    if(before)for(let j=0;j<row.length;j++){
     const k=(j+1)%row.length,c=colors[j],l=[.82,1.08,.98,.86,.84,.78][j];
     append(before[j],row[j],row[k],c,l);append(before[j],row[k],before[k],c,l);
    }
    else cap(row,true);
    before=row;
   }
   if(before)cap(before,false);
  }
 }
 const sheer=x=>393;
 const sternWidth=x=>mix(.45,3.65,amt((x-247)/17,0,1));
 const bowWidth=x=>mix(.48,3.65,amt((965-x)/15,0,1));
 sweep('stern gilt sheer molding','stSteel',247,514.96,sheer,sternWidth,1,199000);
 sweep('hull gilt sheer molding','armor',515.02,965,sheer,bowWidth,1,199001);
 const turn=[[515,425],[1196,425],[1216,426],[1235,431],[1252,441],[1268,457],[1281,476],[1293,499],[1301,520]];
 const bowEdge=x=>{
  const i=Math.max(1,turn.findIndex(p=>p[0]>=x)),[a,b]=[turn[i-1],turn[i]];
  const q=turn[Math.max(0,i-2)],r=turn[Math.min(i+1,turn.length-1)],run=b[0]-a[0],t=(x-a[0])/run;
  const m0=(b[1]-q[1])/(b[0]-q[0]),m1=(r[1]-a[1])/(r[0]-a[0]);
  return mix(a[1],b[1],t*t*(3-2*t))+run*t*(1-t)*(m0*(1-t)-m1*t);
 };
 sweep('hull curved edge molding','armor',515.02,1301,bowEdge,()=>2.55,1.08,199002);
}

function finSculptArtwork(mesh,pixels){
 const {read,body,cast,metal,opacity}=finReliefField(pixels),result=[],endBounds=new Map(),endCaps=new Map();
 for(const f of mesh){
  if(!['finGallery','finEnd','finArc'].includes(f.group))continue;
  const [a,b,c]=f.p;
  const limits=endBounds.get(f.solid)??[Infinity,-Infinity];
  limits[0]=Math.min(limits[0],a[0],b[0],c[0]);
  limits[1]=Math.max(limits[1],a[0],b[0],c[0]);
  endBounds.set(f.solid,limits);
 }
 // Slice each artwork triangle on the same UV grid as its neighbours.
 // Shared cut points keep each decorated shell continuous.
 const split=(poly,axis,cut)=>{
  const low=[],high=[];
  for(let i=0;i<poly.length;i++){
   const a=poly[i],b=poly[(i+1)%poly.length],aHere=a[axis]<=cut,bHere=b[axis]<=cut;
   (aHere?low:high).push(a);
   if(aHere===bHere)continue;
   const t=(cut-a[axis])/(b[axis]-a[axis]),seam=a.map((value,j)=>j===axis?cut:mix(value,b[j],t));
   low.push(seam);high.push(seam);
  }
  return [low,high];
 };
 function chop(poly,axis,stride,consume){
  let low=Infinity,high=-Infinity;
  for(const p of poly){low=Math.min(low,p[axis]);high=Math.max(high,p[axis]);}
  for(let edge=(Math.floor(low/stride)+1)*stride;edge<high-1e-5;edge+=stride){
   if(edge-low<1e-5)continue;
   const [piece,rest]=split(poly,axis,edge);
   if(piece.length>=3)consume(piece);
   poly=rest;low=edge;
   if(poly.length<3)return;
  }
  consume(poly);
 }
 // Sample the palette at build time. The finished mesh carries its own
 // material colors, with no live broadside UV on the audited surfaces.
 const rgbAt=(u,v,fallback)=>{
  const width=1956,height=627;
  const x=amt(u,0,width-1.001),y=amt(v,0,height-1.001),i=(Math.floor(y)*width+Math.floor(x))*4;
  const s=x%1,t=y%1,step=width*4;
  const w0=(1-s)*(1-t)*pixels[i+3],w1=s*(1-t)*pixels[i+7],
   w2=(1-s)*t*pixels[i+step+3],w3=s*t*pixels[i+step+7];
  const sum=w0+w1+w2+w3;
  if(sum<28)return fallback;
  const get=k=>Math.round((pixels[i+k]*w0+pixels[i+k+4]*w1+pixels[i+step+k]*w2+pixels[i+step+k+4]*w3)/sum);
  return (get(0)<<16)|(get(1)<<8)|get(2);
 };
 const setting=p=>p[3]-20,altitude=p=>p[4]+79;
 const bronzeLevel=(p)=>read(metal,p[3],p[4]);
 // The source masks also define the outline of the removable casting.
 const ornament=p=>altitude(p)>359&&altitude(p)<500?bronzeLevel(p)-.25:-1;
 function cutField(poly,field,limit){
  return split(poly.map(v=>v.concat(field(v))),poly[0].length,limit)
   .map(part=>part.map(v=>v.slice(0,-1)));
 }
 function materialFace(face,points,colors,label,shade,region,kind='profile'){
  result.push({...face,p:points,uv:undefined,paint:false,vertexColor:colors,
   vertexLight:shade,pickName:label??face.pickName,inspectKey:label?undefined:face.inspectKey,
   inspectLabel:label?undefined:face.inspectLabel,surfaceAudit:region,surfaceKind:kind});
 }
 function castSurface(face,poly,region,label,direction,project){
  const crest=poly.map(p=>project(p,1)),heel=poly.map(([x,h,z])=>[
   x-direction[0]*.22,h-direction[1]*.22,z-direction[2]*.22]);
  const rim=[0x554226,0x554226,0x554226],rear=[0x322b24,0x322b24,0x322b24];
  for(let k=1;k<poly.length-1;k++){
   const a=[crest[0],crest[k],crest[k+1]];
   materialFace(face,a.map(v=>v[0]),a.map(v=>v[1]),label,a.map(v=>v[2]),region,'cast');
   materialFace(face,[heel[0],heel[k+1],heel[k]],rear,label,[.86,.86,.86],region,'cast');
  }
  // Adjacent samples share their edge positions. Add side walls only on the
  // traced perimeter so the casting reads correctly from the edge or behind.
  for(let k=0;k<poly.length;k++){
   const j=(k+1)%poly.length;
   if(Math.abs(poly[k][5])>1e-6||Math.abs(poly[j][5])>1e-6)continue;
   const a=crest[k][0],b=crest[j][0],c=heel[j],d=heel[k];
   materialFace(face,[a,b,c],rim,label,[.91,.91,.84],region,'cast');
   materialFace(face,[a,c,d],rim,label,[.91,.84,.84],region,'cast');
  }
 }
 for(const f of mesh){
  if(finEndStamp(f)&&['finGallery','finEnd','finArc'].includes(f.group)){
   const [a,b,c]=f.p,limits=endBounds.get(f.solid);
   const side=(a[0]+b[0]+c[0])/3<(limits[0]+limits[1])*.5?-1:1;
   if(f.group!=='finArc'){
    const key=f.solid+'/'+side;
    if(!endCaps.has(key))endCaps.set(key,{tiles:[],side});
    endCaps.get(key).tiles.push(f);
   }
   result.push({...f,uv:undefined,paint:false,surfaceAudit:finAuditSection(f)});
   continue;
  }
  if(!finSourceFace(f)){result.push(f);continue;}
  const region=finAuditSection(f),fallback=parseInt(f.color.slice(1),16);
  const dropProjection=()=>result.push({...f,uv:undefined,paint:false,surfaceAudit:region});
  if(!finReliefFaces.has(f.group)){dropProjection();continue;}
  const [a,b,c]=f.p,du=b.map((k,i)=>k-a[i]),dv=c.map((k,i)=>k-a[i]);
  const normal=[du[1]*dv[2]-du[2]*dv[1],du[2]*dv[0]-du[0]*dv[2],du[0]*dv[1]-du[1]*dv[0]];
  const length=Math.hypot(...normal);
  if(length<1e-6||(!f.uv&&Math.abs(normal[2])/length<.13)){dropProjection();continue;}
  const vertices=f.p.map(([x,h,z],i)=>[x,h,z,...(f.uv?.[i]??[x+20,FOOT-h-79])]);
  const [p,q,r]=vertices,area=(q[3]-p[3])*(r[4]-p[4])-(q[4]-p[4])*(r[3]-p[3]);
  if(Math.abs(area)<.002){dropProjection();continue;}
  const group=f.group;
  let stride=5.5,raise=3.1,field=body;
  if(group==='cheek'){stride=4.5;raise=6.4;field=cast;}
  else if(group==='finGallery'||group==='finPlanAft'){stride=3.5;raise=3.25;}
  else if(group==='unBayIV'){stride=5;raise=3.5;}
  const side=Math.sign(a[2]+b[2]+c[2])||1;
  let direction=[0,0,side];
  if(f.uv&&Math.abs(normal[2])/length<.4){
   const winding=Math.sign(normal[2])*side||Math.sign(normal[0])||1;
   direction=normal.map(n=>n*winding/length);
  }
  const colorSeat=p=>{
   const y=altitude(p),x=setting(p);
   return x>=1277&&y>=361&&y<=497?0x9c998b:0x1e222b;
  };
  const project=([x,h,z,u,v],mode=0)=>{
   const value=read(field,u,v);
   const height=mode===2?0:mode===1?1.16+raise*value:raise*value;
   // Keep the separately modeled Roman numeral clear of the casing beneath it.
   const numeral=group==='unBayIV'&&x>400&&x<470&&h>68&&h<108;
   const step=amt(Math.max(412-x,x-452,73-h,h-97)/9,0,1);
   const fit=numeral?step:f.uv?1:amt(Math.abs(z)/2,0,1);
   const sx=(read(field,u+1.65,v)-read(field,u-1.65,v))*raise/3.3;
   const sy=(read(field,u,v-1.65)-read(field,u,v+1.65))*raise/3.3;
   const n=Math.hypot(.65*sx,.65*sy,1);
   const shade=mode===2?.89*f.light:amt((.99+.20*sx-.28*sy)/n+.01,.76,1.19)*f.light;
   const p=[x+direction[0]*height*fit,h+direction[1]*height*fit,z+direction[2]*height*fit];
   return [p,mode===2?colorSeat([x,h,z,u,v]):rgbAt(u,v,fallback),shade];
  };
  function emitSurface(poly,mode=0){
   if(poly.length<3)return;
   const sketch=poly.map(p=>project(p,mode));
   for(let i=1;i<poly.length-1;i++){
    const b=poly[i],c=poly[i+1],a=poly[0];
    if(Math.abs((b[3]-a[3])*(c[4]-a[4])-(b[4]-a[4])*(c[3]-a[3]))<1e-5)continue;
    const corners=[sketch[0],sketch[i],sketch[i+1]];
    materialFace(f,corners.map(a=>a[0]),corners.map(a=>a[1]),null,corners.map(a=>a[2]),region);
   }
  }
  const emit=slice=>{
   let poly=slice;
   if(slice.some(v=>read(opacity,v[3],v[4])<82)){
    const [,visible]=cutField(slice,p=>read(opacity,p[3],p[4]),82);
    poly=visible;
   }
   if(poly.length<3)return;
   if(group!=='cheek'){emitSurface(poly);return;}
   const marked=poly.map(p=>p.concat(ornament(p)));
   if(marked.every(p=>p[5]<=0)){emitSurface(poly);return;}
   const [ground,cast]=marked.every(p=>p[5]>0)?[[],marked]:split(marked,5,0);
   emitSurface(ground);
   if(cast.length>=3){
    emitSurface(cast,2);
    castSurface(f,cast,region,'/ heraldic bronze casting',direction,project);
   }
  };
  chop(vertices,4,stride,row=>chop(row,3,stride,emit));
 }
 finCarveGalleryEnds(result,endCaps);
 return result;
}

// The end walls were textured with the same small architectural swatch.
// Fit window bays to the wall triangles in their local width/height coordinates.
function finCarveGalleryEnds(result,caps){
 let solid=190000;
 for(const {tiles,side} of caps.values()){
  const triangles=tiles.filter(f=>f.p.every(p=>p[2]>=-1e-6)).map(f=>{
   const [a,b,c]=f.uv,ux=b[0]-a[0],uy=b[1]-a[1],vx=c[0]-a[0],vy=c[1]-a[1];
   return {face:f,origin:a,ux,uy,vx,vy,area:ux*vy-uy*vx};
  }).filter(t=>Math.abs(t.area)>1e-6);
  function wall(u,v,offset){
   let hit=null;
   for(const {face,origin,ux,uy,vx,vy,area} of triangles){
    const dx=u-origin[0],dy=v-origin[1],a=(dx*vy-dy*vx)/area,b=(ux*dy-uy*dx)/area;
    if(a< -1e-5||b< -1e-5||a+b>1.00001)continue;
    const [p,q,r]=face.p;
    const xyz=p.map((value,i)=>value+a*(q[i]-value)+b*(r[i]-value));
    if(!hit||xyz[0]*side>hit[0]*side)hit=xyz;
   }
   if(hit)hit[0]+=side*offset;
   return hit;
  }
  const example=tiles[0],xs=tiles.flatMap(f=>f.p.map(p=>p[1]));
  const stories=Math.max(...xs)-Math.min(...xs)>30?2:1;
  const flip=([x,h,z])=>[x,h,-z];
  const draw=(a,b,c,color)=>{
   if(side<0)[b,c]=[c,b];
   const face={p:[a,b,c],color,light:1,edge:0,group:example.group,
    pickName:example.pickName,assembly:example.assembly,section:example.section,
    inspectLabel:example.inspectLabel,inspectKey:example.inspectKey,solid,paint:false};
   result.push(face,{...face,p:[flip(a),flip(c),flip(b)]});
  };
  for(let row=0;row<stories;row++){
   const base=631+row*64/stories,pitch=64/stories;
   for(let u=435;u<=499;u+=14){
    const arch=(w,head,foot,off)=>[
     [-w,foot],[w,foot],[w,(head+foot)*.55],[w*.55,head+2],
     [0,head],[-w*.55,head+2],[-w,(head+foot)*.55]
    ].map(([du,v])=>wall(u+du,base+v,off));
    const seat=arch(4.7,pitch*.13,pitch*.84,.18);
    const rim=arch(4.7,pitch*.13,pitch*.84,1.48);
    const reveal=arch(3.05,pitch*.22,pitch*.74,1.48);
    const pane=arch(3.05,pitch*.22,pitch*.74,.25);
    if([seat,rim,reveal,pane].some(loop=>loop.includes(null)))continue;
    solid++;
    const bevel=['#433e36','#8a7756','#2b2c2c'];
    const bands=[seat,rim,reveal,pane];
    for(let j=0;j<3;j++)for(let i=0;i<rim.length;i++){
     const k=(i+1)%rim.length,a=bands[j],b=bands[j+1];
     draw(a[i],a[k],b[k],bevel[j]);draw(a[i],b[k],b[i],bevel[j]);
    }
    for(let i=1;i<pane.length-1;i++)draw(pane[0],pane[i],pane[i+1],row?'#6b6242':'#746b45');
    const jamb=[wall(u-.56,base+pitch*.27,.52),wall(u+.56,base+pitch*.27,.52),
     wall(u+.56,base+pitch*.74,.52),wall(u-.56,base+pitch*.74,.52)];
    if(!jamb.includes(null)){
     draw(jamb[0],jamb[1],jamb[2],'#3f382c');draw(jamb[0],jamb[2],jamb[3],'#3f382c');
    }
   }
  }
 }
}

// These large fittings follow the drawn grilles and segmented bronze cargo case.
// Windows and apertures are framed as actual returns with faces set behind their lips.
// Register the fittings to the installed outside surface. The drawing fixes
// their silhouettes and spacing; the offsets resolve the thickness of the parts.
function finRefitHullFittings(mesh,wrapped){
 const baseGroups=new Set(['armor','finShieldCore','cargo']);
 if(wrapped)for(const group of ['stSteel','stLip','stGroove','stBand'])baseGroups.add(group);
 const cell=14,bins=new Map(),masks=[];
 const bounds=poly=>[Math.min(...poly.map(p=>p[0])),Math.max(...poly.map(p=>p[0])),
  Math.min(...poly.map(p=>p[1])),Math.max(...poly.map(p=>p[1]))];
 const intersects=(a,b)=>a[0]<=b[1]&&a[1]>=b[0]&&a[2]<=b[3]&&a[3]>=b[2];
 const area=([a,b,c])=>(b[0]-a[0])*(c[1]-a[1])-(b[1]-a[1])*(c[0]-a[0]);
 const box=[364,1310,431,566];
 for(const f of mesh){
  if(!baseGroups.has(f.group)||f.p.every(p=>p[2]<=0))continue;
  const triangle=f.p.map(([x,h,z])=>[x,FOOT-h,z]);
  const extent=bounds(triangle);
  if(!intersects(extent,box))continue;
  const [a,b,c]=triangle,det=area(triangle);
  if(Math.abs(det)<1e-6)continue;
  const plane={a,ux:b[0]-a[0],uy:b[1]-a[1],vx:c[0]-a[0],vy:c[1]-a[1],uz:b[2]-a[2],vz:c[2]-a[2],det};
  for(let y=Math.floor(Math.max(box[2],extent[2])/cell);y<=Math.floor(Math.min(box[3],extent[3])/cell);y++){
   for(let x=Math.floor(Math.max(box[0],extent[0])/cell);x<=Math.floor(Math.min(box[1],extent[1])/cell);x++){
    const k=y*100+x;
    if(!bins.has(k))bins.set(k,[]);
    bins.get(k).push(plane);
   }
  }
 }
 function depth(x,y){
  let z=-Infinity;
  for(const {a,ux,uy,vx,vy,uz,vz,det} of bins.get(Math.floor(y/cell)*100+Math.floor(x/cell))??[]){
   const px=x-a[0],py=y-a[1],u=(px*vy-py*vx)/det,v=(ux*py-uy*px)/det;
   if(u>=-1e-5&&v>=-1e-5&&u+v<=1.00001)z=Math.max(z,a[2]+u*uz+v*vz);
  }
  return z;
 }
 const sideDepth=(p,off)=>[p[0],FOOT-p[1],depth(...p)+off];
 const clipRect=(a,b,c,d,k)=>[[a+k,b],[c-k,b],[c,b+k],[c,d-k],[c-k,d],[a+k,d],[a,d-k],[a,b+k]];
 const center=poly=>poly.reduce(([x,y],p)=>[x+p[0]/poly.length,y+p[1]/poly.length],[0,0]);
 const shrink=(poly,t)=>{const c=center(poly);return poly.map(p=>p.map((v,i)=>mix(v,c[i],t)));};
 function maskPieces(poly){
  const sign=poly.reduce((n,a,i)=>{const b=poly[(i+1)%poly.length];return n+a[0]*b[1]-a[1]*b[0];},0);
  const p=sign<0?poly.slice().reverse():poly.slice(),pieces=[];
  const at=i=>p[(i+p.length)%p.length];
  if(p.every((q,i)=>area([at(i-1),q,at(i+1)])>=0))return [p];
  while(p.length>3){
   const i=p.findIndex((b,j)=>{
    const a=at(j-1),c=at(j+1);
    return area([a,b,c])>0&&!p.some(v=>v!==a&&v!==b&&v!==c&&
     area([a,b,v])>=0&&area([b,c,v])>=0&&area([c,a,v])>=0);
   });
   if(i<0)break;
   pieces.push([at(i-1),p[i],at(i+1)]);
   p.splice(i,1);
  }
  return [...pieces,p];
 }
 const contour=(poly,spacing=poly)=>poly.flatMap((p,i)=>{
  const j=(i+1)%poly.length,q=poly[j],a=spacing[i],b=spacing[j];
  const n=Math.max(1,Math.ceil(Math.hypot(b[0]-a[0],b[1]-a[1])/4));
  return Array.from({length:n},(_,k)=>p.map((v,j)=>mix(v,q[j],k/n)));
 });
 const added=[];
 let solid=185000;
 function buildPart(name,section,group){
  const serial=solid++;
  function triangle(a,b,c,color,paint=false,light=.95){
   if(![a,b,c].every(p=>p.every(Number.isFinite)))return;
   const reflected=([x,h,z])=>[x,h,-z];
   const model={p:[a,b,c],group,section,pickName:'/ '+name[0].toLowerCase()+name.slice(1),solid:serial,paint,
    color,light,edge:0,lowerHullSystem:true};
   added.push(model,{...model,p:[reflected(a),reflected(c),reflected(b)]});
  }
  return {
   loop(a,b,color,shade=.95){
    for(let i=0;i<a.length;i++){
     const j=(i+1)%a.length;
     const finish=Array.isArray(color)?color[i]:color;
     triangle(a[i],a[j],b[j],finish,false,shade);
     triangle(a[i],b[j],b[i],finish,false,shade);
    }
   },
   cap(row,mid,color,art=false,shade=.95){
    for(let i=0;i<row.length;i++)triangle(row[i],row[(i+1)%row.length],mid,color,art,shade);
   }
  };
 }
 // A removable casting has a bezel, sloping jambs and a closed metal back.
 // Each glass/slat surface is behind its own lip. Sample the same shell at
 // the inner and outer rings so the casing follows the hull's rake.
 function plate(name,poly,section,palette,lift,{art=false,group='armor',holes=[]}={}){
  const base=.16,outline=contour(poly),inset=shrink(poly,.055),middle=center(poly);
  const seat=outline.map(p=>sideDepth(p,base)),shoulder=outline.map(p=>sideDepth(p,lift*.58));
  const face=contour(inset,poly).map(p=>sideDepth(p,lift)),back=sideDepth(middle,base);
  const front=sideDepth(middle,lift);
  if([back,front,...seat,...face,...shoulder].some(p=>!Number.isFinite(p[2])))return false;
  const part=buildPart(name,section,group);
  part.loop(seat,shoulder,palette[0],.91);
  part.loop(shoulder,face,palette[1],1.06);
  skin(part,inset,lift,palette[2],art,.96,false,holes);
  skin(part,poly,base,palette[0],false,.86,true);
  coat(poly,section==='belly'?'#343238':'#292e34');
  return true;
 }
 function coat(poly,color){
  for(const piece of maskPieces(poly))masks.push({poly:piece,b:bounds(piece),color});
 }
 function skin(part,outline,offset,color,art,light,reverse=false,holes=[]){
  // A common grid follows changes in rake without long triangles cutting
  // through the shell behind the window or showing its reflection twice.
  const [x0,x1,y0,y1]=bounds(outline),pitch=3.4;
  const cutX=(p,x)=>cut(p,[x,1],[x,0]),cutY=(p,y)=>cut(p,[0,y],[1,y]);
  for(const tile of maskPieces(outline)){
   let rest=tile;
   for(let y=y0;y<y1&&rest.length>=3;y+=pitch){
    const [remaining,band]=cutY(rest,y+pitch);rest=remaining;
    let row=band;
    for(let x=x0;x<x1&&row.length>=3;x+=pitch){
     const [tail,quad]=cutX(row,x+pitch);row=tail;
     if(quad.length<3)continue;
     let pieces=[quad];
     const cellBounds=bounds(quad);
     for(const hole of holes){
      if(!intersects(cellBounds,hole.b))continue;
      pieces=pieces.flatMap(region=>subtract(region,hole.poly).outside);
     }
     for(const region of pieces){
      const vertices=region.map(p=>sideDepth(p,offset));
      if(reverse)vertices.reverse();
      part.cap(vertices,sideDepth(center(region),offset),color,art,light);
     }
    }
   }
  }
 }
 function aperture(part,poly,lip,floor,palette){
  const outer=poly.map(p=>sideDepth(p,lip)),inside=shrink(poly,.30);
  const chamfer=inside.map(p=>sideDepth(p,lip-.20)),well=inside.map(p=>sideDepth(p,floor));
  const bottom=sideDepth(center(poly),floor);
  if([bottom,...outer,...chamfer,...well].some(p=>!Number.isFinite(p[2])))return;
  part.loop(outer,chamfer,palette[0],1.10);
  part.loop(chamfer,well,palette[1],.92);
  part.cap(well,bottom,palette[2],false,1);
 }
 const steel=['#23252a','#56514a','#30323a'],bronze=['#49372b','#a48150','#8a6844'];
 const machineryArmor=[
  ['Aft machinery lintel',[[396,440],[517,440],[511,463],[407,465],[391,469]]],
  ['Aft deflection plate',[[391,497],[510,497],[491,516],[377,516]]],
  ['Machinery bulkhead rib',[[523,447],[565,444],[569,482],[552,533],[522,532]]],
  ['Midship angled armor plate',[[580,500],[787,499],[790,514],[771,530],[590,530],[573,514]]],
  ['Fore machinery baffle',[[786,530],[817,502],[886,503],[862,529],[831,540],[794,540]]],
  ['Lighter bay overhead armor',[[718,529],[796,529],[813,538],[796,544],[728,544]]],
  ['Forward ribbed bulkhead',[[987,443],[1065,444],[1062,522],[1049,536],[1012,534],[986,515]]],
  ['Cargo casing upper header',[[1068,435],[1205,432],[1231,440],[1252,453],[1217,450],[1070,451]]],
  ['Cargo casing lower sill',[[1072,518],[1241,517],[1268,510],[1282,521],[1274,536],[1090,542],[1072,536]]],
  ['Cargo casing lower armor skirt',[[1109,544],[1245,542],[1269,538],[1235,555],[1205,562],[1110,562]]]
 ];
 function stiffener(part,poly,base,rise,palette){
  const [x0,x1,y0,y1]=bounds(poly),vertical=y1-y0>x1-x0;
  const [first,last,across,span]=vertical?[y0,y1,(x0+x1)/2,x1-x0]:[x0,x1,(y0+y1)/2,y1-y0];
  const ring=[[-.50,-.12],[-.33,rise],[.33,rise],[.50,-.12]],steps=Math.ceil((last-first)/2.3);
  const colors=[palette[0],palette[1],palette[0],palette[0]];
  let before=null;
  for(let i=0;i<=steps;i++){
   const along=mix(first,last,i/steps),taper=.56+.44*amt(Math.min(along-first,last-along)/2,0,1);
   const row=ring.map(([fraction,offset])=>{
    const u=across+span*fraction*taper;
    return sideDepth(vertical?[u,along]:[along,u],base+offset*taper);
   });
   if(!row.every(p=>Number.isFinite(p[2])))return;
   if(before)part.loop(before,row,colors,1);
   if(!i||i===steps)part.cap(row,center3(row),palette[0]);
   before=row;
  }
 }
 const center3=points=>points[0].map((_,i)=>points.reduce((n,p)=>n+p[i],0)/points.length);
 const armorRibs={
  'Aft deflection plate':[clipRect(395,502,494,505,1.2),clipRect(389,509,489,512,1.2)],
  'Machinery bulkhead rib':Array.from({length:4},(_,i)=>clipRect(530+i*7,472,533+i*7,521-i,1)),
  'Midship angled armor plate':[clipRect(594,505,774,509,1.6),clipRect(590,516,770,521,1.6)],
  'Fore machinery baffle':[clipRect(816,511,873,515,1.4),clipRect(802,521,861,525,1.4)],
  'Forward ribbed bulkhead':Array.from({length:10},(_,i)=>clipRect(992+i*7,447,995+i*7,515+Math.min(11,i*2),1.1))
 };
 for(const [name,poly] of machineryArmor){
  const cargo=name.startsWith('Cargo');
  const lift=cargo?3.25:2.65,section=cargo?'belly':'midship';
  if(!plate(name,poly,section,cargo?bronze:steel,lift,{art:true,group:cargo?'cargo':'armor'}))continue;
  if(!armorRibs[name])continue;
  const ribs=buildPart(name,section,'armor');
  const vertical=name.endsWith('rib')||name.endsWith('bulkhead');
  for(const rib of armorRibs[name])stiffener(ribs,rib,lift,vertical?2.05:1.35,
   vertical?['#514537','#807259']:['#2b2c31','#42474f']);
 }
 const doors=[
  [[1084,456],[1102,456],[1102,486],[1095,492],[1095,513],[1084,513]],
  [[1106,456],[1143,456],[1143,486],[1124,500],[1124,513],[1105,513],[1105,493]],
  [[1148,456],[1172,456],[1172,513],[1130,513],[1130,503],[1148,490]],
  [[1184,456],[1209,456],[1220,463],[1220,507],[1214,513],[1184,513]],
  [[1224,464],[1249,477],[1258,489],[1253,505],[1245,513],[1224,513]]
 ];
 // This is one dark mounting field behind all five panels. Remove the
 // engraved outlines from the backing where they used to represent the doors.
 coat([[1080,451],[1212,451],[1250,471],[1266,489],[1254,517],[1080,518]],'#463b30');
 doors.forEach((poly,i)=>plate('Cargo casing panel '+(i+1),poly,'belly',
  [...bronze.slice(0,2),['#876742','#947449','#826441','#8f6c47','#97754e'][i]],3.65,{art:true,group:'cargo'}));

 function bank({name,x,y,w,h,columns,rows,vent=false,section='midship'}){
  const color=vent?'#41434a':'#373a3b';
  const outline=clipRect(x,y,x+w,y+h,Math.min(3.1,h*.15));
  const unit=(w-6)/columns,story=(h-5)/rows;
  const slots=[];
  for(let r=0;r<rows;r++)for(let c=0;c<columns;c++){
   const a=x+3+c*unit,b=y+2.5+r*story;
   const lx=a+unit*(vent?.28:.14),rx=a+unit*(vent?.72:.85);
   const ty=b+story*(vent?.19:.15),by=b+story*(vent?.79:.85);
   const poly=clipRect(lx,ty,rx,by,.2);
   const glass=vent?'#1a1c21':['#897751','#584d36','#776a48','#655436','#655d44'][(r*7+c*3)%5];
   slots.push({poly,b:bounds(poly),glass});
  }
  // Each cassette has openings cut through its face. Its panes and grilles
  // sit inside the metal body, above the closed back of the same part.
  const lip=3.24;
  if(!plate(name,outline,section,[steel[0],vent?'#777364':'#6e614d',color],lip,{holes:slots}))return;
  const inserts=buildPart(name,section,'armor');
  for(const {poly,glass} of slots)aperture(inserts,poly,lip,vent?.86:1.43,
   [vent?'#59574d':'#6c604d','#262729',glass]);
 }
 [
  {name:'Aft observation window bank',x:412,y:466,w:91,h:27,columns:15,rows:4,section:'tail'},
  {name:'Perforated machinery grille',x:588,y:442,w:73,h:37,columns:13,rows:7,vent:true},
  {name:'Aft machinery window bank',x:668,y:445,w:78,h:41,columns:12,rows:4},
  {name:'Main machinery window bank',x:752,y:443,w:105,h:45,columns:17,rows:4},
  {name:'Forward machinery window bank',x:861,y:445,w:49,h:37,columns:8,rows:3},
  {name:'Forward vent grille',x:936,y:461,w:48,h:22,columns:11,rows:3,vent:true}
 ].forEach(bank);
 const service=[[893,506],[943,506],[955,512],[941,532],[911,532],[897,517]];
 if(plate('Recessed service panel above the lighter bays',service,'midship',['#24282c','#6f624e','#3a3938'],2.75)){
  const part=buildPart('Recessed service panel above the lighter bays','midship','armor');
  aperture(part,clipRect(918,513,928,525,.9),3.48,2.95,['#88714f','#393632','#776641']);
 }

 // Seat the machined fittings in the original hull without projecting the
 // painted panel boundaries through the new parts.
 function cut(poly,a,b){
  const left=[],right=[],sign=p=>(b[0]-a[0])*(p[1]-a[1])-(b[1]-a[1])*(p[0]-a[0]);
  for(let i=0;i<poly.length;i++){
   const p=poly[i],q=poly[(i+1)%poly.length],d=sign(p),e=sign(q);
   (d>=-1e-8?left:right).push(p);
   if((d>=-1e-8)===(e>=-1e-8))continue;
   const seam=p.map((v,j)=>mix(v,q[j],amt(d/(d-e),0,1)));
   left.push(seam);right.push(seam);
  }
  return [left,right];
 }
 function subtract(poly,mask){
  const outside=[];
  for(let j=0;j<mask.length&&poly.length>=3;j++){
   const [inside,rest]=cut(poly,mask[j],mask[(j+1)%mask.length]);
   if(rest.length>=3)outside.push(rest);
   poly=inside;
  }
  return {inside:poly,outside};
 }
 let next=0;
 const kept=[];
 for(const f of mesh){
  if(!baseGroups.has(f.group)||!f.paint||f.uv){mesh[next++]=f;continue;}
  const p=f.p.map(([x,h,z])=>[x,FOOT-h,z]);
  if(!intersects(bounds(p),box)){mesh[next++]=f;continue;}
  let remaining=[p],touched=false;
  const output=(poly,finish)=>{
   for(let i=1;i<poly.length-1;i++){
    const v=[poly[0],poly[i],poly[i+1]];
    if(Math.abs(area(v))<1e-6)continue;
    kept.push({...f,p:v.map(([x,y,z])=>[x,FOOT-y,z-(finish?Math.sign(z)*1.15:0)]),paint:!finish,
     color:finish||f.color,light:finish ? .95 : f.light});
   }
  };
  const extent=bounds(p);
  for(const mask of masks){
   if(!intersects(extent,mask.b))continue;
   const outside=[];
   for(const region of remaining){
    const {inside,outside:pieces}=subtract(region,mask.poly);
    outside.push(...pieces);
    if(inside.length<3)continue;
    output(inside,mask.color);touched=true;
   }
   remaining=outside;
  }
  if(touched)for(const poly of remaining)output(poly,null);
  else mesh[next++]=f;
 }
 mesh.length=next;
 for(const f of kept)mesh.push(f);
 for(const f of added)mesh.push(f);
}

