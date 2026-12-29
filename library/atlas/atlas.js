import {connectionDates} from './joins.js?v=7';
import {mountInk} from './ink.js?v=9';
import {indexed} from './locator.js?v=4';
import {mountCoverage, mountScans, mountTime, publications, historyPanel} from './evidence.js?v=9';
const FIRST='2023-01-01', LAST='2026-12-29';
function validDate(value){
 if(!/^\d{4}-\d{2}-\d{2}$/.test(value)||value<FIRST||value>LAST)return LAST;
 const date=new Date(value);
 return isFinite(date)&&date.toISOString().slice(0,10)===value?value:LAST;
}
const esc=value=>String(value??'').replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;');
const source=(url,title)=>'<a class="link" href="'+esc(url)+'" target="_blank" rel="noopener noreferrer">'+esc(title)+' ↗</a>';
// Each stop has evidence for this object in this particular view. The
// calendar can still express an arbitrary cutoff, including in an old link.
function historyFor(view,card,cards,events,t){
 const records=new Map();
 const add=(date,title)=>{
  if(date<FIRST||date>LAST)return;
  if(!records.has(date))records.set(date,[]);
  records.get(date).push(title);
 };
 if(view==='model'||view==='scans'){
  for(const [id,pitch] of card.scans){
   add(id.slice(0,4)+'-'+id.slice(4,6)+'-'+id.slice(6,8),t('Data z ID skanu','Date from scan ID')+(pitch?' · '+Number(pitch).toLocaleString(CM.locale)+' µm':''));
  }
 }
 if(['model','time','gaps','ink'].includes(view)){
  for(const [day,id,title] of view==='ink'?CMHistory.readings(events):view==='gaps'?CMHistory.coverage(events):publications(events,t)){
   if(!card||card.id===id){
    const object=card?'':cards.find(d=>d.id===id)?.label;
    add(day,object?object+' · '+title:title);
   }
  }
 }
 if(view==='joins'){
  for(const [day,label,title] of connectionDates(t,card?.id))add(day,label+' · '+title);
 }
 // The release is a separate stop only when the view adds edition-only material.
 const edition=view==='model'&&card.photos.some(p=>p.f.endsWith('-model.webp')) ||
  view==='gaps' ||
  view==='ink'&&(card.seg.some(s=>s[3])||card.elsewhere.length||card.photos.some(p=>['banner-full.webp','0172_ink.jpg'].includes(p.f)));
 if(edition)add(LAST,t('Stan wydania','Latest edition'));
 return records;
}
function download(name,data,type='application/json'){
 const file=URL.createObjectURL(new Blob([data],{type})),a=document.createElement('a');
 a.href=file;a.download=name;document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(file),2000);
}
function csv(name,rows){
 const cell=x=>'"'+String(x??'').replace(/^[\s]*[=@+\-]/,s=>"'"+s).replaceAll('"','""')+'"';
 download(name,'\ufeff'+rows.map(row=>row.map(cell).join(',')).join('\r\n')+'\r\n','text/csv;charset=utf-8');
}
export function mountAtlas(root,{cards,events,en,languageLink}){
 root.removeAttribute('aria-live');
 const t=(a,b)=>en?b:a;
 const views={model:t('Bryła i powierzchnie','Model & surfaces'),point:'XYZ → TIFF',ink:t('Atrament','Ink map'),gaps:CMGuide.t('plan'),time:t('Oś czasu','Timeline'),scans:t('Historia TK','Scan history'),joins:t('Fragmenty','Fragments')};
 const [,key,id,chosen,detail='']=location.hash.split('/');
 const view=Object.hasOwn(views,key)?key:'model';
 const initial={point:'PHerc1667',ink:'PHerc0172',gaps:'PHerc0211',scans:'PHerc1667',model:'PHerc1667'};
 const allowAll=['time','joins'].includes(view);
 const card=cards.find(d=>d.id===id)||(allowAll?null:cards.find(d=>d.id===initial[view]));
 const invalid=view==='point'&&((id&&card?.id!==id)||(chosen&&chosen!==LAST)||(detail&&!/^[a-zA-Z0-9._~-]{1,125}$/.test(detail))||location.hash.split('/').length>5);
 const dId=card?.id||'all';
 let date=validDate(chosen),sub=/^[a-zA-Z0-9._~-]{1,125}$/.test(detail)?detail:'';
 const dateText=s=>new Date(s).toLocaleDateString(CM.locale,{timeZone:'UTC',year:'numeric',month:'short',day:'numeric'});
 const go=(k=view,id=dId,asOf=k==='point'?LAST:date,s='')=>'#atlas/'+k+'/'+id+'/'+asOf+(s?'/'+s:'');
 const records=historyFor(view,card,cards,events,t);
 const steps=[...records.keys()].sort();
 const hasHistory=steps.some(day=>day<LAST);
 const p=CM.pick;
 const copy=CM.pick('Kopiuj link do widoku','Copy view link','Copia il link alla vista','Copier le lien vers la vue','Ansichtslink kopieren','Αντιγραφή συνδέσμου προβολής');
 const latest=p('Wróć do wydania','Back to latest','Torna all’edizione','Dernière édition','Zur Ausgabe','Τελευταία έκδοση');
 const firstEvent=p('Pierwszy wpis','First entry','Prima voce','Première entrée','Erster Eintrag','Πρώτη καταχώριση');
 const noEarlier=p('Brak wcześniejszych wpisów','No earlier entries','Nessuna voce precedente','Aucune entrée antérieure','Keine früheren Einträge','Δεν υπάρχουν προηγούμενες εγγραφές');
 const unchanged=p('Ostatnia zmiana','Last change','Ultima modifica','Dernier changement','Letzte Änderung','Τελευταία αλλαγή');
 const copyIcon='<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" aria-hidden="true"><rect x="8" y="8" width="12" height="13" rx="2"/><path d="M5 16H4a1 1 0 0 1-1-1V5a2 2 0 0 1 2-2h10a1 1 0 0 1 1 1v1"/></svg>';

 document.title=views[view]+(card?' · '+card.label:'')+' · Carbon Memory';
 root.innerHTML=`
 <div class="ax-top"><div class="ax-heading"><h1>${t('Atlas zwojów','Scroll atlas')}</h1>
 <button id="ax-link" aria-label="${copy}" title="${copy}">${copyIcon}<span>${copy}</span></button></div>
 <div class="ax-object"><label for="ax-item">${t('Obiekt','Object')}</label>
 <select id="ax-item">${allowAll?'<option value="all">'+t('Wszystkie obiekty','All objects')+'</option>':''}${cards.filter(d=>view!=='point'||indexed(d.id)||d===card).map(d=>'<option value="'+d.id+'" '+(d===card?'selected':'')+'>'+esc(d.label+(d.alias?' · '+d.alias:''))+'</option>').join('')}</select>
 ${card?'<a class="btn" href="#obiekt/'+dId+'">'+t('Karta','Record')+' ↗</a>':''}</div></div>
 <button class="cm-view" aria-controls="ax-nav" aria-expanded="false"><span>${CMGuide.t('nextView')}</span><strong>${views[view]}</strong></button>
 <nav id="ax-nav" class="ax-nav" aria-label="Atlas">${Object.entries(views).map(([k,v])=>'<a '+(k===view?'class="on" aria-current="page"':'')+' data-go="'+k+'" href="'+go(k)+'"><b>'+v+'</b><span>'+CMGuide.t(k==='gaps'?'start':k+'Help')+'</span></a>').join('')}<a class="ax-prizes" href="#nagrody/${card?.id||'all'}">${CMPrizes.label}</a></nav>
 <div class="ax-when" hidden>
 <div class="ax-date"><button data-shift="-1" aria-label="${t('Poprzednia data','Previous date')}">‹</button><input id="ax-cal" type="date" min="${FIRST}" max="${LAST}" value="${date}" aria-label="${t('Stan na dzień','As of')}"><button data-shift="1" aria-label="${t('Następna data','Next date')}">›</button></div>
 <div class="ax-slide"><input id="ax-range" type="range" min="0" max="${Math.max(1,steps.length-1)}" step="1" aria-label="${t('Oś czasu','Timeline')}"><div class="ax-marks" aria-hidden="true"></div></div>
 <div class="ax-tools-date"><button id="ax-count" aria-expanded="false" aria-controls="ax-events"></button><button id="ax-reset" aria-label="${latest}" title="${latest} · ${dateText(LAST)}"><svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 10a8 8 0 1 1 1 7M4 4v6h6"/></svg></button></div>
 </div>
 <div id="ax-events" hidden></div>
 <div id="ax-asof" role="status" aria-atomic="true" hidden></div>
 <section class="ax-body"></section>
`;
 const $=s=>root.querySelector(s),cal=$('#ax-cal'),range=$('#ax-range'),body=$('.ax-body');
 let count=0,cleanup=null,closed=false;
 const currentId=()=>view==='joins'&&dId==='all'?'':card?.id;
 function sync(){
  const target=go(view,dId,date,sub);
  if(!invalid&&location.hash!==target)history.replaceState(null,'',target);
  languageLink();
  for(const a of root.querySelectorAll('[data-go]'))a.href=go(a.dataset.go);
 }
 const setSub=s=>{sub=s;sync()};
 function dates(next){
  date=next;
  cal.value=date;
  const i=steps.findLastIndex(d=>d<=date);
  const recent=steps[i];
  const exact=recent===date;
  const boundary=date===LAST;
  const available=steps.length>1;
  const position=available?Math.max(0,i)/(steps.length-1):0;
  // A custom cutoff before the first entry must not masquerade as an event.
  const beforeFirst=i<0;
  const offset=beforeFirst&&steps.length?1:0;
  range.max=Math.max(1,steps.length-1+offset);
  $('.ax-when').hidden=view==='point'||(view==='gaps'&&boundary)||(!hasHistory&&boundary);
  $('.ax-slide').hidden=!available;
  range.disabled=!available;
  range.value=Math.max(0,i+offset);
  range.setAttribute('aria-valuetext',dateText(date));
  $('.ax-slide').style.setProperty('--fill',(offset?0:position)*100+'%');
  $('#ax-count').textContent=available?(i+1)+' / '+steps.length:'';
  $('#ax-count').hidden=!available;
  $('#ax-reset').hidden=boundary;
  const back=$('[data-shift="-1"]'),forward=$('[data-shift="1"]');
  back.disabled=i<0||i===0&&(exact||boundary);
  forward.disabled=i>=steps.length-1;
  for(const [j,mark] of [...root.querySelectorAll('.ax-marks i')].entries()){
   mark.style.left=(j+offset)/Number(range.max)*100+'%';
   mark.classList.toggle('seen',j<=i);
   mark.classList.toggle('active',j===i);
  }
  for(const b of root.querySelectorAll('[data-stop]'))b.setAttribute('aria-current',String(b.dataset.stop===recent));
  const status=$('#ax-asof');
  status.replaceChildren();
  if(boundary&&hasHistory&&(records.has(LAST)||view==='scans')){
   status.className='edition-note';
   status.textContent=view==='scans'?unchanged+' · '+dateText(recent):t('Stan wydania','Latest edition');
  }else if(!boundary&&(!exact||!recent)){
   status.className='';
   const txt=recent?unchanged+' · '+dateText(recent):noEarlier;
   status.append(document.createTextNode(txt));
   const target=recent?steps[i+1]:steps[0];
   const panelHasLink=(view==='model'||view==='ink')&&
    (view==='ink'?CMHistory.readings(events):view==='gaps'?CMHistory.coverage(events):publications(events,t)).some(e=>e[1]===card.id&&e[0]===target);
   if(target&&!panelHasLink){
    const jump=document.createElement('button');jump.className='txt';
    jump.textContent=(recent?t('Kolejny wpis','Next event'):firstEvent)+' · '+dateText(target)+' →';
    jump.onclick=()=>setDate(target);
    status.append(jump);
   }
  }else if(!boundary&&view!=='time'&&view!=='joins'){
   // Keep the new observation in sight, even on a narrow phone.
   status.className='';
   const headlines=records.get(date)||[];
   status.textContent=headlines.join(' · ');
   if(view==='model'&&card.scans.some(([id])=>id.startsWith(date.replaceAll('-','')))){
    const a=document.createElement('a');a.href=go('scans',card.id,date);a.className='link';
    a.textContent=t('Historia TK','Scan history')+' →';status.append(a);
   }
  }
  status.hidden=!status.childNodes.length||(view==='gaps'&&boundary);
 }
 async function redraw(){
  const version=++count;if(typeof cleanup==='function')cleanup();cleanup=null;body.replaceChildren();
  const panel=document.createElement('div');body.append(panel);
  const ctx={t,en,date,card,cards,events,id:currentId(),today:LAST,go,source,esc,csv,sub,setSub,dateText,download,setDate,changeId:newId=>location.hash=go(view,newId)};
  try{
   if(view==='point'){
    panel.textContent=t('Wczytywanie…','Loading…');
    const m=await import('./point.js?v=6');
    if(closed||version!==count)return;
    cleanup=m.mountPoint(panel,ctx,invalid);return;
   }
   if(view==='model'&&(date<LAST||!card.photos.some(p=>p.f.endsWith('-model.webp')))){
    historyPanel(panel,ctx);
    if(date<LAST)return;
   }
   if(view==='model'||view==='joins'){
    const noBody=view==='model'&&!card.photos.some(p=>p.f.endsWith('-model.webp'));
    if(!noBody){
     panel.textContent=t('Wczytywanie…','Loading…');
     const m=await import(view==='model'?'./geometry.js?v=5':'./joins.js?v=7');
     if(closed||version!==count)return;
     panel.replaceChildren();
     cleanup=view==='model'?m.mountGeometry(panel,card,ctx):m.mountJoins(panel,cards,ctx);
    }
    if(view==='model'&&date===LAST){
     const picks=document.createElement('div');body.append(picks);
     const resp=await fetch(new URL('./geo/manifest.json',import.meta.url));
     if(!resp.ok||closed||version!==count)return;
     const manifest=await resp.json();
     const mapped=cards.filter(d=>manifest[d.id]?.map);
     picks.innerHTML='<details class="ax-fold"><summary>'+t('Zwoje i fragmenty z mapą 3D','Scrolls and fragments with 3D maps')+'</summary><span class="ax-note">'+t('Wybierz obiekt, aby zobaczyć jego powierzchnie.','Select an object to display its surfaces.')+'</span><div class="ax-strip">'+mapped.map(d=>'<a class="'+(card===d?'ax-selected':'')+'" href="'+go('model',d.id,date,'xyz')+'">'+esc(d.label)+' · '+manifest[d.id].map.segments.length+'</a>').join('')+'</div></details>';
    }
   }else cleanup=({ink:mountInk,time:mountTime,scans:mountScans,gaps:mountCoverage})[view](panel,ctx);
  }catch(err){
   console.error(err);
   panel.textContent=t('Nie udało się otworzyć tego widoku.','This view could not be opened.');
  }
 }
 function setDate(next){
  closeIndex();dates(validDate(next));sub='';sync();redraw();
 }
 function step(by){
  const before=steps.filter(d=>d<date);
  if(by<0&&date===LAST&&!records.has(LAST))before.pop();
  const next=by>0?steps.find(d=>d>date):before.at(-1);
  if(next)setDate(next);
 }
 const toggle=$('.cm-view'),tabs=$('#ax-nav');
 const showViews=open=>{toggle.setAttribute('aria-expanded',String(open));tabs.classList.toggle('expanded',open)};
 toggle.onclick=()=>showViews(!tabs.classList.contains('expanded'));
 root.onkeydown=e=>{if(e.key==='Escape'&&tabs.classList.contains('expanded')){showViews(false);toggle.focus()}};
 tabs.onclick=()=>showViews(false);
 $('#ax-item').onchange=e=>location.hash=go(view,e.target.value);
 for(const b of root.querySelectorAll('[data-shift]'))b.onclick=()=>step(+b.dataset.shift);
 $('.ax-marks').innerHTML=steps.length<2?'':steps.map(d=>'<i data-day="'+d+'" class="'+(d===LAST?'edition':'')+'"></i>').join('');
 const index=$('#ax-count'),menu=$('#ax-events');
 const closeIndex=()=>{menu.hidden=true;index.setAttribute('aria-expanded','false')};
 if(steps.length>1){
  const label=p('Wybierz wydarzenie','Choose an event','Scegli un evento','Choisir un événement','Ereignis wählen','Επιλογή γεγονότος');
  index.title=label;index.setAttribute('aria-label',label);
  menu.innerHTML=steps.map(day=>'<button data-stop="'+day+'"><time datetime="'+day+'">'+dateText(day)+'</time><span>'+records.get(day).map(esc).join('<br>')+'</span></button>').join('');
  index.onclick=()=>{
   if(!menu.hidden){closeIndex();return}
   menu.hidden=false;index.setAttribute('aria-expanded','true');
   const item=menu.querySelector('[aria-current=true]')||menu.firstElementChild;
   menu.scrollTop=item.offsetTop-menu.offsetTop-(menu.clientHeight-item.offsetHeight)/2;
   item.focus({preventScroll:true});
  };
  menu.onkeydown=e=>{if(e.key==='Escape'){closeIndex();index.focus()}};
  menu.onclick=e=>{const b=e.target.closest('button');if(b){setDate(b.dataset.stop);index.focus({preventScroll:true})}};
 }
 range.oninput=range.onchange=()=>{
  const d=steps[Number(range.value)-(Number(range.max)===steps.length?1:0)];
  if(d&&d!==date)setDate(d);
 };
 // A tap on an adjacent marker can land inside the native thumb on small screens.
 const markerAt=e=>{
  const r=range.getBoundingClientRect();
  const fraction=Math.min(1,Math.max(0,(e.clientX-r.left-10)/(r.width-20)));
  const d=steps[Math.round(fraction*Number(range.max))-(Number(range.max)===steps.length?1:0)];
  return d;
 };
 let tap=null;
 range.onpointerdown=e=>{tap={x:e.clientX,day:markerAt(e),start:date}};
 range.onpointercancel=()=>{tap=null};
 range.onclick=e=>{
  if(tap&&tap.day&&tap.start===date&&tap.day!==date&&Math.abs(tap.x-e.clientX)<4)setDate(tap.day);
  tap=null;
 };
 range.onpointermove=e=>{
  const d=markerAt(e);
  range.title=d?dateText(d)+' · '+records.get(d).join(' · '):'';
 };
 cal.onchange=()=>{if(cal.validity.valid&&cal.value)setDate(cal.value);else cal.value=date};
 $('#ax-reset').onclick=()=>{setDate(LAST);cal.focus({preventScroll:true})};
 $('#ax-link').onclick=async e=>{
  const b=e.currentTarget;
  try{
   await navigator.clipboard.writeText(location.href);
   b.classList.add('copied');b.setAttribute('aria-label',t('Skopiowano','Copied'));
   const toast=document.getElementById('toast');
   if(toast){toast.textContent=t('Skopiowano','Copied');setTimeout(()=>{if(toast.textContent===t('Skopiowano','Copied'))toast.textContent=''},1800)}
   setTimeout(()=>{b.classList.remove('copied');b.setAttribute('aria-label',copy)},1800);
  }catch{window.prompt(t('Link do widoku','View URL'),location.href)}
 };
 dates(date);sync();redraw();
 return ()=>{closed=true;if(typeof cleanup==='function')cleanup()};
}
