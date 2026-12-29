// Compare exhaustive refinement in the K nearest sampled grids, for this fixed trial set.
import fs from 'node:fs/promises';
import assert from 'node:assert/strict';
import {buildIndex,verified} from '../library/atlas/locator.js';
import {bytes} from '../library/atlas/sizes.js';
const read=async n=>{
 const b=await fs.readFile(new URL('../library/atlas/geo/'+n,import.meta.url));
 const buf=await verified(n,b.buffer.slice(b.byteOffset,b.byteOffset+b.byteLength));
 return n.endsWith('.json')?JSON.parse(new TextDecoder().decode(buf)):new Uint16Array(buf);
};
const manifest=await read('manifest.json'),rows=await read('rows.json');
const csv=await fs.readFile(new URL('../tools/reference.csv',import.meta.url),'utf8');
assert(!csv.includes('"'));
const [header,...lines]=csv.trim().split(/\r?\n/).map(x=>x.split(','));
const cases=lines.map(r=>Object.fromEntries(header.map((k,i)=>[k,r[i]])));
const totals=[1,4,5,16,17].map(k=>({k,hits:0,grids:0,source_bytes:0}));
let worst=0,trial=null;
for(const [id,refs] of Object.entries(rows)){
 const idx=buildIndex(id,manifest[id].map,refs,await read(id+'.xyz'),await read(id+'.uv'));
 for(const c of cases.filter(c=>c.object===id)){
  // Without ties a shortlist would find the global node iff it contains the winning grid.
  assert.equal(+c.tie_count,1);
  const hits=idx.nearest([+c.query_x,+c.query_y,+c.query_z]);
  const rank=1+hits.findIndex(h=>h.seg.folder===c.segment);
  assert(rank>0);
  if(rank>worst){worst=rank;trial=c.case_index}
  for(const t of totals){
   t.hits+=Number(rank<=t.k);
   for(const hit of hits.slice(0,t.k)){
    const k=refs.findIndex(r=>r.folder===hit.seg.folder);
    t.grids++;t.source_bytes+=bytes[id][k];
   }
  }
 }
}
assert.equal(cases.length,436);
console.table(totals);
console.log({worst,trial});
