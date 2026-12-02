const finModels=new Map(),finVolumes=new Map(),finNum=n=>n.toLocaleString('en-US');let finFrame=0,finClock=0,finCurrent=null,finVolume=null,finPending=null,finWorker=null,finAbort=null,finSerial=0,finBusyText='',finLayerRows=null,finLayerMap=null,finMatKey='',finFail='',finGpu=null,finVGpu=null,finInitialized=false;

// The reference elevation is viewed from +Z. Preserve its longitudinal stations
// and surface detailing on the opposite flank; only the transverse coordinate reverses.
const finTwinGroups = new Set([
 'armor','plates','keel','bays','cargo','pod','fin','spar','cheek','border',
 'stSteel','stLip','stRebate','stGroove','stBand','finShieldCore','artShield',
 'unKeel','unBayIV','unBayIII','unBayII','unBayI','unBand','unPier','unBrace',
 'finDeck','finInlay','finButtress','finUnderPlate','finAftEave','finKeelWeb',
 'finGallery','finSpire','finRib','finEnd','finArc','artBridge','artGallery',
 'sail','socket','rail','finRoot','artLion','artGun','artBelly','artPod'
]);
function finReflectedArchitecture(authored){
 const result=[],eps=1e-7;
 const reflection=p=>[p[0],p[1],-p[2]];
 function both(face){
  // Reverse winding and carry the same UV alongside its matching corner.
  const [a,b,c]=face.p,back={...face,p:[reflection(a),reflection(c),reflection(b)],twin:-1};
  if(face.uv)back.uv=[face.uv[0],face.uv[2],face.uv[1]];
  if(face.galleryRelief)back.galleryRelief=[face.galleryRelief[0],face.galleryRelief[2],face.galleryRelief[1]];
  result.push({...face,twin:1},back);
 }
 for(const face of authored){
  if(!finTwinGroups.has(face.group)||face.section==='aftdeck'){result.push(face);continue;}
  const z=face.p.map(p=>p[2]),lo=Math.min(...z),hi=Math.max(...z);
  if(hi<=eps){if(lo>=-eps)result.push(face);continue;}
  if(lo>=-eps){both(face);continue;}
  // Clip centre-crossing shells and their UVs exactly at the keel plane.
  const polygon=[];
  for(let i=0;i<3;i++){
   const j=(i+1)%3,a=face.p[i],b=face.p[j];
   if(z[i]>=-eps)polygon.push({p:a,uv:face.uv?.[i]});
   if((z[i]>eps&&z[j]<-eps)||(z[j]>eps&&z[i]<-eps)){
    const t=z[i]/(z[i]-z[j]);
    polygon.push({p:[mix(a[0],b[0],t),mix(a[1],b[1],t),0],
     uv:face.uv?.[i].map((v,k)=>mix(v,face.uv[j][k],t))});
   }
  }
  for(let i=1;i+1<polygon.length;i++){
   const corners=[polygon[0],polygon[i],polygon[i+1]],part={...face,p:corners.map(v=>v.p)};
   if(face.uv)part.uv=corners.map(v=>v.uv);
   both(part);
  }
 }
 return result;
}

// The clerestory roofs use a charcoal standing-seam sheet with a folded arris,
// weather-darkened overlap and narrow, intermittently rubbed lead cap.
function finAftRoofAtlas(buf,width){
 const h=(x,y)=>{let v=Math.imul(x^1731,1597334677)^Math.imul(y^715,3812015801);v=Math.imul(v^(v>>>16),2246822519);return ((v^(v>>>13))>>>0)/4294967296;};
 const smooth=(x,y)=>{const X=Math.floor(x),Y=Math.floor(y);let s=x-X,t=y-Y;s=s*s*(3-2*s);t=t*t*(3-2*t);return mix(mix(h(X,Y),h(X+1,Y),s),mix(h(X,Y+1),h(X+1,Y+1),s),t);};
 for(let y=0;y<128;y++)for(let x=0;x<1024;x++){
  const row=Math.floor(y/23),offset=(row%2)*19,t=(x+offset)%34,j=y%23;
  const base=43+8*h(Math.floor((x+offset)/34),row)+9*smooth(x/77,y/38)+5*(smooth(x/6,y/4)-.5)+4*(h(x,y)-.5);
  const water=3.3*smooth(x/2,y/37),seam=t<1||j===0?-17:t===1?9+4*smooth(x,y/7):j===1?5:0;
  const level=base+water+seam,idx=((915+y)*width+x)*4;
  buf[idx]=level*.89+1;buf[idx+1]=level*.94+1;buf[idx+2]=level*1.035;buf[idx+3]=255;
 }
}

function finAftRoofscape(mesh,form,bi){
 const group='finPlanAft', section='cathedral';
 const point=(x,y,z)=>[x,675-y,z];
 const steel='#44434a',iron='#272930',shadow='#22252b',bronze='#7b6852',brass='#a58a58',stone='#56514e';
 const fins=[41001,41002,41003,41005,41006],banks=new Map(fins.map(i=>[i,new Map()]));
 const faceStats=f=>{
  const [a,b,c]=f.p,u=b.map((v,i)=>v-a[i]),v=c.map((k,i)=>k-a[i]);
  return [u[1]*v[2]-u[2]*v[1],u[2]*v[0]-u[0]*v[2],u[0]*v[1]-u[1]*v[0]];
 };
 const panel=(f,tone)=>{
  f.uv=f.p.map(([x,h,z])=>[amt((x-68)*1.53,1,1022),916+amt(Math.abs(z)*1.0,0,125)]);
  f.paint=true;f.light=tone;
 };
 let retained=0;
 for(const f of mesh){
  const b=f.p,xc=(b[0][0]+b[1][0]+b[2][0])/3;
  // These R15 bands copied each pixel column of the side-view instrument across
  // a full-width strip. The reconstructed instruments below have closed 3D forms.
  if(f.group==='finGallery'&&[41004,41007,41008,41009].includes(f.solid))continue;
  if((f.group==='finArc'||f.group==='finEnd')&&b.every(p=>Math.abs(p[0]-323)<.8&&p[1]>414))continue;
  mesh[retained++]=f;
  const bank=banks.get(f.solid);
  if(f.group!=='finGallery'||!bank||xc<181||xc>721||f.paint)continue;
  const n=faceStats(f);if(Math.abs(n[1])<.64*Math.hypot(...n))continue;
  // Exclude lower/soffit faces. Only the upper half of this closed building
  // is useful to the attached gallery roofs and the sampling query below.
  const color=f.color;if(!['#4a5059','#464e59','#393e47'].includes(color))continue;
  panel(f,[.84,.9,.97,1.0,1.05][fins.indexOf(f.solid)]+.11*(b[0][2]>0?1:0));
  const x0=Math.min(...b.map(p=>p[0])),x1=Math.max(...b.map(p=>p[0]));
  for(let j=Math.floor(x0/10);j<=Math.floor(x1/10);j++){if(!bank.has(j))bank.set(j,[]);bank.get(j).push(f);}
 }
 mesh.length=retained;
 const lookup=(id,x,z)=>{
  const faces=banks.get(id)?.get(Math.floor(x/10))||[];let h=-Infinity;
  for(const f of faces){const [a,b,c]=f.p,du=b[0]-a[0],dv=b[2]-a[2],eu=c[0]-a[0],ev=c[2]-a[2],d=du*ev-dv*eu;if(Math.abs(d)<1e-10)continue;
   const u=((x-a[0])*ev-(z-a[2])*eu)/d,v=(du*(z-a[2])-dv*(x-a[0]))/d;if(u>=-1e-5&&v>=-1e-5&&u+v<1.00001)h=Math.max(h,a[1]+u*(b[1]-a[1])+v*(c[1]-a[1]));
  }return h;
 };
 let solid=168100,key='';
 const set=k=>{key=k;};
 const tr=(a,b,c,col,finish=null)=>{
  const f={p:[a,b,c],group,section,solid,pickName:key,color:col,edge:0,paint:finish==='facade',light:1};const n=faceStats(f),L=Math.hypot(...n);if(L<1e-8)return;
  f.light=.77+.28*Math.abs(n[1]/L)+.10*Math.max(0,n[0]/L)+.10*Math.max(0,n[2]/L);
  if(typeof finish==='number')panel(f,finish);mesh.push(f);
 };
 const quad=(a,b,c,d,col,finish=null)=>{tr(a,b,c,col,finish);tr(a,c,d,col,finish);};
 const cap=(r,col,fin=null)=>{for(let j=1;j<r.length-1;j++)tr(r[0],r[j],r[j+1],col,fin);};
 function sweep(rows,colors,finishes=[],end=iron){
  solid++;cap(rows[0].slice().reverse(),end);cap(rows.at(-1),end);
  for(let i=1;i<rows.length;i++)for(let j=0;j<rows[i].length;j++){const k=(j+1)%rows[i].length;quad(rows[i-1][j],rows[i-1][k],rows[i][k],rows[i][j],colors[j%colors.length],finishes[j]);}
 }
 function discRows(rings,colors,sides=12,cx=0,cz=0,azimuth=0,artIndex=-1){
  const rows=rings.map(([rise,rx,rz])=>Array.from({length:sides},(_,i)=>{const a=2*Math.PI*i/sides+azimuth;return point(cx+rx*Math.cos(a),rise,cz+rz*Math.sin(a));}));
  for(let j=1;j<rows.length;j++){
   const start=mesh.length;sweep([rows[j-1],rows[j]],[colors[(j-1)%colors.length]],[],colors[(j-1)%colors.length]);
   if(j===artIndex)for(let i=start;i<mesh.length;i++){
    const f=mesh[i],n=faceStats(f),L=Math.hypot(...n);if(Math.abs(n[2])/L>.65)f.paint=true;
   }
  }
 }
 function rod(a,b,r,col,n=6){
  const D=unNormal(b.map((p,i)=>p-a[i])),H=unNormal(Math.abs(D[1])<.92?[-D[2],0,D[0]]:[0,D[2],-D[1]]),V=[D[1]*H[2]-D[2]*H[1],D[2]*H[0]-D[0]*H[2],D[0]*H[1]-D[1]*H[0]];
  const ring=p=>Array.from({length:n},(_,j)=>p.map((v,i)=>v+r*(H[i]*Math.cos(2*Math.PI*j/n)+V[i]*Math.sin(2*Math.PI*j/n))));
  sweep([ring(a),ring(b)],[col]);
 }
 function path(points,r,col){for(let i=1;i<points.length;i++)rod(points[i-1],points[i],r,col);}
 function terraceRing(x,y,z,w,h,c,drop){return [[x-w+c,y,z-h],[x+w-c,y,z-h],[x+w,y,z-h+c],[x+w,y,z+h-c],[x+w-c,y,z+h],[x-w+c,y,z+h],[x-w,y,z+h-c],[x-w,y,z-h+c]].map(([a,b,d])=>point(a,b+drop,d));}
 function capPad(x,y,z,w,l,name){
  set(name);const layers=[[0,-.8], [.65,0],[1.5,0],[2.5,-.5]],rs=layers.map(([d,inset])=>terraceRing(x,y,z,w+inset,l+inset,2,d));
  for(let j=1;j<rs.length;j++)sweep([rs[j-1],rs[j]],[j===1?bronze:iron]);
  cap(rs[0],steel,.96);
 }
 // The first clump under the aft dish is a small raised deck with a transverse
 // companionway forward. Its shape clears the actual face and fork of the dish.
 capPad(308,249.75,-12,15.3,11.5,'Dish terrace');
 set('Augur tower vestibule');
 const porch=[[320.5,247.5,14],[322.8,236.8,16],[329.5,236.6,17],[336.5,230.9,19]];
 sweep(porch.map(([x,top,w])=>[point(x,top+1.1,-w),point(x,top,w*.50),point(x,top+1.8,w),point(x,256,w),point(x,256,-w)]),[steel,steel,stone,iron,stone],[.95,.96,'facade',null,'facade']);
 // Two shallow cathedral aisles hug the consecutive banks of windows in
 // broadside. Their inner lead gutter and outer coping follow the actual
 // upper-gallery surface of each selected beam, including the stepped sheer.
 const pal=x=>Math.min(prowHalf(form,bi,x)*.75,at([[78,34],[160,53],[264,80],[348,96],[533,102],[715,82],[851,69],[1049,38]],x)),W=x=>pal(x)*.88;
 const station=(x,z,lift=0)=>{const h=lookup(41002,x,z);return Number.isFinite(h)?[x,h+lift,z]:null;};
 const course=(x0,x1,sg,u0,u1,lift,name,col,finish,step=7)=>{
  set(name);let previous=null;solid++;
  for(let x=x0;;x=Math.min(x1,x+step)){const w=W(x),a=station(x,sg*u0*w,lift),b=station(x,sg*u1*w,lift);
   if(a&&b&&previous)quad(previous[0],previous[1],b,a,col,finish);
   previous=a&&b?[a,b]:null;if(x===x1)break;
  }
 };
 function hood(a,b,sg,side,title){
  const width=x=>W(x),shape=[[.655,.05],[.699,1.9],[.746,3.15],[.751,3.55],[.868,1.1],[.885,.1],[.885,-2],[.655,-2]];
  const sections=[a,a+2.1];for(let x=a+7;x<b-5;x+=7)sections.push(x);sections.push(b-2.1,b);
  let rows=[];
  const flush=()=>{if(rows.length>1)sweep(rows,[shadow,steel,bronze,steel,bronze,shadow,iron,iron],[null,.93,null,1.01]);rows=[];};
  for(const x of sections){const m=width(x),end=Math.min(1,(x-a+.1)/4,(b-x+.1)/4);
   const row=shape.map(([u,h])=>station(x,sg*m*u,Math.max(-2,h*end)));
   if(row.some(q=>!q))flush();else rows.push(row);
  }
  set(side+' '+title+' aisle');flush();
  // The glazed lantern is a low saddle roof with bronze mullions at both
  // eaves and two inclined faces. Its base disappears into the lead roof.
  const length=b-a,mid=(a+b)/2,c0=mid-Math.min(15,length*.20),c1=mid+Math.min(15,length*.20);
  set(side+' '+title+' roof lantern');
  const teeth=[[.685,1.0],[.687,3.0],[.747,6.0],[.807,3.0],[.807,1.9]];
  const row=(x,mul=1)=>teeth.map(([u,h])=>station(x,sg*W(x)*u,h*mul));
  const R=[row(c0-.8,.8),row(c0),row(c1),row(c1+.8,.8)];if(R.some(r=>r.some(q=>!q)))return;
  sweep(R,[shadow,'#4a5651','#717467',shadow,steel]);
  for(let i=0;i<=4;i++){const x=mix(c0,c1,i/4),r0=row(x-.43),r1=row(x+.43);
    if(r0.some(e=>!e)||r1.some(e=>!e))continue;
    for(const p of [...r0,...r1])p[1]+=.32;
    sweep([r0,r1],[shadow,bronze,bronze,shadow,shadow]);}
  const start=row(c0),end=row(c1);
  for(const j of [1,2,3])rod(start[j].map((v,k)=>v+(k===1?.32:0)),end[j].map((v,k)=>v+(k===1?.32:0)),j===2?.47:.34,j===2?brass:bronze);
 }
 for(const sg of [-1,1]){
  const side=sg>0?'Starboard':'Port';
  const gallery=side+' gallery walk';
  course(257,710,sg,.895,.961,.24,gallery,'#534c43',null);
  for(const u of [.896,.957])course(257,710,sg,u,u+.006,.38,gallery,bronze,null);
  // Short cross-joints set off the individual paving slabs.
  for(let x=260;x<=702;x+=11)course(x,x+.50,sg,.903,.953,.48,gallery,shadow,null,1);
  for(const [a,b,title] of [[294,330,'aft'],[338,412,'augur'],[433,481,'bridge aft'],[490,552,'bridge forward'],[568,622,'chart-room'],[631,690,'signal']])hood(a,b,sg,side,title);
 }
 // Open side stairs run longitudinally in the narrow space between the
 // two stacked eaves. A short transverse landing bridges each flight back
 // into the upper walk. The endpoints sample the two actual bearing roofs.
 function galleryStair(a,b,sg,name){
  const zAt=x=>sg*pal(x)*.93,span=2.85;
  const z0=zAt(a),z1=zAt(b),u1=sg*W(b)*.947;
  const foot=lookup(41001,a,z0),head=lookup(41002,b,u1)+.42;
  if(!Number.isFinite(foot+head)||head<=foot+3)return;
  const n=Math.max(6,Math.round((head-foot)/1.9));
  set(name);
  const coords=(x,h,z)=>[x,h,z], run=(b-a)/n;
  const tread=(x0,x1,h,low)=>{
   const rows=[x0,x1].map(x=>{const z=zAt(x);return [[-span,h],[-span+.37,h+.20],[span-.35,h+.20],[span,h-.22],[span,low],[-span,low]].map(([delta,y])=>coords(x,y,z+sg*delta));});
   sweep(rows,[bronze,'#5d5955',bronze,iron,shadow,iron],[],shadow);
  };
  const rise=(head-foot)/n;
  for(let i=0;i<n;i++){const x=a+i*run,top=foot+(i+1)*rise;tread(x,x+run,top,top-rise-1.95);}
  // Buttressed stair strings meet the roof at the bottom; the opposite
  // landing dovetails into the exterior gallery coping.
  for(const sign of [-1,1]){
   const pts=(x,h)=>[[x,h-.3,zAt(x)+sg*(span*sign+sign*.35)],[x,h-1.05,zAt(x)+sg*(span*sign+sign*.76)],[x,h-4.7,zAt(x)+sg*(span*sign+sign*.76)],[x,h-3.5,zAt(x)+sg*(span*sign-sign*.35)]];
   sweep([pts(a,foot+rise),pts(b,head)],[bronze,steel,shadow,steel]);
  }
  const land=(z,top)=>[[b-.45,top,z],[b+6.2,top,z],[b+6.2,top-2.45,z],[b-.45,top-2.45,z]];
  sweep([land(z1+sg*(span+.55),head+.18),land(u1-sg*1.5,head+.25)],[stone,bronze,shadow,iron]);
  const rails=[];
  for(let k=0;k<=n;k+=2){const x=a+run*k+.15,top=foot+Math.min(n,k+1)*rise,end=[x,top+2.85,zAt(x)+sg*span];rod([x,top-.1,end[2]],end,.26,bronze,5);rails.push(end);}
  path(rails,.31,brass);
 }
 for(const sg of [-1,1]){const side=sg>0?'Starboard':'Port';galleryStair(347,385,sg,side+' aft gallery stair');galleryStair(563,605,sg,side+' forward gallery stair');}
 // Aft of the bridge a pair of long hipped lead roofs flank the existing
 // circular dish and trainable gun, leaving clear walkways at their feet.
 for(const sg of [-1,1]){const side=sg>0?'Starboard':'Port';
  for(const [a,b,zi,zo,id,title] of [[207,251,18,34,41003,'gunnery passage'],[265,325,24,43,41003,'signal passage']]){
   set(side+' '+title);const z=(zi+zo)/2;
   const make=(x,fade)=>[[zi,-.25],[zi,.75],[z,2.4*fade],[zo,.75],[zo,-.25]].map(([q,h])=>{const H=lookup(id,x,q*sg);return [x,H+h,q*sg];});
   const rows=[];for(let x=a;;x=Math.min(b,x+4)){rows.push(make(x,Math.min(1,(x-a+1)/7,(b-x+1)/7)));if(x===b)break;}
   if(rows.every(r=>r.every(p=>Number.isFinite(p[1]))))sweep(rows,[shadow,steel,steel,shadow,iron],[null,.94,1.04]);
  }
 }
 // A real hipped signal house occupies the low, uninterrupted roof between
 // the bridge and the leading forecastle mount. The two instruments have
 // different operating axes and are each carried by their own mounting.
 set('Forward signal house');
 const house=[[615,265.5,17],[619,262.5,21],[625,257,23.5],[630,255,24],[641,253.5,24],[651,252.7,24],[665,253.6,23.8],[682,254.6,22],[688.5,254.7,21.4],[695,261.5,17],[700,265.8,13.8]];
 const building=(x,y,w)=>[[-w,675-y-8],[-w+.5,675-y-6.8],[-w*.56,675-y-2.2],[-w*.185,675-y],[w*.185,675-y],[w*.56,675-y-2.2],[w-.5,675-y-6.8],[w,675-y-8],[w,399.6],[-w,399.6]].map(([z,h])=>[x,h,z]);
 sweep(house.map(v=>building(...v)),[bronze,steel,steel,steel,steel,steel,bronze,stone,shadow,stone],[null,.89,.96,1.0,.97,.91,null,'facade',null,'facade']);
 for(const sg of [-1,1]){
  const side=sg>0?'Starboard':'Port';set('Forward signal house');
  path(house.map(([x,y,w])=>point(x,y+7.8,sg*w)),.84,bronze);
  for(const x of [632,643,654,665,676,686]){const w=at(house.map(k=>[k[0],k[2]]),x),y=at(house.map(k=>[k[0],k[1]]),x);
    const z=sg*(w+.18);solid++;quad(point(x-2.1,y+13,z),point(x-2.0,y+9.4,z),point(x+2,y+9.4,z),point(x+2.1,y+13,z),shadow);
    rod(point(x-1.9,y+9.45,z+sg*.2),point(x+1.9,y+9.45,z+sg*.2),.31,bronze,4);
    rod(point(x,y+12.75,z+sg*.22),point(x,y+9.65,z+sg*.22),.25,'#9a886e',4);
  }
 }
 set('Signal mast house');
 const zen=-4.8;discRows([[254.7,10.5,10],[252.2,12,10.8],[249.7,10.2,9.3],[239.9,9.1,8.7],[236.1,7.1,7.2],[232.4,3.6,4.7],[231.9,2.6,4.1]],['#4a4945',bronze,stone,'#3e4148',steel,bronze],8,640,zen,Math.PI/8,3);
 for(let k=0;k<8;k++){const a=(k+.5)*Math.PI/4,d=Math.cos(a),f=Math.sin(a);rod(point(640+9.8*d,250.6,zen+9.1*f),point(640+8.9*d,240.2,zen+8.4*f),.61,'#6b6052',5);}
 for(const sg of [-1,1]){const z=zen+sg*8.12;for(const a of [636.6,641]){const x=a+.7;solid++;quad(point(x-1.1,244,z),point(x-1,240.4,z),point(x+.9,240.4,z),point(x+1.2,244,z),shadow);}}
 set('Signal mast');
 for(const sg of [-1,1]){const z=zen+sg*1.85;rod(point(639,232.5,z),point(639,214.8,z),1.18,iron);for(let y=216;y<230;y+=3.5)rod(point(638.6,y,z),point(636.1,y+1,z),.65,bronze);}
 rod(point(639,214.7,zen-2.1),point(639,214.7,zen+2.1),1.05,bronze);
 set('Signal reflector pedestal');
 const dz=8,dx=656.6,dy=228.8;discRows([[255.4,7.8,7],[253.4,8.55,7.55],[252.4,6.5,5.8],[249.4,6.6,5.8],[242.2,4.8,4.0],[239.8,4,3.9]],[iron,bronze,steel,stone,bronze],10,dx,dz);
 const dish=(r,a,s)=>point(dx+.71*r*Math.cos(a)-.704*s,dy+.704*r*Math.cos(a)+.71*s,dz+r*Math.sin(a));
 for(const sg of [-1,1])rod(point(dx,244.5,dz+sg*2.9),dish(4,sg*Math.PI/2,1.8),1.2,steel);
 set('Signal reflector');const rim=(r,s)=>Array.from({length:28},(_,i)=>dish(r,i*Math.PI/14,s));
 const bowls=[[.28,2.3],[5,1.9],[10.55,.2],[10.75,-.8],[10.05,-.91],[5,.54],[1,.94]];
 for(let j=1;j<bowls.length;j++){
  const prior=rim(...bowls[j-1]),next=rim(...bowls[j]);solid++;
  for(let i=0;i<28;i++)quad(prior[i],prior[(i+1)%28],next[(i+1)%28],next[i],j===3||j===4?bronze:j===6?'#514c43':i%4===0?'#595449':'#393d43');
 }
 rod(dish(0,0,1.2),dish(0,0,-2.6),.65,brass);
 // The isolated forward object reads as a sighting frame on a tower, with
 // open daylight between its arcs. Its unseen transverse span is reconstructed.
 set('Fore augur lantern');
 const X=707.5,Z=0;
 discRows([[273.2,11,10],[269.4,11.2,10.3],[265.7,8.9,8.1],[251.6,8,7.3],[248.7,8.7,7.8],[247.4,6.5,6.0]],[iron,bronze,stone,steel,bronze],8,X,Z,Math.PI/8,3);
 for(let k=0;k<8;k++){const a=(k+.5)*Math.PI/4,d=Math.cos(a),f=Math.sin(a);rod(point(X+8.9*d,266.2,8*f),point(X+7.9*d,251.7,7.3*f),.66,bronze,5);}
 for(const sg of [-1,1])for(const dx of [-3.4,3.4]){const z=sg*6.92;solid++;quad(point(X+dx-1,262,z),point(X+dx-.9,253.3,z),point(X+dx+1.1,253.3,z),point(X+dx+.9,262,z),'#a39570');}
 set('Fore augur sighting frame');
 rod(point(X,248,Z),point(X+.2,227.9,Z),1.4,iron,8);
 for(const [tilt,ang,major,minor] of [[.35,.65,10.6,6.4],[-.7,-.77,10.9,5.7]]){
  const ring=[];for(let i=0;i<=32;i++){const a=i*Math.PI/16,rx=major*Math.cos(a),rz=minor*Math.sin(a);ring.push(point(X+rx*Math.cos(ang)-rz*Math.sin(ang),239.3+rx*tilt+rz*.28,Z+rx*Math.sin(ang)+rz*Math.cos(ang)));}
  path(ring,.74,tilt>0?bronze:'#434348');
 }
 rod(point(699.2,246,-1),point(716.2,231.4,.1),.87,brass,6);
}

// The lion plaques have a cast top return. Give it a longitudinal finish in
// its own coordinates so the rubbed outboard lip follows the original outline.
function finLionReturnAtlas(buf,width){
 const hash=(x,y)=>{let n=Math.imul(x+519,374761393)^Math.imul(y+83,668265263);n=Math.imul(n^(n>>>13),1274126177);return ((n^(n>>>16))>>>0)/4294967296;};
 const noise=(x,y)=>{const i=Math.floor(x),j=Math.floor(y);let a=x-i,b=y-j;a=a*a*(3-2*a);b=b*b*(3-2*b);return mix(mix(hash(i,j),hash(i+1,j),a),mix(hash(i,j+1),hash(i+1,j+1),a),b);};
 const joints=[1000,1050,1110,1171,1232,1299,1350,1403,1457,1500,1547,1591];
 const bump=(v,w)=>Math.exp(-(v*v)/(w*w));
 for(let j=0;j<96;j++)for(let i=0;i<768;i++){
  const x=964+(i-1)*664/765,t=amt((j-1)/93,0,1);
  const k=35*noise(i/114,j/54)+12*(noise(i/28,j/8)-.5)+6*(noise(i/18,j*.9)-.5)+7*(hash(i,j)-.5);
  let v=61+k+12*Math.sin(Math.PI*t);
  v+=18*bump(t-.22,.16)-19*bump(t-.052,.035)-18*bump(t-.80,.025)
     +39*bump(t-.89,.049)+17*bump(t-.98,.035)-13*bump(t-.998,.012);
  for(const joint of joints){
   const dx=x-joint-(.5-t)*9;
   if(Math.abs(dx)<4){v+=-34*bump(dx,.81)+16*bump(dx-1.3,.65);break;}
  }
  const patina=7*noise(i/44,j/27),p=((916+j)*width+1120+i)*4;
  buf[p]=v*1.13+12;buf[p+1]=v*.87+12+patina*.26;buf[p+2]=v*.54+12+patina;buf[p+3]=255;
 }
}
function finLionReturns(mesh){
 const caps=mesh.filter(f=>f.group==='cheek'&&f.color==='#987c48'&&!f.paint);
 if(!caps.length)return;
 const widths=new Map();
 for(const f of caps)for(const [x,,z] of f.p){
  const value=Math.abs(z),range=widths.get(x);
  if(range){range[0]=Math.min(range[0],value);range[1]=Math.max(range[1],value);}
  else widths.set(x,[value,value]);
 }
 for(const f of caps){
  f.paint=true;f.light=1;
  f.uv=f.p.map(([x,,z])=>{const [inside,outside]=widths.get(x),t=(Math.abs(z)-inside)/Math.max(.001,outside-inside);
   return [1121.5+765*(x-964)/664,917.5+t*93];});
 }
 // The inclined hull return behind the wing previously sampled the profile's
 // feathers and white field. Match these triangles to the adjacent steel deck.
 for(const f of mesh){
  if(f.group!=='armor'||f.solid!==1||f.color!=='#59616a'||!f.paint||f.uv)continue;
  const [a,b,c]=f.p,lo=Math.min(a[0],b[0],c[0]),hi=Math.max(a[0],b[0],c[0]);
  if(lo<940||hi>1490||f.p.some(p=>p[1]<285)||Math.min(...f.p.map(p=>Math.abs(p[2])))<52)continue;
  const u=b.map((v,j)=>v-a[j]),v=c.map((h,j)=>h-a[j]),n=[u[1]*v[2]-u[2]*v[1],u[2]*v[0]-u[0]*v[2],u[0]*v[1]-u[1]*v[0]];
  if(Math.abs(n[1])<.70*Math.hypot(...n))continue;
  f.light=.79;
  f.uv=f.p.map(([x,,z])=>[1563+(x-940)*.63,631+Math.abs(z)*1.27]);
 }
}

// The artwork establishes X/Y. These sections set the reconstructed transverse widths.
// Moving the frames and their mouldings together keeps each joint on its relevant shell.
function finContinuity(mesh,form,beam,layout,revised=false){
 const P=(x,y,z)=>[x,FOOT-y,z],half=x=>prowHalf(form,beam,x);
 const transition=(x,a,b)=>{const t=amt((x-a)/(b-a),0,1);return t*t*(3-2*t);};
 const lower=(x,y)=>{
  const strength=at([[186,0],[249,.63],[342,1],[1027,1],[1125,.67],[1352,.1],[1440,0]],x);
  const fore=at([[190,0],[531,0],[705,.07],[1027,.16],[1114,.03],[1430,0]],x);
  return 1-strength*at([[436,0],[477,.055],[505,.165],[533,.32],[561,.455+fore],[604,.477+fore],[676,.477+fore]],y);
 };
 const cityGroups=new Set(['finGallery','finEnd','finArc','finRib','artGallery','finButtress','finPlanAft']);
 const lowerGroups=new Set(['armor','plates','cargo','bays','fin','unKeel','keel','artBelly','finUnderPlate','finKeelWeb','unBayIV','unBayI','unBayII','unBayIII','unBand','unPier','bayNumber']);
 const obsolete=new Set(['pod','artPod','unBrace','artKeel']);
 const entrances=new Map();
 let next=0;
 for(const face of mesh){
  if(obsolete.has(face.group))continue;
  if(revised&&face.group==='fin'&&face.p.every(([x])=>x>=1030&&x<=1110))continue;
  if(lowerGroups.has(face.group)&&face.p.some(p=>p[1]<FOOT-436&&p[0]<1440&&p[0]>186)){
   const adjust=face.group!=='armor'&&face.group!=='plates'&&face.group!=='cargo';
   face.p=face.p.map(([x,h,z])=>[x,h,z*(adjust&&face.assembly?.startsWith('bay-')?lower(x,559):lower(x,FOOT-h))]);
  }else if(cityGroups.has(face.group)&&face.p.some(p=>p[0]>157&&p[0]<775&&p[1]>=FOOT-353)&&!face.section?.startsWith('aftdeck')){
   face.p=face.p.map(([x,h,z])=>{
    const y=FOOT-h,d=transition(x,156,272)*(1-transition(x,641,771));
    const cut=at([[197,0],[234,.04],[260,.23],[285,.27],[304,.19],[333,.09],[352,0]],y);
    return [x,h,z-Math.sign(z)*Math.max(0,Math.abs(z)-32)*d*cut];
   });
  }
  if(revised&&/^bay-(i|ii|iii)$/.test(face.assembly??'')){
   if(/^unBayI{1,3}$/.test(face.group)){
    const old=entrances.get(face.assembly)??0;
    entrances.set(face.assembly,Math.max(old,...face.p.map(p=>Math.abs(p[2]))));
   }
   continue;
  }
  mesh[next++]=face;
 }
 mesh.length=next;

 let solid=92000;
 function tri(a,b,c,finish,group,label,assembly,art=false){
  const u=b.map((v,i)=>v-a[i]),v=c.map((w,i)=>w-a[i]);
  const n=[u[1]*v[2]-u[2]*v[1],u[2]*v[0]-u[0]*v[2],u[0]*v[1]-u[1]*v[0]],length=Math.hypot(...n);
  if(length<1e-7)return;
  const light=art?1:.88+.21*Math.max(0,(-.27*n[0]-.48*n[1]+.52*n[2])/length);
  mesh.push({p:[a,b,c],group,color:finish,light,edge:0,solid,paint:art,pickName:label,assembly,section:group==='artKeel'?'midship':'belly'});
 }
 const quad=(a,b,c,d,finish,g,label,assembly,art=false)=>{tri(a,b,c,finish,g,label,assembly,art);tri(a,c,d,finish,g,label,assembly,art);};
 function fill(row,finish,group,label,assembly){for(let i=1;i+1<row.length;i++)tri(row[0],row[i],row[i+1],finish,group,label,assembly);}
 function surface(x0,x1,yp,z0,z1,depth,finish,g,label,assembly){
  if(x1<=x0)return;
  const zs=(z,x)=>typeof z==='number'?z:z(x);
  const x=[x0,x0+Math.min(5,(x1-x0)/5),x1-Math.min(5,(x1-x0)/5),x1];
  const edge=[-.03,0,0,-.03],rings=x.map((xx,i)=>{
   const inner=zs(z0,xx),outer=zs(z1,xx),pad=(outer-inner)*(i===0||i===3?.12:0);
   return [[inner+pad,-.8],[outer-pad,-.8],[outer-pad,depth+edge[i]],[inner+pad,depth+edge[i]]].map(([z,h])=>P(xx,yp(xx,z)+h,z));
  });
  solid++;fill(rings[0],finish,g,label,assembly);fill(rings.at(-1),finish,g,label,assembly);
  for(let i=1;i<rings.length;i++)for(let j=0;j<4;j++){
   const k=(j+1)%4;
   quad(rings[i-1][j],rings[i][j],rings[i][k],rings[i-1][k],j===2?finish:'#37322e',g,label,assembly);
  }
 }
 const baseGroups=new Set(['armor','plates','keel','unKeel','artBelly']);
 const bins=new Map();
 for(const face of mesh){
  if(!baseGroups.has(face.group)||face.p.every(p=>p[1]>170))continue;
  const [a,b,c]=face.p,u=b.map((v,i)=>v-a[i]),v=c.map((w,i)=>w-a[i]),det=u[0]*v[2]-u[2]*v[0];
  if(Math.abs(det)<1e-5)continue;
  const min=Math.min(a[0],b[0],c[0]),max=Math.max(a[0],b[0],c[0]),z0=Math.min(a[2],b[2],c[2]),z1=Math.max(a[2],b[2],c[2]);
  for(let k=Math.floor(min/29);k<=Math.floor(max/29);k++){
   const bucket=bins.get(k)||[];if(!bins.has(k))bins.set(k,bucket);bucket.push({a,u,v,det,min,max,z0,z1});
  }
 }
 const floor=(x,z)=>{
  let y=Infinity;
  for(const {a,u,v,det,min,max,z0,z1} of bins.get(Math.floor(x/29))||[]){
   if(x<min-.00001||x>max+.00001||z<z0-.00001||z>z1+.00001)continue;
   const xx=x-a[0],zz=z-a[2],b=(xx*v[2]-zz*v[0])/det,c=(zz*u[0]-xx*u[2])/det;
   if(b>=-.00001&&c>=-.00001&&b+c<=1.00001)y=Math.min(y,a[1]+b*u[1]+c*v[1]);
  }
  return Number.isFinite(y)?FOOT-y:at(unFloor,x)-at(unRaise,x)-3;
 };

 // Join matching rings without capping the intervening air space.
 function join(a,b,colors,group,label,part){
  for(let i=0;i<a.length;i++){
   const j=(i+1)%a.length,finish=typeof colors==='function'?colors(i):colors;
   quad(a[i],a[j],b[j],b[i],finish,group,label,part);
  }
 }
 function closedLoft(rows,colors,group,label,part,ends='#303237'){
  solid++;
  fill(rows[0],ends,group,label,part);
  for(let i=1;i<rows.length;i++)join(rows[i-1],rows[i],colors,group,label,part);
  fill([...rows.at(-1)].reverse(),ends,group,label,part);
 }
 function rectangularRow(x0,x1,y0,y1,z){
  return [P(x0,y0,z),P(x1,y0,z),P(x1,y1,z),P(x0,y1,z)];
 }

 function buildCargoCollar(){
  const group='pod',body='Rounded cargo housing',rim='Circular cargo hatch';
  const [dx,dy]=unNormal([142,58]),nose=[1249,624],steps=120;
  const p=(t,r,a)=>P(nose[0]+t*dx-r*dy*Math.cos(a),nose[1]+t*dy+r*dx*Math.cos(a),r*Math.sin(a));
  const ring=(t,r)=>Array.from({length:steps},(_,i)=>p(t,r,2*Math.PI*i/steps));
  const rings=[
   [-149,7,'#343743'],[-140,12.5,'#3a3a3c'],[-118,18,'#594a38'],
   [-91,23,'#594835'],[-64,27.5,'#62503c'],[-37,31,'#5e4a33'],
   [-27,32.5,'#7c6340'],[-24,32.5,'#3d3330'],[-18,33,'#695237'],
   [-12,34.2,'#865f37'],[-8,35.5,'#b18a53'],[-5,35.85,'#9c7545'],
   [1.4,34.15,'#675037'],[3.1,32.7,'#a98955'],[3.5,30.2,'#302a27'],
   [.6,28.3,'#4c3b29'],[-4.5,27.4,'#27272a']
  ];
  const outerRadius=rings.slice(0,13).map(([t,r])=>[t,r]);
  solid++;
  let previous=ring(rings[0][0],rings[0][1]),last=rings[0];
  fill(previous,'#373638',group,body,cargo);
  const radialShade=(point,slope)=>{
   const x=point[0]-nose[0],y=FOOT-point[1]-nose[1],a=Math.atan2(point[2],-x*dy+y*dx);
   const radial=[-dy*Math.cos(a),-dx*Math.cos(a),Math.sin(a)];
   const n=unNormal([radial[0]-dx*slope,radial[1]+dy*slope,radial[2]]);
   const diffuse=Math.max(0,-.41*n[0]+.69*n[1]+.58*Math.abs(n[2]));
   const sheen=Math.pow(Math.max(0,-.24*n[0]+.42*n[1]+.874*Math.abs(n[2])),10);
   return .74+.38*diffuse+.14*sheen;
  };
  for(const [offset,r,finish] of rings.slice(1)){
   const next=ring(offset,r),label=offset>=-12?rim:body;
   const faceColor=i=>{
    const seam=i%(steps/6);
    if(offset<-24&&seam<3)return '#39343a';
    if(offset>=-5&&offset<=3.5&&seam<3)return '#514031';
    return finish;
   };
   const start=mesh.length;
   join(previous,next,faceColor,group,label,cargo);
   const slope=amt((r-last[1])/(offset-last[0]),-2.8,2.8);
   for(let j=start;j<mesh.length;j++){
    const face=mesh[j];
    face.vertexLight=face.p.map(point=>radialShade(point,slope));
   }
   previous=next;last=[offset,r];
  }
  fill(previous,'#343032',group,rim,cargo);
  // Radial hatch leaves and their bronze shoes stay inside the circular lip.
  for(let i=0;i<12;i++){
   const a=2*Math.PI*i/12;
   const sector=(r0,r1,aa,bb,t)=>[p(t,r0,aa),p(t,r1,aa),p(t,r1,bb),p(t,r0,bb)];
   const plate=sector(9.8,26.6,a+.036,a+Math.PI/6-.036,-4.33);
   solid++;fill(plate,i%2?'#55422f':'#49392d',group,rim,cargo);
   const shoe=sector(19.5,25.8,a+.085,a+Math.PI/6-.085,-3.8);
   const inset=sector(20.3,25,a+.103,a+Math.PI/6-.103,-3.47);
   solid++;join(shoe,inset,'#674f34',group,rim,cargo);fill(inset,'#ad8a53',group,rim,cargo);
  }
  closedLoft([ring(-4.4,9.8),ring(-2.7,9.1),ring(-1.6,6.2)],'#795e3e',group,rim,cargo,'#463834');

  // A dark steel plaque seats the sculpted ornament against the curved shell.
  const engraving=[[1140,580,592],[1154,576,600],[1172,577,606],
   [1199,579,613],[1220,583,614],[1238,590,612],[1243,599,607]];
  const traced=x=>[at(engraving.map(([x,a])=>[x,a]),x),at(engraving.map(([x,,b])=>[x,b]),x)];
  const xs=Array.from({length:61},(_,i)=>mix(engraving[0][0],engraving.at(-1)[0],i/60));
  // Trace the foliate pattern as raised bronze stems and leaves on the curved plate.
  const motifs=[
   [[.06,.77],[.22,.67],[.37,.68],[.53,.52],1.24],
   [[.53,.52],[.66,.38],[.82,.46],[.94,.69],1.11],
   [[.22,.68],[.17,.54],[.16,.25],[.30,.25],.92],
   [[.30,.25],[.36,.25],[.37,.42],[.29,.42],.78],
   [[.29,.42],[.24,.42],[.26,.34],[.30,.35],.51],
   [[.51,.54],[.47,.39],[.40,.18],[.46,.13],.92],
   [[.46,.13],[.50,.11],[.56,.17],[.52,.26],.70],
   [[.67,.43],[.64,.55],[.65,.75],[.73,.79],.87],
   [[.73,.79],[.80,.82],[.84,.66],[.78,.65],.67],
   [[.78,.65],[.73,.63],[.71,.70],[.75,.70],.45],
   [[.34,.64],[.44,.73],[.43,.89],[.48,.92],.72],
   [[.48,.92],[.53,.95],[.57,.80],[.52,.78],.62],
   [[.79,.47],[.81,.37],[.81,.31],[.85,.30],.72],
   [[.85,.30],[.89,.29],[.91,.37],[.86,.39],.62],
   [[.14,.72],[.07,.63],[.07,.32],[.13,.33],.71],
   [[.94,.69],[.96,.73],[.97,.71],[.98,.63],.51]
  ];
  const leaves=[
   [.19,.60,.13,.46],[.21,.55,.26,.44],[.26,.65,.24,.80],[.38,.65,.36,.82],
   [.46,.57,.42,.44],[.50,.58,.50,.70],[.58,.48,.59,.30],[.61,.47,.65,.25],
   [.69,.42,.72,.30],[.73,.44,.75,.59],[.82,.52,.87,.50],[.88,.57,.90,.44],
   [.90,.61,.90,.77],[.09,.72,.046,.65]
  ];
  function panelPosition(U,V){
   const x=mix(engraving[0][0],engraving.at(-1)[0],U);
   const [a,b]=traced(x);
   return [x,mix(a,b,V)];
  }
  function castOrnament(side,faceAt){
   const label='/ engraved cargo housing cheek';
   const material=['#453527','#745637','#aa8151','#c4a070','#aa8154','#775738','#443428'];
   const section=(x,y,vx,vy,width,lift)=>{
    const length=Math.hypot(vx,vy)||1,ux=-vy/length,uy=vx/length;
    return [-1,-.76,-.39,0,.39,.76,1].map((t,i)=>faceAt(x+t*width*ux,y+t*width*uy,lift*[0,.48,.86,1,.86,.48,0][i]+.37));
   };
   function addCurve(knots,width,height,leaf=false){
    const path=Array.from({length:22},(_,j)=>{
     const q=j/21,a=1-q;
     return panelPosition(...knots[0].map((p,k)=>a*a*a*p+3*a*a*q*knots[1][k]+3*a*q*q*knots[2][k]+q*q*q*knots[3][k]));
    });
    solid++;let previous=null;
    for(let i=0;i<path.length;i++){
     const [x,y]=path[i],a=path[Math.max(0,i-1)],b=path[Math.min(i+1,path.length-1)];
     const f=i/(path.length-1),taper=leaf?Math.max(.025,Math.sin(f*Math.PI)**.76):mix(1.03,.22,f);
     const row=section(x,y,b[0]-a[0],b[1]-a[1],width*taper,height*taper);
     if(previous)for(let j=1;j<row.length;j++)quad(previous[j-1],previous[j],row[j],row[j-1],material[side>0?j:material.length-j],group,label,cargo);
     previous=row;
    }
   }
   for(const [a,b,c,d,width] of motifs)addCurve([a,b,c,d],width,.91);
   for(const [u,v,x,y] of leaves){
    const du=x-u,dv=y-v;
    addCurve([[u,v],[u+du*.3,v+dv*.34-.035],[u+du*.69,v+dv*.70-.026],[x,y]],1.18,.65,true);
   }
  }
  for(const side of [-1,1]){
   const faceAt=(x,y,trim)=>{
    const along=(x-nose[0])*dx+(y-nose[1])*dy,cross=-(x-nose[0])*dy+(y-nose[1])*dx;
    const r=at(outerRadius,along),z=Math.sqrt(Math.max(0,r*r-cross*cross));
    return P(x,y,side*(z+trim));
   };
   let previous=null;
   solid++;
   for(const x of xs){
    const [top,bottom]=traced(x);
    const shelf=Array.from({length:15},(_,i)=>faceAt(x,mix(top,bottom,i/14),.30));
    if(previous){
     for(let i=1;i<shelf.length;i++)quad(previous[i-1],previous[i],shelf[i],shelf[i-1],
      '#30343d',group,'/ engraved cargo housing cheek',cargo);
     for(const i of [0,shelf.length-1]){
      const back=([x,h,z])=>[x,h,z-side*.85];
      quad(previous[i],shelf[i],back(shelf[i]),back(previous[i]),'#524839',group,'/ cargo cheek rim',cargo);
     }
    }
    previous=shelf;
   }
   castOrnament(side,faceAt);
  }

  // A raked saddle seats the collar directly against the belly of the ship.
  const saddle=[[1103,8,573],[1119,11,579],[1145,14,591],[1174,17,601],[1204,18,610],[1226,14,611]];
  closedLoft(saddle.map(([x,w,foot])=>{
   const top=Math.min(floor(x,-w*.63),floor(x,0),floor(x,w*.63))-4;
   return [P(x,top,-w*.65),P(x,top,w*.65),P(x,foot-6,w),
    P(x,foot,w*.7),P(x,foot,-w*.7),P(x,foot-6,-w)];
  }),i=>['#333741','#272b33','#594731','#3c3430','#594731','#272b33'][i],
  group,'Cargo housing saddle',cargo);
 }

 function buildVentralGun(){
  const group='fin',part='ventral-gun',seat='Centerline ventral gun mount',barrel='Centerline ventral gun';
  const x=1074;
  const roof=Math.min(floor(x,0),542)-5;
  const outline=[[1039,roof+6],[1058,roof],[1104,roof],[1101,574],[1090,599],
   [1075,616],[1054,627],[1040,628]];
  const row=(z,inset)=>outline.map(([x,y])=>P(mix(x,1072,inset),mix(y,585,inset),z));
  closedLoft([row(-10.1,.09),row(-7.9,0),row(7.9,0),row(10.1,.09)],
   i=>['#333440','#373a45','#32343c','#665641','#41434c','#4b4b51','#383942','#373940'][i],
   group,seat,part,'#343943');
  const pivot=(z,r)=>Array.from({length:16},(_,i)=>{
   const a=i*Math.PI/8;
   return P(1079+r*Math.cos(a),610+r*Math.sin(a),z);
  });
  closedLoft([pivot(-10.6,6.4),pivot(-10.1,8),pivot(10.1,8),pivot(10.6,6.4)],
   '#534a3d',group,'Centerline ventral gun trunnion',part,'#766548');
  // A single inclined barrel projects from the pivot on the centerline.
  const [dx,dy]=unNormal([-24,33]);
  const bore=(t,r)=>Array.from({length:16},(_,i)=>{
   const a=i*Math.PI/8;
   return P(1082+dx*t-dy*r*Math.cos(a),610+dy*t+dx*r*Math.cos(a),r*Math.sin(a));
  });
  solid++;
  let previous=bore(-3,4.7);
  for(const [t,r,k] of [[1,5.5,'#625544'],[9,4.75,'#383943'],[11,3.25,'#70706a'],
   [34,2.45,'#454b54'],[38,2.58,'#363b42'],[42,2.10,'#5a5953'],
   [42.2,1.38,'#353432'],[38.8,1.05,'#24262b']]){
   const next=bore(t,r);
   join(previous,next,k,group,barrel,part);previous=next;
  }
  fill(previous,'#1b1c1e',group,barrel,part);
 }

 function buildLighterBerths(){
  for(const bay of unProfiles.slice(1)){
   const part='bay-'+bay.name.toLowerCase(),group='finDock';
   const lo=bay.profile[6][0],hi=bay.profile[2][0];
   const outer=entrances.get(part)+.82;
   // End the open berth ahead of the actual keel web, including the narrowed hull variants.
   let keelSide=0;
   for(const face of mesh){
    if(!['keel','unKeel','artBelly'].includes(face.group))continue;
    const xs=face.p.map(p=>p[0]),ys=face.p.map(p=>FOOT-p[1]);
    if(Math.max(...xs)<lo||Math.min(...xs)>hi||Math.max(...ys)<550||Math.min(...ys)>578)continue;
    keelSide=Math.max(keelSide,...face.p.map(p=>Math.abs(p[2])));
   }
   const inner=Math.min(outer-10,Math.max(keelSide+2,outer-45));
   const port=[[lo+12,554.3],[hi-12,554.3],[hi-8.6,557.5],[hi-8.6,573.3],
    [hi-12,577.25],[lo+12,577.25],[lo+8.6,573.3],[lo+8.6,557.5]];
   for(const side of [-1,1]){
    const name=(side>0?'Starboard':'Port')+' lighter bay '+bay.name;
    const atDepth=(outline,z)=>outline.map(([x,y])=>P(x,y,z*side));
    const rim=atDepth(bay.profile,outer),mouth=atDepth(port,outer+.24);
    const bevel=atDepth(port.map(([x,y])=>[mix(x,bay.at,.027),mix(y,565.8,.065)]),outer-2.8);
    const back=atDepth(port.map(([x,y])=>[mix(x,bay.at,.10),mix(y,565.8,.12)]),inner);
    solid++;
    join(rim,mouth,i=>i===0||i===4?'#625139':'#46434a',group,name+' portal',part);
    join(mouth,bevel,'#8f7851',group,name+' portal',part);
    const heel=atDepth(bay.profile,inner);
    join(rim,heel,'#393b44',group,name+' housing',part);
    join(heel,back,'#33343b',group,name+' housing',part);
    join(bevel,back,i=>i===4?'#5d5a55':i===0?'#3a3940':'#34343c',group,name+' berth',part);
    fill(back,'#303137',group,name+' rear bulkhead',part);
    for(const x of [mix(lo,hi,.22),mix(lo,hi,.78)]){
     const seat=z=>{
      const top=Math.min(floor(x,z*side)-2.5,545);
      return rectangularRow(x-6.5,x+6.5,top,548.5,z*side);
     };
     closedLoft([seat(inner+2),seat(mix(inner,outer,.64)),seat(outer-3.5)],
      '#41414a',group,name+' deck saddles',part,'#4d4943');
    }
    // Shutters are retracted into longitudinal pockets at each jamb.
    for(const [a,b] of [[lo+3,lo+8.25],[hi-8.25,hi-3]]){
     const shutter=z=>rectangularRow(a,b,554,574.3,side*z);
     closedLoft([shutter(outer-2.2),shutter(outer-.6)],'#574c41',group,name+' open shutters',part,'#4e4a46');
     for(let y=556;y<574;y+=3.8){
      const rib=z=>rectangularRow(a+.28,b-.28,y,y+.6,side*z);
      closedLoft([rib(outer-.72),rib(outer-.42)],'#7b6850',group,name+' open shutters',part);
     }
    }
    // The floor guides and ceiling lamps follow the fitted berth surfaces.
    const berthY=(z,i)=>mix(675-back[i][1],675-bevel[i][1],amt((z-inner)/(outer-2.8-inner),0,1));
    for(const dx of [-17,17]){
     const x=bay.at+dx;
     const track=z=>{
      const y=berthY(z,4);
      return rectangularRow(x-.92,x+.92,y-.53,y+.24,z*side);
     };
     closedLoft([track(outer-3.0),track(inner+3.8)],'#887556',group,name+' floor guides',part);
    }
    for(const dx of [-28,0,28])for(const f of [.27,.62]){
     const x=bay.at+dx,z=mix(inner,outer-2.8,f),y0=berthY(z-1.2,0),y1=berthY(z+1.2,0);
     const lamp=z=>rectangularRow(x-3.6,x+3.6,berthY(z,0)-.16,berthY(z,0)+.22,z*side);
     closedLoft([lamp(z-1.55),lamp(z+1.55)],'#514b44',group,name+' berth lamps',part,'#3c3b3e');
     solid++;quad(P(x-2.9,y0+.28,(z-1.2)*side),P(x-2.9,y1+.28,(z+1.2)*side),
      P(x+2.9,y1+.28,(z+1.2)*side),P(x+2.9,y0+.28,(z-1.2)*side),'#bb9f6b',group,name+' berth lamps',part);
    }
    // A small plate over the mouth keeps the original bay numbering legible.
    const brass='#c9ad76';
    for(let i=0;i<bay.name.length;i++){
     const x=bay.at+(i-(bay.name.length-1)/2)*2.4;
     for(const [w,y,h] of [[.75,550.1,3.1],[1.64,549.9,.48],[1.64,552.97,.48]]){
      solid++;fill(rectangularRow(x-w/2,x+w/2,y,y+h,side*(outer+.48)),brass,group,name+' portal',part);
     }
    }
   }
  }
 }

 // The curved underside fitting sits on the axis of the cargo hold.
 const cargo='cargo-hold';
 for(const face of mesh)if(face.group==='cargo'){
  if(!revised)face.assembly=cargo;
  face.pickName='/ main cargo hold side casing';
 }
 if(revised){
  buildCargoCollar();
  buildVentralGun();
  buildLighterBerths();
 }else{
 // One lower shell under the Main Cargo Hold. The doors share a continuous
 // frame and a central longitudinal load beam. Its painted profile wraps onto
 // dark steel returns before it meets the underslung loading aperture.
 const shell='pod',body='Main cargo hold · loading hull';
 const sections=[[1089,550,557,32,29],[1103,549,577,59,38],[1121,547,600,62,43],
  [1140,542,624,71,49],[1178,537,636,75,52],[1210,534,648,71,49],
  [1232,532,655,66,43],[1247,531,648,64,40],[1262,529,620,61,38],
  [1278,527,579,58,37],[1299,526,563,52,34],[1312,525,553,44,30],[1323,522,531,27,22]];
 const scale=amt(half(1200)/111,.72,1.24);
 const field=(x,k)=>at(sections.map(r=>[r[0],r[k]]),x);
 const underside=x=>field(x,2);
 const foot=x=>field(x,4)*scale;
 const row=x=>{
  const roof=field(x,1),base=underside(x),side=field(x,3)*scale,b=foot(x),h=base-roof;
  return [[roof-4,-side*.68],[roof-4,side*.68],[roof+2,side],[base-h*.15,side*.87],
   [base,b],[base,-b],[base-h*.15,-side*.87],[roof+2,-side]].map(([y,z])=>P(x,y,z));
 };
 const xa=1132,xb=1259,stations=[...new Set([...sections.map(r=>r[0]),xa,1164,1198,1231,xb])].sort((a,b)=>a-b);
 solid++;fill(row(stations[0]),'#30323a',shell,body,cargo);fill(row(stations.at(-1)),'#433728',shell,body,cargo);
 for(let i=1;i<stations.length;i++){
  const a=stations[i-1],b=stations[i],u=row(a),v=row(b);
  for(let j=0;j<8;j++){
   const k=(j+1)%8;
   if(j===4&&a>=xa&&b<=xb)continue;
   const c=['#37343a','#5f4c33','#615038','#493d30','#343842','#493d30','#615038','#5f4c33'][j];
   quad(u[j],u[k],v[k],v[j],c,shell,body,cargo,j===2||j===6);
  }
  if(a<xa||b>xb)continue;
  for(const sg of [-1,1]){
   const pose=(x,u,d)=>P(x,underside(x)+d,sg*foot(x)*u);
   const g=[pose(a,1,0),pose(b,1,0),pose(b,.82,0),pose(a,.82,0)];
   quad(...g,'#594830',shell,'Cargo opening frame',cargo);
   quad(g[3],g[2],pose(b,.79,-7.5),pose(a,.79,-7.5),'#292a2a',shell,'Cargo opening frame',cargo);
   quad(pose(a,.13,0),pose(b,.13,0),pose(b,.79,-7.5),pose(a,.79,-7.5),'#22242a',shell,'Cargo door recess',cargo);
  }
 }
 const yl=x=>underside(x);
 // Use the same longitudinal knuckles as the hull for structural trim. Each
 // shallow rebate and hinge sits on the actual overhead aperture.
 function cargoCourse(x0,x1,z0,z1,lift,finish,label){
  const xs=[x0,...stations.filter(x=>x>x0&&x<x1),x1];
  const section=x=>[P(x,yl(x)-.25,z0(x)),P(x,yl(x)+lift,z0(x)),P(x,yl(x)+lift,z1(x)),P(x,yl(x)-.25,z1(x))];
  solid++;
  for(let i=1;i<xs.length;i++){
   const a=section(xs[i-1]),b=section(xs[i]);
   for(let j=0;j<4;j++)quad(a[j],b[j],b[(j+1)%4],a[(j+1)%4],j===1?finish:'#3b3230',shell,label,cargo);
  }
  fill(section(x0),finish,shell,label,cargo);fill(section(x1),finish,shell,label,cargo);
 }
 for(const x of [xa,xb]){
  const f=foot(x);
  quad(P(x,yl(x),-f),P(x,yl(x),f),P(x,yl(x)-7.5,f*.79),P(x,yl(x)-7.5,-f*.79),'#322722',shell,'Cargo opening frame',cargo);
 }
 cargoCourse(xa,xb,x=>-foot(x)*.135,x=>foot(x)*.135,1.0,'#4d4237','Cargo center load beam');
 for(const sg of [-1,1]){
  const side=sg>0?'Starboard':'Port';
  const z=(a,b)=>[x=>sg*foot(x)*(sg>0?a:b),x=>sg*foot(x)*(sg>0?b:a)];
  for(let i=0;i<3;i++){
   const a=[1139,1175,1214][i],b=[1173,1212,1250][i];
   const doors=(x,zz)=>yl(x)-6+Math.abs(zz)/foot(x)*1.1;
   const label=side+' cargo door '+(i+1);
   surface(a,b,doors,...z(.16,.765),.85,'#34383e',shell,label,cargo);
   surface(a+3,b-3,doors,...z(.28,.69),1.13,i===1?'#61533f':'#544a3c',shell,label,cargo);
   surface(a+5,b-5,doors,...z(.31,.65),1.32,'#37373b',shell,label,cargo);
   for(const x of [a+5,b-6])surface(x,x+1.7,doors,...z(.19,.71),1.46,'#8d7752',shell,label,cargo);
   for(const f of [.455,.595])surface(a+7,b-7,doors,...z(f,f+.018),1.53,'#6a5b45',shell,label,cargo);
   for(const x of [a+3,b-4])surface(x,x+2.2,doors,...z(.16,.24),1.9,'#9b8358',shell,label,cargo);
  }
  cargoCourse(xa+1,xb-1,...z(.816,.845),.82,'#ab8c53','Cargo opening frame');
  cargoCourse(xa+2,xb-2,...z(.920,.941),.64,'#625441','Cargo opening frame');
  cargoCourse(xa+3,xb-3,...z(.103,.116),1.15,'#9c8053','Cargo center load beam');
  for(const x of [1137,1173.8,1213,1251])cargoCourse(x-.9,x+.9,...z(.83,.99),1.30,'#a38753','Cargo opening frame');
 }
 // Plate the two plain end returns with nested, tapered armor bands.
 for(const [a,b] of [[1098,1112],[1113,1125],[1262,1273],[1276,1286],[1290,1304]]){
  const w=x=>foot(x)*.80;
  surface(a,b,yl,x=>-w(x),w,.85,'#414048',shell,'Cargo hull return plates',cargo);
  for(const sg of [-1,1]){
   const z=sg>0?[x=>w(x)*.55,x=>w(x)*.59]:[x=>-w(x)*.59,x=>-w(x)*.55];
   surface(a+.6,b-.6,yl,...z,1.04,'#7c6646',shell,'Cargo hull return plates',cargo);
  }
 }
 // Existing gold side panels remain the doors shown in the cutaway; they meet
 // the new shell through a shoulder sill instead of terminating at open space.
 for(const sg of [-1,1]){
  const a=1097,b=1310;
  const apron=x=>field(x,3)*scale*.90,reach=x=>Math.min(half(x)*.83,apron(x)+16*transition(x,1096,1112)*(1-transition(x,1292,1320)));
  const span=sg>0?[x=>apron(x)-4,reach]:[x=>-reach(x),x=>4-apron(x)];
  const xs=[a,1120,1149,1180,1210,1240,1275,1298,b];
  for(let i=1;i<xs.length;i++)surface(xs[i-1],xs[i]+.04,(x,z)=>Math.min(field(x,1)+1,floor(x,z)),...span,4.4,'#615039',shell,'/ cargo hold shoulder sill',cargo);
 }

 }

 // The bottom of the common boat-and-lighter deck is set back over I–III.
 // Each paired bay retains its original outline and name. The center run is
 // structural plating with separate inspection covers where the mounts land.
 const g='artKeel';
 const girder=x=>Math.max(4,unKeelEdge(form,beam,x)*.69);
 const keel='Keel center spine';
 const lines=[212,270,333,406,479,553,639,696,752,811,875,937,1001,1053,1090,1140,1218,1284,1358,1405];
 for(let i=1;i<lines.length;i++){
  const a=lines[i-1],b=lines[i];
  surface(a+.36,b-.36,floor,x=>-girder(x)*.72,x=>girder(x)*.72,2.35,i%3?'#45434a':'#4a4646',g,keel);
  for(const sg of [-1,1]){
   const gutter=(m,n)=>sg>0?[x=>girder(x)*m,x=>girder(x)*n]:[x=>-girder(x)*n,x=>-girder(x)*m];
   surface(a+.35,b-.35,floor,...gutter(.70,.79),3.35,'#75664b',g,'/ keel runner');
   surface(a+.35,b-.35,floor,...gutter(.83,1.02),1.85,'#363945',g,'/ keel edge course');
   // Broader outer courses are interrupted at frames, with a shadowed
   // longitudinal gutter between the hull and the overhanging bay bank.
   if(a<1053){
    const bloom=x=>half(x)*lower(x,553);
    const skirt=(m,n)=>sg>0?[x=>bloom(x)*m,x=>bloom(x)*n]:[x=>-bloom(x)*n,x=>-bloom(x)*m];
    surface(a+1.5,b-1.6,floor,...skirt(.39,.52),1.95,i%3===0?'#4f4840':'#3d3c43',g,'/ ventral armor strake '+i);
    surface(a+3,b-3,floor,...skirt(.53,.575),1.0,'#272a32',g,'/ recessed service channel');
   }
  }
 }
 for(const bay of unProfiles){
  const isIV=bay.name==='IV';
  if(revised&&!isIV)continue;
  const bounds=unBounds(form,beam,bay,layout);
  const braceOffsets=isIV?[363,492]:[bay.at-34,bay.at+28],assembly='bay-'+bay.name.toLowerCase();
  for(const x of braceOffsets){
   const end=(bounds.c+bounds.half*.46)*lower(x,559);
   const name=isIV?'Repair deck transverse frame':'Lighter bay '+bay.name+' transverse frame';
   surface(x-4,x+4,floor,-end,end,2.95,'#5c503c','unPier',name,assembly);
  }
 }
 for(const [i,x] of [260,343,473,552,628,690,751,862,966,1040,1104,1314].entries()){
  const w=girder(x)*.51,length=i%3===1?25:18;
  const label='Keel access grille '+(i+1);
  surface(x-length/2,x+length/2,floor,-w,w,3.2,'#77654a',g,label);
  surface(x-length/2+2,x+length/2-2,floor,-w*.82,w*.82,3.42,'#282a2f',g,label);
  for(let dx=-length/2+4;dx<length/2-2;dx+=3)surface(x+dx,x+dx+.85,floor,-w*.76,w*.76,3.73,'#888070',g,label);
 }
}

// Non-profile faces use weathered pigments keyed to the actual iron, brass
// and stone colors already present on this model. Broadside artwork remains
// on the profile-mapped faces. The same atlas feeds Ship, Blocks and exports.
function finContinuityAtlas(buffer,width){
 const paints=[[34,34,41],[45,46,53],[59,61,68],[77,76,76],[55,49,43],[83,71,54],[123,100,68],[154,128,83],[182,155,106],[108,103,94]];
 const hash=(x,y)=>{let q=Math.imul(x+2157,1597334677)^Math.imul(y+339,3812015801);q=Math.imul(q^(q>>>15),2246822519);return ((q^(q>>>15))>>>0)/4294967296;};
 const noise=(x,y)=>{
  const i=Math.floor(x),j=Math.floor(y);let a=x-i,b=y-j;a=a*a*(3-2*a);b=b*b*(3-2*b);
  return mix(mix(hash(i,j),hash(i+1,j),a),mix(hash(i,j+1),hash(i+1,j+1),a),b);
 };
 for(let row=0;row<128;row++)for(let x=0;x<1920;x++){
  const bank=Math.floor(x/192),base=paints[bank],i=x-bank*192;
  const end=Math.min(i,191-i),rim=Math.min(row,127-row),dock=(Math.exp(-Math.pow((i-24)/20,2))+Math.exp(-Math.pow((row-14)/17,2)))*1.75;
  const grain=(hash(x,row)-.5)*4+(noise(i/42,row/26)-.5)*14+(noise(i/20,row/3)-.5)*5;
  const rub=base[0]>80?(noise(i/36,row/12)-.46)*13:0;
  const variation=grain+rub+dock-Math.max(0,2-end)*.35-Math.max(0,2-rim)*.37;
  const k=((1043+row)*width+x)*4;
  for(let c=0;c<3;c++)buffer[k+c]=amt(base[c]+variation*(c===0?1:.88),0,255);
  buffer[k+3]=255;
 }
}
// Seat each relief corner on the finished, tapered loft. The older wall spans
// a full story in one strip, so it follows a different interpolation than the jambs.
function finSeatGalleryRelief(mesh){
 const bands=new Map();
 for(const f of mesh){
  if(!f.galleryBacking||f.twin!==1)continue;
  if(!bands.has(f.pickName))bands.set(f.pickName,new Map());
  const bins=bands.get(f.pickName),[a,b,c]=f.p;
  const dx=b[0]-a[0],dy=b[1]-a[1],ex=c[0]-a[0],ey=c[1]-a[1],det=dx*ey-dy*ex;
  if(Math.abs(det)<1e-7)continue;
  const first=Math.floor(Math.min(a[0],b[0],c[0])/4),last=Math.floor(Math.max(a[0],b[0],c[0])/4);
  for(let i=first;i<=last;i++){
   if(!bins.has(i))bins.set(i,[]);
   bins.get(i).push([a,b,c,dx,dy,ex,ey,det]);
  }
 }
 for(const f of mesh){
  if(!f.galleryRelief)continue;
  const bins=bands.get(f.pickName),side=f.twin===-1?-1:1;
  f.p=f.p.map(([x,h,z],i)=>{
   let depth=-Infinity;
   for(const [a,b,c,dx,dy,ex,ey,det] of bins?.get(Math.floor(x/4))??[]){
    const u=((x-a[0])*ey-(h-a[1])*ex)/det,v=(dx*(h-a[1])-dy*(x-a[0]))/det;
    if(u>=-1e-5&&v>=-1e-5&&u+v<=1.00001)depth=Math.max(depth,a[2]+u*(b[2]-a[2])+v*(c[2]-a[2]));
   }
   return [x,h,Number.isFinite(depth)?side*(depth+f.galleryRelief[i]):z];
  });
 }
}
function finArtFinish(mesh){
 const assets=new Set(['armor','plates','keel','bays','fin','artBelly','artKeel','unKeel','unPier','unBand','finDock','pod','finUnderPlate','finKeelWeb','finGallery','finEnd','finArc','finPlanAft','artGallery','artBridge','finDome','finSpire','finButtress','finDeck','finInlay','finTurret','finDish','sail','rail','socket','finRoot','lion','cheek','border','artLion','artGun','spar','stSteel','stFrame','finAftEave']);
 for(const face of mesh){
  if(face.bridgeTrace||face.surfaceAudit||face.paint||face.uv||!assets.has(face.group)||!/^#[a-f\d]{6}$/i.test(face.color))continue;
  const rgb=[1,3,5].map(i=>parseInt(face.color.slice(i,i+2),16)),L=(rgb[0]+rgb[1]*2+rgb[2])/4;
  if(L<25||L>189)continue;
  const bronze=rgb[0]-rgb[2]>10&&rgb[0]>rgb[1]+3;
  const bank=bronze?L<65?4:L<84?5:L<110?6:L<141?7:8:L<39?0:L<53?1:L<69?2:L<95?3:9;
  const ref=[34,46,61,76,49,69,98,124,151,105][bank];
  const [a,b,c]=face.p,u=b.map((v,i)=>v-a[i]),v=c.map((q,i)=>q-a[i]);
  const n=[Math.abs(u[1]*v[2]-u[2]*v[1]),Math.abs(u[2]*v[0]-u[0]*v[2]),Math.abs(u[0]*v[1]-u[1]*v[0])];
  const end=n[0]>Math.max(n[1],n[2]),level=n[1]>=Math.max(n[0],n[2]);
  const x0=Math.floor(a[0]/150)*150,z0=Math.floor(Math.abs(a[2])/95)*95,h0=Math.floor(a[1]/108)*108;
  face.uv=face.p.map(([x,h,z])=>[bank*192+amt(end?25+(Math.abs(z)-z0)*1.37:25+(x-x0)*.92,1,190),
   1043+amt(level?25+(Math.abs(z)-z0)*.83:17+(h-h0)*.82,1,126)]);
  face.light*=L/ref;
  if(face.vertexLight)face.vertexLight=face.vertexLight.map(n=>n*L/ref);
  face.paint=true;
 }
}

