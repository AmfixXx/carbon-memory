// Run from the repository with node tools/check_library.cjs. No network or packages needed.
const assert=require('node:assert/strict');
global.window=global;
require('../library/catalog.js');
const {cards,events}=ARCHIWUM;
const catalogue=new Map(cards.map(x=>[x.id,x]));
const volumes=new Map(),segments=new Set();
for(const card of cards){
  for(const [, , , ,ids] of card.scans)for(const id of ids){
    assert(!volumes.has(id),id);
    volumes.set(id,card.id);
  }
  for(const s of card.seg){
    assert(!segments.has(s[2]),s[2]);
    segments.add(s[2]);
  }
}
function check(day,id,url){
  assert.equal(new Date(day).toISOString().slice(0,10),day);
  assert(!id||catalogue.has(id),id);
  assert.equal(new URL(url).protocol,'https:');
}
for(let n=0;n<6;n++){
  global.CM={pick:(...texts)=>{
    assert.equal(texts.length,6);
    assert(texts[n]?.trim());
    return texts[n];
  }};
  for(const file of ['../library/chronicle.js','../library/prizes.js']){
    delete require.cache[require.resolve(file)];
    require(file);
  }
  const dated=CMHistory.entries(events);
  for(const [day,id,title,f,url] of dated){
    check(day,id,url);
    assert(title);
    if(f)assert(catalogue.get(id).photos.some(p=>p.f===f),f);
  }
  assert.deepEqual([2023,2024,2025,2026].map(year=>dated.filter(e=>e[0].startsWith(year)).length),[10,11,9,17]);
  assert.equal(new Set(dated.map(e=>e[0])).size,36);
  assert(CMHistory.readings(events).every(e=>e[1]&&(!e[6]||['ink','text'].includes(e[6]))));
  assert(CMHistory.coverage(events).every(e=>!e[6]||e[6]==='area'));
  assert.equal(Object.keys(CMPrizes.volumes).length,13);
  for(const card of cards)assert.equal(!!CMPrizes.volumes[card.id],card.grand,card.id);
  for(const [id,ids] of Object.entries(CMPrizes.volumes)){
    for(const vol of ids)assert.equal(volumes.get(vol),id);
  }
  assert(!CMPrizes.volumes.PHerc1447.includes('20261223111419'));
  const wins=CMPrizes.past();
  for(const w of wins){
    check(w.date,w.id,w.url);
    assert(w.winners&&w.amount>0);
    CM.pick(...w.result);
    for(const related of w.related||[])assert(catalogue.has(related));
  }
  const letters=wins.filter(w=>w.prize==='First Letters'&&w.date.startsWith('2026'));
  assert.equal(letters.length,10);
  assert.equal(new Set(letters.map(w=>w.id)).size,10);
  assert(letters.every(w=>w.amount===50000));
}
console.log('Checked six locales,',cards.length,'objects,',volumes.size,'volumes,',segments.size,'segments,',CMHistory.entries(events).length,'events and',CMPrizes.past().length,'awards.');
