// Node 22.7+ with ESM detection. No third-party dependencies and no network calls.
import fs from 'node:fs/promises';
import {join,resolve} from 'node:path';
import assert from 'node:assert/strict';
import {buildIndex,pointID,decode,verified} from '../library/atlas/locator.js';
import {bytes} from '../library/atlas/sizes.js';
import {searchGrid} from '../library/atlas/full-grid.js';
const source=process.argv[2]&&resolve(process.argv[2]);
const read=async n=>{
 const b=await fs.readFile(new URL('../library/atlas/geo/'+n,import.meta.url));
 const buf=await verified(n,b.buffer.slice(b.byteOffset,b.byteOffset+b.byteLength));
 return n.endsWith('.json')?JSON.parse(new TextDecoder().decode(buf)):new Uint16Array(buf);
};
const manifest=await read('manifest.json'),rows=await read('rows.json');
const csv=await fs.readFile(new URL('../tools/benchmark.csv',import.meta.url),'utf8');
// This pinned CSV contains no quoted fields.
assert(!csv.includes('"'));
const [header,...lines]=csv.trim().split(/\r?\n/).map(x=>x.split(','));
const cases=lines.map(row=>{
 assert.equal(row.length,header.length);
 return Object.fromEntries(header.map((k,i)=>[k,row[i]]));
});
const eq=(a,b)=>assert.ok(Math.abs(a-b)<1e-10,[a,b].join(' != '));
let grids=0,checked=0,first=0,four=0,worst=0,volumeBytes=0;
for(const [id,refs] of Object.entries(rows)){
 const map=manifest[id].map;
 const idx=buildIndex(id,map,refs,await read(id+'.xyz'),await read(id+'.uv'));
 assert.throws(()=>idx.record(idx.total));
 assert.throws(()=>idx.record(-1));
 assert.throws(()=>decode('v00000000000000~p1',map,idx.total));
 assert.throws(()=>decode(pointID(map.vol,idx.total),map,idx.total));
 assert.throws(()=>idx.nearest([0,0,map.shape[2]]));
 if(idx.grand)assert.throws(()=>idx.nearest([0,1,map.shape[2]/3]));
 if(id==='PHerc1667')assert.throws(()=>idx.record(48749));
 for(const [k,ref] of refs.entries()){
  const pairs=cases.filter(x=>x.object===id&&x.segment===ref.folder);
  assert.equal(pairs.length,1);
  const c=pairs[0],q=[+c.query_x,+c.query_y,+c.query_z],i=+c.sample_index;
  const sub=pointID(map.vol,i,q);
  assert(sub.length<=125);
  assert.deepEqual(decode(sub,map,idx.total),[i,q]);
  const ranking=idx.nearest(q),rank=ranking.findIndex(x=>x.seg.folder===ref.folder);
  assert(rank>=0);first+=Number(rank===0);four+=Number(rank<4);worst=Math.max(worst,rank+1);
  const hit=ranking[rank],rec=idx.record(i,q);
  assert.equal(hit.index,i);eq(hit.dist,+c.sampled_distance_mm);
  assert.equal(rec.key,c.key);assert.equal(rec.volume,c.volume);
  assert.equal(rec.row,+c.sample_row);assert.equal(rec.col,+c.sample_col);
  grids++;
  if(!source)continue;
  const local=async name=>{
   const buf=await fs.readFile(join(source,id,rec.key.split('/').at(-2),name));
   return buf.buffer.slice(buf.byteOffset,buf.byteOffset+buf.byteLength);
  };
  if(!checked)await assert.rejects(searchGrid(rec,ref,async n=>{
   const v=await local(n);new Uint8Array(v)[0]^=1;return v;
  }),/SHA-256/);
  const out=await searchGrid(rec,ref,local);
  assert.equal(out.source_bytes,bytes[id][k]);volumeBytes+=out.source_bytes;
  assert.equal(out.valid_nodes,+c.valid_nodes);assert.equal(out.tie_count,+c.tie_count);
  assert.equal(out.nearest.row,+c.nearest_row);assert.equal(out.nearest.col,+c.nearest_col);
  assert.deepEqual(out.nearest.xyz,[+c.nearest_x,+c.nearest_y,+c.nearest_z]);
  eq(out.nearest.distance_mm,+c.distance_mm);eq(out.sample.distance_mm,+c.sample_distance_mm);
  checked++;
 }
}
assert.equal(grids,218);assert.equal(cases.length,218);
if(source)assert.equal(checked,grids);
console.log({grids,checked,first,four,worst,volumeBytes});
