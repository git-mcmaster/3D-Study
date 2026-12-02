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

function finBlockState(k){const n=FIN_PALETTE[k][0];return 'minecraft:'+n+(['stripped_spruce_wood','stripped_oak_wood','bone_block','ochre_froglight'].includes(n)?'[axis=y]':'');}
function finSchemStream(v,first=0,last=v.dims[0]){
 const [W,H,D]=v.dims,span=last-first,prefix=[],enc=new TextEncoder();
 if(first<0||last>W||span<1)throw Error('Invalid schematic sector');
 function i16(n){prefix.push((n>>>8)&255,n&255);}function i32(n){prefix.push((n>>>24)&255,(n>>>16)&255,(n>>>8)&255,n&255);}
 function str(s){const bytes=enc.encode(s);i16(bytes.length);for(const b of bytes)prefix.push(b);}
 function tag(k,s){prefix.push(k);str(s);}function it(s,n){tag(3,s);i32(n);}
 tag(10,'Schematic');it('Version',2);it('DataVersion',5023);for(const [s,n] of [['Width',span],['Height',H],['Length',D]]){tag(2,s);i16(n);}
 tag(11,'Offset');i32(3);for(const n of v.offset||[0,0,0])i32(n);
 tag(10,'Metadata');tag(8,'Name');str(v.part?'Primus X · '+finParts[v.part].name:'Primus X');tag(8,'Author');str('Voidship Pixel Study, after Yana Vaseva');prefix.push(0);
 it('PaletteMax',FIN_PALETTE.length);tag(10,'Palette');FIN_PALETTE.forEach((_,i)=>it(finBlockState(i),i));prefix.push(0);
 for(const name of ['Entities','BlockEntities']){tag(9,name);prefix.push(10);i32(0);}
 tag(7,'BlockData');i32(span*H*D);
 let row=0;const limit=H*D,per=Math.max(1,Math.floor(1048576/span));
 return new ReadableStream({start(c){c.enqueue(Uint8Array.from(prefix));},pull(c){
  if(row===limit){c.enqueue(Uint8Array.of(0));c.close();return;}
  const stop=Math.min(limit,row+per),chunk=new Uint8Array((stop-row)*span);let offset=0;
  for(;row<stop;row++,offset+=span)for(let k=v.rows[row];k<v.rows[row+1];k++){const r=v.runs[k],a=r&2047,b=a+((r>>>11)&2047),lo=Math.max(first,a),hi=Math.min(last,b);if(lo<hi)chunk.fill(r>>>22,offset+lo-first,offset+hi-first);}
  c.enqueue(chunk);
 }});
}
async function finWriteSchem(v,first=0,last=v.dims[0]){const stream=finSchemStream(v,first,last);return new Response(stream.pipeThrough(new CompressionStream('gzip'))).blob();}
function finMaterialsCSV(v){return 'block_state,placed_blocks,full_stacks,remainder\n'+Array.from(v.counts,(n,i)=>i&&n?[finBlockState(i),n,Math.floor(n/64),n%64].join(','):null).filter(Boolean).join('\n')+'\n';}


function finBlockGPU(cv){
 const gl=cv.getContext('webgl2',{alpha:true,antialias:true,premultipliedAlpha:false,preserveDrawingBuffer:true});if(!gl)return null;
 const vs=['#version 300 es','precision highp float;precision highp int;',
 'layout(location=0) in vec2 corner;layout(location=1) in uvec3 anchor;layout(location=2) in uvec2 extent;layout(location=3) in uint code;layout(location=4) in uint sid;',
 'uniform vec3 origin,eye,right,up,look;uniform vec2 sc;uniform float unit,persp;out vec2 coord;flat out int mat;flat out int direction;flat out uint owner;',
 'void main(){owner=sid;int d=int(code>>5u);vec2 uv=corner*vec2(extent);vec3 axis=d<2?vec3(0.,uv.y,uv.x):d<4?vec3(uv.x,0.,uv.y):vec3(uv,0.);vec3 p=vec3(anchor)+axis;coord=d<2?p.zy:d<4?p.xz:p.xy;mat=int(code&31u);direction=d;vec3 v=origin+p/unit-eye;float z=dot(v,look);float w=mix(1.,z,persp);gl_Position=vec4(dot(v,right)*sc.x,dot(v,up)*sc.y,mix(z/3500.-1.,1.0002*z-1.0001,persp),w);}'].join('\n');
 const fs=['#version 300 es','precision highp float;precision highp int;in vec2 coord;flat in int mat;flat in int direction;flat in uint owner;uniform bool inspection;uniform highp sampler2DArray faceTile;out vec4 outColor;',
 'void main(){if(inspection){outColor=vec4(vec3(uvec3(owner,owner>>8u,owner>>16u)&uvec3(255u))/255.,1.);return;}float light=direction==3?1.10:direction==2?.79:direction==5?.99:direction==4?.88:direction==1?.93:.83;vec2 width=max(fwidth(coord),vec2(.001));vec2 line=min(fract(coord),1.-fract(coord))/width;float lod=1.-smoothstep(.19,.78,max(width.x,width.y));float edge=(1.-smoothstep(0.,.69,min(line.x,line.y)))*lod;vec2 uv=direction==2||direction==3?coord:vec2(coord.x,-coord.y);int tile=mat*3+(direction==3?1:direction==2?2:0);vec3 swatch=texture(faceTile,vec3(uv,float(tile))).rgb;vec3 c=swatch*(mat==14||mat==15?max(light,1.):light)*(1.-.14*edge);outColor=vec4(c,1.);}'].join('\n');
 const program=gl.createProgram();for(const [type,src] of [[gl.VERTEX_SHADER,vs],[gl.FRAGMENT_SHADER,fs]]){const sh=gl.createShader(type);gl.shaderSource(sh,src);gl.compileShader(sh);if(!gl.getShaderParameter(sh,gl.COMPILE_STATUS))throw Error(gl.getShaderInfoLog(sh));gl.attachShader(program,sh);}
 gl.linkProgram(program);if(!gl.getProgramParameter(program,gl.LINK_STATUS))throw Error(gl.getProgramInfoLog(program));gl.useProgram(program);
 const quad=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,quad);gl.bufferData(gl.ARRAY_BUFFER,new Float32Array([0,0,1,0,0,1,0,1,1,0,1,1]),gl.STATIC_DRAW);gl.enableVertexAttribArray(0);gl.vertexAttribPointer(0,2,gl.FLOAT,false,8,0);
 const faces=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,faces);for(const [ix,size,off] of [[1,3,0],[2,2,6],[3,1,10]]){gl.enableVertexAttribArray(ix);gl.vertexAttribIPointer(ix,size,gl.UNSIGNED_SHORT,12,off);gl.vertexAttribDivisor(ix,1);}
 const u=Object.fromEntries(['origin','eye','right','up','look','sc','unit','persp','faceTile'].map(n=>[n,gl.getUniformLocation(program,n)]));
 const tile=gl.createTexture();gl.activeTexture(gl.TEXTURE0);gl.bindTexture(gl.TEXTURE_2D_ARRAY,tile);gl.pixelStorei(gl.UNPACK_ALIGNMENT,1);
 const bytes=finMCTex;gl.texImage3D(gl.TEXTURE_2D_ARRAY,0,gl.RGB8,16,16,FIN_PALETTE.length*3,0,gl.RGB,gl.UNSIGNED_BYTE,bytes);
 gl.texParameteri(gl.TEXTURE_2D_ARRAY,gl.TEXTURE_WRAP_S,gl.REPEAT);gl.texParameteri(gl.TEXTURE_2D_ARRAY,gl.TEXTURE_WRAP_T,gl.REPEAT);gl.texParameteri(gl.TEXTURE_2D_ARRAY,gl.TEXTURE_MAG_FILTER,gl.NEAREST);gl.texParameteri(gl.TEXTURE_2D_ARRAY,gl.TEXTURE_MIN_FILTER,gl.LINEAR_MIPMAP_LINEAR);gl.generateMipmap(gl.TEXTURE_2D_ARRAY);gl.uniform1i(u.faceTile,0);
 gl.enable(gl.DEPTH_TEST);gl.depthFunc(gl.LEQUAL);gl.clearColor(0,0,0,0);let current,idQuads=null,idFaces=null,ids=null,readTarget=null;
 const pass=gl.getUniformLocation(program,'inspection');gl.vertexAttribI4ui(4,0,0,0,0);
 const draw=(v,c)=>{if(v!==current){gl.bindBuffer(gl.ARRAY_BUFFER,faces);gl.bufferData(gl.ARRAY_BUFFER,v.faces,gl.STATIC_DRAW);current=v;}
 gl.viewport(0,0,cv.width,cv.height);gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);gl.uniform3fv(u.origin,v.lo);gl.uniform1f(u.unit,v.unit);
 for(const k of ['eye','right','up','look'])gl.uniform3fv(u[k],c[k]);gl.uniform2f(u.sc,c.sx,c.sy);gl.uniform1f(u.persp,c.persp?1:0);gl.drawArraysInstanced(gl.TRIANGLES,0,6,v.faces.length/6);};
 function bindFaces(buffer){
  gl.bindBuffer(gl.ARRAY_BUFFER,buffer);for(const [ix,size,off] of [[1,3,0],[2,2,6],[3,1,10]])gl.vertexAttribIPointer(ix,size,gl.UNSIGNED_SHORT,12,off);
 }
 draw.inspect=(v,c,w,h)=>{
  if(!readTarget)readTarget=finInspectionTarget(gl);
  if(!idFaces){idFaces=gl.createBuffer();ids=gl.createBuffer();}
  const changed=idQuads!==v;bindFaces(idFaces);if(changed)gl.bufferData(gl.ARRAY_BUFFER,v.faces,gl.STATIC_DRAW);
  gl.bindBuffer(gl.ARRAY_BUFFER,ids);if(changed)gl.bufferData(gl.ARRAY_BUFFER,v.ids,gl.STATIC_DRAW);
  gl.enableVertexAttribArray(4);gl.vertexAttribIPointer(4,1,gl.UNSIGNED_INT,4,0);gl.vertexAttribDivisor(4,1);
  const previous=current;current=v;idQuads=v;gl.uniform1i(pass,1);
  try{return readTarget(w,h,()=>draw(v,c));}finally{
   current=previous;gl.uniform1i(pass,0);gl.disableVertexAttribArray(4);gl.vertexAttribDivisor(4,0);gl.vertexAttribI4ui(4,0,0,0,0);bindFaces(faces);
  }
 };
 return draw;
}
function finBlockSoft(cv,v,cam){
 const w=cv.width,h=cv.height,ct=cv.getContext('2d'),im=ct.createImageData(w,h),px=new Uint32Array(im.data.buffer),depth=new Float32Array(w*h);depth.fill(-1e10);
 const morph=[[2,1],[2,1],[0,2],[0,2],[0,1],[0,1]],shade=[.83,.93,.79,1.10,.88,.99],colors=shade.map(s=>finMCColors.map((p,i)=>{const a=[1,3,5].map(k=>Math.min(255,Math.round(parseInt(p.slice(k,k+2),16)*([14,15].includes(i)?Math.max(1,s):s))));return (0xff000000|(a[2]<<16)|(a[1]<<8)|a[0])>>>0;}));
 const origin=unPoint(v.lo,cam),basis=[0,1,2].map(i=>[cam.right[i]/v.unit,cam.up[i]/v.unit,cam.look[i]/v.unit]),p=cam.persp,fx=w*.5*cam.sx,fy=-h*.5*cam.sy;
 function tri(A,B,C,col){const x0=A[0],y0=A[1],ux=B[0]-x0,uy=B[1]-y0,vx=C[0]-x0,vy=C[1]-y0,den=ux*vy-uy*vx;if(Math.abs(den)<1e-8)return;
  const xl=Math.max(0,Math.ceil(Math.min(x0,B[0],C[0])-.5)),xh=Math.min(w-1,Math.floor(Math.max(x0,B[0],C[0])-.5)),yl=Math.max(0,Math.ceil(Math.min(y0,B[1],C[1])-.5)),yh=Math.min(h-1,Math.floor(Math.max(y0,B[1],C[1])-.5));
  for(let y=yl;y<=yh;y++){const dy=y+.5-y0;for(let x=xl;x<=xh;x++){const dx=x+.5-x0,s=(dx*vy-dy*vx)/den,t=(ux*dy-uy*dx)/den;if(s<-.00001||t<-.00001||s+t>1.00001)continue;const z=A[2]+s*(B[2]-A[2])+t*(C[2]-A[2]),i=y*w+x;if(z>depth[i]){depth[i]=z;px[i]=col;}}}
 }
 const face=v.faces,eye=cam.eye.map((q,i)=>(q-v.lo[i])*v.unit);const proj=q=>[w*.5+q[0]*fx/(p?q[2]:1),h*.5+q[1]*fy/(p?q[2]:1),p?1/q[2]:-q[2]];
 for(let i=0;i<face.length;i+=6){const x=face[i],y=face[i+1],z=face[i+2],d=face[i+5]>>5,axis=d>>1,sign=d%2?1:-1;
  if((p?(eye[axis]-(axis===0?x:axis===1?y:z)):-cam.look[axis])*sign<=0)continue;
  const U=basis[morph[d][0]],V=basis[morph[d][1]],u=face[i+3],vv=face[i+4];let q=[0,1,2].map(k=>origin[k]+x*basis[0][k]+y*basis[1][k]+z*basis[2][k]);
  let poly=[q,q.map((a,k)=>a+u*U[k]),q.map((a,k)=>a+u*U[k]+vv*V[k]),q.map((a,k)=>a+vv*V[k])];
  if(p&&poly.some(a=>a[2]<.51)){const kept=[];for(let j=0;j<poly.length;j++){const a=poly[j],b=poly[(j+1)%poly.length];if(a[2]>=.51)kept.push(a);if((a[2]>=.51)!==(b[2]>=.51)){const f=(.51-a[2])/(b[2]-a[2]);kept.push(a.map((v,k)=>v+(b[k]-v)*f));}}poly=kept;}
  if(poly.length<3)continue;const pts=poly.map(proj),col=v.ids?((0xff000000|v.ids[i/6])>>>0):colors[d][face[i+5]&31];for(let j=1;j<pts.length-1;j++)tri(pts[0],pts[j],pts[j+1],col);
 }
 ct.putImageData(im,0,0);
}


const FIN_DEFAULT_FIT={"dims":[701,208,168],"lo":[6,0,-228.17307692307693],"hi":[1910,565,228.17307692307693],"unit":0.368141592920354,"scale":0.42704424778761063,"style":"faithful","counts":[0,92524,88360,58453,74801,85109,44028,14946,70099,24494,9457,5994,190,1915,5406,120,0,2689,19830],"total":598415,"detached":0,"signature":"c9765147"};
const FIN_DEFAULT_FULL={"dims":[1642,488,393],"lo":[6,0,-227.94000000000003],"hi":[1910,565,227.94000000000003],"unit":0.8620689655172413,"scale":1,"style":"faithful","counts":[0,541333,481081,366358,454005,477088,265805,92671,393799,138861,56018,34581,1256,10756,27335,722,0,14179,118145],"total":3473993,"detached":0,"signature":"c9765147"};
