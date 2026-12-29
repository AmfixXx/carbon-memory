// Conservative lower bounds over all valid original grid nodes, in millimetres.
import {file} from './locator.js?v=4';
import {bytes} from './sizes.js?v=4';
export async function openBounds(id,signal){
 const [counts,boxes]=await Promise.all([file('boxes.json',signal),file(id+'.box',signal)]);
 return {counts:counts[id],boxes};
}
export function plan(idx,bounds,q){
 const {map,id,spans}=idx,{counts,boxes}=bounds;
 const samples=idx.nearest(q),byFolder=new Map(samples.map(h=>[h.seg.folder,h]));
 if(counts.length!==spans.length||byFolder.size!==spans.length)throw Error('Missing segment');
 // The unrounded source of the closest sample is a valid candidate. Its distance
 // cannot exceed that sample's distance plus the worst 3D quantisation error.
 const upper=samples[0].dist+Math.hypot(...map.shape)*map.um/(2*65535*1000)+1e-9;
 const [x,y,z]=q;
 let ptr=0;
 const candidates=[];
 for(let k=0;k<counts.length;k++){
  const stop=ptr+counts[k]*6;
  if(counts[k]<1||stop>boxes.length)throw Error('Invalid box count');
  let low=Infinity;
  for(;ptr<stop;ptr+=6){
   const dx=Math.max(boxes[ptr]-x,0,x-boxes[ptr+3]);
   const dy=Math.max(boxes[ptr+1]-y,0,y-boxes[ptr+4]);
   const dz=Math.max(boxes[ptr+2]-z,0,z-boxes[ptr+5]);
   low=Math.min(low,dx*dx+dy*dy+dz*dz);
  }
  const lower=Math.sqrt(low)*map.um/1000;
  if(lower>upper)continue;
  const {seg,r}=spans[k],hit=byFolder.get(seg.folder);
  candidates.push({lower,k,dist:hit.dist,bytes:bytes[id][k],rec:idx.record(hit.index,q),ref:r});
 }
 if(ptr!==boxes.length||!candidates.length)throw Error('Invalid index');
 return candidates.sort((a,b)=>a.lower-b.lower||a.dist-b.dist||a.k-b.k);
}
export async function searchAll(candidates,read,progress=()=>{}){
 let best=Infinity,bestSquared=Infinity,winner=null,ties=0,bytes=0;
 const checked=[];
 for(const a of candidates){
  if(a.lower>best+1e-9)break;
  progress(checked.length+1,candidates.length);
  const grid=await read(a.rec,a.ref);
  const d=grid.nearest.distance_mm,squared=grid.nearest.squared_voxels;
  if(!Number.isFinite(d)||!Number.isFinite(squared)||d+1e-9<a.lower||grid.source_bytes!==a.bytes)throw Error('Inconsistent results');
  checked.push({segment_index:a.k,distance_mm:d,lower_mm:a.lower});
  bytes+=grid.source_bytes;
  if(squared<bestSquared){bestSquared=squared;best=d;ties=0;winner=null}
  if(squared===bestSquared){
   ties+=grid.tie_count;
   if(!winner||a.k<winner.k)winner={k:a.k,index:a.rec.sample_index,grid};
  }
 }
 if(!winner)throw Error('No results');
 return {...winner,proof:{checked,tie_count:ties,source_bytes:bytes}};
}
