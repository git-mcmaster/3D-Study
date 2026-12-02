function finDirection(src,form,bi,shield,tex,cheek="early",stern="flat",bayLayout="outer",visualStudy=false){
 const out=src.filter(t=>t.group!=='finDome'&&!(t.group==='finRib'&&t.p.every(p=>p[1]>457&&p[0]>454&&p[0]<550))),P=(x,y,z)=>[x,675-y,z];let solid=82000;
 const col={ink:'#1c1d21',slate:'#464a53',coal:'#262a32',bronze:'#795c39',brass:'#a3854d',light:'#ccb173',ivory:'#ddcfad',lit:'#ac9258'};
 function tri(a,b,c,color,g,paint=false){
  const u=b.map((v,i)=>v-a[i]),v=c.map((q,i)=>q-a[i]),n=[u[1]*v[2]-u[2]*v[1],u[2]*v[0]-u[0]*v[2],u[0]*v[1]-u[1]*v[0]],l=Math.hypot(...n);if(l<.0001)return;
  const light=.89+.26*Math.max(0,(-n[0]*.23+n[1]*.76+n[2]*.42)/l);
  out.push({p:[a,b,c],color,group:g,solid,paint,light,edge:0});
 }
 const quad=(a,b,c,d,c0,g,paint=false)=>{tri(a,b,c,c0,g,paint);tri(a,c,d,c0,g,paint);};
 function cap(row,c,g){for(let k=1;k+1<row.length;k++)tri(row[0],row[k],row[k+1],c,g);}
 function wall(a,b,colors,g,paint=false){for(let i=0;i<a.length;i++){const j=(i+1)%a.length,c=typeof colors==='function'?colors(i):colors;quad(a[i],a[j],b[j],b[i],c,g,paint);}}
 function box(x0,x1,y0,y1,z0,z1,c,g){if(x1<=x0||y1<=y0||z1<=z0)return;solid++;const ring=x=>[P(x,y0,z0),P(x,y0,z1),P(x,y1,z1),P(x,y1,z0)],a=ring(x0),b=ring(x1);cap(a,c,g);cap(b,c,g);wall(a,b,c,g);}
 function tube(a,b,r,c,g,sides=6){if(Math.hypot(...b.map((v,i)=>v-a[i]))<.000001)return;const dir=unNormal(b.map((p,j)=>p-a[j])),ax=unNormal(Math.abs(dir[1])<.94?[dir[2],0,-dir[0]]:[0,dir[2],-dir[1]]),up=[dir[1]*ax[2]-dir[2]*ax[1],dir[2]*ax[0]-dir[0]*ax[2],dir[0]*ax[1]-dir[1]*ax[0]];
  const ring=p=>Array.from({length:sides},(_,i)=>p.map((v,j)=>v+r*(ax[j]*Math.cos(i*2*Math.PI/sides)+up[j]*Math.sin(i*2*Math.PI/sides))));solid++;const q=ring(a),t=ring(b);cap(q,c,g);cap(t,c,g);wall(q,t,c,g);}
 function rib(a,b,c,width,g){tube(a,b,width,c,g,5);}
 function ringX(x,cy,cz,r,n=48,offset=0){return Array.from({length:n},(_,k)=>{const a=2*Math.PI*k/n+offset;return P(x,cy+r*Math.sin(a),cz+r*Math.cos(a));});}
 function rectRing(x,cy,z,hw,hh,clip=.22){const t=clip;return [[hw*(1-t),-hh],[hw,-hh*(1-t)],[hw,hh*(1-t)],[hw*(1-t),hh],[-hw*(1-t),hh],[-hw,hh*(1-t)],[-hw,-hh*(1-t)],[-hw*(1-t),-hh]].map(([s,y])=>P(x,cy+y,z+s));}
 // Shield returns have chamfered outer armor, ruled joints, narrow gold mouldings and an inboard load path.
 if(shield!=='wing')for(const sg of [-1,1]){const g='artShield';
  for(const y of [463,487,509,527]){const points=stPath(form,bi,stern,y,0,shield),p=points.filter(q=>sg*q.z>=0&&!q.side);
   if(sg<0)p.reverse();const a=p.find(q=>(q.frac??Math.abs(q.z)/Math.max(1,Math.abs(p.at(-1).z)))>=.62);const b=a===p.at(-2)?p.at(-1):p.at(-2);
   if(a&&b){rib(P(a.x-.3,a.y,a.z),P(b.x-.3,b.y,b.z),col.ink,.85,g);}
  }
 }
 // Armored muzzle collar, with a continuous shadow gap around the shaft and lateral guards tied into the lion shoulders.
 const receiverIds=new Set(out.filter(t=>t.group==='spar'&&t.paint&&t.p.some(p=>p[0]<=1416)).map(t=>t.solid));
 for(let i=0;i<out.length;i++){const t=out[i];if(t.group==='spar'&&t.paint&&receiverIds.has(t.solid))out[i]={...t,paint:false,color:'#343640'};}
 const gun='artGun',cy=426;
 const receiverWidth=x=>at([[1415,44],[1555,47],[1655,39],[1693,37.4],[1698,37]],x);
 for(const side of [-1,1]){
  // Fitted side panel and high reveal follow the octagonal receiver under each cheek.
  for(const [level,depth,height,finish] of [[400,2,3.5,'#4b4c56'],[407,1.5,2,'#242631'],[457,1.5,2.5,'#252831']]){
   let before=null;
   for(const [n,x] of [1420,1428,1470,1555,1613,1642,1658].entries()){
    const w=receiverWidth(x),a=level+(n===0?2.6:n===6?1.6:0),d=n===0||n===6?.3:depth;
    const row=[P(x,a,side*(w-.4)),P(x,a,side*(w+d*.65)),P(x,a+.7,side*(w+d)),P(x,a+height,side*(w+d)),P(x,a+height,side*(w-.4))];
    if(before)wall(before,row,finish,gun);else cap(row,finish,gun);before=row;
   }
   cap(before,finish,gun);
  }
 }const collar=[[1639,62.0,36.5,'#242932'],[1655,64,37.2,'#565963'],[1667,61.5,36.6,'#333842'],[1681,55.8,34,'#837457'],[1683.5,54.9,33.4,'#292c34'],[1683,35.8,21.7,'#82765d'],[1673,32.1,19.1,'#20242a']];
 const heelOuter=rectRing(1639,cy,0,62,36.5,.29),heelInner=rectRing(1639,cy,0,32.1,19.1,.29);
 wall(heelInner,heelOuter,'#46474a',gun);
 wall(rectRing(1673,cy,0,32.1,19.1,.29),heelInner,'#292c32',gun);
 let prev=null;for(const [x,w,h,c] of collar){const row=rectRing(x,cy,0,w,h,.29);if(prev)wall(prev,row,c,gun);prev=row;}
 for(const sg of [-1,1]){const rows=[[1565,47,471,456],[1626,48.5,466,453],[1661,44,461,449],[1682,38,452,446]].map(([x,z,yb,yt])=>[P(x,yt,sg*(z-6)),P(x,yt-1.5,sg*z),P(x,yb,sg*(z+.6)),P(x,yb,sg*(z-5))]);cap(rows[0],col.coal,gun);for(let j=1;j<rows.length;j++)wall(rows[j-1],rows[j],j===2?'#494d54':'#363b43',gun);cap(rows.at(-1),col.coal,gun);
  for(const x of [1584,1614,1644])tube(P(x,451,sg*38),P(x+2,457,sg*45),2,col.bronze,gun);
 }
 // Four cheek blocks and two nested metal mouldings read around the dark axial spar in the direct bow view.
 let muzzleLip=null;for(const [d,w,h,c] of [[0,54.0,32.6,'#756e5f'],[1.5,52.3,31.4,'#aca087'],[1.1,50.8,30.6,'#433e39'],[5.0,46.6,28.4,'#484852'],[5.5,44.0,27.0,'#323540'],[4.5,41.4,25.7,'#988566'],[2.7,39.3,24.1,'#262933']]){
  const row=rectRing(1683+d,cy,0,w,h,.29);if(muzzleLip)wall(muzzleLip,row,c,gun);muzzleLip=row;
 }
 const lipBack=rectRing(1683,cy,0,39.3,24.1,.29);
 wall(muzzleLip,lipBack,col.coal,gun);wall(lipBack,rectRing(1683,cy,0,54,32.6,.29),'#5b5346',gun);
 for(const sg of [-1,1])for(const vert of [-1,1]){
  const start=P(1668,cy+vert*25.7,sg*49),end=P(1683.4,cy+vert*23.9,sg*45.8);
  tube(start,end,2.1,'#998965',gun,5);tube(P(1668,cy+vert*25.4,sg*52),P(1681.2,cy+vert*23.9,sg*49.1),.85,'#c0b08a',gun,5);
 }

 // A charcoal moulding immediately under the forward brass rail. Its long
 // lower edge and short, lifted nose follow the original gun-case flange.
 const receiverMouldingStart=out.length;
 const gunCheek=out.filter(t=>(t.group==='spar'||t.group===gun)&&t.p.some(p=>p[2]>0));
 // At each station intersect a transverse ray with the existing case. This
 // seats the moulding against its beveled side and the change in collar width.
 function receiverWall(x,y){
  const h=675-y;
  let front=0;
  for(const f of gunCheek){
   const [a,b,c]=f.p,ux=b[0]-a[0],uy=b[1]-a[1],vx=c[0]-a[0],vy=c[1]-a[1],d=ux*vy-uy*vx;
   if(Math.abs(d)<1e-7)continue;
   const u=((x-a[0])*vy-(h-a[1])*vx)/d,v=(ux*(h-a[1])-uy*(x-a[0]))/d;
   if(u<-.00001||v<-.00001||u+v>1.00001)continue;
   front=Math.max(front,a[2]+u*(b[2]-a[2])+v*(c[2]-a[2]));
  }
  return Math.max(29,front);
 }
 const xs=[1477,1492,1520,1555,1580,1610,1625,1638.8,1639,1640,1645,1655,1667,1673,1681,1683,1685,1687,1690,1694,1697.9,1698,1700.7];
 const foot=[[1477,404.4],[1677,404.5],[1687,404.2],[1694,396.7],[1700.7,390.3]];
 for(const side of [1,-1]){
  // The stepped return and its shadow seam are part of one casting.
  solid++;
  const rows=xs.map(x=>{
   const y0=389.5-.4*amt((x-1650)/50,0,1),y1=at(foot,x),h=y1-y0,
    profile=[[.14,-4.2],[.06,.25],[0,1.05],[.14,2.2],[.74,1.85],[.91,2.8],[1,1.95],[.95,-4.1]];
   return profile.map(([f,offset])=>{
    const y=y0+h*f;
    return P(x,y,side*(receiverWall(x,y)+offset));
   });
  });
  const palette=['#262830','#1c1d23','#484951','#3e404a','#30323b','#27282e','#181a20','#22242c'];
  for(let j=1;j<rows.length;j++)for(let k=0;k<palette.length;k++){
   const next=(k+1)%palette.length,register=k>=2&&k<=5;
   quad(rows[j-1][k],rows[j-1][next],rows[j][next],rows[j][k],palette[k],gun,register);
  }
  cap(rows[0],col.coal,gun);cap(rows.at(-1),col.coal,gun);
  // Carry the engraved side of the casting a short distance below the lip.
  // Its front edge follows the drawn transition to the barrel sleeve.
  const casingXs=xs.filter(x=>x<=1677).concat(1677).sort((a,b)=>a-b);
  const panelFloor=[[1477,418],[1659,418],[1668,416.5],[1677,407.8]];
  solid++;
  const reveal=casingXs.map(x=>{
   const h=at(panelFloor,x)-403.2;
   const row=[0,.16,.28,.44,.70,1].map(f=>{
    const y=403.2+h*f;
    return P(x,y,side*(receiverWall(x,y)+1.15));
   });
   return row.concat([...row].reverse().map(p=>[p[0],p[1],p[2]-side*3]));
  });
  const sides=reveal[0].length;
  for(let j=1;j<reveal.length;j++)for(let i=0;i<sides;i++){
   const k=(i+1)%sides;
   quad(reveal[j-1][i],reveal[j-1][k],reveal[j][k],reveal[j][i],'#32343c',gun,i<5);
  }
  cap(reveal[0],col.coal,gun);cap(reveal.at(-1),col.coal,gun);
 }
 for(let t=receiverMouldingStart;t<out.length;t++){out[t].assembly='axial-gun';out[t].caseMoulding=true;}
 // The dome and augur share a centerline at separate longitudinal stations. Both keep the original broadside stations.
 const bridgeZ=0,augurZ=0,drum='artBridge';
 function podium(x0,x1,y0,y1,za,zb,c,g){box(x0,x1,y0,y1,za,zb,c,g);}
 const footing=out.length;
 podium(360,411,217,228,augurZ-26,augurZ+26,'#4a4740','artGallery');
 for(let i=footing;i<out.length;i++)out[i].assembly='spire';
 podium(465,538,211,221,bridgeZ-40,bridgeZ+40,'#56503e',drum);
 const cupolaStart=out.length;
 const domeTiers=[[143,.7],[147,2.7],[150,3.5],[152,7],[155,11.5],[159,17.1],[164,21.7],[168,24.2],[170,25.6],[171.0,25.4],[172.0,23.1],[172.6,20.3],[181.3,20.3],[182,28.6],[183.1,29.4]];
 const domeRing=(y,r)=>Array.from({length:48},(_,i)=>{const a=i*2*Math.PI/48;return P(500+Math.cos(a)*r,y,bridgeZ+Math.sin(a)*r);});
 let lastD=null;
 for(const [yy,rr] of domeTiers){const R=domeRing(yy,rr);if(lastD)wall(lastD,R,k=>yy<=152?col.brass:yy>=170?yy<171.5?'#8e7e60':yy>181.3?'#6e624e':'#303139':['#3e424c','#474951','#3d404a','#393d46','#3e434b','#464950'][k%6],drum);lastD=R;}cap(lastD,col.coal,drum);
 for(let j=0;j<12;j++){const a=2*Math.PI*j/12;let p=null;for(const [yy,rr] of domeTiers.filter(v=>v[0]>=150&&v[0]<=171.6)){const pt=P(500+(rr+.33)*Math.cos(a),yy,bridgeZ+(rr+.33)*Math.sin(a));if(p)tube(p,pt,yy<157?.4:.79,col.ink,drum,5);p=pt;}}
 // Twelve tapered bronze panels follow the dome's curved roof. The ring of inset windows sits between real uprights.
 for(let j=0;j<12;j++){
  const a=(j+.5)*Math.PI/6;let previous=null;
  for(const [y,width] of [[152.8,.01],[155.5,.036],[159,.06],[164,.083],[167.3,.089],[168.15,.071]]){
   const rad=at(domeTiers,y),row=[-1,0,1].map(k=>P(500+(rad+(k===0?.56:.28))*Math.cos(a+k*width),y,(rad+(k===0?.56:.28))*Math.sin(a+k*width)));
   if(previous)for(let k=0;k<2;k++)quad(previous[k],previous[k+1],row[k+1],row[k],k?'#bc9c5f':'#9d824e',drum);previous=row;
  }
  const pos=(angle,r,y)=>P(500+r*Math.cos(angle),y,r*Math.sin(angle));
  const inner=a-Math.PI/12,point=(t,r,y)=>pos(inner+t*Math.PI/6,r,y);
  const A=[point(.12,20.8,180.6),point(.88,20.8,180.6),point(.88,20.8,176),point(.50,20.8,173.6),point(.12,20.8,176)];
  cap(A,'#a48952',drum);
  tube(point(0,22.4,172.4),point(0,22.4,182.2),1.17,'#4d4943',drum,8);
  tube(point(.48,21.0,174.7),point(.48,21.0,180.7),.35,'#373638',drum,5);
 }
 for(let i=cupolaStart;i<out.length;i++)out[i].piece='dome-cupola';

 // The broadside is viewed from +Z. Its gable faces outboard, and the small ledge is forward (+X).
 // The drum has a real doorway between its cornice and its terrace. Leave these facets open.
 const drumRows=[[182,30.2,col.light],[184,30.4,col.ink],[184.6,29.9,col.brass],[192.6,30.1,'#474744'],[197,30.4,'#494744'],[198,31.1,'#8b7959'],[199.7,31.3,col.ink],[201,30.9,'#9e8964'],[211.7,33.4,'#494744'],[213.4,34.6,'#82745c'],[215,34.5,col.ink]];
 let lowerRing=null;
 for(const [y,r,finish] of drumRows){
  const row=domeRing(y,r);
  if(lowerRing)for(let i=0;i<row.length;i++){
   if(y===192.6&&(i<2||i>=row.length-2))continue;
   const j=(i+1)%row.length;quad(lowerRing[i],lowerRing[j],row[j],row[i],finish,drum);
  }
  lowerRing=row;
 }
 cap(lowerRing,col.coal,drum);
 for(let j=0;j<20;j++){
  const angle=j*Math.PI/10,rad=(r,y,t=0)=>P(500+r*Math.cos(angle+t),y,r*Math.sin(angle+t));
  for(const [head,sill,r] of [[185.0,196.5,30.72],[201.5,211,32.7]]){
   if(head<190&&(j<=1||j===19))continue;
   const panel=[rad(r,sill,-.09),rad(r,sill,.09),rad(r,head+2.9,.09),rad(r,head),rad(r,head+2.9,-.09)];
   cap(panel,'#9b8660',drum);
   for(const sign of [-1,1])tube(rad(r+.1,head+2.8,sign*.096),rad(r+.1,sill,sign*.096),.52,'#383836',drum,5);
   tube(rad(r+.26,head+1.0),rad(r+.26,sill),.42,'#393b38',drum,5);
   tube(rad(r+.25,head+5,-.085),rad(r+.25,head+5,.085),.36,'#423f38',drum,5);
  }
 }
 // Continue the threshold into an interior landing. The chord at x=519.7 meets the terrace floor
 // and a transverse partition leaves circulation on either side beyond the open doors.
 const landingEnd=Math.acos(19.7/29.7);
 const landingRing=y=>Array.from({length:45},(_,k)=>{
  const a=landingEnd+(2*Math.PI-2*landingEnd)*k/44;return P(500+29.7*Math.cos(a),y,29.7*Math.sin(a));
 });
 const landingTop=landingRing(192.58),landingBottom=landingRing(193.42);
 solid++;cap(landingTop,'#625e55',drum);cap(landingBottom,'#3b3c3d',drum);wall(landingTop,landingBottom,'#55524c',drum);
 box(504.4,505.0,183.9,192.58,-12.3,12.3,'#333639',drum);
 // This transverse room has its own side walls, foundation and pitched roof. Its front returns
 // around recessed window bays. The opposite flank is generated by finReflectedArchitecture.
 const pavilionStart=out.length;
 const stone='#4b4945',reveal='#302f31',roof='#373a42',stoneBrass='#8e7755';
 function gablePrism(profile,z0,z1,sides,front){
  solid++;
  const back=profile.map(([x,y])=>P(x,y,z0)),face=profile.map(([x,y])=>P(x,y,z1));
  cap(back,reveal,drum);cap(face,front,drum);wall(back,face,sides,drum);
 }
 function ledge(x0,x1,y0,y1,z0,z1,finish){box(x0,x1,y0,y1,z0,z1,finish,drum);}
 function linear(from,to,r,finish){tube(P(...from),P(...to),r,finish,drum,6);}
 const faceZ=47.5;
 ledge(480.0,520.0,209.3,217.0,14.5,48.9,'#514e48');
 ledge(480.65,519.35,200.5,209.6,15,47.6,stone);
 ledge(479.65,520.35,199.8,201.1,15.2,48.5,stoneBrass);
 ledge(481.2,518.8,188.2,200.2,16,45.5,stone);
 ledge(481.2,518.8,197.8,200.2,44.8,faceZ,'#575148');
 ledge(481.2,518.8,188.2,190.3,44.8,faceZ,stone);
 for(const [x0,x1] of [[481.2,484.6],[491.7,494.1],[505.9,508.3],[515.4,518.8]])
  ledge(x0,x1,189.7,198.1,44.7,faceZ,stone);
 for(const [center,half] of [[488.15,3.56],[500,5.92],[511.85,3.56]]){
  const top=190.35,sill=197.8,inside=45.56;
  ledge(center-half,center+half,top,sill,inside,inside+.27,'#655d49');
  for(const x of [center-half+.22,center+half-.22])
   ledge(x-.24,x+.24,top,sill,inside+.2,46.57,'#a18b62');
  ledge(center-.38,center+.38,top,sill,inside+.3,46.82,'#393a37');
  ledge(center-half,center+half,193.15,193.78,inside+.2,46.78,'#393a37');
  ledge(center-half-.5,center+half+.5,197.55,198.35,46,48.13,'#887a61');
 }
 for(const x of [482.6,492.8,507.2,517.4]){
  ledge(x-.64,x+.64,190.0,199.4,46.8,48.27,'#6d6353');
  ledge(x-1.0,x+1.0,189.62,190.53,46.67,48.55,'#9a8461');
  ledge(x-.99,x+.99,198.7,199.68,46.71,48.55,'#82765e');
 }
 // Below the windows, a few deep masonry panels keep the plinth distinct from the occupied gallery.
 for(const x of [486.8,500,513.2]){
  ledge(x-3.0,x+3.0,202.5,208.6,47.1,47.81,'#353638');
  ledge(x-2.4,x+2.4,203.15,208.05,47.8,48.03,'#534e44');
 }
 // Three oversailing courses cast the shadow below the transversely ridged gable.
 ledge(479.4,520.6,187.2,189.0,13.8,49.1,'#323235');
 ledge(479.0,521.0,186.75,187.63,13.7,49.42,'#a38b61');
 gablePrism([[478.5,187.0],[500,176.5],[521.5,187.0]],13.7,49.0,
  i=>i===0?'#44464a':i===1?roof:'#2d2e31','#5e574a');
 const pediment=[[481.35,185.95],[500,177.2],[518.65,185.95]];
 gablePrism(pediment,49.0,49.57,'#403d38','#393a3a');
 for(const [a,b] of [[pediment[0],pediment[1]],[pediment[1],pediment[2]]])
  linear([...a,49.68],[...b,49.68],.56,'#998258');
 linear([481.1,185.97,49.72],[518.9,185.97,49.72],.48,'#837051');
 linear([500,176.45,15],[500,176.45,49.27],.65,'#77705e');
 for(const x of [481.2,518.8]){
  const dir=x<500?-1:1;
  for(const z of [33.3,39.3]){
   const panelX=x+dir*.1;
   quad(P(panelX,191.4,z-1.9),P(panelX,191.4,z+1.9),P(panelX,197.5,z+1.9),P(panelX,197.5,z-1.9),'#72644e',drum);
   linear([panelX+dir*.08,191.55,z],[panelX+dir*.08,197.45,z],.34,'#343536');
  }
 }
 for(let i=pavilionStart;i<out.length;i++)out[i].piece='bridge-pavilion';

 const terraceStart=out.length;
 // Faceted threshold and returns join the circular wall aperture to a recessed doorway.
 const halfDoor=30.1*Math.sin(Math.PI/12),mouthX=500+30.0*Math.cos(Math.PI/12);
 for(const sign of [-1,1]){
  const z=sign*halfDoor;
  quad(P(mouthX,184.6,z),P(523.45,184.6,sign*5.9),P(523.45,192.6,sign*5.9),P(mouthX,192.6,z),reveal,drum);
  linear([mouthX+.08,184.65,z],[mouthX+.08,192.55,z],.56,'#9c8766');
 }
 quad(P(mouthX,184.6,-halfDoor),P(mouthX,184.6,halfDoor),P(523.45,184.6,5.9),P(523.45,184.6,-5.9),'#46433d',drum);
 linear([mouthX+.1,184.6,-halfDoor],[mouthX+.1,184.6,halfDoor],.52,'#9c8766');
 // Open double leaves, set back inside the room. A central passage leads to the continuous threshold.
 for(const sign of [-1,1]){
  const leaf=[[523.45,5.94],[521.2,2.78],[520.94,2.96],[523.19,6.12]];
  const top=leaf.map(([x,z])=>P(x,185.0,sign*z)),base=leaf.map(([x,z])=>P(x,192.47,sign*z));
  solid++;cap(top,stoneBrass,drum);cap(base,reveal,drum);wall(top,base,'#6f5d45',drum);
  linear([521.3,185.35,sign*2.98],[521.3,192.31,sign*2.98],.25,'#9e8864');
 }
 const plan=[[519.7,-6.25],[525.9,-11.65],[537.3,-11.65],[540.95,-8.3],[540.95,8.3],[537.3,11.65],[525.9,11.65],[519.7,6.25]];
 function terraceCourse(y0,y1,topColor,faceColor){
  const top=plan.map(([x,z])=>P(x,y0,z)),bottom=plan.map(([x,z])=>P(x,y1,z));
  solid++;cap(top,topColor,drum);cap(bottom,'#393939',drum);wall(top,bottom,faceColor,drum);
 }
 terraceCourse(192.58,193.42,'#706b62','#a58d66');
 terraceCourse(193.42,195.0,'#655f50','#494846');
 for(const z of [-8.2,8.2]){
  const sect=[[528.3,194.9],[539.8,194.9],[537.6,197.0],[535.15,198.3],[532.4,201.7],[530.0,202.55],[528.5,201.0]];
  gablePrism(sect,z-1.05,z+1.05,i=>i<3?'#716955':'#444545','#5c584d');
 }
 // Only outer edges carry a guard. The entry side and center of the terrace remain unobstructed.
 const guard=[[526.6,11.1],[537.05,11.1],[540.35,8.05],[540.35,-8.05],[537.05,-11.1],[526.6,-11.1]];
 for(let i=0;i+1<guard.length;i++){
  const [a,b]=[guard[i],guard[i+1]];
  for(const [y,r,finish] of [[185.9,.60,'#9f8966'],[189.67,.40,'#625d50']])
   linear([a[0],y,a[1]],[b[0],y,b[1]],r,finish);
  const distance=Math.hypot(b[0]-a[0],b[1]-a[1]),steps=Math.ceil(distance/5.65);
  for(let j=0;j<steps;j++){
   const f=j/steps,x=mix(a[0],b[0],f),z=mix(a[1],b[1],f);
   const terminal=j===0&&(i===2||i===3);
   ledge(x-.46,x+.46,terminal?184.15:185.68,192.68,z-.46,z+.46,'#534f46');
   if(terminal)ledge(x-.7,x+.7,183.45,184.55,z-.7,z+.7,'#a28c65');
  }
 }
 for(let i=terraceStart;i<out.length;i++)out[i].piece='bridge-terrace';

 // A single carved head per cheek. The side lies in the source lion's profile; its forward relief uses the painted front study.
 if(!visualStudy&&cheek!=='original'){
 const sz=54,hh=62,px=finLionPaint,xprofile=[[0,1455],[.12,1476],[.25,1490],[.42,1499],[.53,1502],[.60,1497],[.69,1499],[.76,1494],[.84,1483],[.92,1465],[1,1453]];
 for(const sg of [-1,1]){const vertices=[],colors=[];const G='artLion';
  for(let j=0;j<hh;j++){const f=j/(hh-1),y=372+f*119,xMax=at(xprofile,f),zc=cheekBase(form,bi,cheek,xMax)+14,halfW=cheek==='early'?31:22;
   for(let i=0;i<sz;i++){const k=(j*sz+i)*4,u=2*i/(sz-1)-1,uu=sg>0?u:-u;
    const muzzle=5.8*Math.exp(-uu*uu/.12-(f-.58)**2/.018),brow=3.3*Math.exp(-((Math.abs(uu)-.29)**2)/.016-(f-.39)**2/.0055);
    const z=zc+uu*halfW;const x=xMax-4.6-13*Math.min(1,Math.pow(Math.abs(uu),1.4))+muzzle+brow;
    vertices.push(P(x,y,sg*z));colors.push('#'+[0,1,2].map(t=>px[k+t].toString(16).padStart(2,'0')).join(''));}
  }
  const mask=k=>px[k*4+3]>125;for(let j=0;j<hh-1;j++)for(let i=0;i<sz-1;i++){const a=j*sz+i,b=a+1,c=b+sz,d=a+sz;if(mask(a)&&mask(b)&&mask(c))tri(vertices[a],vertices[b],vertices[c],colors[b],G);if(mask(a)&&mask(c)&&mask(d))tri(vertices[a],vertices[c],vertices[d],colors[d],G);
   if(mask(a)){for(const k of [b,d])if(!mask(k)){const v=vertices[a],w=vertices[k],back=p=>[p[0]-15,p[1],p[2]-sg*3.0];quad(v,w,back(w),back(v),col.bronze,G,true);}}}
 }
 }

 for(const sg of [-1,1])for(const [x,y] of [[1299,391],[1383,411],[1506,475]]){
  const skin=cheek==='original'?prowHalf(form,bi,Math.min(x,1633))+.5:Math.min(cheekBase(form,bi,cheek,x)-2.2/M,prowHalf(form,bi,x)*.77);
  const socket=(a,b,dy,finish)=>box(x-7,x+7,y-3+dy,y+3+dy,...[sg*(skin-a),sg*(skin-b)].sort((p,q)=>p-q),finish,'artLion');
  for(const dy of [-2.8,6.2]){
   socket(-.9,3.6,dy,'#5f5646');socket(3.6,6.5,dy,'#796747');
  }
 }
 // End-facing masonry sits directly on the measured transverse surface. Window recess, frame and glass occupy distinct depth planes.
 const city=out.filter(t=>['finGallery','finDome','finSpire','finEnd','artBridge'].includes(t.group));
 let mountFace=null;
 function mount(y,z,min,max,sign,owner){mountFace=null;let best=sign>0?-Infinity:Infinity;for(const t of city){if(owner && t.assembly!==owner && !(owner==='dome'&&t.group==='artBridge'))continue;const a=t.p[0],b=t.p[1],c=t.p[2];
  if(Math.max(a[0],b[0],c[0])<min||Math.min(a[0],b[0],c[0])>max)continue;
  const Y=675-y,by=b[1]-a[1],bz=b[2]-a[2],cy=c[1]-a[1],cz=c[2]-a[2],dy=Y-a[1],dz=z-a[2],den=by*cz-bz*cy;if(Math.abs(den)<.0001)continue;
  const u=(dy*cz-dz*cy)/den,v=(by*dz-bz*dy)/den;if(u<-.001||v<-.001||u+v>1.001)continue;const x=a[0]+u*(b[0]-a[0])+v*(c[0]-a[0]);if(x<min||x>max)continue;if(sign>0?x>best:x<best){best=x;mountFace=t;}
 }return Number.isFinite(best)?best:null;}
 function arch(x,y,z,w,h,sg,palette,group,deep=2){
  const shape=(inset,level)=>{const width=Math.max(.24,w-inset),bottom=y+h-inset*.38,top=y+inset;return [[bottom,z-width],[bottom,z+width],[top+h*.37,z+width],[top+h*.16,z+width*.56],[top,z],[top+h*.16,z-width*.56],[top+h*.37,z-width]].map(([yy,zz])=>P(x+sg*level,yy,zz));};
  const back=shape(0,0),frame=shape(0,deep),inner=shape(Math.min(w*.24,1.3),deep),glass=shape(Math.min(w*.30,1.65),deep*.33);solid++;wall(back,frame,palette[0],group);wall(frame,inner,palette[1],group);wall(inner,glass,palette[0],group);cap(glass,palette[2],group);
  if(w>=3.5){rib(P(x+sg*(deep+.12),y+h*.24,z),P(x+sg*(deep+.12),y+h-.24,z),palette[0],Math.max(.42,w*.08),group);rib(P(x+sg*(deep+.12),y+h*.65,z-w*.83),P(x+sg*(deep+.12),y+h*.65,z+w*.83),palette[0],.45,group);}
 }
 const gal='artGallery',bridge='artBridge';
 function arcade(x0,x1,y,h,z0,z1,step,sg,focus=false){
  // The two standalone buildings carry their own fitted archwork. Generic end-elevation stamps
  // were sampled from a neighboring footprint and would hang outside these buildings in isolation.
  if(y<210&&x0>=345&&x1<550 || y>=224&&y<240&&x0>=299&&x1<=570)return;
  const palette=focus?[col.ink,'#bf9f63','#ba9a56']:[col.ink,'#9c8358','#907848'];
  for(let z=z0;z<=z1+.001;z+=step){const x=mount(y+h*.57,z,x0,x1,sg,focus?'dome':undefined);if(x===null)continue;const w=step*(focus?.402:.32),g=focus?bridge:gal;
const archesFirst=out.length;
    arch(x+sg*.20,y,z,w,h,sg,palette,g,focus?2.6:1.45);
   const d=sg>0?x+.2:x-2.3;box(d,d+2.1,y+h+.25,y+h+1.45,z-step*.49,z+step*.49,col.brass,g);
finMarkObject(out,archesFirst,mountFace.pickName||finUnmarkedPart(mountFace,false));
   }
 }
 for(const a of [[477,545,172.5,7,-14,14,7,1],[450,495,173,7,-14,14,7,-1],[302,426,228,14,-48,48,8,1],[423,565,231,12,-48,48,8,1],[302,382,231,13,-40,40,8,-1],[400,501,229,13,-48,48,8,-1],[549,726,274,14,-64,64,8,1],[137,312,279,12,-40,40,8,-1],[704,855,304,12,-48,48,8,1],[842,951,326,10,-36,36,8,1],[944,1053,346,6.6,-25,25,6.25,1],[189,357,289,11,-44,44,8,-1],[352,405,159,17,-9,9,6,1],[365,404,159,17,-9,9,6,-1],[358,419,198,10,-15,15,6,1]])arcade(...a);
 // Closed three-bay fronts follow the raked bridge foundation. Each molding and window reveal
 // uses the same wall station at its own height, on both the bow and stern elevations.
 for(const sg of [-1,1]){
  const rake=sg>0?[[215,541],[225,554],[241,568],[255,575],[263,575]]:[[215,461],[222,445],[228,432],[243,425],[263,425]];
  const F=(y,z,d=0)=>P(at(rake,y)+sg*d,y,z);
  const loop=(q,d)=>q.map(([y,z])=>F(y,z,d));
  const mass=[[262,-41],[262,41],[238,41],[217,0],[238,-41]],front=loop(mass,.8),rear=loop(mass,-18);
  solid++;cap(front,'#4b4844',bridge);cap(rear,'#46474b',bridge);wall(rear,front,i=>i===2||i===3?'#4a505a':'#5d574a',bridge);
  const bar=(a,b,r,c)=>tube(F(a[0],a[1],a[2]),F(b[0],b[1],b[2]),r,c,bridge,6);
  for(const dir of [-1,1]){
   bar([217,0,1.15],[238,dir*41,1.15],1.55,'#857555');
   bar([219.5,0,1.2],[238.7,dir*37,1.2],.63,'#b29b6e');
  }
  for(const [z,w,head] of [[0,10.2,225.5],[-25,7.3,236],[25,7.3,236]]){
   const heel=257.4;
   const archLoop=(inset,forward)=>{const v=w-inset,y=head+inset;return loop([[heel-inset,z-v],[heel-inset,z+v],[y+7,z+v],[y+3.3,z+v*.60],[y,z],[y+3.3,z-v*.60],[y+7,z-v]],forward);};
   const base=archLoop(0,.55),outer=archLoop(0,3),inner=archLoop(1.58,3),glass=archLoop(1.58,1.05);
   solid++;wall(base,outer,'#363636',bridge);wall(outer,inner,'#ae9566',bridge);wall(inner,glass,'#302e29',bridge);cap(glass,'#8b7952',bridge);
   bar([head+3.7,z,1.8],[heel-1.4,z,1.8],.57,'#423d35');
   bar([heel-7,z-w+1.4,1.7],[heel-7,z+w-1.4,1.7],.52,'#4a4236');
  }
  const plinth=[[258.4,-43],[258.4,43],[261.8,43],[261.8,-43]],near=loop(plinth,3.8),back=loop(plinth,-11);
  solid++;cap(near,'#817459',bridge);cap(back,col.coal,bridge);wall(back,near,'#635c50',bridge);
 }
 // The gallery ends are complete elevations too. Stone piers interrupt continuous rows of windows and support the eaves.
 for(const sg of [-1,1]){
  for(const [lo,hi,y0,y1,halfz,step] of [[284,729,269,294,72,10],[157,1045,303,339,77,11],[289,579,241,262,57,10]]){
   for(let y=y0;y<y1;y+=9.5){for(let z=-halfz+4;z<=halfz-3;z+=step){
    const x=mount(y+3.6,z,lo,hi,sg);if(x===null||x>=332&&x<=574&&y<264)continue;const g=gal;
const archesFirst=out.length;
     arch(x+sg*.9,y,z,2.5,6.9,sg,[col.ink,'#8e7750','#98814e'],g,1.5);
    const f=x+sg*.95;box(Math.min(x,f)-.3,Math.max(x,f)+.3,y+7.6,y+8.4,z-step*.48,z+step*.48,'#90764b',g);
finMarkObject(out,archesFirst,mountFace.pickName||finUnmarkedPart(mountFace,false));
    }}
  }
 }

 // Transverse flying buttresses step down from the bridge/cathedral terraces. Their deep dark reveals survive end-on.
 for(const sg of [-1,1])for(const [x,y,z,dx,dz] of [[508,210,36,6,19],[488,210,36,-4,18],[463,229,61,-6,17],[531,226,59,5,17],[381,225,47,0,17],[406,233,47,-3,15],[502,260,72,5,18],[620,279,74,5,17]]){
const braceFirst=out.length;
   const a=P(x,y,sg*z),b=P(x+dx,y+17,sg*(z+dz));tube(a,b,2.5,col.ink,gal,5);tube(P(x,y-.75,sg*z),P(x+dx,y+15.6,sg*(z+dz)),1.65,col.brass,gal,5);
finMarkObject(out,braceFirst,'/ cathedral flying buttress '+([508,488,463,531,381,406,502,620].indexOf(x)+1));
  }
 // Armor is assembled in stepped plates. The wing returns can be followed around the recess at an oblique stern angle.
 const aftSample=(t,y,sg,offset)=>{const curve=stPath(form,bi,stern,y,0,shield).filter(q=>q.z>=0&&!q.side),w=curve.at(-1).z;let j=1;while(j<curve.length-1&&curve[j].z<t*w)j++;const a=curve[j-1],b=curve[j],f=(t*w-a.z)/(b.z-a.z||1);return P(mix(a.x,b.x,f)-offset,mix(a.y,b.y,f),sg*t*w);};
 if(shield!=='wing')for(const sg of [-1,1])for(const [k,[y0,y1]] of [[374,407],[410,455],[458,500],[503,534]].entries()){
  const edges=k%2?[.56,.77,.975]:[.56,.69,.867,.975];
  for(let j=1;j<edges.length;j++){const a=edges[j-1]+.006,b=edges[j]-.006;
   const caprow=(depth,pad)=>[[a+.026,y0+2.5+pad],[b-.025,y0+pad],[b,y0+5.5+pad],[b,y1-4.5-pad],[b-.018,y1-pad],[a,y1-1.5-pad],[a,y0+7+pad]].map(([t,y])=>aftSample(t,y,sg,depth));
   const back=caprow(.3,0),front=caprow(2.2,1.1);solid++;wall(back,front,col.ink,'artShield');cap(front,['#323843','#2b323e','#303743','#363b46'][(j+k)%4],'artShield');
   rib(front[0],front[1],'#585a59',.65,'artShield');
   for(const t of [a+.034,b-.036]){const p=aftSample(t,y1-5,sg,2.6);tube(p,[p[0]-.85,p[1],p[2]],1.1,'#7c735c','artShield',8);}
  }
 }
 // Longitudinal ventral spine. It narrows at the suspended cargo assembly. Cross-frames meet only the mounting stations.
 const keelY=x=>at(unFloor,x)+1.5-at(unRaise,x)*(x>=639&&x<=1090?1:0);
 const kxs=[234,280,348,430,525,585,637,649,670,689,754,812,925,1039,1067,1090,1156,1225,1292];
 const keelRow=x=>{const y=keelY(x),w=at([[234,8],[338,19],[580,21],[688,16],[1039,16],[1145,12],[1292,5]],x);return [P(x,y-5,-w),P(x,y-5,w),P(x,y+1,w),P(x,y+6.4,w*.52),P(x,y+6.4,-w*.52),P(x,y+1,-w)];};
 let kprior=null;for(const x of kxs){const r=keelRow(x);if(kprior)wall(kprior,r,i=>['#393d45','#6f6350','#3b4149','#242b33','#454951','#6f6350'][i],'artBelly');kprior=r;}
 for(const b of unProfiles){const bayStart=out.length,loc=unBounds(form,bi,b,bayLayout);const supports=b.name==='IV'?[363,492]:[b.at-30,b.at+26];
  for(const x of supports)for(const sg of [-1,1]){
   const y=keelY(x),inner=loc.c-loc.half,side=unKeelEdge(form,bi,x);const p=P(x,y-3,sg*(side-4)),u=P(x+4,y-3,sg*inner),v=P(x+10,y+1,sg*inner);
   tube(p,u,3.15,'#46494c','artBelly',6);tube(P(x-4,y-12,sg*(side+1)),v,2.1,'#867650','artBelly',6);
  }
  for(let i=bayStart;i<out.length;i++){out[i].assembly='bay-'+b.name.toLowerCase();out[i].section='belly';}
 }
 // A ribbed, inclined pod sits behind the engraved outer cowling. The fore collar is recessed and held by two diagonal braces.
 for(const sg of [-1,1]){
  const A=[1122,594],B=[1241,637],axis=unNormal([B[0]-A[0],B[1]-A[1],0]);const py=-axis[0],px=axis[1];
  const ring=(t,r)=>{const x=mix(A[0],B[0],t),y=mix(A[1],B[1],t),z=sg*(prowHalf(form,bi,x)*.71-19);
   return Array.from({length:32},(_,j)=>{const a=2*Math.PI*j/32;return P(x+px*r*Math.sin(a),y+py*r*Math.sin(a),z+r*.83*Math.cos(a));});};
  let prev=null;for(const [t,r,c] of [[0,8,col.coal],[.13,12,col.bronze],[.25,14,'#6d573d'],[.27,16,col.brass],[.30,14,col.ink],[.55,17,'#78603f'],[.57,19,col.brass],[.60,17,col.ink],[.84,20,'#806645'],[.87,22,col.brass],[.91,21,col.ink],[.96,21,col.brass],[1,18,col.bronze],[.96,16,col.ink],[.91,13,'#36373a']]){
   const r0=ring(t,r);if(prev)wall(prev,r0,i=>i%8===0&&t>.28&&t<.84?col.ink:c,'artPod');prev=r0;}cap(prev,col.coal,'artPod');
  const z=sg*(prowHalf(form,bi,1240)*.71-19);for(const dx of [-7,7])tube(P(1237+dx,625,z-8),P(1241+dx,649,z+8),1.8,col.brass,'artPod');
  for(const x of [1170,1221])tube(P(x-10,581,sg*(prowHalf(form,bi,x)*.71-34)),P(x+5,604+(x-1170)*.27,sg*(prowHalf(form,bi,x)*.71-15)),3.1,'#695e49','artPod');
 }


 for(const t of out){if(t.assembly)continue;if(t.group==='artBridge'||t.group==='finDome')t.assembly='dome';else if(t.group==='finSpire')t.assembly='spire';}

 // The central girder and its inboard shell courses follow the constructed lower hull.
 // Probe the underlying faces before adding the fittings so later panels cannot stack on one another.
 {
  const undersideGroup='artKeel',first=out.length,stations=new Map();
  const baseGroups=new Set(['keel','unKeel','armor','stSteel','plates','artBelly']);
  for(const face of out){
   if(!baseGroups.has(face.group)||face.section||face.p.every(p=>p[1]>162))continue;
   const [a,b,c]=face.p;
   const ax=b[0]-a[0],az=b[2]-a[2],bx=c[0]-a[0],bz=c[2]-a[2];
   const det=ax*bz-az*bx;if(Math.abs(det)<1e-5)continue;
   const xmin=Math.min(a[0],b[0],c[0]),xmax=Math.max(a[0],b[0],c[0]);
   if(xmax<175||xmin>1430)continue;
   const f={a,ax,az,bx,bz,det,dy1:b[1]-a[1],dy2:c[1]-a[1],xmin,xmax,
    zmin:Math.min(a[2],b[2],c[2]),zmax:Math.max(a[2],b[2],c[2])};
   for(let bin=Math.floor(xmin/32);bin<=Math.floor(xmax/32);bin++){
    if(!stations.has(bin))stations.set(bin,[]);stations.get(bin).push(f);
   }
  }
  function floor(x,z){
   let low=Infinity;
   for(const f of stations.get(Math.floor(x/32))||[]){
    if(x<f.xmin-.02||x>f.xmax+.02||z<f.zmin-.02||z>f.zmax+.02)continue;
    const dx=x-f.a[0],dz=z-f.a[2],u=(dx*f.bz-dz*f.bx)/f.det,v=(f.ax*dz-f.az*dx)/f.det;
    if(u<-.0002||v<-.0002||u+v>1.0002)continue;
    low=Math.min(low,f.a[1]+u*f.dy1+v*f.dy2);
   }
   return Number.isFinite(low)?675-low:at(unFloor,x);
  }
  const girder=x=>Math.max(5,unKeelEdge(form,bi,x)*.78);
  const plateColors=['#474a49','#555650','#454b50','#50555a'];
  // Discrete doubler plates straddle the spine. Chamfered crowns leave a depressed conduit trough in the center.
  function plate(x0,x1,sg,inner,outer,depth,color,wide=false,vent=false){
   const atP=(u,v,d)=>{const x=mix(x0,x1,u),z=sg*mix(inner(x),outer(x),v);
    return P(x,floor(x,z)+d,z);};
   const rim=[[.10,0],[.90,0],[1,.12],[1,.82],[.91,1],[.075,1],[0,.83],[0,.16]];
   const ring=(inset,d)=>rim.map(([u,v])=>atP(mix(inset,1-inset,u),mix(inset,1-inset,v),d));
   const foot=ring(0,-1.2),lip=ring(0,depth*.55),crown=ring(.035,depth);solid++;
   wall(foot,lip,'#242b30',undersideGroup);wall(lip,crown,i=>i===0||i===3?'#646058':'#3c4246',undersideGroup);
   if(!vent){
    const shoulder=ring(wide?.085:.10,depth-.15),well=ring(wide?.112:.14,depth*.26);
    wall(crown,shoulder,color,undersideGroup);wall(shoulder,well,'#34393b',undersideGroup);
    const spine=v=>[atP(.16,v,.75*depth),atP(.50,v,.89*depth),atP(.84,v,.75*depth)];
    const ridge=spine(.50);
    for(const [u0,u1] of [[.16,.50],[.50,.84]])for(const v of [.18,.82]){
     const n=u0===.16?0:1;
     quad(atP(u0,v,depth*.26),atP(u1,v,depth*.26),ridge[n+1],ridge[n],color,undersideGroup);
    }
    cap(well,'#3b4041',undersideGroup);
    // Each removable plate has four recessed tie-down lugs on its rim.
    for(const u of [.16,.84])for(const v of [.08,.92]){
     const a=atP(u,v,depth*.35),b=atP(u,v,depth+.36);tube(a,b,wide?.82:1.05,'#8b816a',undersideGroup,6);
    }
    if(wide){
     // Raised end battens transfer the pressure load to the cross-frame behind the casing.
     for(const u of [.20,.80]){
      const a=atP(u,.19,depth*.40),b=atP(u,.50,depth*.91),c=atP(u,.81,depth*.40);
      tube(a,b,1.1,'#666862',undersideGroup,5);tube(b,c,1.1,'#666862',undersideGroup,5);
     }
    }
    return;
   }
   const innerR=ring(wide?.145:.17,depth),floorR=ring(wide?.16:.19,.65);
   wall(crown,innerR,color,undersideGroup);wall(innerR,floorR,'#24292c',undersideGroup);cap(floorR,'#303435',undersideGroup);
   // Slanted grille ribs are separate solids rising through the recess.
   for(let u=.24;u<.79;u+=.096){
    const corners=[[u,.24],[u+.029,.24],[u+.064,.76],[u+.035,.76]];
    const bottom=corners.map(([a,b])=>atP(a,b,.2)),top=corners.map(([a,b])=>atP(a,b,depth-.5));
    solid++;wall(bottom,top,'#383a38',undersideGroup);cap(top,'#806e51',undersideGroup);
   }
  }
  const xs=[214,276,339,403,471,538,603,651,693,750,809,869,931,996,1041,1091,1152,1224,1283,1346,1395];
  for(let i=1;i<xs.length;i++){
   const a=xs[i-1]+1.7,b=xs[i]-1.7,sgn=i%3===0;
   for(const sg of [-1,1]){
const innerPlateFirst=out.length;
     plate(a,b,sg,x=>Math.max(2.1,girder(x)*.145),x=>girder(x),4.7,plateColors[i%4],false,[3,7,12,16].includes(i));
finMarkObject(out,innerPlateFirst,'/ keel spine '+([3,7,12,16].includes(i)?'grille ':'plate ')+i);
     // The raised I–III bridge has a clear longitudinal opening between the keel and each shoulder bay.
    const width=x=>prowHalf(form,bi,x);
    const inner=x=>Math.max(girder(x)+3.8,width(x)*.382),outer=x=>width(x)*.642;
const outerPlateFirst=out.length;
     if(outer((a+b)*.5)>inner((a+b)*.5)+6)
     plate(a+.7,b-.7,sg,inner,outer,sgn?3.8:2.8,['#3d4449','#484d50','#41474c'][i%3],true,[4,10,15].includes(i));
finMarkObject(out,outerPlateFirst,'/ ventral shoulder '+([4,10,15].includes(i)?'grille ':'plate ')+i);
    }
  }
  // Two longitudinal service lines run on the bed of the girder. Cross-clamps at plate seams tie into the plate heels.
  for(const sg of [-1,1]){
const conduitFirst=out.length;
    let last=null;
   for(let x=225;x<=1371;x+=12){const z=sg*Math.max(1.6,girder(x)*.068),p=P(x,floor(x,z)+1.45,z);
    if(last)tube(last,p,1.45,'#817458',undersideGroup,6);last=p;
   }
   for(const x of [275,338,404,538,650,751,869,996,1092,1224,1346]){
    const z=sg*girder(x)*.16;
    tube(P(x,floor(x,0)+2.7,0),P(x,floor(x,z)+3,z),1.8,'#5e5c51',undersideGroup,6);
   }
finMarkObject(out,conduitFirst,'/ keel service conduit');
   }
  // Gusseted knees straddle the inboard foot of each transverse bay saddle.
  for(const bay of unProfiles){
   const braces=bay.name==='IV'?[363,492]:[bay.at-30,bay.at+26];
   for(const x of braces)for(const sg of [-1,1]){
    const z0=girder(x)*.82,z1=unKeelEdge(form,bi,x)+1.5;
    const vertices=[[x-5,z0],[x+4,z0],[x+13,z1],[x+7,z1],[x+1,z1-4]];
    const side=(depth)=>vertices.map(([a,z])=>P(a,floor(a,sg*z)+depth,sg*z));
const kneeFirst=out.length;
     const base=side(-1.9),head=side(4.7);solid++;wall(base,head,'#403e38',undersideGroup);cap(head,'#72664f',undersideGroup);
finMarkObject(out,kneeFirst,'/ bay '+bay.name+' '+(x===braces[0]?'aft':'forward')+' saddle knee');
    }
  }
  for(let i=first;i<out.length;i++)out[i].section='midship';
 }

 if(shield==='wrap')for(const face of out)if(face.group==='artShield')face.assembly='armor-wing';
 const ext=new Map();for(const t of out)if(t.group==='finGallery'||t.group==='finEnd'){let b=ext.get(t.solid);if(!b)ext.set(t.solid,b=[Infinity,-Infinity,Infinity,-Infinity]);for(const p of t.p){b[0]=Math.min(b[0],p[2]);b[1]=Math.max(b[1],p[2]);b[2]=Math.min(b[2],p[1]);b[3]=Math.max(b[3],p[1]);}}
 for(const t of out){const r=ext.get(t.solid);if(!r||t.paint||r[1]-r[0]<8||r[3]-r[2]<6)continue;const a=t.p[0],b=t.p[1],c=t.p[2],nx=(b[1]-a[1])*(c[2]-a[2])-(b[2]-a[2])*(c[1]-a[1]),ny=(b[2]-a[2])*(c[0]-a[0])-(b[0]-a[0])*(c[2]-a[2]),nz=(b[0]-a[0])*(c[1]-a[1])-(b[1]-a[1])*(c[0]-a[0]);if(Math.abs(nx)<2*Math.max(Math.abs(ny),Math.abs(nz))||Math.abs(nx)<.1)continue;t.paint=true;t.light=.97;t.uv=t.p.map(p=>[349.8+amt((p[2]-r[0])/(r[1]-r[0]),0,1)*156.7,627+.9+(1-amt((p[1]-r[2])/(r[3]-r[2]),0,1))*71.4]);}
 if(visualStudy){
  let retained=0;
  for(const face of out){
   // The old body, isolated chapel end walls and their oversized upper braces
   // are replaced as one assembly. Gallery structure below them is left in place.
   const brace=face.pickName?.startsWith('/ cathedral flying buttress ')&&'1234'.includes(face.pickName.at(-1));
   const oldEnd=face.pickName==='Bridge foundation'&&['finEnd','finArc'].includes(face.group);
   if(face.group==='artBridge'||face.assembly==='dome'||brace||oldEnd)continue;
   out[retained++]=face;
  }
  out.length=retained;
  finBuildBridge(out);
 }
 const faceAssembly={lion:'lion-cheeks',cheek:'lion-cheeks',border:'lion-cheeks',artLion:'lion-cheeks',artGun:'axial-gun',spar:'axial-gun'};
 const shell=finHullSection(out,form,bi).map(t=>t.assembly||!faceAssembly[t.group]?t:{...t,assembly:faceAssembly[t.group]});
 // Read the actual sloping outside skin of Bay IV. The mirrored castings carry
 // individually lettered plates so their numeral reads from the viewer's left.
 const skins=shell.filter(t=>t.group==='unBayIV'&&t.paint&&t.p.every(p=>p[2]>0));
 function outside(x,y){
  const height=FOOT-y;let z=-Infinity;
  for(const f of skins){const [a,b,c]=f.p,ux=b[0]-a[0],uy=b[1]-a[1],vx=c[0]-a[0],vy=c[1]-a[1],den=ux*vy-uy*vx;
   if(Math.abs(den)<1e-6)continue;
   const px=x-a[0],py=height-a[1],u=(px*vy-py*vx)/den,v=(ux*py-uy*px)/den;
   if(u>=-1e-5&&v>=-1e-5&&u+v<=1.00001)z=Math.max(z,a[2]+u*(b[2]-a[2])+v*(c[2]-a[2]));
  }
  return z;
 }
 for(const side of [-1,1]){
  const draw=(polygon,color,lift)=>{
   const pts=polygon.map(([u,v])=>{const x=435+side*u,y=588+v;return [x,FOOT-y,side*(outside(x,y)+lift)];});
   if(pts.some(p=>!Number.isFinite(p[2])))return;
   for(let i=1;i+1<pts.length;i++)shell.push({p:[pts[0],pts[i],pts[i+1]],color,group:'bayNumber',section:'belly',assembly:'bay-iv',solid:86104,light:1,paint:false,edge:0});
  };

  const ivory='#c7af7f',h=.94;
  draw([[-16,-8],[-13.7,-8],[-13.7,8],[-16,8]],ivory,h);
  draw([[-20.15,-8.25],[-9.65,-8.25],[-9.65,-6.8],[-20.15,-6.8]],ivory,h);
  draw([[-20.15,6.8],[-9.65,6.8],[-9.65,8.25],[-20.15,8.25]],ivory,h);
  draw([[-3.2,-8.25],[-.55,-8.25],[6.4,5.4],[5.35,8.25]],ivory,h);
  draw([[5.30,8.25],[12.5,-8.25],[15,-8.25],[6.85,8.25]],ivory,h);
 }
 return shell;
}
function finHullSection(mesh,form,bi){
 const wCache=new Float32Array(1940);for(let x=0;x<wCache.length;x++)wCache[x]=prowHalf(form,bi,x);
 const shaped=p=>{const [x,h,z]=p;if(x>1390||h>360)return p;const w=wCache[Math.max(0,Math.min(wCache.length-1,Math.round(x)))],reach=amt((Math.abs(z)/Math.max(1,w)-.46)/.54,0,1);if(!reach)return p;
 const y=675-h,fall=at([[304,0],[340,.05],[357,.21],[382,.17],[418,.04],[429,0],[469,0],[509,.10],[540,.16],[561,.19],[588,.20],[622,.14],[676,.03]],y),neck=1-amt((x-1230)/160,0,1);
 return [x,h,z*(1-fall*reach*neck)];};
 const out=[];for(const tr of mesh){const parts=[tr.p];if(!tr.uv&&(['armor','stSteel'].includes(tr.group)||tr.group==='finShieldCore'&&tr.wingCore)&&tr.p.some(p=>p[0]<1350&&Math.abs(p[2])>50)){
  for(const y of [382,429,469,540]){const h=675-y;for(let n=parts.length-1;n>=0;n--){const p=parts[n];if(!p.some(q=>q[1]<h-.05)||!p.some(q=>q[1]>h+.05))continue;const polys=[[],[]];for(let j=0;j<3;j++){const a=p[j],b=p[(j+1)%3],ai=a[1]>=h,bb=b[1]>=h;polys[ai?0:1].push(a);if(ai!==bb){const f=(h-a[1])/(b[1]-a[1]),v=a.map((q,k)=>mix(q,b[k],f));polys[0].push(v);polys[1].push(v);}}
   parts.splice(n,1);for(const q of polys)for(let i=1;i+1<q.length;i++)parts.push([q[0],q[i],q[i+1]]);}}
 }for(const p of parts)out.push({...tr,p:['stHousing','stWell','stBack'].includes(tr.group)?p:p.map(shaped)});}return out;
}


const finPresets={hero:[28,17],side:[0,0],sideOther:[180,0],top:[0,90],bottom:[0,-90],bow:[90,0],stern:[-90,0],low:[30,-19],aft:[-65.27,11.34],aftOther:[-114.73,11.34]};
function finCamera(state,w,h){
 if(state.fly||state.view==='ground'){const x=mix(-210,2020,state.pos),walk=state.fly,range=Math.max(1250,1760*h/w),eye=walk?[x,-state.clearance/FIN_MM,125]:[950+range*.40,-state.clearance/FIN_MM,range],aim=walk?[x+180,125,0]:[950,180,0],look=unNormal(aim.map((v,i)=>v-eye[i])),right=unNormal([-look[2],0,look[0]]),up=[-right[2]*look[1],right[2]*look[0]-right[0]*look[2],right[0]*look[1]];
  // Shift the optical centre so perspective zoom is anchored at every depth.
  const lensX=state.lensX||0,lensY=state.lensY||0;
  return {eye,look,right:right.map((v,i)=>v+lensX*look[i]),up:up.map((v,i)=>v+lensY*look[i]),levelUpY:up[1],lensY,persp:true,sx:state.zoom/(w/h*Math.tan(walk?.71:.57)),sy:state.zoom/Math.tan(walk?.71:.57)};}
 const [right,up,n]=axes(state.yaw,state.pitch),look=n.map(v=>-v);
 // A bounding sphere for the broadside, separate standard end framing and one camera state in either material mode.
 const span=state.frame||1960,ar=w/h,hy=Math.max(Math.min(325,span*.39),span/(2*ar))*(state.small?1.06:1.025)/state.zoom;
 const fit=state.sectionFit;
 const halfHeight=fit?Math.max(fit.height/2,fit.width/(2*ar),4)*1.16/state.zoom:hy;
 const eye=state.target.map((v,i)=>v+n[i]*3000);
 return {eye,right,up,look,persp:false,sx:1/(halfHeight*ar),sy:1/halfHeight};
}
function finUV(p,c,w,h){const q=unPoint(p,c),iv=c.persp?1/q[2]:1;return [(1+q[0]*c.sx*iv)*w*.5,(1-q[1]*c.sy*iv)*h*.5];}
function finBounds(mesh){const lo=[Infinity,Infinity,Infinity],hi=[-Infinity,-Infinity,-Infinity];for(const t of mesh)for(const p of t.p)for(let j=0;j<3;j++){lo[j]=Math.min(lo[j],p[j]);hi[j]=Math.max(hi[j],p[j]);}return {lo,hi};}


