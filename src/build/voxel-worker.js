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
function finVoxelEngine(req,report=()=>{}){
 const {xyz,color,tex,style,uv,twins}=req,unit=FIN_MM*req.scale;
 const lo=[Infinity,Infinity,Infinity],hi=[-Infinity,-Infinity,-Infinity];
 for(let j=0;j<xyz.length;j++){const a=j%3;lo[a]=Math.min(lo[a],xyz[j]);hi[a]=Math.max(hi[a],xyz[j]);}
 const dims=hi.map((v,i)=>Math.max(1,Math.ceil((v-lo[i])*unit-.000012)));
 // Register the block lattice around the ship centreline even for fractional beam.
 const transverseRadius=Math.max(Math.abs(lo[2]),Math.abs(hi[2]));
 dims[2]=Math.max(1,Math.ceil(2*transverseRadius*unit-.000012));
 lo[2]=-dims[2]/(2*unit);hi[2]=-lo[2];
 if(req.partGrid){
  for(let i=0;i<3;i++){dims[i]=req.partGrid.dims[i];lo[i]=req.partGrid.lo[i];hi[i]=lo[i]+dims[i]/unit;}
 }
 const mirrorCell=req.partGrid?req.partGrid.mirror:dims[2]-1;
 const [W,H,D]=dims,nx=Math.ceil(W/16),ny=Math.ceil(H/16),nz=Math.ceil(D/16),plane=nx*nz;
 const tiles=new Array(plane*ny),active=[],N=4096,tileId=(x,y,z)=>(x>>4)+(z>>4)*nx+(y>>4)*plane,local=(x,y,z)=>(x&15)+(z&15)*16+(y&15)*256;
 const idx3=(x,y,z)=>{if(x<0||x>=W||y<0||y>=H||z<0||z>=D)return 0;const t=tiles[tileId(x,y,z)];return t?t[local(x,y,z)]&31:0;};
 const priority=[4,13,12,11,10,8,9,10,6,7],ink=style==='bold';
 function mat(r,g,b,t,art){
  const lum=.28*r+.54*g+.18*b,ch=r-b,warm=ch>Math.max(10,lum*.12)&&g>b*1.06;
  if(t===1)return 1;
  if(t===2)return lum>159?11:ink?10:9;
  if(t===3&&!art)return lum<92?8:9;
  if(t===6&&art&&warm&&lum>(ink?96:119)&&r>g*.91)return lum>164?15:14;
  if(t===4&&lum>157&&Math.max(r,g,b)-Math.min(r,g,b)<44)return lum>186?13:12;
  if(t===4&&ink&&lum<50)return 1;
  if(warm){
   if(lum<32)return 1;if(lum<53)return 6;if(lum<77)return t===4||t===5?8:6;
   if(lum<102)return 8;if(lum<133)return t===5||t===7||t===4?9:7;
   if(lum<162)return ch>57?10:9;if(lum<192)return ch>74&&ink?16:11;return ch<39?12:11;
  }
  if(lum<27)return 1;if(lum<46)return b>r+3?2:3;if(lum<65)return b>r+3?5:18;if(lum<89)return 4;if(lum<129)return 17;if(lum<174)return 11;return 13;
 }
 const lut=new Uint8Array(10*2*32768);
 function material(r,g,b,t,art){const k=(t*2+art)*32768+((r>>3)<<10)+((g>>3)<<5)+(b>>3);return lut[k]||(lut[k]=mat((r&248)+4,(g&248)+4,(b&248)+4,t,art));}
 function write(x,y,z,id,rank){
  if(req.partGrid?.reflect)z=D-1-z;
  if(x<0||y<0||z<0||x>=W||y>=H||z>=D)return;
  const ti=tileId(x,y,z);let t=tiles[ti];if(!t){tiles[ti]=t=new Uint16Array(N);active.push(ti);}
  const i=local(x,y,z),v=t[i];if((v>>5)<=rank)t[i]=id+(rank<<5);
 }
 const coords=new Float64Array(9),indices=[0,1,2];
 for(let ti=0;ti<color.length/5;ti++){
  if(twins?.[ti]===-1)continue;
  const paired=twins?.[ti]===1;
  const off=9*ti,ci=ti*5,tag=color[ci],art=color[ci+1],red=color[ci+2],green=color[ci+3],blue=color[ci+4];
  for(let z=0;z<9;z++)coords[z]=(xyz[off+z]-lo[z%3])*unit;
  const ux=coords[3]-coords[0],uy=coords[4]-coords[1],uz=coords[5]-coords[2],vx=coords[6]-coords[0],vy=coords[7]-coords[1],vz=coords[8]-coords[2];
  const ns=[uy*vz-uz*vy,uz*vx-ux*vz,ux*vy-uy*vx],abs=ns.map(Math.abs);const k=abs[0]>=abs[1]&&abs[0]>=abs[2]?0:abs[1]>=abs[2]?1:2;
  if(abs[k]<1e-10)continue;
  const i=(k+1)%3,j=(k+2)%3;
  const a=coords[i],b=coords[j],c=coords[k],a1=coords[3+i],b1=coords[3+j],a2=coords[6+i],b2=coords[6+j],du=a1-a,dv=b1-b,eu=a2-a,ev=b2-b;
  const den=du*ev-dv*eu,orient=Math.sign(den),s1=-ns[i]/ns[k],s2=-ns[j]/ns[k],span=.499*(Math.abs(s1)+Math.abs(s2));
  const fringe=.43,loU=Math.max(0,Math.floor(Math.min(a,a1,a2)-.01)),hiU=Math.min(dims[i]-1,Math.floor(Math.max(a,a1,a2)+.01));
  const loV=Math.max(0,Math.floor(Math.min(b,b1,b2)-.01)),hiV=Math.min(dims[j]-1,Math.floor(Math.max(b,b1,b2)+.01));
  const e0=fringe*(Math.abs(du)+Math.abs(dv)),e1=fringe*(Math.abs(a2-a1)+Math.abs(b2-b1)),e2=fringe*(Math.abs(eu)+Math.abs(ev));
  const mat0=material(red,green,blue,tag,0),dlo=Math.min(c,coords[3+k],coords[6+k]),dhi=Math.max(c,coords[3+k],coords[6+k]);
  const normalRank=Math.floor(2.99*abs[k]/Math.hypot(...ns)),rank=priority[tag]*8+normalRank+(art?2:0);const p=[0,0,0];
  for(let v=loV;v<=hiV;v++){const V=v+.5,db=V-b;for(let u=loU;u<=hiU;u++){
   const U=u+.5,da=U-a;
   if(orient*(du*db-dv*da)<-e0||orient*((a2-a1)*(V-b1)-(b2-b1)*(U-a1))<-e1||orient*(ev*da-eu*db)<-e2)continue;
   const depth=c+s1*da+s2*db;let za=Math.max(0,Math.min(dims[k]-1,Math.floor(Math.max(dlo,Math.min(dhi,depth-span))-.000001))),zb=Math.max(0,Math.min(dims[k]-1,Math.floor(Math.min(dhi,Math.max(dlo,depth+span))-.000001)));
   if(za>zb){const q=za;za=zb;zb=q;}
   p[i]=u;p[j]=v;p[k]=Math.max(dlo,Math.min(dhi,depth))-.5;let id=mat0;
   if(art){let x,y;if(art===2){const vb=(da*ev-db*eu)/den,vc=(du*db-dv*da)/den,ua=ti*6;let wb=Math.max(0,vb),wc=Math.max(0,vc);const sum=wb+wc;if(sum>1){wb/=sum;wc/=sum;}x=Math.max(0,Math.min(1955,Math.floor(uv[ua]+wb*(uv[ua+2]-uv[ua])+wc*(uv[ua+4]-uv[ua]))));y=Math.max(627,Math.min(tex.length/(1956*4)-1,Math.floor(uv[ua+1]+wb*(uv[ua+3]-uv[ua+1])+wc*(uv[ua+5]-uv[ua+1]))));}else{x=Math.max(0,Math.min(1955,Math.floor((p[0]+.5)/unit+lo[0]+20)));y=Math.max(0,Math.min(626,Math.floor(675-((p[1]+.5)/unit+lo[1])-79)));}const t=(y*1956+x)*4;if(tex[t+3]<67)continue;
    id=material(tex[t],tex[t+1],tex[t+2],tag,1);
   }
   for(let z=za;z<=zb;z++){p[k]=z;write(p[0],p[1],p[2],id,rank);if(paired)write(p[0],p[1],mirrorCell-p[2],id,rank);}
  }}
 }
 report('Finding the exterior shell');
 for(const ti of active){const old=tiles[ti],next=new Uint8Array(N);for(let i=0;i<N;i++)next[i]=old[i]&31;tiles[ti]=next;}
 // Flood empty space, treating empty chunks as one node. A cavity reachable through a real opening remains visible.
 const seenEmpty=new Uint8Array(tiles.length);let queue=new Uint32Array(262144),head=0,tail=0,ql=0;
 function push(v){if(ql===queue.length){const grown=new Uint32Array(queue.length*2);grown.set(queue.subarray(head));grown.set(queue.subarray(0,head),queue.length-head);queue=grown;head=0;tail=ql;}queue[tail]=v;tail=(tail+1)%queue.length;ql++;}
 function seed(t,i){const a=tiles[t];if(!a){if(!seenEmpty[t]){seenEmpty[t]=1;push(t*4097+4096);}}else if(a[i]===0){a[i]=128;push(t*4097+i);}}
 function side(t,dir){if(t<0||t>=tiles.length)return;if(!tiles[t]){seed(t,0);return;}for(let u=0;u<16;u++)for(let v=0;v<16;v++){const p=dir<2?(dir===0?0:15)+16*u+256*v:dir<4?u+(dir===2?0:240)+256*v:u+16*v+(dir===4?0:3840);seed(t,p);}}
 for(let y=0;y<ny;y++)for(let z=0;z<nz;z++){side(y*plane+z*nx,0);side(y*plane+z*nx+nx-1,1);}
 for(let y=0;y<ny;y++)for(let x=0;x<nx;x++){side(y*plane+x,2);side(y*plane+x+(nz-1)*nx,3);}
 for(let z=0;z<nz;z++)for(let x=0;x<nx;x++){side(z*nx+x,4);side(z*nx+x+(ny-1)*plane,5);}
 while(ql){const n=queue[head];head=(head+1)%queue.length;ql--;const ti=Math.floor(n/4097),q=n-ti*4097,tx=ti%nx,tz=Math.floor(ti/nx)%nz,ty=Math.floor(ti/plane);
  if(q===4096){if(tx>0)side(ti-1,1);if(tx+1<nx)side(ti+1,0);if(tz>0)side(ti-nx,3);if(tz+1<nz)side(ti+nx,2);if(ty>0)side(ti-plane,5);if(ty+1<ny)side(ti+plane,4);continue;}
  const a=tiles[ti],xx=q&15,zz=q>>4&15,yy=q>>8;
  if(xx) {if(a[q-1]===0){a[q-1]=128;push(ti*4097+q-1);}}else if(tx)seed(ti-1,q+15);
  if(xx<15){if(a[q+1]===0){a[q+1]=128;push(ti*4097+q+1);}}else if(tx+1<nx)seed(ti+1,q-15);
  if(zz){if(a[q-16]===0){a[q-16]=128;push(ti*4097+q-16);}}else if(tz)seed(ti-nx,q+240);
  if(zz<15){if(a[q+16]===0){a[q+16]=128;push(ti*4097+q+16);}}else if(tz+1<nz)seed(ti+nx,q-240);
  if(yy){if(a[q-256]===0){a[q-256]=128;push(ti*4097+q-256);}}else if(ty)seed(ti-plane,q+3840);
  if(yy<15){if(a[q+256]===0){a[q+256]=128;push(ti*4097+q+256);}}else if(ty+1<ny)seed(ti+plane,q-3840);
 }
 function air(x,y,z){if(x<0||x>=W||y<0||y>=H||z<0||z>=D)return true;const ti=tileId(x,y,z),t=tiles[ti];return t?t[local(x,y,z)]===128:seenEmpty[ti]===1;}
 function exposed(x,y,z){if(air(x-1,y,z)||air(x+1,y,z)||air(x,y-1,z)||air(x,y+1,z)||air(x,y,z-1)||air(x,y,z+1))return true;
  for(let yy=-1;yy<=1;yy++)for(let zz=-1;zz<=1;zz++)for(let xx=-1;xx<=1;xx++)if(Math.abs(xx)+Math.abs(yy)+Math.abs(zz)>1&&air(x+xx,y+yy,z+zz))return true;return false;
 }
 const counts=new Uint32Array(FIN_PALETTE.length);let total=0;
 for(const ti of active){const a=tiles[ti],bx=(ti%nx)*16,bz=(Math.floor(ti/nx)%nz)*16,by=Math.floor(ti/plane)*16;
  for(let q=0;q<N;q++){const m=a[q];if(!m||m>=32)continue;const x=bx+(q&15),z=bz+(q>>4&15),y=by+(q>>8);
   if(!exposed(x,y,z)){a[q]=64;continue;}counts[m]++;total++;
  }
 }
 for(const ti of active){const a=tiles[ti];for(let i=0;i<N;i++)if(a[i]>31)a[i]=0;}
 // Keep the face-connected construction. A rasterized ornament can otherwise leave tiny free-floating fragments.
 report('Checking structural connections');
 function walk(seed,from,to){let n=0;push(seed);const startT=Math.floor(seed/4097),startQ=seed-startT*4097;tiles[startT][startQ]=(tiles[startT][startQ]&31)|to;
  function visit(t,i){const a=tiles[t];if(!a)return;const v=a[i];if(v&&(v&96)===from){a[i]=(v&31)|to;push(t*4097+i);}}
  while(ql){const v=queue[head];head=(head+1)%queue.length;ql--;n++;const t=Math.floor(v/4097),q=v-t*4097,tx=t%nx,tz=Math.floor(t/nx)%nz,ty=Math.floor(t/plane),xx=q&15,zz=q>>4&15,yy=q>>8;
   if(xx)visit(t,q-1);else if(tx)visit(t-1,q+15);if(xx<15)visit(t,q+1);else if(tx+1<nx)visit(t+1,q-15);
   if(zz)visit(t,q-16);else if(tz)visit(t-nx,q+240);if(zz<15)visit(t,q+16);else if(tz+1<nz)visit(t+nx,q-240);
   if(yy)visit(t,q-256);else if(ty)visit(t-plane,q+3840);if(yy<15)visit(t,q+256);else if(ty+1<ny)visit(t+plane,q-3840);
  }return n;
 }
 let biggest=0,foundation=-1;
 const islands=[];
 for(const t of active){const a=tiles[t];for(let q=0;q<N;q++)if(a[q]&&a[q]<32){const seed=t*4097+q,n=walk(seed,0,32);islands.push([seed,n]);if(n>biggest){biggest=n;foundation=seed;}}}
 if(foundation>=0)walk(foundation,32,64);
 const detached=req.partGrid?0:total-biggest;for(const t of active){const a=tiles[t];for(let q=0;q<N;q++){const v=a[q];if((v&64)||(req.partGrid&&(v&32)))a[q]=v&31;else if(v){a[q]=0;counts[v&31]--;total--;}}}

 // Store the exact block plan as x-runs, indexed by (layer, southward z). The viewer/export share this array.
 const rows=new Uint32Array(H*D+1),runBlocks=[];let runPart=new Uint32Array(65536),rc=0,pi=0;
 function addRun(x,len,m){if(pi===runPart.length){runBlocks.push(runPart);runPart=new Uint32Array(65536);pi=0;}runPart[pi++]=x|(len<<11)|(m<<22);rc++;}
 for(let y=0;y<H;y++)for(let z=0;z<D;z++){rows[y*D+z]=rc;const sub=((z&15)<<4)+((y&15)<<8),base=(y>>4)*plane+(z>>4)*nx;let m=0,start=0;
  for(let tx=0;tx<nx;tx++){const a=tiles[base+tx],xx=tx*16;if(!a){if(m){addRun(start,xx-start,m);m=0;}continue;}
   for(let i=0;i<Math.min(16,W-xx);i++){const k=a[sub+i];if(k===m)continue;if(m)addRun(start,xx+i-start,m);m=k;start=xx+i;}}
  if(m)addRun(start,W-start,m);
 }rows[rows.length-1]=rc;const runs=new Uint32Array(rc);for(let i=0;i<runBlocks.length;i++)runs.set(runBlocks[i],i*65536);runs.set(runPart.subarray(0,pi),runBlocks.length*65536);
 report('Meshing placed blocks');
 const buffers=[];let quads=new Uint16Array(6*65536),used=0,qn=0;
 function record(x,y,z,w,h,dir,v){if(used===quads.length){buffers.push(quads);quads=new Uint16Array(6*65536);used=0;}quads[used++]=x;quads[used++]=y;quads[used++]=z;quads[used++]=w;quads[used++]=h;quads[used++]=(dir<<5)|v;qn++;}
 const masks=new Uint8Array(6*4096),has=new Uint8Array(96);
 for(const ti of active){const t=tiles[ti],bx=(ti%nx)*16,bz=(Math.floor(ti/nx)%nz)*16,by=Math.floor(ti/plane)*16;masks.fill(0);has.fill(0);
  for(let q=0;q<N;q++){const m=t[q];if(!m)continue;const x=q&15,z=q>>4&15,y=q>>8,X=x+bx,Y=y+by,Z=z+bz;
   const mark=(d,l,u,v)=>{const n=d*16+l;has[n]=1;masks[n*256+v*16+u]=m;};
   if(!(x?t[q-1]:idx3(X-1,Y,Z)))mark(0,x,z,y);if(!(x<15?t[q+1]:idx3(X+1,Y,Z)))mark(1,x,z,y);
   if(!(y?t[q-256]:idx3(X,Y-1,Z)))mark(2,y,x,z);if(!(y<15?t[q+256]:idx3(X,Y+1,Z)))mark(3,y,x,z);
   if(!(z?t[q-16]:idx3(X,Y,Z-1)))mark(4,z,x,y);if(!(z<15?t[q+16]:idx3(X,Y,Z+1)))mark(5,z,x,y);
  }
  for(let n=0;n<96;n++){if(!has[n])continue;const localPlane=n&15,dir=n>>4,o=n*256;for(let v=0;v<16;v++)for(let u=0;u<16;u++){
   const m=masks[o+v*16+u];if(!m)continue;let w=1,h=1;while(u+w<16&&masks[o+v*16+u+w]===m)w++;
   height:while(v+h<16){for(let j=0;j<w;j++)if(masks[o+(v+h)*16+u+j]!==m)break height;h++;}
   for(let j=0;j<h;j++)masks.fill(0,o+(v+j)*16+u,o+(v+j)*16+u+w);
   const l=localPlane+(dir&1);record(bx+(dir<2?l:u),by+(dir<2?v:dir<4?l:v),bz+(dir<2?u:dir<4?v:l),w,h,dir,m);
  }}
 }
 const faces=new Uint16Array(qn*6);buffers.forEach((p,i)=>faces.set(p,i*6*65536));faces.set(quads.subarray(0,used),buffers.length*6*65536);
 return {dims,lo,hi,unit,scale:req.scale,style,counts,total,detached,rows,runs,faces};
}

onmessage=e=>{try{const value=finVoxelEngine(e.data,progress=>postMessage({progress}));postMessage({value},[value.counts.buffer,value.rows.buffer,value.runs.buffer,value.faces.buffer]);}catch(error){postMessage({error:error.message});}};
