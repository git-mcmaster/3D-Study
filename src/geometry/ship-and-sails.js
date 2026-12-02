// The complete ship uses the same x/y drawing registration as the earlier studies.
const finDefault={form:'aft',beam:1,cheek:'early',stern:'flat',bay:'outer',shield:'wing'};
const finLower=[[80,311],[143,311],[181,331],[222,355],[1055,355]];
function finVaneProfile(trace){
 const [root,left,right]=trace[0],[end,tipLeft,tipRight]=trace.at(-1);
 const startX=(left+right)/2,endX=(tipLeft+tipRight)/2,width=right-left;
 let bendSq=0,sweepSq=0,bendSweep=0,bendFit=0,sweepFit=0,bodyTotal=0,samples=0;
 // Fit a single curve between the illustrated root and tip. The individual
 // ink samples determine the sweep, without becoming edges of the casting.
 for(const [y,a,b] of trace){
  const t=(y-root)/(end-root),bend=t*(1-t),sweep=bend*(2*t-1);
  const error=(a+b)/2-mix(startX,endX,t);
  bendSq+=bend*bend;sweepSq+=sweep*sweep;bendSweep+=bend*sweep;
  bendFit+=bend*error;sweepFit+=sweep*error;
  if(t>.26&&t<.76){bodyTotal+=b-a;samples++;}
 }
 const den=bendSq*sweepSq-bendSweep*bendSweep;
 const bend=(bendFit*sweepSq-sweepFit*bendSweep)/den;
 const sweep=(sweepFit*bendSq-bendFit*bendSweep)/den;
 const body=bodyTotal/samples,tip=amt(tipRight-tipLeft,body*.22,body*.9);
 const ease=t=>{t=amt(t,0,1);return t*t*(3-2*t);};
 const steps=Math.max(15,Math.ceil(Math.hypot(end-root,endX-startX)/2.6));
 return Array.from({length:steps+1},(_,i)=>{
  const t=i/steps,x=mix(startX,endX,t)+t*(1-t)*(bend+sweep*(2*t-1));
  const half=mix(mix(width,body,ease(t/.44)),tip,ease((t-.73)/.27))*.5;
  return [mix(root,end,t),x-half,x+half];
 });
}
function finCity(base,form,bi,tex,detailed=false){
 const shaftIds=new Set(base.filter(t=>t.group==='spar'&&t.p.some(p=>p[0]>=1908)).map(t=>t.solid));
 const out=base.filter(t=>!['palace','sail','rail','socket'].includes(t.group)&&!(t.group==='fin'&&t.p.every(p=>p[0]>=1030&&p[0]<=1110))&&!(t.group==='spar'&&shaftIds.has(t.solid))),top=new Int16Array(1110).fill(356);
 for(let x=75;x<1060;x++)for(let y=102;y<=355;y++)if(tex[((y-79)*1956+x+20)*4+3]>124){top[x]=y;break;}
 const sky=x=>top[Math.max(75,Math.min(1059,Math.round(x)))],pt=(x,y,z)=>[x,FOOT-y,z];
 const half=x=>prowHalf(form,bi,x),galleryDetails=[];let solid=41000;
 function face(a,b,c,col,g,paint=false){
  const ux=b[0]-a[0],uy=b[1]-a[1],uz=b[2]-a[2],vx=c[0]-a[0],vy=c[1]-a[1],vz=c[2]-a[2];
  let nx=uy*vz-uz*vy,ny=uz*vx-ux*vz,nz=ux*vy-uy*vx;const len=Math.hypot(nx,ny,nz);if(len<.00001)return;
  const ctr=(a[2]+b[2]+c[2])/3;if(paint&&Math.abs(nz)>Math.abs(ny)&&nz*ctr<0){nx=-nx;ny=-ny;nz=-nz;}
  const light=.83+.30*Math.max(0,(-.34*nx+.76*ny+.48*nz)/len);
  out.push({p:[a,b,c],group:g,solid,color:col,paint,light,edge:0});
 }
 function quad(a,b,c,d,co,g,art=false){face(a,b,c,co,g,art);face(a,c,d,co,g,art);}
 function ends(row,g,col,rev){for(let i=1;i+1<row.length;i++)face(row[0],row[rev?i+1:i],row[rev?i:i+1],col,g);}
 function loft(rows,colors,g,paint=[]){if(rows.length<2)return;solid++;ends(rows[0],g,colors[0],true);
  for(let i=1;i<rows.length;i++){const a=rows[i-1],b=rows[i];for(let j=0;j<a.length;j++){const k=(j+1)%a.length;
   if(g==='spar'&&j===4&&a[j][0]>=1880&&b[j][0]<=1906){
    const lip=(r,s,inset=0)=>{const x=r[j][0],f=amt((x-1880)/4,0,1)*amt((1906-x)/4,0,1);
     const width=.64*f,u=(1+s*width)*.5,depth=inset*f;
     return [x-4.8*depth,mix(r[j][1],r[k][1],u)+2.1*depth,mix(r[j][2],r[k][2],u)*(1-.06*depth)];};
    const strip=(a0,b0,b1,a1,c)=>quad(a0,b0,b1,a1,c,g);
    strip(a[j],b[j],lip(b,-1),lip(a,-1),'#4e5158');
    strip(lip(a,1),lip(b,1),b[k],a[k],'#4e5158');
    for(const sign of [-1,1])strip(lip(a,sign),lip(b,sign),lip(b,sign,1),lip(a,sign,1),'#373a40');
    strip(lip(a,-1,1),lip(b,-1,1),lip(b,1,1),lip(a,1,1),'#171a20');
   }else quad(a[j],a[k],b[k],b[j],colors[j%colors.length],g,paint.includes(j));}}
  ends(rows.at(-1),g,colors[0],false);
 }
 function box(x0,x1,yTop,yBot,z0,z1,c,g){if(x1<=x0||z1<=z0||yBot<=yTop)return;
  loft([x0,x1].map(x=>[pt(x,yTop,z0),pt(x,yTop,z1),pt(x,yBot,z1),pt(x,yBot,z0)]),[c,c,c,c],g);}
 function band(x0,x1,ceiling,floor,width,crown,step=3,extras=[]){
  const bandStart=out.length,bandName={
   79:'Lower cathedral gallery',131:'Upper cathedral gallery',189:'Aft gun terrace',303:'Dish terrace',332:'Augur tower foundation',427:'Bridge foundation',624:'Forward gallery hall',621:'Lower roof house',695:'Forecastle roof house',
   714:'Upper forecastle gun platform',847:'Middle forecastle gun platform',944:'Lower forecastle gun platform'
  }[x0];
  const xs=[...new Set([x0,x1,...Array.from({length:Math.ceil((x1-x0)/step)},(_,i)=>x0+i*step),...extras])].filter(x=>x>=x0&&x<=x1).sort((a,b)=>a-b);
  let rows=[];const finish=()=>{if(rows.length>1)loft(rows,['#4a5059','#464e59','#393e47','#8d7953','#352f2a','#473f37','#302f33','#473f37','#352f2a','#8d7953','#393e47','#464e59'],'finGallery',[5,7]);rows=[];};
  for(const x of xs){const f=typeof floor==='number'?floor:floor(x),t=Math.max(sky(x),typeof ceiling==='number'?ceiling:ceiling(x)),w=width(x);
   if(f<=t+.09){finish();continue;}const h=f-t,fall=Math.min(Math.max(crown,w*.145),h*.43),e=t+fall,l=Math.min(f-.05,e+1.4),sill=Math.min(f-.025,l+1.2);
   rows.push([pt(x,t,-w*.09),pt(x,t,w*.09),pt(x,t+fall*.42,w*.76),pt(x,e,w),pt(x,l,w*1.008),pt(x,sill,w*.98),pt(x,f,w*.98),pt(x,f,-w*.98),pt(x,sill,-w*.98),pt(x,l,-w*1.008),pt(x,e,-w),pt(x,t+fall*.42,-w*.76)]);
  }finish();if(bandName)finMarkObject(out,bandStart,bandName);
  if(detailed){
   const windows={
    189:[[201,257,9,1],[264,299,5,1]],
    332:[[336,356,3,1],[356,399,7,2],[399,419,3,1]]
   }[x0];
   const frieze=bandName?.endsWith('forecastle gun platform');
   if(frieze||windows||x0===79||x0===131){
    const backing=out.slice(bandStart).filter(f=>f.paint);
    galleryDetails.push(()=>frieze
     ?serveForecastleFrieze(x0,x1,ceiling,floor,width,crown,bandName,backing)
     :serveGallery(x0,x1,ceiling,floor,width,crown,bandName,backing,windows));
   }
  }
 }
 // The elevation fixes the story bands and bay spacing. The new wall face stays
 // on the existing loft and has real jambs, sills, glazing and cornice returns.
 function galleryWall(x,f,depth,ceiling,floor,width,crown){
  const y=Math.max(sky(x),typeof ceiling==='number'?ceiling:ceiling(x));
  const foot=typeof floor==='number'?floor:floor(x);
  const fall=Math.min(Math.max(crown,width(x)*.145),(foot-y)*.43);
  const sill=Math.min(foot-.025,y+fall+2.6);
  return pt(x,mix(sill,foot,f),width(x)*.98+depth);
 }
 function serveGallery(x0,x1,ceiling,floor,width,crown,name,backing,windows){
  const start=out.length,group='finGallery';
  const upper=name.startsWith('Upper');
  const bays=windows??(upper?[[193,299,12,1],[299,340,5,1],[345,449,13,2],[449,560,15,2],[560,657,12,2],[657,718,10,2]]:
   [[306,374,9,2],[374,449,9,3],[449,560,15,3],[560,661,13,3],[661,714,7,3],[714,847,14,2],[847,949,12,2],[949,1038,10,1]]);
  for(const face of backing){
   const x=face.p.reduce((sum,v)=>sum+v[0],0)/3;
   if(!bays.some(([left,right])=>x>=left&&x<=right))continue;
   face.paint=false;
   face.color='#3e3a36';
   face.galleryBacking=true;
  }
  const wallAt=(x,f,depth)=>galleryWall(x,f,depth,ceiling,floor,width,crown);
  const rectangle=[[0,0],[.5,0],[1,0],[1,.5],[1,1],[.5,1],[0,1],[0,.5]];
  const wrap=(a,b,colors)=>{
   for(let i=0;i<a.length;i++){
    const j=(i+1)%a.length;
    quad(a[i],a[j],b[j],b[i],Array.isArray(colors)?colors[i]:colors,group);
   }
  };
  for(const [left,right,count,stories] of bays){
   const run=Math.max(x0,left),end=Math.min(x1,right);
   const pitch=(end-run)/count;
   const point=(x,y,d)=>wallAt(x,y,d);
   for(let level=0;level<stories;level++){
    const top=level/stories,bottom=(level+1)/stories;
    for(let bay=0;bay<count;bay++){
     const x=run+pitch*bay,next=x+pitch;
     if(point(x,.5,0)[1]-point(x,1,0)[1]<1.25||
      point(next,.5,0)[1]-point(next,1,0)[1]<1.25)continue;
     const atBay=(u,v,d)=>point(mix(x,next,u),mix(top,bottom,v),d);
     const outside=rectangle.map(([u,v])=>atBay(u,v,2.18));
     const head=upper&&level===0?.12:.17,heel=.79;
     const aperture=[[.17,head+.08],[.50,head],[.83,head+.08],[.86,.45],
      [.83,heel],[.50,heel],[.17,heel],[.14,.45]];
     const loop=(scale,depth)=>aperture.map(([u,v])=>atBay(mix(.5,u,scale),mix(.48,v,scale),depth));
     const rim=loop(1.05,2.62),chamfer=loop(.84,2.38),reveal=loop(.80,.45);
     const block=[['#49413b','#4b453f','#423c38'],['#45413b','#4a433b','#3f3a36']][level%2][bay%3];
     solid++;
     wrap(outside,rim,block);
     wrap(rim,chamfer,['#88755a','#8d7956','#72664e','#665b48','#948364','#8e7b60','#695c48','#74664f']);
     wrap(chamfer,reveal,['#353638','#373538','#2c2a29','#302c28','#534b3d','#50493e','#2d2a29','#34302d']);
     const pane=['#777145','#635d3c','#898054','#605938'][(bay+level*3)%4];
     ends(reveal,group,pane,false);
     const sheet=(a,b,c,d,off,col)=>quad(atBay(a,c,off),atBay(b,c,off),atBay(b,d,off),atBay(a,d,off),col,group);
     sheet(.477,.524,head+.08,.727,.73,'#32332a');
     sheet(.232,.768,.50,.536,.75,'#36352c');
     sheet(.231,.337,.55,.68,.59,['#aa9e5f','#888052','#967e4e'][(bay+level)%3]);
     sheet(.565,.674,.55,.67,.59,['#8d794b','#9b8850','#767047'][(bay+level)%3]);
     if(upper||level===0)sheet(.31,.424,.32,.40,.58,'#9b8c59');
     // Sill and narrow pier both have a dark side and a lit edge.
     const abut=(u,v,d)=>atBay(u,v,d);
     const bead=(u0,u1,v0,v1,near,far,col,edge)=>{
      const A=abut(u0,v0,near),B=abut(u1,v0,near),C=abut(u1,v1,near),D=abut(u0,v1,near);
      const E=abut(u0,v0,far),F=abut(u1,v0,far),G=abut(u1,v1,far),H=abut(u0,v1,far);
      quad(E,F,G,H,col,group);quad(A,B,F,E,edge,group);quad(D,H,G,C,edge,group);
      quad(A,E,H,D,edge,group);quad(B,C,G,F,edge,group);
     };
     bead(.095,.9,.802,.857,2.02,3.20,'#746651','#53483b');
     bead(.0,.069,.058,.80,2.02,2.81,bay%5===0?'#736657':'#5b5047','#3f3834');
     if(bay%5===0)bead(0,.109,.083,.174,2.10,3.03,'#877359','#5f503d');
    }
    // A continuous three-sided cornice connects the window bays to the wall.
    const rail=x=>[
     point(x,top+.032,1.98),point(x,top+.051,3.14),
     point(x,top+.075,2.96),point(x,top+.086,2.12)
    ];
    loft(Array.from({length:count+1},(_,i)=>rail(run+i*pitch)),
     ['#776c5d','#81705a','#48423a','#2e2e2e'],group);
   }
  }
  for(let i=start;i<out.length;i++){
   const face=out[i];
   face.galleryRelief=face.p.map(([x,,z])=>z-width(x)*.98);
   face.assembly=backing[0]?.assembly;
   face.section=backing[0]?.section;
  }
  finMarkObject(out,start,name);
 }
 // Cast curls and leaves follow the shallow tympana under the gun terraces.
 function serveForecastleFrieze(x0,x1,ceiling,floor,width,crown,name,backing){
  const target=backing[0],start=out.length,group='finGallery';
  if(!target)return;
  for(const face of backing){
   face.paint=false;
   face.color='#37373a';
   face.galleryBacking=true;
  }
  const left=x0+(x1-x0)*.39,right=x1-(x1-x0)*.10;
  const wall=(u,v,lift)=>galleryWall(mix(left,right,u),v,lift,ceiling,floor,width,crown);
  // A flat foot and round shoulders give the raised metal a distinct bevel.
  function sprig(knots,girth,lift,leaf=false){
   let prior=null;solid++;
   for(let i=0;i<=17;i++){
    const t=i/17,s=1-t;
    const [u,v]=knots[0].map((a,k)=>s*s*s*a+3*s*s*t*knots[1][k]+3*s*t*t*knots[2][k]+t*t*t*knots[3][k]);
    const width=leaf?Math.sin(Math.PI*t)**.73:girth*(1-.72*t);
    const row=[-1,-.53,0,.53,1].map((j,k)=>wall(u+j*width*(leaf?.022:1),v+j*width*(leaf?.091:4.4),.17+lift*[0,.72,1,.72,0][k]));
    if(prior)for(let j=0;j<4;j++)quad(prior[j],prior[j+1],row[j+1],row[j],['#594832','#866943','#a28659','#5f503a'][j],group);
    prior=row;
   }
  }
  for(const side of [-1,1]){
   const ornament=uv=>[.50+side*uv[0],uv[1]];
   for(const [knots,width] of [
    [[[0,.62],[.16,.51],[.23,.77],[.43,.51]],.008],
    [[[.18,.60],[.22,.31],[.32,.10],[.35,.38]],.008],
    [[[.35,.38],[.35,.59],[.27,.48],[.29,.39]],.005],
    [[[.03,.60],[.08,.36],[.10,.23],[.17,.28]],.007]
   ])sprig(knots.map(ornament),width,1.24);
   for(const [u,v] of [[.11,.56],[.19,.57],[.30,.61],[.37,.59]])
    sprig([[u,v],[u+.021,v+.04],[u+.041,v+.10],[u+.051,v+.19]].map(ornament),1,.82,true);
  }
  const boss=[[.5,.33],[.528,.45],[.524,.63],[.5,.74],[.476,.63],[.472,.45]];
  solid++;
  for(let i=0;i<boss.length;i++){
   const a=boss[i],b=boss[(i+1)%boss.length];
   face(wall(...a,.18),wall(...b,.18),wall(.5,.53,1.52),i<3?'#a08252':'#756043',group);
  }
  for(let i=start;i<out.length;i++){
   const face=out[i];
   face.galleryRelief=face.p.map(([x,,z])=>z-width(x)*.98);
   face.assembly=target.assembly;
   face.section=target.section;
   face.inspectLabel=name;
   face.inspectKey=target.inspectKey;
  }
  finMarkObject(out,start,name);
 }
 // Deck fittings all use local surface heights in drawing coordinates. The recessed
 // frame, raised lid and their returns have finite thickness in the voxel model.
 const foreSteel=[.69,.85,.97,1.12,1.31,1.49];
 const foreId=n=>n.toLowerCase().replace(/[^a-z0-9]+/g,'-').replace(/-$/,'');
 function foreTag(from,name,side=false){
  for(let i=from;i<out.length;i++){
   const f=out[i];f.inspectKey=foreId(name);f.inspectLabel=name;f.pickName=name;
   if(side)f.foreSided=true;
  }
 }
 function foreMetal(f,shade,seed=0){
  const [a,b,c]=f.p,u=b.map((v,i)=>v-a[i]),v=c.map((s,i)=>s-a[i]);
  const nx=Math.abs(u[1]*v[2]-u[2]*v[1]),ny=Math.abs(u[2]*v[0]-u[0]*v[2]),nz=Math.abs(u[0]*v[1]-u[1]*v[0]);
  const top=ny>=Math.max(nx,nz),end=nx>nz;
  const ox=(Math.floor(a[0]/226)*226),z0=Math.floor(Math.min(a[2],b[2],c[2])/200)*200;
  f.paint=true;f.uv=f.p.map(([x,h,z])=>[1563+amt(top||!end?(x-ox)*.81+27:(z-z0)*.83+19,0,381),633+amt(top?(Math.abs(z)*.87+((seed*17)%65)):((675-h)*.43-65+(seed%5)*10),0,270)]);
  f.light=shade;
 }
 function forePolygon(poly,level,height,col,group,name,side=false,edge='#504d47',seed=0){
  const offset=out.length;solid++;
  const bottom=poly.map(([x,z])=>pt(x,level(x,z)+.60,z));
  const top=poly.map(([x,z])=>pt(x,level(x,z)-height,z));
  for(let k=0;k<poly.length;k++){const l=(k+1)%poly.length;quad(bottom[k],top[k],top[l],bottom[l],edge,group);}
  const cap=out.length;
  for(let k=1;k+1<poly.length;k++){face(top[0],top[k],top[k+1],typeof col==='number'?'#45454a':col,group);}
  if(typeof col==='number')for(let i=cap;i<out.length;i++)foreMetal(out[i],col,seed);
  for(let k=1;k+1<poly.length;k++)face(bottom[0],bottom[k+1],bottom[k],'#24252a',group);
  foreTag(offset,name,side);
 }
 function foreChamfer(cx,cz,rx,rz,cut){
  const c=Math.min(rx*.68,rz*.68,cut);
  return [[-rx+c,-rz],[rx-c,-rz],[rx,-rz+c],[rx,rz-c],[rx-c,rz],[-rx+c,rz],[-rx,rz-c],[-rx,-rz+c]].map(([x,z])=>[cx+x,cz+z]);
 }
 function foreBand(a,b,level,w0,w1,topHeight,finish,group,name,side,edge,seed=0){
  // Ruled surfaces follow each change of camber; no wide fan crosses a deck fold.
  const zA=typeof w0==='function'?w0:()=>w0,zB=typeof w1==='function'?w1:()=>w1;
  const start=out.length;solid++;
  const row=x=>{const l=zA(x),r=zB(x);return [pt(x,level(x,l)-topHeight,l),pt(x,level(x,r)-topHeight,r),pt(x,level(x,r)+.67,r),pt(x,level(x,l)+.67,l)];};
  const lid=typeof finish==='number'?'#4a4950':finish;
  const xs=[a];for(let x=a+4;x<b-.6;x+=4)xs.push(x);xs.push(b);
  let prev=row(a);quad(...prev,edge||'#343337',group);
  for(let i=1;i<xs.length;i++){
   const ring=row(xs[i]),begin=out.length;
   for(let j=0;j<4;j++){const k=(j+1)%4;quad(prev[j],ring[j],ring[k],prev[k],j===0?lid:j===2?'#26272c':edge||'#3c3a39',group);}
   if(typeof finish==='number'){foreMetal(out[begin],finish,seed);foreMetal(out[begin+1],finish,seed);}
   prev=ring;
  }
  quad(...prev,edge||'#343337',group);foreTag(start,name,side);
 }

 const floor=x=>at(finLower,x),palW=x=>Math.min(half(x)*.75,at([[78,34],[160,53],[264,80],[348,96],[533,102],[715,82],[851,69],[1049,38]],x));
 band(79,1050,x=>at([[79,276],[180,274],[261,302],[322,297],[357,291],[694,295],[716,303],[851,307],[946,327],[1050,343]],x),floor,palW,4,2);
 band(131,721,x=>at([[131,275],[177,267],[292,265],[350,247],[554,264],[700,267],[721,276]],x),x=>Math.min(floor(x),307),x=>palW(x)*.88,5,2);
 band(189,335,x=>at([[189,265],[248,265],[260,252],[335,252]],x),277,x=>palW(x)*.66,6,2);
 const towerBand=(id,make)=>{const n=out.length;make();for(let k=n;k<out.length;k++)out[k].assembly=id;};
 band(303,331,x=>x<321.5?251.5:x<323?236:222,266,x=>Math.min(palW(x)*.58,48),6,2);
 towerBand('spire',()=>band(332,423,x=>at([[332,246],[338,230],[352,223],[374,215],[398,220],[417,232],[423,243]],x),266,x=>at([[332,39],[345,50],[403,50],[423,42]],x),6,2));
 towerBand('dome',()=>band(427,574,x=>at([[427,249],[435,224],[455,222],[465,211],[535,211],[553,225],[567,242],[574,255]],x),266,x=>at([[427,38],[438,52],[464,61],[542,62],[558,54],[574,37]],x),7,2));
 band(624,701,242,269,x=>31,4,2);
 // Small roof silhouettes between the principal facades. Compact transverse footprints keep the walkways open.
 for(const [a,b,t,f,w] of [[621,668,192,249,10],[695,721,190,281,8]])band(a,b,t,f,()=>w,3,1);
 // Original silhouette rows supply the horizontal limits of each round/octagonal tower.
 function towerRows(x0,x1,ys,anchor,aspect,g,dome=false){
  const rings=[];const seg=dome?24:12;let last=null;
  for(const y of ys){let lo=anchor,hi=anchor;const atY=x=>tex[((Math.round(y)-79)*1956+x+20)*4+3]>108;
   if(!atY(anchor)){let best=null;for(let j=x0;j<=x1;j++)if(atY(j)&&(!best||Math.abs(j-anchor)<Math.abs(best-anchor)))best=j;if(best===null)continue;lo=hi=best;}
   while(lo>x0&&atY(lo-1))lo--;while(hi<x1&&atY(hi+1))hi++;
   let rx=Math.max(.52,(hi-lo+1)*.5),cx=(lo+hi)*.5;const row=[];
   for(let k=0;k<seg;k++){const a=2*Math.PI*k/seg;row.push(pt(cx+rx*Math.cos(a),y,rx*aspect*Math.sin(a)));}
   if(last){solid++;for(let j=0;j<seg;j++){const l=(j+1)%seg;const tier=ys.indexOf(y)%5===0;
    quad(last[j],last[l],row[l],row[j],tier?'#9a8254':dome?'#544e3e':'#4a4640',g,true);}}
   rings.push(row);last=row;
  }
  if(!rings.length)return;ends(rings[0],g,'#82704e',true);ends(rings.at(-1),g,'#504936',false);
  if(dome){for(let k=0;k<seg;k+=2){let prev=null;for(let i=0;i<rings.length;i++){const p=rings[i][k],other=rings[i][(k+1)%seg];const row=[p,[mix(p[0],other[0],.15),p[1]+.12,mix(p[2],other[2],.15)]];
    if(prev)quad(prev[0],prev[1],row[1],row[0],'#baa16b','finRib');prev=row;}
  }}
 }
 // The augur is a stepped tower with a glazed belfry, a separate upper lantern and four subsidiary pinnacles.
 // Transverse sections and the paired corner positions are inferred from the elevation.
 const augurStart=out.length,aug='finSpire';
 const augRing=(cx,y,z,rx,rz)=>[[.65,-1],[1,-.65],[1,.65],[.65,1],[-.65,1],[-1,.65],[-1,-.65],[-.65,-1]].map(([a,b])=>pt(cx+rx*a,y,z+rz*b));
 function augCourse(cx,z,levels){
  const rings=levels.map(([y,a,b])=>augRing(cx,y,z,a,b));solid++;
  ends(rings[0],aug,levels[0][3],true);
  for(let j=1;j<rings.length;j++)for(let k=0;k<8;k++){
   const a=rings[j-1],b=rings[j],n=(k+1)%8;
   quad(a[k],a[n],b[n],b[k],levels[j][3],aug);
  }
  ends(rings.at(-1),aug,levels.at(-1)[3],false);
 }
 // The aperture cuts through each flat side of its casing. The glass and reveals sit behind the jambs.
 function augWindows(cx,z,r,depth,y0,y1){
  const roof=augRing(cx,y0,z,r,depth),floor=augRing(cx,y1,z,r,depth);
  const boundary=[[0,1],[1,1],[1,.40],[1,0],[.5,0],[0,0],[0,.40]];
  const opening=[[.20,.88],[.80,.88],[.80,.40],[.73,.29],[.50,.14],[.27,.29],[.20,.40]];
  solid++;ends(roof,aug,'#35383c',true);ends(floor,aug,'#33363b',false);
  for(let j=0;j<8;j++){const n=(j+1)%8,point=(u,t,back=0)=>{
   const a=roof[j].map((v,k)=>mix(v,roof[n][k],u)),b=floor[j].map((v,k)=>mix(v,floor[n][k],u));
   const p=a.map((v,k)=>mix(v,b[k],t));p[0]=mix(p[0],cx,back);p[2]=mix(p[2],z,back);return p;};
   if(j%2===0){quad(roof[j],roof[n],floor[n],floor[j],'#36373c',aug);continue;}
   const A=boundary.map(q=>point(...q)),B=opening.map(q=>point(...q)),C=opening.map(([u,t])=>point(mix(.5,u,.84),mix(.53,t,.89)));
   const D=opening.map(([u,t])=>point(mix(.5,u,.84),mix(.53,t,.89),.14));
   for(let i=0;i<7;i++){const k=(i+1)%7;quad(A[i],A[k],B[k],B[i],'#3d3c3c',aug);quad(B[i],B[k],C[k],C[i],'#8c7956',aug);quad(C[i],C[k],D[k],D[i],'#24262c',aug);}
   ends(D,aug,'#937d4e',false);
   for(const t of [.40,.59,.76])quad(point(.22,t,.11),point(.78,t,.11),point(.78,t+.037,.11),point(.22,t+.037,.11),'#363331',aug);
  }
 }
 // A full-width stone footing carries the tower and both port/starboard turret pairs.
 augCourse(385,0,[[199,21,16,'#444348'],[208,25,18,'#4d4a46'],[216,31,23,'#49474a'],[220,33,26,'#786a52'],[228,35,28,'#404147']]);
 augCourse(388,0,[[110,.42,.45,'#8a7b63'],[115,1.25,1.2,'#555355'],[120,2.4,2.5,'#42444b'],[124,3.7,3.9,'#8c7c60'],[130,7.2,7.1,'#333942'],[134,9.2,8.2,'#404754'],[136,9.3,8.2,'#736851']]);
 augWindows(388,0,9.2,8.1,135.9,145.8);
 augCourse(388,0,[[145.5,9.3,8.2,'#373940'],[147,10.1,9,'#85785f'],[149.3,10.7,9.4,'#37393e'],[150.8,10.45,9.25,'#665c4c']]);
 augWindows(388,0,10.45,9.25,150.6,180.1);
 augCourse(388,0,[[180,10.5,9.4,'#615a4c'],[181.5,11.2,10.4,'#8b7859'],[184,12.8,11,'#343840'],[199,14,12.5,'#4b4844'],[213,17,16,'#4a4949'],[224,22,17.8,'#4e4a46']]);
 for(const [cx,tip,foot,r,z] of [[357.8,166,221,3.6,16],[372.8,143,207,4.7,12],[407.1,150,216,4.3,15],[412,174,218,2.3,10]]){
  const pinnacles=out.length;
  for(const sg of [-1,1])augCourse(cx,sg*z,[[tip,.32,.32,'#82745a'],[tip+4,.8,.8,'#494a47'],[tip+10,r*.56,r*.55,'#56565a'],[tip+16,r*.83,r*.84,'#383b43'],[tip+17.6,r,r,'#86765d'],[foot-8,r*.9,r*.92,'#4a4a4d'],[foot,r+1,r+1,'#625a4c']]);
finMarkObject(out,pinnacles,'/ augur pinnacle '+([357.8,372.8,407.1,412].indexOf(cx)+1));
  }
 // Projecting aisles carry the tall pointed recess visible below the main augur lantern.
 for(const sg of [-1,1]){
const aisleFirst=out.length;
   const edge=[[365.7,214],[388,214],[388,177.2],[384.5,172.3],[377.2,167.4],[370.2,172.2],[365.7,177.2]];
  const reveal=[[368.4,211],[385.4,211],[385.4,179.8],[382.4,175.2],[377.2,172.0],[372.2,175.2],[368.4,179.8]];
  const ring=(points,z)=>points.map(([x,y])=>pt(x,y,z*sg));
  const A=ring(edge,20.9),B=ring(edge,6),C=ring(reveal,20.9),D=ring(reveal,18.1);
  solid++;ends(B,aug,'#3e4143',true);ends(D,aug,'#454139',false);
  for(let i=0;i<A.length;i++){const j=(i+1)%A.length;quad(B[i],B[j],A[j],A[i],'#49474a',aug);quad(A[i],A[j],C[j],C[i],i>=2&&i<=5?'#776b57':'#615b4f',aug);quad(C[i],C[j],D[j],D[i],'#2e3036',aug);}
  const face=(profile,z,color)=>ends(ring(profile,z),aug,color,false);
  face([[370.5,209],[383.3,209],[383.3,180.9],[377.1,175.8],[370.5,180.9]],18.25,'#847153');
  face([[372.2,207],[382,207],[382,182.6],[377.1,178.4],[372.2,182.6]],18.55,'#36373a');
  for(const x of [367.1,385.7]){const z0=sg*19.5,z1=sg*21.6;box(x,x+1.1,179.5,213,Math.min(z0,z1),Math.max(z0,z1),'#776d5a',aug);}
finMarkObject(out,aisleFirst,'/ augur tower aisle');
  }
 for(let i=augurStart;i<out.length;i++){out[i].assembly='spire';out[i].piece='spire-crown';}
 towerRows(459,539,[142,145,148,151,153,156,160,164,167,169,172,175,179,182,185,189,193,197,201,207,212],500,.96,'finDome',true);
 // The aft deck fittings have a footprint, a back and a front. Their fore/aft
 // stations follow the source; the dish's transverse offset is a reconstruction.

 function tagFitting(first,key,section){
  for(let k=first;k<out.length;k++){out[k].assembly=key;out[k].section=section;}
 }
 // Short octagonal return plates have a continuous bottom and cropped corners.
 function fittingPad(cx,y,z,rx,rz,th,g){
  function rim(dy,w,l,c){
   return [[-w+c,-l],[w-c,-l],[w,-l+c],[w,l-c],[w-c,l],[-w+c,l],[-w,l-c],[-w,-l+c]]
    .map(([dx,dz])=>pt(cx+dx,y+dy,z+dz));
  }
  const rings=[rim(0,rx-.9,rz-.9,2.2),rim(.7,rx,rz,2.7),
   rim(th-.7,rx,rz,2.7),rim(th,rx-1.15,rz-1.15,2.4)];
  for(let i=1;i<rings.length;i++)loft(rings.slice(i-1,i+1),[i===1?'#87724e':i===2?'#42464d':'#272d34'],g);
 }
 function deckTurret(cx,baseY,tip,z,scale){
  const start=out.length;
  const dir=Math.sign(tip-cx),g='finTurret';
  const house=[[0,15,12],[-1.8,16,12.5],[-2.6,15.6,12.2],[-9,12.5,10],[-12,8.2,7.2]];
  const row=(dy,rx,rz)=>Array.from({length:12},(_,i)=>{
   const a=(i+.5)*Math.PI/6;return pt(cx+scale*rx*Math.cos(a),baseY+scale*dy,z+scale*rz*Math.sin(a));
  });
  const gunHouseRow=(dy,rx,rz)=>{
   if(cx<=700)return row(dy,rx,rz);
   const w=rx*scale*Math.cos(Math.PI/12),d=rz*scale*.97,c=Math.min(d*.49,w*.39);
   return [[-w+c,-d],[w-c,-d],[w,-d+c],[w,d-c],[w-c,d],[-w+c,d],[-w,d-c],[-w,-d+c]].map(([x,k])=>pt(cx+x,baseY+dy*scale,z+k));
  };

  loft(house.map(([dy,a,b])=>gunHouseRow(dy,a,b)),['#514a40','#514b42','#454547','#353943'],g);
  // The skirt returns into a low circular base. Its faceted sides and roof
  // fittings carry through to the rear, which the illustrated elevation hides.
  loft([row(2.2,16,13.4),row(1.5,17.4,14),row(.45,17.4,14),row(-.45,15.4,12.4)],
   ['#796747','#514d43','#474743','#6c5b40'],g);
  for(const sign of [-1,1]){
   const slab=x=>[pt(x,baseY-5.7*scale,z+sign*10.2*scale),
    pt(x,baseY-5.7*scale,z+sign*11.0*scale),pt(x,baseY-2.8*scale,z+sign*12.4*scale),
    pt(x,baseY-2.8*scale,z+sign*11.4*scale)];
   loft([slab(cx-5.6*scale),slab(cx+5.6*scale)],['#7c6c4c','#474949','#36383b','#555047'],g);
  }
  fittingPad(cx-dir*.8*scale,baseY-12.2*scale,z,4.9*scale,4.4*scale,.9*scale,g);
  const barrelY=baseY-7.2*scale;
  const barrelRing=(x,r)=>Array.from({length:16},(_,i)=>pt(x,barrelY+r*Math.sin(i*Math.PI/8),z+r*Math.cos(i*Math.PI/8)));
  const rings=[[cx+dir*9*scale,4.7],[cx+dir*17*scale,4.7],[cx+dir*19*scale,3.55],[tip-dir*3*scale,3.25],[tip,3.45],[tip,2.25],[tip-dir*3.5*scale,2.05]];
  let previous=null;solid++;
  for(const [i,[x,r]] of rings.entries()){
   const next=barrelRing(x,r*scale);
   if(previous)for(let j=0;j<16;j++)quad(previous[j],previous[(j+1)%16],next[(j+1)%16],next[j],['','#41464b','#736652','#3d4246','#66655e','#988368','#252a30'][i],g);
   previous=next;
  }
  ends(previous,g,'#181c20',true);
  if(cx>700){
   const rear=cx-1.5*scale,roofY=baseY-12.2*scale,flat=()=>roofY;
   const name=cx===797?'Upper forecastle gun':cx===889?'Middle forecastle gun':'Lower forecastle gun';
   forePolygon(foreChamfer(rear,0,5.1*scale,4.65*scale,1.7),flat,.34,1.25,g,name,false,'#70634b',4);
   for(const sg of [-1,1]){
    forePolygon(foreChamfer(rear,sg*3.2*scale,2.65*scale,.52*scale,.25),flat,.43,'#817356',g,name,false,'#49413a');
   }
   // Narrow rubbed-metal spine on the thick jacket, with a dark joint at each
   // change of diameter. The original barrel remains continuous and hollow.
   for(let i=1;i<rings.length-2;i++){
    const [a,ra]=rings[i-1],[b,rb]=rings[i];if(b<=a||b-a<.4)continue;
    const narrow=.46*scale;
    const row=(x,r)=>[pt(x,barrelY-r*scale*.97-.06,-narrow),pt(x,barrelY-r*scale*.97-.06,narrow),pt(x,barrelY-r*scale*.97+.27,narrow),pt(x,barrelY-r*scale*.97+.27,-narrow)];
    loft([row(a,ra),row(b,rb)],[i===1?'#6e6553':'#5a5d61','#423e38','#393a3d','#423e38'],g);
   }
  }

  const turretKey=cx<350?'turret-aft':cx===797?'turret-high':cx===889?'turret-middle':'turret-low';
  for(let i=start;i<out.length;i++)out[i].piece=turretKey;
  if(cx<350){
   fittingPad(cx+1.8,baseY+1.15,z,20.4,17.6,4.9,g);
   fittingPad(cx+2.9,baseY+5.8,z,16.4,13.6,4.9,g);
  }
  tagFitting(start,cx<350?'aft-gun':cx===797?'battery-aft':cx===889?'battery-mid':'battery-fore',cx<350?'aftdeck':'battery');
 }
 deckTurret(231,264,197,0,.96);
 function aftDish(){
  const start=out.length;
  const g='finTurret',z=-12;
  fittingPad(308,249.2,z,8.8,8.1,4.2,g);
  // A bifurcated pedestal carries the inclined reflector. The open centre is
  // visible from astern and both feet land on the same recessed base.
  const bearing=(y,rx,rz)=>Array.from({length:16},(_,j)=>pt(308+rx*Math.cos(j*Math.PI/8),y,z+rz*Math.sin(j*Math.PI/8)));
  loft([bearing(249.3,7.9,7.1),bearing(248.4,7.3,6.7),bearing(247.2,6.8,6.5)],['#525151','#8c784e','#47484b','#685a42'],g);
  for(const side of [-1,1]){
   const profile=(x,wide)=>[pt(x,247.7,z+side*1.9),pt(x,247.7,z+side*6.2),
    pt(x+wide,235.5,z+side*7.5),pt(x+wide,232.2,z+side*6.4),pt(x+wide-.35,232.2,z+side*3.0)];
   loft([profile(304.9,1.5),profile(310.9,.8)],['#494b50','#55565a','#9d8558','#393e42','#555046'],g);
  }
  const radial=(radius,angle,depth)=>pt(309+.74*radius*Math.cos(angle)-.673*depth,221-.673*radius*Math.cos(angle)-.74*depth,z+radius*Math.sin(angle));
  const dishRing=(r,d)=>Array.from({length:36},(_,i)=>radial(r,Math.PI*i/18,d));
  const surfaces=[[1,-4],[9,-2.9],[18,1.5],[18,2.6],[16.8,2.5],[9,-.1],[1,-1.5]];
  solid++;let previous=null;
  for(const [i,[r,d]] of surfaces.entries()){const row=dishRing(r,d);
   if(previous)for(let j=0;j<row.length;j++)quad(previous[j],previous[(j+1)%36],row[(j+1)%36],row[j],['','#514c43','#5a5954','#ab9164','#857355','#4e5457','#424a50'][i],g);
   previous=row;
  }
  const support=(a,b,width,c)=>{
   const u=unNormal(b.map((v,i)=>v-a[i])),axis=unNormal([u[1],-u[0],0]),v=[u[1]*axis[2]-u[2]*axis[1],u[2]*axis[0]-u[0]*axis[2],u[0]*axis[1]-u[1]*axis[0]];
   const ring=p=>Array.from({length:6},(_,i)=>p.map((n,k)=>n+width*(axis[k]*Math.cos(i*Math.PI/3)+v[k]*Math.sin(i*Math.PI/3))));
   loft([ring(a),ring(b)],[c],g);
  };
  for(const sign of [-1,1])support(pt(307,237,z+sign*2.5),radial(8,sign*Math.PI/2,-3),2,'#55514b');
  support(radial(0,0,-2),radial(0,0,8),.85,'#ad9665');
  // Shallow flutes on the unseen reflector back stop inside the drawn rim.
  for(let i=0;i<8;i++){
   const a=i*Math.PI/4;
   support(radial(3.0,a,-3.85),radial(9,a,-3.15),.5,'#736b57');
   support(radial(9,a,-3.15),radial(16.7,a,.55),.54,'#716854');
  }
  tagFitting(start,'dish','aftdeck');
 }
 aftDish();
 for(const [a,b,cx,baseY,start,tip,w] of [[714,851,797,300,772,841,23],[847,949,889,322,875,936,20],[944,1049,977,344,959,1029,17]]){
  const first=out.length,level=baseY-19,foot=baseY+7;
  const wAt=x=>palW(x)*.87*at([[a,.77],[a+9,.94],[a+20,1],[cx+5,1],[b-18,.83],[b-6,.60],[b,.49]],x);
  const ledge=cx===797?[[a,279.5],[720,283],[726,283],[731,279.4],[811,279.4],[820,282.5],[843,300],[b,300]]:
   cx===889?[[a,300.8],[866,300.8],[872,302.2],[881,301.1],[906,301.1],[911,304],[923,306.6],[940,322],[b,322]]:
   [[a,322.4],[964,322.4],[969,324],[977,322],[994,322],[1001,323],[1009,329],[1019,331.7],[1042,331.7],[b,332]];
  // The drawn gun masks the sloped end of its platform. Trace that end from the
  // dark roof on either side of the barrel rather than extruding the barrel shadow.
  const roof=x=>Math.max(at(ledge,x),sky(x));
  band(a,b,roof,foot,wAt,4.5,2,ledge.map(q=>q[0]));
  const skin=(x,u)=>{const h=roof(x),w=wAt(x),fall=Math.min(Math.max(4.5,w*.145),(foot-h)*.43);
   return h+at([[0,0],[.09,0],[.76,fall*.42],[1,fall]],Math.abs(u));};
  const gunNumber=cx===797?'Upper':cx===889?'Middle':'Lower',batteryTitle=gunNumber+' forecastle gun platform';
  // The side elevation fixes both the crown and sloping forward face. The plan
  // resolves its returns as an eight-sided emplacement with two access shoulders.
  const terraceSkin=(x,z)=>skin(x,Math.abs(z)/wAt(x));
  for(let i=first;i<out.length;i++){
   const f=out[i];if(f.paint||!['#464e59','#4a5059','#393e47'].includes(f.color))continue;
   const z=Math.abs((f.p[0][2]+f.p[1][2]+f.p[2][2])/3)/wAt(f.p[0][0]);
   foreMetal(f,z<.20?.82:z<.74?1.02:1.26,2);
  }
  foreTag(first,batteryTitle);
  const platen=gunNumber==='Upper'?24.3:gunNumber==='Middle'?21.4:18.6;
  const disk=(r,y,shade)=>{const poly=Array.from({length:32},(_,i)=>[cx+r*Math.cos(i*Math.PI/16),r*.91*Math.sin(i*Math.PI/16)]);
   forePolygon(poly,(x,z)=>Math.min(terraceSkin(x,z)-.04,baseY-17),y,shade,'finGallery',batteryTitle,false,'#4c4639');};
  // Concentric races are separate flat annuli set into the turret terrace.
  disk(platen+.9,1.22,'#2a292a');disk(platen,1.56,'#8c7656');disk(platen-1.25,1.77,.77);
  for(const sg of [-1,1]){
   const label=gunNumber+' forecastle service platform';
   const uAt=(x,k)=>wAt(x)*k*sg;
   const shoulder=[[a+6,.38],[a+13,.32],[cx-13,.38],[cx+14,.43],[b-16,.32],[b-8,.42],
     [b-14,.83],[b-29,.91],[a+18,.91],[a+6,.74]].map(([x,v])=>[x,uAt(x,v)]);
   forePolygon(shoulder,terraceSkin,.62,1.21,'finGallery',label,true,'#2d2f31',3);
   // Inboard companionway and a clipped bronze sill, spaced clear of the barbette.
   const hx=a+(cx-a)*.44,cz=uAt(hx,.54),rx=Math.min(9,(cx-a)*.13),rz=Math.min(5.6,wAt(hx)*.095);
   forePolygon(foreChamfer(hx,cz,rx,rz,2.4),terraceSkin,1.12,'#817155','finGallery',label,true,'#302e29');
   forePolygon(foreChamfer(hx,cz,rx-1.35,rz-1.05,1.6),terraceSkin,1.39,.53,'finGallery',label,true);
   for(let j=-2;j<=2;j++)forePolygon(foreChamfer(hx+j*rx*.31,cz,.49,rz-1.7,.3),terraceSkin,1.82,'#7a7567','finGallery',label,true);
   for(const k of [.78,.82])foreBand(a+15,b-17,terraceSkin,x=>uAt(x,k),x=>uAt(x,k+.013),1.05,k<.80?'#807054':'#282b31','finGallery',label,true,'#444044');
  }
  // The closed terrace is a removable shell. Its beveled return and sister
  // ribs below visibly register it to the next gallery when inspected in place.
  const rim=[];
  for(let x=a+3;x<b-2;x=Math.min(x+5,b-2.5)){
   const w=wAt(x);
   if(sky(x)<foot-1)rim.push([pt(x,foot-.4,-w*.97),pt(x,foot-.4,w*.97),pt(x,foot+1.4,w*.97),
    pt(x,foot+4.2,w*.82),pt(x,foot+4.2,-w*.82),pt(x,foot+1.4,-w*.97)]);
   if(x===b-2.5)break;
  }
  loft(rim,['#46484a','#7c6a49','#524f46','#353a41','#544e42','#7c6a49'],'finGallery');
  for(const x of [a+(b-a)*.26,a+(b-a)*.52,a+(b-a)*.75]){
   if(sky(x)>=foot-2)continue;
   const w=wAt(x)*.79;
   const support=x=>[pt(x,foot+3.8,-w),pt(x,foot+3.8,w),pt(x,foot+5.1,w-.9),
    pt(x,foot+7.1,w*.72),pt(x,foot+7.1,-w*.72),pt(x,foot+5.1,-w+.9)];
   loft([support(x-1.7),support(x+1.7)],['#504e44','#786a4e','#514c42','#4b4b47','#514c42','#786a4e'],'finGallery');
  }
  deckTurret(cx,level+1,tip,0,w/20);
  for(const sg of [-1,1])for(let x=a+15;x<b-9;x+=12){const edge=xx=>[[-.016,-.48],[.016,-.48],[.016,.75],[-.016,.75]].map(([du,dy])=>{
    const u=.75/.87+du;return pt(xx,skin(xx,u)+dy,sg*wAt(xx)*u);});
   loft([edge(x),edge(x+2.6)],['#8b7957','#615947','#534f46','#635d4e'],'finTurret');}
  tagFitting(first,cx===797?'battery-aft':cx===889?'battery-mid':'battery-fore','battery');
 }
 // Engaged end windows sit on physical end walls. Vertical lamps are recessed behind dark pointed frames.
 function endArc(x,y,z,w,h,sg){
  const P=(yy,zz,off)=>pt(x+sg*off,yy,zz);const polygon=(verts,col,off)=>{for(let j=1;j<verts.length-1;j++)face(P(...verts[0],off),P(...verts[j],off),P(...verts[j+1],off),col,'finArc');};
  polygon([[y+h,z-w],[y+h,z+w],[y+h*.32,z+w],[y,z],[y+h*.32,z-w]],'#927c53',.18);
  polygon([[y+h-.7,z-w+.6],[y+h-.7,z+w-.6],[y+h*.36,z+w-.6],[y+1,z],[y+h*.36,z-w+.6]],'#282d33',.29);
  polygon([[y+h-1.2,z-w+1.2],[y+h-1.2,z+w-1.2],[y+h*.42,z+w-1.2],[y+2,z],[y+h*.42,z-w+1.2]],'#a68b52',.39);
 }
 for(const [x,y,w,h,sg] of [[414,235,46,10,1],[551,228,52,10,1],[714,307,59,9,1],[323,238,40,9,-1],[851,303,44,9,1],[949,328,31,7.5,1]]){
const endFirst=out.length;
   const line=palW(x);box(x-.5,x+.5,y-2,y+h+2,-Math.min(w+4,line),Math.min(w+4,line),'#4b4540','finEnd');
  for(let z=-w+4;z<=w-3;z+=8)endArc(x+sg*.5,y,z,2.3,h,sg);
finMarkObject(out,endFirst,{414:'Augur tower foundation',551:'Bridge foundation',714:'Upper cathedral gallery',323:'Dish terrace',851:'Upper forecastle gun platform',949:'Middle forecastle gun platform'}[x]);
  }
 for(const f of out){
  if(f.group!=='finGallery'||f.paint||f.assembly||f.section)continue;
  const x=f.p.reduce((sum,v)=>sum+v[0],0)/3;
  if(x<714||x>1051)continue;
  if(['#464e59','#4a5059','#393e47'].includes(f.color))foreMetal(f,.85,2);
 }

 // The original supplies the level dorsal outline between the battery and sail roots.
 // The depth of the service walks, the interlocking plate joints and roof camber are reconstructed.
 const deckY=x=>at([[224,354],[344,353],[1150,352],[1350,352],[1440,364]],x);
 const settle=x=>at([[515,0],[590,1],[1260,1],[1338,0]],x);
 const crown=x=>at([[231,0],[318,-4],[515,-7],[915,-7],[1048,0],[1338,0]],x);
 const substrate=13;
 // Sink the previous flat structural plate just beneath the new closed armor courses.
 // The upper shoulder moves with the skin and blends back into the original side below.
 for(let i=0;i<out.length;i++){
  const tr=out[i];if(!['armor','plates'].includes(tr.group))continue;
  if(tr.p.every(p=>p[0]<515||p[0]>1440||Math.abs(FOOT-p[1]-deckY(p[0]))>29))continue;
  out[i]={...tr,p:tr.p.map(([x,h,z])=>{
   const dy=FOOT-h-deckY(x),f=amt(1-Math.max(0,dy)/29,0,1)*settle(x);
   return Math.abs(dy)<29?[x,h-substrate*f,z]:[x,h,z];
  })};
 }
 // Each bay has a central crown, sloping armor, a sunken working strip, and a raised sheer strake.
 // Generate each longitudinal plate as its own beveled solid; seams reveal the continuous bed.
 const sections=[231,317,411,515,602,711,807,899,984,1050,1130,1214,1299,1338];
 const stations=[0,.16,.28,.48,.60,.64,.685,.74,.78];
 const falls=[0,0,2.1,4.8,6.3,7.8,7.8,2.2,1.4],camber=stations.map((u,j)=>[u,falls[j]]);
 const skin=['#464d56','#424854','#4e535b','#414852','#303740','#242b32','#4e5357','#605d52'];
 const topY=(x,u)=>deckY(x)+crown(x)*(1-u)+settle(x)*at(camber,u)+3.0*amt((x-1046)/10,0,1)*amt((1324-x)/22,0,1)*amt((.48-u)/.23,0,1);
 const surface=(x,u,sg,offset=0)=>pt(x,topY(x,u)+offset,sg*half(x)*u);
 function course(a,b,u0,u1,sg,col,g){
  if(u1<=u0)return;
  const cross=x=>[surface(x,u0,sg),surface(x,u1,sg),surface(x,u1,sg,2.3),surface(x,u0,sg,2.3)];
  const inset=.55,capRow=(x,dy)=>cross(x).map((p,i)=>[p[0],p[1]-(i<2?dy:0),p[2]]);
  const rows=[capRow(a,1),cross(a+inset)];
  for(let x=a+10;x<b-2;x+=10)rows.push(cross(x));
  rows.push(cross(b-inset),capRow(b,1));
  const start=out.length;loft(rows,[col,'#303339','#23272b','#353b40'],g);
  if(a>=710){const name=a<849?'After weather deck':a<1050?'Middle weather deck':'Forward weather deck';
   foreTag(start,name);
  }
  for(let i=start;i<out.length;i++)if(out[i].color===col)foreMetal(out[i],.85+.28*(1-u0)+.17*Math.cos(a*.08+u0*7),1+Math.floor(u0*6));
 }
 for(const sg of [-1,1]){
  // Closed structural substrate in the narrow separation between adjacent plates.
  const bed=[];for(let x=231;x<=1338;x=Math.min(x+12,1338)){
   const w=half(x)*.78,y=deckY(x);
   bed.push([pt(x,topY(x,0)+2.0,0),pt(x,topY(x,.64)+2.0,sg*w*.64/.78),pt(x,topY(x,.78)+2.0,sg*w),pt(x,y+4+substrate*settle(x),sg*w),pt(x,y+4+substrate*settle(x),0)]);
   if(x===1338)break;
  }
  loft(bed,['#2b3036','#2b3036','#3a414a','#414750','#363942'],'finDeck');
  for(let i=0;i<sections.length-1;i++)for(let j=0;j<stations.length-1;j++){
   // The outer plate courses lap past the joints of the central crown.
   const shift=j>=2&&j<=4?12:0;
   const a=sections[i]+(i?shift:0)+.55,b=sections[i+1]+(i===sections.length-2?0:shift)-.55;
   const hitStart=out.length;course(a,b,stations[j],stations[j+1],sg,skin[j],'finDeck');
   finMarkObject(out,hitStart,'/ '+['inboard crown plate','crown plate','inner deck plate','middle deck plate','outer deck plate','service walk','shoulder bevel','sheer strake'][j]+' '+(i+1));
  }
  // Paired recessed ventilation grilles occupy four shoulder plates. Their hoods are
  // low enough to sit below the forecastle ridge, with louver blades grounded in the frame.
  for(const [start,end,v0,v1] of [[777,829,.51,.61],[917,962,.45,.58],[1067,1120,.31,.51],[1177,1230,.31,.51]]){
const ventFaces=out.length;
    const ventStart=out.length;
   const ring=(x,cut,drop)=>[surface(x,v0+cut,sg,drop),surface(x,v1-cut,sg,drop)];
   const footprint=(a,b,inset,dy)=>[[a,.033],[a+5,0],[b-5,0],[b,.033]].map(([x,cut])=>ring(x,cut+inset,dy));
   const rims=footprint(start,end,0,-1.9),backs=footprint(start,end,0,.35),well=footprint(start+2,end-2,.014,-.5);
   const outline=rows=>[...rows.map(r=>r[0]),...rows.map(r=>r[1]).reverse()];
   const A=outline(rims),B=outline(backs),C=outline(well);solid++;
   for(let j=0;j<A.length;j++){const next=(j+1)%A.length;
    quad(B[j],B[next],A[next],A[j],'#414648','finDeck');
    quad(A[j],A[next],C[next],C[j],'#676252','finDeck');
   }
   for(let k=1;k<well.length;k++)quad(well[k-1][0],well[k-1][1],well[k][1],well[k][0],'#20262b','finDeck');
   for(let x=start+8;x<end-6;x+=7){
    const b0=surface(x,v0+.017,sg,-.7),b1=surface(x,v1-.017,sg,-.7);
    const a0=surface(x+3,v0+.017,sg,-1.85),a1=surface(x+3,v1-.017,sg,-1.85);
    const c0=surface(x+3.3,v0+.017,sg,-.6),c1=surface(x+3.3,v1-.017,sg,-.6);
    loft([[b0,a0,c0],[b1,a1,c1]],['#626360','#383c40','#262b30'],'finDeck');
   }
finMarkObject(out,ventFaces,'/ deck ventilation grille '+([777,917,1067,1177].indexOf(start)+1));
    foreTag(ventStart,'Forecastle ventilator '+([777,917,1067,1177].indexOf(start)+1),true);
  }
  // Shoulders grow out of the base of each terrace rather than hanging from its eaves.
  for(const x of [327,405,490,594,690,790,888,968]){
   const w=palW(x),outside=Math.min(w+16,half(x)*.69),deck=topY(x,outside/half(x));
   const root=sg*(w-3),toe=sg*outside,h=deckY(x)-19;
   const row=xx=>[pt(xx,h,root),pt(xx,h+4,sg*(w+2)),pt(xx,deck-2,toe),pt(xx,deck+.8,toe),pt(xx,deck+.8,root)];
const heel=out.length;
    loft([x,x+5.2].map(row),['#5c5548','#514c43','#8b7650','#363a3e','#414047'],'finButtress');
finMarkObject(out,heel,'/ gallery shoulder buttress '+([327,405,490,594,690,790,888,968].indexOf(x)+1));
   }
 }
 // Three armored hatches are set below the drawn sheer line on a separate
 // longitudinal coaming. Each has two hinged leaves and a continuous gutter.
 for(const [a,b,index] of [[1053,1130,0],[1133,1213,1],[1216,1304,2]]){
  const title=['Aft','Middle','Forward'][index]+' weather-deck hatch',cx=(a+b)/2;
  const hw=x=>Math.min(half(x)*.286,34.5),actual=(x,z)=>topY(x,Math.abs(z)/half(x)),rx=(b-a)/2;
  const width=hw(cx),outline=foreChamfer(cx,0,rx,width,10);
  forePolygon(outline,actual,.72,.51,'finDeck',title,false,'#27282a',5);
  // The top edge of the original side view requires a flush installation. The
  // higher centre seam and the bevels show how the paired covers open in plan.
  const datum=x=>deckY(x)-.18;
  for(const sg of [-1,1]){
   const s=(x,z)=>datum(x)+Math.abs(z)/width*1.55;
   const path=[[a+1,3.6],[a+8,1.15],[b-9,1.15],[b-1,5.3],[b-6,width-5.5],[b-13,width-1.1],[a+13,width-1.1],[a+5,width-7.2]].map(([x,z])=>[x,sg*z]);
   forePolygon(path,(x,z)=>s(x,z)+2.2,2.58,index===1?1.46:1.38,'finDeck',title,false,'#827353',index+2);
   const margin=width*.15+.8;
   // A pressed stiffening panel returns into each leaf. The dark rebate below
   // the bevel and two hinge bosses keep the individual covers legible in plan.
   const rib=[[a+9,margin+1.6],[a+15,margin],[b-17,margin],[b-10,margin+3.3],[b-15,width-9.7],[b-20,width-8.8],[a+20,width-8.8],[a+12,width-11.2]].map(([x,z])=>[x,sg*z]);
   forePolygon(rib,(x,z)=>s(x,z)-.55,.46,'#332f30','finDeck',title,false,'#5a4f3f');
   const inset=rib.map(([x,z])=>[mix(cx,x,.958),mix(sg*width*.48,z,.86)]);
   forePolygon(inset,(x,z)=>s(x,z)-.74,.64,index===1?1.22:1.07,'finDeck',title,false,'#645c4d',index+3);
   const rise=(x,z)=>s(x,z)-.94;
   foreBand(a+7,b-8,rise,sg*1.8,sg*3.05,.35,'#89734e','finDeck',title,false,'#4c4639');
   for(const xx of [a+14,b-15]){
    const z=sg*(width-4.1);
    forePolygon(foreChamfer(xx,z,3.5,2.8,.85),(x,z)=>s(x,z)-.5,.82,'#75674e','finDeck',title,false,'#3d382e');
    forePolygon(foreChamfer(xx,z,2.75,.98,.45),(x,z)=>s(x,z)-.6,1.18,'#353537','finDeck',title,false);
   }
   foreBand(a+15,b-15,(x,z)=>s(x,z)-.46,sg*(width*.57),sg*(width*.57+.83),.1,'#3d3b3b','finDeck',title,false,'#3d3b3b');
  }
 }
 // Axial shaft cross-sections follow the calibrated upper and lower ink edges; widths are transverse design choices.
 function opaque(x,y){return tex[((Math.round(y)-79)*1956+Math.round(x)+20)*4+3]>80;}
 function rangeAt(x,y0,y1,anchor){let best=null;for(let y=y0;y<=y1;){if(!opaque(x,y)){y++;continue;}const a=y;while(y<=y1&&opaque(x,y))y++;const b=y-1,d=Math.max(0,a-anchor,anchor-b);if(!best||d<best[2]||(d===best[2]&&b-a>best[1]-best[0]))best=[a,b,d];}return best;}
 const shaftFirst=out.length,shaft=[];
 for(let x=1664;x<=1910;x+=2){const r=rangeAt(x,x<1689?408:398,x<1689?444:453,425);if(!r||r[2]>13)continue;
  const [a,b]=r,hh=Math.max(1,b-a+.6),w=at([[1664,30],[1750,29],[1778,17],[1878,14],[1910,9]],x),e=hh*.14;
  shaft.push([pt(x,a,-w*.69),pt(x,a,w*.69),pt(x,a+e,w),pt(x,b-e,w),pt(x,b,w*.69),pt(x,b,-w*.69),pt(x,b-e,-w),pt(x,a+e,-w)]);}
 loft(shaft,['#435060','#526072','#323946','#424853','#29303a','#37404d','#303943','#526073'],'spar',[2,6]);
 // Carry the cross-section and drawn longitudinal channels round the dorsal
 // facets of the square barrel. Each UV sits inside that same x-station's ink
 // on the original tube, so the actual wider breech and muzzle remain legible.
 for(let i=shaftFirst;i<out.length;i++){
  const f=out[i];
  if(f.paint||!f.p.every(p=>p[0]>=1695))continue;
  const topFace=f.p.every(p=>FOOT-p[1]<427);
  if(!topFace)continue;
  f.uv=f.p.map(([x,h,z])=>{
   const station=amt(x,1696,1907.5),vertical=rangeAt(station,398,453,425);
   if(!vertical)return [station+20,425-79];
   const w=at([[1664,30],[1750,29],[1778,17],[1878,14],[1910,9]],station);
   // The authored top quad crosses the keel plane before the final
   // mirror pass. Signed UVs preserve the centerline value when clipped.
   const v=amt(z/Math.max(1,w),-1,1);
   return [station+20,mix(vertical[0]+1.8,vertical[1]-2.1,.16+.83*v)-79];
  });
  f.paint=true;f.light=1.04;
 }

 // Map the crown to the real hull and gun case. Their profile varies with the
 // hull form and cheek build. Intersect only these existing skin triangles,
 // using the same drawing coordinates as the broadside master.
 const foreCapSources=out.filter(f=>['armor','plates','spar'].includes(f.group)&&Math.max(...f.p.map(v=>v[0]))>=1327&&Math.min(...f.p.map(v=>v[0]))<=1690);
 const capBins=new Map();
 for(const f of foreCapSources){
  const [a,b,c]=f.p,u=b[0]-a[0],v=b[2]-a[2],j=c[0]-a[0],k=c[2]-a[2],d=u*k-v*j;if(Math.abs(d)<.001)continue;
  for(let bin=Math.floor(Math.min(a[0],b[0],c[0])/20);bin<=Math.floor(Math.max(a[0],b[0],c[0])/20);bin++){
   if(!capBins.has(bin))capBins.set(bin,[]);capBins.get(bin).push([a,u,v,j,k,1/d,b[1]-a[1],c[1]-a[1]]);
  }
 }
 function foreCapY(x,z){
  let h=-Infinity;
  for(const [a,u,v,j,k,id,hy,hz] of capBins.get(Math.floor(x/20))||[]){
   const dx=x-a[0],dz=z-a[2],b=(dx*k-dz*j)*id,c=(u*dz-v*dx)*id;
   if(b>=-.0001&&c>=-.0001&&b+c<=1.0001)h=Math.max(h,a[1]+b*hy+c*hz);
  }
  return Number.isFinite(h)?FOOT-h:at([[1335,353],[1366,354],[1442,367],[1480,379],[1690,386]],x);
 }
 const foreTop=(x,z)=>foreCapY(x,z)-.27;
 // Unbroken moulded shoulder from the last gallery to the lion. Narrow
 // wing walks join the sloping plates, their two outside edges follow the sheer.
 for(const [a,b,i] of [[716,804,0],[808,904,1],[909,989,2],[994,1050,3],[1054,1130,4],[1134,1213,5],[1217,1304,6],[1308,1335,7]]){
  const crownName=['After','Middle','Forward'][i<2?0:i<5?1:2]+' weather deck';
  const worldSkin=(x,z)=>topY(x,Math.abs(z)/half(x));
  for(const sg of [-1,1]){
   const walk='Forecastle side passage';
   const sAt=(x,t)=>sg*t*half(x);
   foreBand(a,b,worldSkin,x=>sAt(x,.588),x=>sAt(x,.623),.53,.66,'finDeck',walk,true,'#373638',4);
   foreBand(a+1,b-.8,worldSkin,x=>sAt(x,.696),x=>sAt(x,.708),.49,'#665a47','finDeck',walk,true,'#373638');
   for(let x=a+5;x<b-4;x+=8)foreBand(x,x+.65,worldSkin,xx=>sAt(xx,.588),xx=>sAt(xx,.623),.65,'#464544','finDeck',walk,true,'#333539');
   if(i>=4&&i<=6){
    // Grip plates either side of the hatch leaves, clear of ventilation trunks.
    const s0=.207,s1=.288;
    foreBand(a+4,b-3,worldSkin,x=>sAt(x,s0),x=>sAt(x,s1),.57,1.29,'finDeck',crownName,false,'#3b3a38',3);
    for(const xx of [a+13,b-13])foreBand(xx,xx+1.22,worldSkin,x=>sAt(x,s0+.006),x=>sAt(x,s1-.009),.69,'#8b7958','finDeck',crownName,false);
   }
  }
 }
 // The end of the galleries and the sail-root shelf enclose three interlocking
 // roof shields. Their centre ridge sets the broadside height; the outer plates
 // fall progressively as they enter the narrower cheeks.
 const taperBeam=x=>Math.min(half(x)*.76,at([[1329,84],[1385,75],[1435,67],[1484,43]],x));
 const axialWidth=x=>at([[1317,7.5],[1336,12],[1376,16],[1420,13.4],[1456,12.2],[1484,6.5]],x);
 const shoulderName='Prow shoulder armor';
 for(const f of foreCapSources){
  if(f.group!=='armor'||f.paint||f.p.some(p=>p[0]<1322||p[0]>1501))continue;
  if(f.color==='#303944'){foreMetal(f,.68,2);f.inspectKey=foreId(shoulderName);f.inspectLabel=shoulderName;f.pickName=shoulderName;}
 }
 // Form each raked shoulder shield on a continuous local datum. Joints angle
 // forward along the outboard edge, following the rake of the adjacent relief.
 for(const sg of [-1,1])for(const [aa,bb,i] of [[1333,1374,0],[1375,1421,1],[1422,1480.6,2]]){
  const rows=[],head=x=>x===1333?0:x>1470?0:13;
  for(let x=aa;x<=bb;x=Math.min(bb,x+4)){
   const inner=axialWidth(x)+1.4,outer=taperBeam(x),k=(x-aa)/(bb-aa),rake=mix(head(aa),head(bb),k);
   const coords=[[x,.0,1.25],[x+rake*.04,.055,1.75],[x+rake*.61,.62,1.0],[x+rake*.92,.935,.41],[x+rake,.996,.16]];
   rows.push(coords.map(([xx,t,rise])=>{const z=sg*mix(inner,outer,t);return pt(xx,foreTop(xx,z)-rise,z);}));
   if(x===bb)break;
  }
  const start=out.length;solid++;
  for(let j=1;j<rows.length;j++){const prev=rows[j-1],r=rows[j];
   for(let k=0;k<4;k++){const q=out.length;quad(prev[k],r[k],r[k+1],prev[k+1],k===0?'#6a6050':'#3e4043','finDeck');if(k>0){const light=[1,1.10,.86,.69][k]+.06*i;foreMetal(out[q],light,i);foreMetal(out[q+1],light,i);}}
   const under=p=>[p[0],p[1]-2.55,p[2]];
   for(const k of [0,4])quad(prev[k],r[k],under(r[k]),under(prev[k]),'#3a3938','finDeck');
   for(let k=0;k<4;k++)quad(under(prev[k]),under(r[k]),under(r[k+1]),under(prev[k+1]),'#303136','finDeck');
  }
  for(const r of [rows[0],rows.at(-1)])for(let k=0;k<4;k++){const p=r[k],q=r[k+1];quad(p,q,[q[0],q[1]-2.55,q[2]],[p[0],p[1]-2.55,p[2]],'#4d4943','finDeck');}
  foreTag(start,shoulderName,true);
 }
 for(const sg of [-1,1]){
  const inner=x=>sg*.04,middle=x=>sg*(axialWidth(x)*.80),outer=x=>sg*axialWidth(x);
  foreBand(1333,1483,foreTop,inner,middle,2.1,1.48,'finDeck','Prow centerline spine',false,'#41403b',2);
  foreBand(1333,1483,foreTop,middle,outer,1.33,'#726449','finDeck','Prow centerline spine',false,'#423c33');
 }
 // Raised center rib and paired steel inspection covers on the axial casting.
 // Real longitudinal rails terminate before its existing collar, inside the sails.
 const gunStart=out.length,gunRoof='Axial gun receiver cover';
 for(const [a,b,i] of [[1478,1504,0],[1505.1,1551,1],[1552.1,1594,2],[1595.2,1633.4,3],[1634.5,1667,4],[1668,1688,5]]){
  const width=x=>Math.min(24.8,at([[1478,27],[1562,29],[1623,26.4],[1655,24.7],[1689,15.3]],x));
  for(const sg of [-1,1]){
   const za=x=>sg*(i%2?1.5:.75),zb=x=>sg*width(x)*.83;
   foreBand(a,b,foreTop,za,zb,.85,1.10+i%3*.12,'artGun',gunRoof,false,'#3c3c3e',i+2);
   foreBand(a+2,b-3,foreTop,x=>sg*width(x)*.84,x=>sg*width(x),1.33,.67,'artGun',gunRoof,false,'#282b2d',i+1);
   for(const x of [a+3.9,b-4.6])foreBand(x,x+1.1,foreTop,xx=>sg*width(xx)*.875,xx=>sg*width(xx)*.975,1.55,'#817150','artGun',gunRoof,false,'#393b35');
  }
 }
 for(let i=gunStart;i<out.length;i++){out[i].section='lion';out[i].assembly='axial-gun';}

 function cheekPlate(x0,x1,topY,bottomLimit,refY,inner,outer,g,col,step=2){
  for(const sg of [-1,1]){let rows=[];const done=()=>{if(rows.length>1)loft(rows,[col,'#665942',col,'#37383a'],g,[1,3]);rows=[];};
   for(let x=x0;x<=x1;x+=step){const a=Math.ceil(topY(x)),b=Math.floor(bottomLimit(x));const r=rangeAt(x,a,b,refY(x));
    if(!r||r[1]<=r[0]||r[2]>13){done();continue;}const zi=inner(x)*sg,zo=outer(x)*sg;
    rows.push([pt(x,r[0],zi),pt(x,r[0],zo),pt(x,r[1]+.4,zo),pt(x,r[1]+.4,zi)]);}
   done();}
 }
 // The stern grille and bay IV share a recessed mounting web. It ends behind IV and leaves its keel-side clearance open.
 cheekPlate(210,374,x=>at([[210,562],[250,571],[342,576],[374,581]],x),()=>645,()=>604,x=>half(x)*.44,x=>half(x)*.58,'finUnderPlate','#333943');
 // Lower flange and terminal hook of IV, and the two dorsal aft eaves seated against the upper housing.
 const groupIV=out.filter(t=>t.group==='unBayIV'&&t.p.some(p=>p[0]<535)),outsideIV=Math.max(1,...groupIV.flatMap(t=>t.p.map(p=>Math.abs(p[2]))));
 const ivFlangeStart=out.length;
 cheekPlate(365,516,()=>617,()=>649,()=>624,()=>outsideIV-13,()=>outsideIV-.7,'finUnderPlate','#4c4437');
 for(let i=ivFlangeStart;i<out.length;i++)out[i].assembly='bay-iv';
 cheekPlate(84,222,x=>at([[84,300],[130,295],[163,303],[222,329]],x),x=>at([[84,313],[128,323],[159,348],[199,368],[222,351]],x),x=>at([[84,308],[135,311],[180,340],[222,346]],x),x=>Math.max(1,half(Math.max(120,x))*.30),x=>Math.max(8,half(Math.max(120,x))*.63),'finAftEave','#3f444e');

 // Each numbered bay carries its own return flange on two shallow webs. The keel corridor remains clear.
 const ivWebStart=out.length;
 for(const x of [401,474])for(const sg of [-1,1]){
  const inboard=(outsideIV-15)*sg,outboard=(outsideIV-4)*sg;
  loft([x-4,x+4].map(xx=>[pt(xx,601,inboard),pt(xx,602,outboard),pt(xx,626,outboard),pt(xx,624,inboard)]),['#393c47','#4c4a45','#343740','#43424a'],'finKeelWeb');
 }
 for(let i=ivWebStart;i<out.length;i++)out[i].assembly='bay-iv';
 // Port and starboard cargo-pod rims follow the illustrated tilted lip. They land on the existing pod skin.
 cheekPlate(1124,1272,x=>at([[1124,593],[1160,609],[1220,627],[1240,631],[1272,601]],x),()=>660,x=>at([[1124,610],[1225,649],[1245,646],[1272,616]],x),x=>half(x)*.66-9,x=>half(x)*.66+1,'pod','#796247');
 // Inboard bracket for the ventral fin and the swept cargo brace, behind the corresponding side fitting.
 cheekPlate(1050,1094,x=>at([[1050,570],[1064,574],[1094,564]],x),()=>651,x=>at([[1050,618],[1064,622],[1094,592]],x),x=>half(x)*.79-7,x=>half(x)*.79+.4,'fin','#394351');
 // The narrow raked prong hangs from this fin's lower seam; its sharp point is separately visible on the broadside.
 cheekPlate(1055,1094,x=>at([[1055,642],[1062,636],[1074,622],[1082,616],[1094,603]],x),()=>652,x=>at([[1055,647],[1062,644],[1074,634],[1082,624],[1094,613]],x),x=>half(x)*.79-5,x=>half(x)*.79+1.3,'fin','#414a52',1);
 for(const sg of [-1,1])for(const x of [1057,1075,1085]){const z=half(x)*.79;
  box(x-1.5,x+1.5,555,582,Math.min(sg*(z-11),sg*z),Math.max(sg*(z-11),sg*z),'#363e48','fin');}
 cheekPlate(1263,1326,x=>at([[1263,590],[1292,564],[1326,541]],x),x=>at([[1263,608],[1283,597],[1326,557]],x),x=>at([[1263,599],[1290,580],[1326,548]],x),x=>half(x)*.67-4,x=>half(x)*.67+3,'unBrace','#796c4c');




 // Both rows follow the drawing in X/Y. Depth places the paired rails on the
 // shoulders of the prow and then follows the narrower axial receiver forward.
 const upperRail=[
  [1329,351.3,359.8],[1335,351.2,360.2],[1339.0,348.25,360.6],[1352,347.9,361],
  [1448,347.9,360.9],[1458,347.9,361.2],[1463,347.95,363.4],
  [1468,347.95,369.7],[1475,348.1,378.9],[1480.5,351.8,384.2],
  [1484.7,365.6,387.5],[1489,366.2,388.1],[1530,366.8,388.1],[1600,366.8,388.0],
  [1637,366.8,387.7],[1660,367.5,387.1],[1672,368.2,384.6],
  [1699,369.0,375.1],[1710,366.8,371.4],[1722,361.7,363.5]
 ];
 const lowerRail=[
  [1301,505.1,512],[1310,505.5,529],[1328,506.1,556.7],
  [1333,506.2,559.7],[1410,506.2,559.8],[1520,505.5,559.9],
  [1592,505.5,559.5],[1604,505.4,558.6],[1612,504.4,558],
  [1619,497.2,557],[1622,493,556.6],[1631,492.7,555.4],
  [1640,498,550.5],[1647,503,543],[1657,511.2,534.1],
  [1666,518.0,525],[1669,520.2,522.8]
 ];
 function railWall(x,upper){
  if(!upper)return half(Math.min(x,1640))*.995+3;
  const shoulder=half(x)*.93;
  if(x<=1462)return shoulder;
  const casing=at([[1488,42.3],[1500,43.5],[1550,42.8],[1600,36.5],[1640,30],[1660,26],[1700,18.5],[1722,16]],x);
  return mix(shoulder,casing,amt((x-1462)/37,0,1));
 }
 const gilt=['#40332b','#8f6c40','#bd985a','#b38c4d','#45382b','#8c6b43','#c49b59','#665037'];
 const lens=[[0,-.10],[.045,-.54],[.34,-1],[.81,-.61],[1,.07],[.82,.67],[.47,1],[.075,.61]];
 const trim=['#4e3b2b','#a78650','#c8a363','#ad844a','#86623a','#514132','#3e352f','#524235'];
 function railRing(x,top,bottom,upper){
  const h=bottom-top,z=railWall(x,upper);
  const width=Math.min(upper?10.5:9.5,(z-2)*.7),lip=Math.min(h*.16,upper?1.3:2.3);
  return [[top+lip,z-width],[top,z-width+1.5],[top,z-1.2],[top+lip,z+.1],
   [top+h*.43,z+.55],[bottom-lip,z+.1],[bottom,z-1.2],[bottom,z-width]].map(([y,d])=>pt(x,y,d));
 }
 for(const [bank,blades] of finSailContours.entries()){
  const upper=bank===0,first=out.length,profile=upper?upperRail:lowerRail;
  const crest=profile.map(([x,y])=>[x,y]),foot=profile.map(([x,_,y])=>[x,y]);
  // Extra sections retain the beam-dependent shoulder and the small fore step.
  const stations=[...new Set([...profile.map(v=>v[0]),...Array.from(
   {length:Math.floor((profile.at(-1)[0]-profile[0][0])/5)},(_,i)=>profile[0][0]+i*5)])].sort((a,b)=>a-b);
  loft(stations.map(x=>railRing(x,at(crest,x),at(foot,x),upper)),upper?[trim[0],trim[1],'#594730',...trim.slice(3)]:trim,'rail',[3,4,5]);
  finMarkObject(out,first,'/ '+(upper?'upper':'lower')+' gravity sail rail');
  for(const [j,trace] of blades.entries()){
   const start=trace[0],end=trace.at(-1),home=(start[1]+start[2])*.5;
   const t=j/(blades.length-1),root=railWall(home,upper),rake=Math.abs(end[0]-start[0])*(upper?mix(.39,.08,t):mix(.37,.045,t));
   // Root tangs enter the rail at the side facing the drawing. The length,
   // changing width and clipped end of every vane come from its painted edges.
   const profile=detailed?finVaneProfile(trace):trace;
   const rows=profile.map(([y,left,right])=>{
    const f=(y-start[0])/(end[0]-start[0]);
    const center=upper?root-3.6+rake*f:root+1.15+rake*f;
    const halfThick=mix(upper?2.6:2.85,1.0,f)+.55*Math.sin(Math.PI*f);
    return lens.map(([u,d])=>pt(mix(left,right,u),y,center+halfThick*d));
   });
   const socket=rows[0].map(p=>[p[0],p[1]+(upper?-3.1:2.7),p[2]-(upper?0:1.6)]);
   rows.unshift(socket);
   const bladeFaces=out.length;
   loft(upper?rows:rows.reverse(),gilt,'sail',detailed?[]:[1,2,4,5,6,7]);
   if(detailed)for(let i=bladeFaces;i<out.length;i++)out[i].surfaceAudit=finSurfaceSections.sails.id;
finMarkObject(out,bladeFaces,'/ '+(upper?'upper':'lower')+' gravity sail '+(j+1));
   }
  for(let i=first;i<out.length;i++)out[i].assembly=upper?'sails-upper':'sails-lower';
 }

 for(const addDetails of galleryDetails)addDetails();
 return out;
}

