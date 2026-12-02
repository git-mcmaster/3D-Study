const finLionPaint=modelData['lion-paint'];

// The exterior face studies use the repaired elevation for the visible flanks. All axial sections below are designed.
// Longitudinal dimensions are traced in the broadside's coordinate space.
// Radii and room depths close those sections in 3D and are inferred from the drawing.
function finBuildBridge(mesh){
 const group='artBridge',part='dome',C=500;
 const paint={
  ink:'#151719',lead:'#242630',roof:'#252c41',arrises:'#4b4e60',stone:'#584f46',stoneLight:'#857769',
  base:'#38322f',shadow:'#221e1c',gold:'#85714b',trim:'#a89165',glass:'#a79e54',dim:'#787246',lit:'#d3c681'
 };
 let solid=89400,piece,label;
 const v=(x,y,z)=>[x,FOOT-y,z];
 function tri(a,b,c,finish){
  const u=b.map((q,i)=>q-a[i]),w=c.map((q,i)=>q-a[i]),n=[u[1]*w[2]-u[2]*w[1],u[2]*w[0]-u[0]*w[2],u[0]*w[1]-u[1]*w[0]];
  const len=Math.hypot(...n);if(len<1e-7)return;
  const light=.91+.18*Math.abs((.27*n[0]+.66*n[1]+.51*n[2])/len);
  mesh.push({p:[a,b,c],group,assembly:part,piece,pickName:label,color:finish,solid,light,paint:false,edge:0,bridgeTrace:true});
 }
 const quad=(a,b,c,d,k)=>{tri(a,b,c,k);tri(a,c,d,k);};
 function cap(points,k){for(let j=1;j+1<points.length;j++)tri(points[0],points[j],points[j+1],k);}
 function wrap(a,b,k){
  for(let j=0;j<a.length;j++){const i=(j+1)%a.length;quad(a[j],a[i],b[i],b[j],typeof k==='function'?k(j):k);}
 }
 function prism(outline,y0,y1,k,edge=k){
  solid++;const a=outline.map(([x,z])=>v(x,y0,z)),b=outline.map(([x,z])=>v(x,y1,z));
  cap(a,k);cap([...b].reverse(),edge);wrap(a,b,edge);
 }
 function bar(a,b,r,k){
  const d=unNormal(b.map((q,i)=>q-a[i]));
  const u=unNormal(Math.abs(d[1])<.9?[d[2],0,-d[0]]:[0,d[2],-d[1]]);
  const w=[d[1]*u[2]-d[2]*u[1],d[2]*u[0]-d[0]*u[2],d[0]*u[1]-d[1]*u[0]];
  const ring=p=>Array.from({length:8},(_,i)=>p.map((q,j)=>q+r*(u[j]*Math.cos(i*Math.PI/4)+w[j]*Math.sin(i*Math.PI/4))));
  solid++;const A=ring(a),B=ring(b);cap(A,k);cap([...B].reverse(),k);wrap(A,B,k);
 }
 function block(a,b,t,f,l,r,k){prism([[a,l],[b,l],[b,r],[a,r]],t,f,k);}
 const round=(y,r,t)=>v(C+r*Math.cos(t),y,r*Math.sin(t));
 const collar=(y,r)=>Array.from({length:64},(_,i)=>round(y,r,i*Math.PI/32));
 function collars(rows,closed=true,opening=null){
  solid++;let prev=null;
  for(const [y,r,finish] of rows){
   const next=collar(y,r);
   if(prev){
    if(!opening)wrap(prev,next,finish);
    else for(let j=0;j<next.length;j++){
     if(opening(y,j))continue;
     const i=(j+1)%next.length;
     quad(prev[j],prev[i],next[i],next[j],finish);
    }
   }else if(closed)cap(next,finish);
   prev=next;
  }
  if(closed)cap([...prev].reverse(),rows.at(-1)[2]);
 }
 const plate=(aft,bow,width,cut)=>[[aft,-width+cut],[aft+cut,-width],[bow-cut,-width],[bow,-width+cut],
  [bow,width-cut],[bow-cut,width],[aft+cut,width],[aft,width-cut]];
 function courses(s,zones){
  solid++;let old=null;
  for(const [y,a,b,w,ch,c] of s){
   const r=plate(a,b,w,ch).map(([x,d])=>v(x,y,d));
   if(old)wrap(old,r,zones?j=>zones(j,c):c);else cap(r,c);
   old=r;
  }
  cap([...old].reverse(),paint.base);
 }

 piece='dome-cupola';label='Bridge cupola';
 // Thin pointed finial and stepped lead cap. The eave radii follow the source pixel silhouette.
 collars([[141.0,.34,paint.ink],[144.0,.51,paint.ink],[146.3,.51,'#3b3329'],[146.8,1.2,paint.ink],
  [148.7,1.18,'#342c25'],[150.1,2.6,'#554638'],[151.3,3.4,paint.ink],[152.5,4.1,'#352e29'],[154.0,5.8,paint.lead]]);
 const section=[[153.6,5.6],[154.5,6.5],[155.5,8.3],[157,10.4],[158.6,12.6],[160.3,14.5],[162,16.5],[164,18.0],[166,19],[168,19.8],[169.6,20.25]];
 const radius=y=>at(section,y);
 const heights=[153.6,154.5,155.5,157,158.6,160.3,162,164,165.4,166,166.8,168,169.6];
 const cuts=[[153.6,0],[155.5,0],[157,.048],[158.6,.065],[160.3,.083],[162,.091],[164,.094],[165.4,.090],[166.8,0],[169.6,0]];
 const frontAngles=[Math.acos(.78),Math.acos(.29),Math.acos(-.29),Math.acos(-.78)];
 const slots=[...frontAngles,...frontAngles.map(t=>t+Math.PI)];
 const roofAt=(y,t,depth=0)=>round(y,radius(y)+depth,t);
 for(let k=0;k<8;k++){
  const mid=slots[k],before=k?slots[k-1]:slots[7]-2*Math.PI,after=k===7?slots[0]+2*Math.PI:slots[k+1];
  const bounds=[(before-mid)/2,(after-mid)/2];
  const edges=(y,w,depth=0)=>[roofAt(y,mid-w,depth),roofAt(y,mid+w,depth)];
  for(let i=1;i<heights.length;i++){
   const a=heights[i-1],b=heights[i],s=at(cuts,a),t=at(cuts,b),outer=edges(a,s),next=edges(b,t);
   solid++;
   // Curved lead sheets end at the light wells, which have their own depth.
   for(const side of [-1,1])for(let j=0;j<5;j++){
    const a0=mix(side*s,bounds[side>0?1:0],j/5),a1=mix(side*s,bounds[side>0?1:0],(j+1)/5);
    const b0=mix(side*t,bounds[side>0?1:0],j/5),b1=mix(side*t,bounds[side>0?1:0],(j+1)/5);
    const shade=['#273149','#2c344b','#283044','#22283a','#202638'][j];
    quad(roofAt(a,mid+a0),roofAt(a,mid+a1),roofAt(b,mid+b1),roofAt(b,mid+b0),shade);
   }
   if(s||t){
    const A=edges(a,s*.83,-.72),B=edges(b,t*.83,-.72);
    quad(outer[0],next[0],B[0],A[0],paint.ink);
    quad(outer[1],next[1],B[1],A[1],'#4b4934');
    const a0=roofAt(a,mid,-.65),b0=roofAt(b,mid,-.65);
    quad(A[0],a0,b0,B[0],'#dfce82');
    quad(a0,A[1],B[1],b0,'#b5a062');
   }
   const t0=mid+bounds[0];
   bar(roofAt(a,t0,.17),roofAt(b,t0,.17),a<157?.27:.45,paint.ink);
  }
 }
 collars([[168.8,20.35,paint.ink],[169.35,22.95,'#22221f'],[170.06,23.7,'#22221f'],
  [171.02,21.62,'#443a2f'],[171.69,20.8,paint.ink],[172.9,20.6,paint.lead]]);

 // A facade panel is a closed frame around a genuine recessed opening.
 // The front molding, the reveal and the glazing occupy different depth planes.
 function windowBay(A,B,top,bottom,normal,center,wi,profile,style){
  const atP=(u,Y,d)=>{
   const x=mix(A[0],B[0],u),z=mix(A[1],B[1],u);
   return style.surface?style.surface(Y,x,z,d):v(x+normal[0]*d,Y,z+normal[1]*d);
  };
  const mid=center,head=top+profile[0],sill=bottom-profile[1],r=wi;
  const outer=[[mid+r,head+1],[mid+r,sill-1],[mid+r*.65,sill],[mid-r*.65,sill],[mid-r,sill-1],[mid-r,head+1],[mid-r*.42,head],[mid+r*.42,head]];
  const total=[[1,top],[1,bottom-1],[1,bottom],[0,bottom],[0,bottom-1],[0,top],[.28,top],[.72,top]];
  const loop=(coords,d)=>coords.map(([u,Y])=>atP(u,Y,d));
  const mouth=loop(outer,.13),frame=loop(outer,.61);
  const inner=outer.map(([u,Y])=>[mix(mid,u,.81),mix((head+sill)/2,Y,.89)]);
  solid++;wrap(loop(total,0),mouth,style.wall);wrap(mouth,frame,paint.shadow);
  const inset=style.inset??.78;
  wrap(frame,loop(inner,.53),style.frame);const glass=loop(inner,-inset);
  wrap(loop(inner,.53),glass,paint.ink);cap(glass,style.glass);
  // Tiny irregular highlights bring back the painted glazing without lighting
  // the whole window. The bars sit inside the reveal, clear of the glass.
  const panes=style.glass==='#766d40'?['#b2a86a','#998e58','#ccc071']:['#96875a','#8b8650','#b0a169'];
  for(let j=0;j<3;j++)for(const side of [-1,1]){
   const Y=mix(head,sill,.29+j*.205),y2=Math.min(sill-.7,Y+(sill-head)*.115);
   const xA=mid+side*r*.11,xB=mid+side*r*.55;
   const d=.07-inset;
   quad(atP(xA,Y,d),atP(xB,Y,d),atP(xB,y2,d),atP(xA,y2,d),panes[(j+(side>0?1:0))%3]);
  }
  for(const Y of [mix(head,sill,.43),mix(head,sill,.64),mix(head,sill,.83)])
   bar(atP(mid-r*.70,Y,.33-inset),atP(mid+r*.70,Y,.33-inset),.19,'#251f15');
  bar(atP(mid,head+.65,.42-inset),atP(mid,sill-.55,.42-inset),.19,'#352b20');
  for(const e of [.07,.93])bar(atP(e,top+.45,.12),atP(e,bottom-.35,.12),.20,style.pier);
 }
 function faceWindows(A,B,top,bottom,count,style){
  const nx=A[1]-B[1],nz=B[0]-A[0],n=unNormal([nx,nz]);
  function node(k){return A.map((a,i)=>mix(a,B[i],k/count));}
  for(let i=0;i<count;i++)windowBay(node(i),node(i+1),top,bottom,n,.5,.35,[1.0,.95],{
   ...style,glass:i%3===1?style.glass:style.glassAlt
  });
 }
 const upperStyle={wall:'#534b43',frame:'#726457',pier:'#8a7a68',glass:'#7b7245',glassAlt:'#5a5635'};
 const lowerStyle={wall:'#51473f',frame:'#756858',pier:'#93836e',glass:'#766d40',glassAlt:'#615837'};
 piece=undefined;label='Circular bridge building';
 const n=16;
 for(let j=0;j<n;j++){
  const a=j*Math.PI*2/n,b=(j+1)*Math.PI*2/n;
  const pt=(x,r)=>[C+r*Math.cos(x),r*Math.sin(x)];
  const u=pt(a,20.2),w=pt(b,20.2);
  if(j===0||j===n-1)continue;
  // Reversed endpoints put the stone lip on the outside of each circular bay.
  faceWindows(w,u,172.4,185.75,1,upperStyle);
 }
 const upperFloor=186.6,lowerFloor=199.48;
 const drumBase=[[184.7,20,paint.ink],[186.3,23.7,paint.base],[upperFloor,24.12,paint.base],
  [188.8,27.2,paint.stone],[190,27.33,paint.stone],[197.7,28.1,paint.base],
  [lowerFloor,28.48,paint.base],[200.05,28.6,paint.shadow]];
 collars(drumBase,false,(y,j)=>y<=upperFloor&&(j<4||j>=60)||y>190&&y<=lowerFloor&&j>=14&&j<18);

 // The upper floor meets the walkout. A stair in each flank descends to the pavilion level.
 const floorWidth=collar(upperFloor,20.18).slice(0,33).reverse().map(([x,,z])=>[x,z]);
 const stair={aft:483.1,bow:507.0,inner:5.7,outer:8.7,steps:46};
 const stations=[...new Set([...floorWidth.map(([x])=>x),stair.aft,stair.bow])].sort((a,b)=>a-b);
 label='Bridge observation room floor';
 for(let i=1;i<stations.length;i++){
  const a=stations[i-1],b=stations[i],wa=at(floorWidth,a),wb=at(floorWidth,b);
  const bands=a>=stair.aft&&b<=stair.bow?[[0,0,stair.inner,stair.inner],[stair.outer,stair.outer,wa,wb]]:[[0,0,wa,wb]];
  for(const [leftA,leftB,rightA,rightB] of bands){
   solid++;
   quad(v(a,upperFloor,leftA),v(b,upperFloor,leftB),v(b,upperFloor,rightB),v(a,upperFloor,rightA),'#655b50');
  }
 }
 label='Bridge stair and landing';
 const stairY=i=>mix(upperFloor,lowerFloor,i/stair.steps);
 for(let i=1;i<=stair.steps;i++){
  const towardBow=mix(stair.bow,stair.aft,(i-1)/stair.steps),towardAft=mix(stair.bow,stair.aft,i/stair.steps);
  if(i<stair.steps)block(towardAft,towardBow,stairY(i),stairY(i)+.60,stair.inner,stair.outer,paint.stone);
  quad(v(towardBow,stairY(i-1),stair.inner),v(towardBow,stairY(i-1),stair.outer),
   v(towardBow,stairY(i),stair.outer),v(towardBow,stairY(i),stair.inner),paint.base);
 }
 for(const z of [stair.inner,stair.outer]){
  bar(v(stair.aft,lowerFloor-1.15,z),v(stair.bow,upperFloor-1.15,z),.095,paint.gold);
  for(const f of [0,.2,.4,.6,.8,1]){
   const x=mix(stair.aft,stair.bow,f),y=mix(lowerFloor,upperFloor,f);
   bar(v(x,y-1.11,z),v(x,y+.15,z),.077,paint.ink);
  }
 }
 label='Bridge lower landing';
 prism(collar(lowerFloor,28.46).map(([x,,z])=>[x,z]),lowerFloor,200.02,'#625649',paint.base);
 // Stone returns preserve clear openings into the two square rooms.
 for(const a of [14*Math.PI/32,18*Math.PI/32]){
  quad(round(190,27.33,a),round(lowerFloor,28.48,a),round(lowerFloor,26.7,a),round(190,26.7,a),paint.stoneLight);
 }
 quad(round(190,27.33,14*Math.PI/32),round(190,27.33,18*Math.PI/32),
  round(190,25.4,18*Math.PI/32),round(190,25.4,14*Math.PI/32),paint.base);
 label='Circular bridge building';
 // The stepped aft shoulder wraps the round room. Its inner return clears the stair.
 const shoulder=[[180.5,470,495,24,4,paint.ink],[182.7,470.7,495,24.2,4,paint.lead],
  [183.2,472,494,23.2,4,paint.gold],[195.4,472.1,494,25,4,paint.base],[200,469.6,494,27,4,paint.shadow]];
 let shoulderLast=null;
 solid++;
 for(const [index,[y,a,b,w,ch,finish]] of shoulder.entries()){
  const row=[0,.16,.33,.49,.65,1-ch/w,1].map(f=>{
   const z=f*w,bevel=Math.max(0,z-w+ch);
   const x=Math.min(b-bevel,C-Math.sqrt(Math.max(0,20.7**2-z*z)));
   return [v(a+bevel,y,z),v(x,y,z)];
  });
  for(let i=1;i<row.length;i++){
   const [A,B]=row[i-1],[D,E]=row[i];
   if(index===0||index===shoulder.length-1)quad(A,B,E,D,finish);
   if(!shoulderLast)continue;
   const [a0,b0]=shoulderLast[i-1],[d0,e0]=shoulderLast[i];
   quad(a0,d0,D,A,finish);
   quad(b0,e0,E,B,paint.shadow);
  }
  if(shoulderLast)quad(...shoulderLast.at(-1),...row.at(-1).slice().reverse(),finish);
  shoulderLast=row;
 }
 faceWindows([475,25.2],[490,25.2],184.0,198.6,2,upperStyle);

 // The side pavilion's shallow gable and upper windows sit in front of the drum,
 // and the lower windows continue through the plinth below the molding.
 piece='bridge-pavilion';label='/ bridge pavilion';
 const z0=16.5,z1=37.4;
 block(479.1,521.3,lowerFloor+.025,201.4,z0,z1+1.08,paint.base);
 // A shallow ceiling frieze closes the sides above the windows while leaving the room open.
 block(479.8,520.6,186.7,189.0,z1-1.2,z1,paint.stone);
 for(const x of [479.8,519.6]){
  block(x,x+1,186.7,189,z0,z1-.85,paint.stone);
  block(x,x+1,198.65,lowerFloor+.15,z0,z1+.03,paint.base);
 }
 faceWindows([480.1,z1],[520.3,z1],187.4,199.7,5,upperStyle);
 faceWindows([479.8,z0],[479.8,z1-1],189,198.8,2,upperStyle);
 faceWindows([520.6,z1-1],[520.6,z0],188.5,198.8,2,upperStyle);
 const ridge=[[477.0,184.9],[499.8,175.55],[520.8,184.6]];
 const roofY=x=>at(ridge,x),eaveZ=z1+1.2;
 const drumReturn=x=>Math.max(z0,Math.sqrt(Math.max(0,20.13**2-(x-C)**2)));
 solid++;cap(ridge.map(([x,y])=>v(x,y,eaveZ)),'#44382d');
 const roofStations=[477,483,487,488.5,490.2,493,496,499.8,503,506,510,511.5,517,520.8];
 for(let i=1;i<roofStations.length;i++){
  const a=roofStations[i-1],b=roofStations[i],ya=roofY(a),yb=roofY(b);
  const za=drumReturn(a),zb=drumReturn(b),finish=b<=499.8?'#2b2c34':'#35343d';
  quad(v(a,ya,za),v(b,yb,zb),v(b,yb,eaveZ),v(a,ya,eaveZ),finish);
  quad(v(a,ya,za),v(a,ya,eaveZ),v(a,ya+.48,eaveZ),v(a,ya+.48,za),paint.shadow);
  quad(v(a,ya+.48,za),v(a,ya+.48,eaveZ),v(b,yb+.48,eaveZ),v(b,yb+.48,zb),paint.shadow);
  if(za>z0||zb>z0){
   quad(v(a,ya-.09,za),v(b,yb-.09,zb),v(b,yb-.09,zb+.78),v(a,ya-.09,za+.78),'#6e655b');
   quad(v(a,ya-.09,za),v(a,ya-.70,za-.1),v(b,yb-.70,zb-.1),v(b,yb-.09,zb),'#514940');
  }
 }
 const x0=476.85,x1=522.35,z2=z1+1.4;
 block(x0,x1,185.0,187.38,z0,z2,paint.ink);
 block(479.0,520.25,185.72,186.62,z1-1,z2+.32,'#978461');
 for(const [a,b] of [[ridge[0],ridge[1]],[ridge[1],ridge[2]]]){
  bar(v(a[0],a[1],z2),v(b[0],b[1],z2),.59,paint.ink);
  bar(v(a[0],a[1]+.95,z2+.12),v(b[0],b[1]+.95,z2+.12),.31,'#756548');
 }
 // Ribs follow the actual roof slopes, with an engraved dark inset in the gable.
 for(const f of [.21,.45,.71])for(const e of [ridge[0],ridge[2]]){
  const x=mix(ridge[1][0],e[0],f),y=mix(ridge[1][1],e[1],f)-.12;
  bar(v(x,y,drumReturn(x)+.82),v(x,y,z1+.75),.21,f===.45?'#55505a':'#373640');
 }
 bar(v(499.8,175.53,drumReturn(499.8)+.8),v(499.8,175.53,z1+1.34),.29,'#615543');
 const panel=[[486.4,184.28],[499.8,178.67],[513.4,184.28]].map(([x,y])=>v(x,y,z2+.03));cap(panel,'#282323');
 bar(v(492.2,183.89,z2+.13),v(499.8,180.52,z2+.13),.22,'#6f5b44');
 bar(v(499.8,180.52,z2+.13),v(507.6,183.89,z2+.13),.22,'#6f5b44');
 for(const x of [477.56,522.1]){
  block(x-.73,x+.73,187.1,200.28,31.5,39.2,'#625348');
  block(x-1.17,x+1.17,187.18,188.22,31.3,39.5,'#85725d');
  block(x-1.17,x+1.17,198.5,199.64,31.3,39.62,'#85725d');
 }


 piece=undefined;label='Bridge lower arcade';
 courses([[199.48,465.6,532.6,39,5,paint.ink],[201.35,465.3,533,42,5,paint.ink],[201.73,467.6,530.3,39.75,5,paint.shadow],
  [202.55,467.6,530.3,39.7,5,'#6c5c4c'],[214.25,467.1,530.6,39.75,5,'#594b3e'],[215.05,465.9,532.4,41.9,5,paint.shadow],
  [216.35,460.5,536.7,43,5.4,paint.ink]]);
 // A shadowed back wall physically sits behind the arcade.
 // Its recessed arches read at the same scale as the upper arcade above.
 for(const [A,B,count] of [[[470,42.05],[527.5,42.05],7],[[465.35,36.4],[470,42.05],1],[[527.5,42.05],[532.3,36.4],1],
  [[465.35,-35.8],[465.35,36.4],6],[[532.3,36],[532.3,-36],5]]){
  faceWindows(A,B,202.25,214.5,count,lowerStyle);
 }
 const band=plate(460.2,538.4,43.8,5);
 prism(band,214.75,217.47,paint.lead,paint.ink);
 prism(plate(460.8,537.9,43.5,5),214.83,215.45,'#605546',paint.gold);

 // The landing projects from the bow side. A hollow throat behind the open
 // doors and an inset handrail leave a traversable floor across the threshold.
 piece='bridge-terrace';label='Forward bridge terrace';
 const plan=[[517.6,-6.1],[521.2,-9.7],[534.9,-9.9],[537.75,-7.3],[537.75,7.3],[534.9,9.9],[521.2,9.7],[517.6,6.1]];
 prism(plan,upperFloor-.014,188.28,'#615748',paint.ink);
 prism(plan.map(([x,z])=>[x-.2,z*.96]),188.28,189.2,paint.trim,'#655744');
 prism(plan.map(([x,z])=>[x-.44,z*.87]),189.2,190.24,paint.base,paint.lead);
 const pierCenter=7.2;
 const corbel=[[521.9,190.15],[536.7,189.4],[536.0,192.5],[533.4,194.95],
  [531.95,198.2],[532.84,202.6],[529.4,202.6],[526.1,197.7]];
 for(const side of [-1,1]){
  const z=side*pierCenter,a=corbel.map(([x,y])=>v(x,y,z-1.23)),b=corbel.map(([x,y])=>v(x,y,z+1.23));
  solid++;cap(a,'#61544a');cap(b,'#66564a');wrap(a,b,j=>j===1?paint.ink:paint.shadow);
  for(let i=1;i<5;i++)bar(v(corbel[i-1][0]-.3,corbel[i-1][1]+.33,z+side*1.31),
   v(corbel[i][0]-.1,corbel[i][1]+.33,z+side*1.31),.23,'#9c886f');
  // This pier is centered on a mull between the five end bays below the corbel.
  block(529.75,533.3,200.03,214.8,z-1.35,z+1.35,'#706253');
  block(530.5,534.15,201.88,203.12,z-1.65,z+1.65,'#8a775e');
  block(531.4,533.75,213.45,215.05,z-1.6,z+1.6,paint.gold);
 }
 // The artwork's thin dark guard sits over the shallow inset bronze fascia.
 for(const side of [-1,1]){
  const z=side*9.02;
  block(519.8,535.4,185.08,186.85,z-.34,z+.34,'#70604a');
  bar(v(521.2,186.2,z+side*.4),v(535.1,186.2,z+side*.4),.18,'#a38c53');
  for(const x of [523,526,529,532,535])bar(v(x,185.34,z+side*.38),v(x,186.6,z+side*.38),.155,'#392f22');
 }
 const guard=[[519.2,9.12],[534.65,9.22],[537.12,6.85],[537.12,-6.85],[534.65,-9.22],[519.2,-9.12]];
 for(let j=1;j<guard.length;j++){
  const a=guard[j-1],b=guard[j],qty=Math.max(1,Math.round(Math.hypot(b[0]-a[0],b[1]-a[1])/3));
  for(const [y,r,k] of [[182.35,.51,paint.ink],[184.88,.23,'#756748']])bar(v(a[0],y,a[1]),v(b[0],y,b[1]),r,k);
  for(let i=0;i<qty;i++){
   const x=mix(a[0],b[0],i/qty),z=mix(a[1],b[1],i/qty);
   bar(v(x,182.25,z),v(x,186.81,z),.24,i%2?'#807056':'#504633');
  }
 }
 for(const side of [-1,1]){
  const z=side*6.9;
  bar(v(537.8,178.65,z),v(537.8,187.0,z),.51,paint.ink);
  block(537.25,538.38,180.65,181.4,z-.66,z+.66,'#5a4d38');
  // Both jambs return to the old drum aisle. The clear interior does not interrupt the broadside face.
  block(515.3,520.2,176.0,186.9,side>0?5.18:-6.21,side>0?6.21:-5.18,paint.stoneLight);
 }
 block(515.1,520.6,175.4,176.5,-6.25,6.25,paint.ink);
 // Return the two door faces to the missing facets of the drum, clear of the passage.
 for(const side of [-1,1]){
  const z=side*5.18;
  quad(v(518.57,175.95,z),v(518.57,upperFloor,z),v(518.66,upperFloor,side*7.72),v(518.66,175.95,side*7.72),paint.base);
 }

 // The carved support below the bridge meets the cathedral gallery at y=265.
 // Its sloped shoulders follow the broadside's aft and forward masonry returns.
 piece=undefined;label='Bridge foundation';
 const baseRows=[[215.7,451,548.2,41.8,6.2,paint.ink],[218.4,443,552.5,46,7,paint.lead],
  [222.85,438,552,48.5,6,paint.stoneLight],[233,433,561,47.5,7,'#4b423b'],
  [247.8,427,571,49.7,8,'#453e38'],[260,425.4,574.2,49.9,8,'#3d3632'],[265.9,425.4,574.2,51.7,8,paint.shadow]];
 const baseAt=(field,y)=>at(baseRows.map(row=>[row[0],row[field]]),y);
 const edgeAt=y=>baseAt(3,y)-baseAt(4,y);
 const ends=[{face:3,field:2,side:1,top:239.9,bottom:259.6,count:5,style:upperStyle},
  {face:7,field:1,side:-1,top:244.6,bottom:259.8,count:6,style:lowerStyle}];
 const flankBays=[{top:229.3,bottom:243.1,aft:445,bow:526,count:8,style:lowerStyle},
  {top:245.7,bottom:259.2,aft:439,bow:531,count:9,style:upperStyle}];
 const flankPlane=(bay,y)=>mix(baseAt(3,bay.top),baseAt(3,bay.bottom),(y-bay.top)/(bay.bottom-bay.top));
 const levels=[...baseRows.map(row=>row[0]),...[...ends,...flankBays].flatMap(({top,bottom})=>[top,bottom])].sort((a,b)=>a-b);
 let previous=null,previousY;
 solid++;
 for(const y of levels){
  const row=plate(baseAt(1,y),baseAt(2,y),baseAt(3,y),baseAt(4,y)).map(([x,z])=>v(x,y,z));
  const finish=baseRows.find(r=>r[0]>=y)[5];
  if(previous){
   for(let j=0;j<row.length;j++){
    if(ends.some(end=>j===end.face&&y>end.top&&y<=end.bottom))continue;
    const i=(j+1)%row.length,flank=j===5?flankBays.find(bay=>y>bay.top&&y<=bay.bottom):null;
    if(flank){
     const bayEdge=(h,x)=>v(x,h,flankPlane(flank,h));
     quad(previous[j],bayEdge(previousY,flank.bow),bayEdge(y,flank.bow),row[j],finish);
     quad(bayEdge(previousY,flank.aft),previous[i],row[i],bayEdge(y,flank.aft),finish);
    }else quad(previous[j],previous[i],row[i],row[j],finish);
   }
  }else cap(row,finish);
  previous=row;previousY=y;
 }
 cap([...previous].reverse(),paint.base);
 for(const {field,side,top,bottom,count,style} of ends){
  const station=baseAt(field,top);
  faceWindows([station,side],[station,-side],top,bottom,count,{...style,inset:1.65,
   surface:(y,x,z,d)=>v(baseAt(field,y)+side*d,y,z*edgeAt(y))});
 }
 for(const bay of flankBays){
  const {top,bottom,aft,bow,count,style}=bay;
  faceWindows([aft,1],[bow,1],top,bottom,count,{...style,inset:1.35,
   surface:(y,x,z,d)=>v(x,y,flankPlane(bay,y)+d)});
 }

 // Two raked piers continue the corbel seats through the armored foundation.
 label='Bridge foundation pier';
 for(const side of [-1,1]){
  const z=side*pierCenter;
  let previous=null;
  solid++;
  for(const [y,width,depth] of [[221.9,1.13,.95],[222.85,1.20,1.22],[233,1.27,1.64],[239.9,1.18,1.54],
   [247.8,1.44,1.68],[255.6,1.51,1.78],[259.6,1.63,1.8],[262.7,2.12,1.90],[265.1,1.92,.87]]){
   const x=baseAt(2,y),profile=[[-.75,-width],[depth*.47,-width],[depth,-width*.63],
    [depth,width*.63],[depth*.47,width],[-.75,width]];
   const row=profile.map(([d,w])=>v(x+d,y,z+w));
   if(previous)wrap(previous,row,j=>['#51463e','#62564a','#746453','#594d44','#4a403a','#302925'][j]);
   else cap(row,paint.gold);
   previous=row;
  }
  cap(previous,paint.shadow);
 }
 label='Bridge foundation';
 for(const [a,b,y] of [[442,531,228.9],[437,535,244.61],[434,533,260.0]]){
  const sill=baseAt(3,y)+.30,shadow=baseAt(3,y+1.17)+.27;
  bar(v(a,y,sill),v(b,y,sill),.63,'#a18a73');
  bar(v(a,y+1.17,shadow),v(b,y+1.17,shadow),.54,paint.ink);
 }
 // Forward deck landing shares its cornice with the base above the bow-side rake.
 const ledge=plate(518.3,553.3,46.8,4.6);
 prism(ledge,213.4,214.6,'#51463a',paint.ink);
 prism(ledge,214.6,221.9,'#7f705a',paint.base);
 prism(plate(517.4,555.2,47.5,4.5),221.5,223.6,paint.lead,paint.ink);
 faceWindows([522.8,46.96],[548.9,46.96],215.5,220.8,8,{...lowerStyle,glass:'#918758',glassAlt:'#77704f'});
 // The lower end windows are cut into the raked courses above.
}

// Calibrate dark lead and stone to the source while preserving the light wells
// and small window highlights. Facet tones vary gently across the surface.
function finBridgeFinish(mesh){
 for(const face of mesh){
  if(!face.bridgeTrace||face.paint)continue;
  const [a,b,c]=face.p,s=b.map((q,i)=>q-a[i]),t=c.map((q,i)=>q-a[i]);
  const yNormal=Math.abs(s[2]*t[0]-s[0]*t[2]),xNormal=Math.abs(s[1]*t[2]-s[2]*t[1]);
  const rgb=[1,3,5].map(i=>parseInt(face.color.slice(i,i+2),16));
  const luma=.24*rgb[0]+.57*rgb[1]+.19*rgb[2];
  const tint=at([[15,.84],[29,.78],[48,.62],[78,.61],[115,.64],[155,.90],[192,.99]],luma);
  const left=Math.floor(a[0]*.5)*2,depth=Math.round(Math.abs(a[2]));
  let seed=(left*4099+depth*127+Math.round(a[1])*683)|0;seed=Math.imul(seed^(seed>>>13),1274126177);seed=(seed^(seed>>>17))>>>0;
  const grain=(seed/4294967296-.5)*(yNormal>xNormal?.11:.13);
  face.light*=tint+grain;
 }
}

