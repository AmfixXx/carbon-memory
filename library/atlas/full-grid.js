// Called only on request, in a short-lived worker. Decode only the pinned bytes.
import {searchAll} from './bounds.js?v=4';
import {readFloatTiff} from './tiff.js?v=4';
const host='https://vesuvius-challenge-open-data.s3.us-east-1.amazonaws.com/';
const requireValid=(v,why)=>{if(!v)throw Error(why)};
export async function fetchOriginal(name,url){
 requireValid(url.startsWith(host)&&url.endsWith('/'+name),'Source URL');
 const resp=await fetch(url,{credentials:'omit',referrerPolicy:'no-referrer',redirect:'error',signal:AbortSignal.timeout(60000)});
 requireValid(resp.ok&&+resp.headers.get('content-length')<=25000000,'Source response');
 return resp.arrayBuffer();
}
export async function searchGrid(rec,ref,load=fetchOriginal){
 const {width:w,height:h,shape_xyz:shape,query_xyz:q,voxel_um:um,col,row}=rec;
 const safe=v=>v.length===3&&v.every((x,j)=>Number.isFinite(x)&&x>=0&&x<shape[j])&&(!ref.grand||v[2]>shape[2]/3);
 requireValid(rec.segment===ref.folder&&ref.width===w&&ref.height===h&&w*h<=6250000&&safe(q)&&safe(rec.xyz),'Grid');
 let bytes=0;
 async function checked(k,name){
  const buffer=await load(name,rec.sources[name]);
  requireValid(buffer.byteLength<=25000000,'Size');
  const hash=new Uint8Array(await crypto.subtle.digest('SHA-256',buffer));
  requireValid(Array.from(hash,x=>x.toString(16).padStart(2,'0')).join('')===ref.sha256[k],'SHA-256');
  bytes+=buffer.byteLength;
  return buffer;
 }
 const meta=JSON.parse(new TextDecoder().decode(await checked('meta','meta.json')));
 const [lo,hi]=meta.bbox;
 requireValid(meta.format==='tifxyz'&&meta.type==='seg'&&lo.every((x,i)=>x<=hi[i])&&(!ref.grand||lo[2]>shape[2]/3),'Metadata');
 const data=[];
 for(const a of 'xyz'){
  const values=await readFloatTiff(await checked(a,a+'.tif'),w,h);
  requireValid(values.length===w*h,'Shape');
  data.push(values);
 }
 const [xx,yy,zz]=data;
 const node=i=>({row:Math.floor(i/w),col:i%w,xyz:[xx[i],yy[i],zz[i]]});
 const idx=row*w+col,anchor=node(idx);
 requireValid(anchor.xyz.every((v,i)=>Math.abs(v/shape[i]*65535-rec.xyz_u16[i])<=.500000001),'Anchor');
 let best=Infinity,index=-1,valid=0,ties=0,sample=Infinity;
 for(let i=0;i<xx.length;i++){
  const x=xx[i],y=yy[i],z=zz[i];
  if(!(x>=0&&y>=0&&z>=0&&(x>0||y>0||z>0)&&x<shape[0]&&y<shape[1]&&z<shape[2]))continue;
  if(x<lo[0]-1||x>hi[0]+1||y<lo[1]-1||y>hi[1]+1||z<lo[2]-1||z>hi[2]+1)continue;
  requireValid(!ref.grand||z>shape[2]/3,'Excluded Z');
  valid++;
  const d=(x-q[0])**2+(y-q[1])**2+(z-q[2])**2;
  if(i===idx)sample=d;
  if(d<best){best=d;index=i;ties=1}
  else if(d===best)ties++;
 }
 requireValid(index>=0&&valid===ref.valid&&Number.isFinite(sample),'Validity mask');
 return {valid_nodes:valid,source_bytes:bytes,sample:{...anchor,distance_mm:Math.sqrt(sample)*um/1000},
  nearest:{...node(index),squared_voxels:best,distance_mm:Math.sqrt(best)*um/1000},tie_count:ties};
}
if(typeof WorkerGlobalScope!=='undefined'&&self instanceof WorkerGlobalScope){
 self.onmessage=async({data})=>{
  try{
   if(data.candidates)self.postMessage({winner:await searchAll(data.candidates,searchGrid,(n,total)=>self.postMessage({n,total}))});
   else self.postMessage({result:await searchGrid(data.rec,data.ref)});
  }
  catch(err){self.postMessage({failure:String(err.message)})}
 };
}
