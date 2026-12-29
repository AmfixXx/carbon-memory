// Public, sampled surfaces only. Release-specific indices, never prediction pixels.
import {checksums} from './release.js?v=4';
export const indexed=id=>Object.hasOwn(checksums,id+'.uv');
export const example={PHerc1667:190125,PHerc0139:144925,PHerc0172:132300};
const base='https://vesuvius-challenge-open-data.s3.us-east-1.amazonaws.com/';
const requireValid=v=>{if(!v)throw new Error('Invalid point or index')};
const LE=new Uint8Array(new Uint16Array([1]).buffer)[0]===1;
export async function verified(name,bytes){
 const hash=new Uint8Array(await crypto.subtle.digest('SHA-256',bytes));
 requireValid(Array.from(hash,x=>x.toString(16).padStart(2,'0')).join('')===checksums[name]);
 return bytes;
}
export async function file(name,signal){
 requireValid(Object.hasOwn(checksums,name));
 const res=await fetch(new URL('./geo/'+name,import.meta.url),{signal});
 requireValid(res.ok);
 const bytes=await verified(name,await res.arrayBuffer());
 if(name.endsWith('.json'))return JSON.parse(new TextDecoder().decode(bytes));
 if(!LE)new Uint16Array(bytes).forEach((_,i,a)=>{a[i]=new DataView(bytes).getUint16(2*i,true)});
 return new Uint16Array(bytes);
}
export function prediction(s){
 return s?.[4]?.match(/-volume-(\d{14})-/)?.[1]||null;
}
export const pointID=(vol,i,q)=>'v'+vol+'~p'+i+(q?'~'+q.join('~'):'');
export function decode(s,map,total){
 const match=/^v(\d{14})~p(0|[1-9]\d*)(?:~([^~]+)~([^~]+)~([^~]+))?$/.exec(s);
 requireValid(match&&match[1]===map.vol&&Number(match[2])<total);
 const q=match[3]?match.slice(3).map(v=>{
  requireValid(/^\d+(?:\.\d+)?(?:e-\d+)?$/.test(v)&&v.length<=24);
  return Number(v);
 }):null;
 return [+match[2],q];
}
export function buildIndex(id,map,rows,points,uv){
 let total=0;
 const spans=map.segments.map((seg,k)=>{
  const r=rows[k],start=total;total+=seg.count;
  requireValid(r&&r.folder===seg.folder&&seg.key.startsWith(id+'/segments/'+seg.folder+'/mesh/')&&seg.key.includes('-on-'+map.vol+'-')&&r.grand===rows[0].grand);
  return {start,end:total,seg,r};
 });
 requireValid(total*3===points.length&&total*2===uv.length&&rows.length===spans.length);
 const {shape,um}=map,grand=rows[0].grand;
 const safe=q=>Array.isArray(q)&&q.length===3&&q.every((x,j)=>Number.isFinite(x)&&x>=0&&x<shape[j])&&(!grand||q[2]>shape[2]/3);
 const xyz=i=>shape.map((size,j)=>points[i*3+j]*size/65535);
 function nearest(q){
  requireValid(safe(q));
  return spans.map(({start,end,seg})=>{
   let best=Infinity,index=-1;
   for(let i=start;i<end;i++){
    const x=points[i*3]*shape[0]/65535-q[0],y=points[i*3+1]*shape[1]/65535-q[1],z=points[i*3+2]*shape[2]/65535;
    if((grand&&z<=shape[2]/3)||points[3*i]===65535||points[3*i+1]===65535||points[3*i+2]===65535)continue;
    const d=x*x+y*y+(z-q[2])**2;
    if(d<best){best=d;index=i}
   }
   return {index,dist:Math.sqrt(best)*um/1000,seg};
  }).filter(a=>a.index>=0).sort((a,b)=>a.dist-b.dist||a.index-b.index);
 }
 function record(i,q){
  requireValid(Number.isInteger(i)&&i>=0&&i<total);
  const {seg,r}=spans.find(s=>s.end>i),col=uv[2*i],row=uv[2*i+1],pos=xyz(i);
  requireValid(safe(pos)&&safe(q??pos)&&row<r.height&&col<r.width&&row!==65535&&col!==65535);
  const urls=Object.fromEntries(['x.tif','y.tif','z.tif','meta.json'].map(f=>[f,base+seg.key.split('/').map(encodeURIComponent).join('/')+f]));
  return {schema:'carbon-memory/point-v1',object:id,volume:map.vol,shape_xyz:shape,voxel_um:um,segment:seg.folder,key:seg.key,
   width:r.width,height:r.height,row,col,sample_index:i,xyz_u16:Array.from(points.subarray(3*i,3*i+3)),xyz:pos,query_xyz:q??pos,
   sha256:r.sha256,sources:urls,zarr:r.zarr,rounding_bound_um:Math.hypot(...shape)*um/(2*65535),
   credit:'Vesuvius Challenge · '+(id==='PHerc0172'?'Bodleian Library, Oxford':'Biblioteca Nazionale di Napoli “Vittorio Emanuele III”'),
   data_terms:'https://scrollprize.org/data',release:'2026-12-29'};
 }
 return {id,map,spans,points,uv,total,grand,safe,nearest,record};
}
export async function openIndex(id,signal){
 requireValid(indexed(id));
 const [manifest,rows,points,uv]=await Promise.all(['manifest.json','rows.json',id+'.xyz',id+'.uv'].map(f=>file(f,signal)));
 return buildIndex(id,manifest[id].map,rows[id],points,uv);
}
