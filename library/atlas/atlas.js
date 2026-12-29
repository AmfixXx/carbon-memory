import {mountInk} from './ink.js?v=4';
import {indexed} from './locator.js?v=4';
import {mountCoverage, mountScans, mountTime, publications, historyPanel} from './evidence.js?v=4';
const FIRST='2023-01-01', LAST='2026-12-29', DAY=86400000;
function validDate(value){
 if(!/^\d{4}-\d{2}-\d{2}$/.test(value)||value<FIRST||value>LAST)return LAST;
 const date=new Date(value);
 return isFinite(date)&&date.toISOString().slice(0,10)===value?value:LAST;
}
const esc=value=>String(value??'').replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;');
const source=(url,title)=>'<a class="link" href="'+esc(url)+'" target="_blank" rel="noopener noreferrer">'+esc(title)+' ↗</a>';
const day=date=>(Date.parse(date)-Date.parse(FIRST))/DAY;
const dateAt=n=>new Date(Date.parse(FIRST)+n*DAY).toISOString().slice(0,10);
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
 const views={model:t('Bryła i powierzchnie','Model & surfaces'),point:'XYZ → TIFF',ink:t('Atrament','Ink map'),gaps:t('Luki w pokryciu','Coverage gaps'),time:t('Oś czasu','Timeline'),scans:t('Historia TK','Scan history'),joins:t('Fragmenty','Fragments')};
 const [,key,id,chosen,detail='']=location.hash.split('/');
 const view=Object.hasOwn(views,key)?key:'model';
 const initial={point:'PHerc1667',ink:'PHerc0172',gaps:'PHerc1667',scans:'PHerc1667',model:'PHerc1667'};
 const allowAll=['time','joins'].includes(view);
 const card=cards.find(d=>d.id===id)||(allowAll?null:cards.find(d=>d.id===initial[view]));
 const invalid=view==='point'&&((id&&card?.id!==id)||(chosen&&chosen!==LAST)||(detail&&!/^[a-zA-Z0-9._~-]{1,125}$/.test(detail))||location.hash.split('/').length>5);
 const dId=card?.id||'all';
 let date=validDate(chosen),sub=/^[a-zA-Z0-9._~-]{1,125}$/.test(detail)?detail:'';
 const dateText=s=>new Date(s).toLocaleDateString(CM.locale,{timeZone:'UTC',year:'numeric',month:'short',day:'numeric'});
 const go=(k=view,id=dId,asOf=k==='point'?LAST:date,s='')=>'#atlas/'+k+'/'+id+'/'+asOf+(s?'/'+s:'');
 const points=publications(events,t).filter(e=>!card||view==='joins'||e[1]===card.id).map(e=>e[0]);
 const scans=card?.scans.map(([s])=>s.slice(0,4)+'-'+s.slice(4,6)+'-'+s.slice(6,8))||[];
 const datesForView=view==='scans'?scans:view==='model'?[...scans,...points]:points;
 const steps=[...new Set([FIRST,...datesForView,LAST])].sort();

 document.title=views[view]+(card?' · '+card.label:'')+' · Carbon Memory';
 root.innerHTML=`
 <div class="ax-top"><div><div class="kicker">Carbon Memory · Herculaneum</div><h1>${t('Atlas zwojów','Scroll atlas')}</h1></div>
 <div class="ax-object"><label for="ax-item">${t('Obiekt','Object')}</label>
 <select id="ax-item">${allowAll?'<option value="all">'+t('Wszystkie obiekty','All objects')+'</option>':''}${cards.filter(d=>view!=='point'||indexed(d.id)||d===card).map(d=>'<option value="'+d.id+'" '+(d===card?'selected':'')+'>'+esc(d.label+(d.alias?' · '+d.alias:''))+'</option>').join('')}</select>
 ${card?'<a class="btn" href="#obiekt/'+dId+'">'+t('Karta','Record')+' ↗</a>':''}</div></div>
 <button class="cm-view" aria-controls="ax-nav" aria-expanded="false"><span>${CM.pick('Widok','View','Vista','Vue','Ansicht','Προβολή')}</span><strong>${views[view]}</strong></button>
 <nav id="ax-nav" class="ax-nav"  aria-label="Atlas">${Object.entries(views).map(([k,v])=>'<a '+(k===view?'class="on" aria-current="page"':'')+' data-go="'+k+'" href="'+go(k)+'">'+v+'</a>').join('')}</nav>
 <div class="ax-when" ${view==='point'?'hidden':''}>
 <div class="ax-date"><button data-shift="-1" aria-label="${t('Poprzednia data','Previous date')}">‹</button><input id="ax-cal" type="date" min="${FIRST}" max="${LAST}" value="${date}" aria-label="${t('Stan na dzień','As of')}"><button data-shift="1" aria-label="${t('Następna data','Next date')}">›</button></div>
 <div class="ax-slide"><input id="ax-range" type="range" min="0" max="${day(LAST)}" value="${day(date)}" aria-label="${t('Oś czasu','Timeline')}"><div class="ax-marks"></div></div>
 <button class="btn" id="ax-reset" title="29 XII 2026">${t('Stan wydania','Latest edition')}</button>
 </div>
 <div class="ax-context"><span id="ax-asof" role="status"></span><button class="txt" id="ax-link">${t('Kopiuj link do widoku','Copy view link')} ↗</button></div>
 <section class="ax-body"></section>
`;
 const $=s=>root.querySelector(s),cal=$('#ax-cal'),range=$('#ax-range'),body=$('.ax-body');
 let count=0,cleanup=null,closed=false,defer;
 const currentId=()=>view==='joins'&&dId==='all'?'':card?.id;
 function sync(){
  const target=go(view,dId,date,sub);
  if(!invalid&&location.hash!==target)history.replaceState(null,'',target);
  languageLink();
  for(const a of root.querySelectorAll('[data-go]'))a.href=go(a.dataset.go);
 }
 const setSub=s=>{sub=s;sync()};
 function dates(x){
  date=x;cal.value=date;range.value=day(date);
  range.setAttribute('aria-valuetext',dateText(date));
  range.style.setProperty('--pos',day(date)/day(LAST)*100+'%');
  const note=view==='scans'?t('Data z ID skanu','Date from scan ID'):date===LAST?t('Stan wydania','Latest edition'):t('Stan na dzień','As of');
  $('#ax-asof').innerHTML='<span>'+note+'</span> <time datetime="'+date+'">'+dateText(date)+'</time>';
  for(const b of root.querySelectorAll('[data-shift]'))b.disabled=b.dataset.shift==='1'?date===LAST:date===FIRST;
 }
 async function redraw(){
  const version=++count;if(typeof cleanup==='function')cleanup();cleanup=null;body.classList.remove('ax-busy');body.replaceChildren();
  const panel=document.createElement('div');body.append(panel);
  const ctx={t,en,date,card,cards,events,id:currentId(),today:LAST,go,source,esc,csv,sub,setSub,dateText,download,setDate,changeId:newId=>location.hash=go(view,newId)};
  try{
   if(view==='point'){
    panel.textContent=t('Wczytywanie…','Loading…');
    const m=await import('./point.js?v=4');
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
     const m=await import(view==='model'?'./geometry.js?v=4':'./joins.js?v=3');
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
     picks.innerHTML='<div class="ax-header"><h3>'+t('Zwoje i fragmenty z mapą 3D','Scrolls and fragments with 3D maps')+'</h3><span class="ax-note">'+t('Wybierz obiekt, aby zobaczyć jego powierzchnie.','Select an object to display its surfaces.')+'</span></div><div class="ax-strip">'+mapped.map(d=>'<a class="'+(card===d?'ax-selected':'')+'" href="'+go('model',d.id,date,'xyz')+'">'+esc(d.label)+' · '+manifest[d.id].map.segments.length+'</a>').join('')+'</div>';
    }
   }else cleanup=({ink:mountInk,time:mountTime,scans:mountScans,gaps:mountCoverage})[view](panel,ctx);
  }catch(err){
   console.error(err);
   panel.textContent=t('Nie udało się otworzyć tego widoku.','This view could not be opened.');
  }
 }
 function setDate(next){
  clearTimeout(defer);dates(validDate(next));sub='';sync();redraw();
 }
 function step(by){
  const values=by>0?steps:[...steps].reverse();
  setDate(values.find(d=>by>0?d>date:d<date)||date);
 }
 const toggle=$('.cm-view'),tabs=$('#ax-nav');
 const showViews=open=>{toggle.setAttribute('aria-expanded',String(open));tabs.classList.toggle('expanded',open)};
 toggle.onclick=()=>showViews(!tabs.classList.contains('expanded'));
 root.onkeydown=e=>{if(e.key==='Escape'&&tabs.classList.contains('expanded')){showViews(false);toggle.focus()}};
 tabs.onclick=()=>showViews(false);
 $('#ax-item').onchange=e=>location.hash=go(view,e.target.value);
 for(const b of root.querySelectorAll('[data-shift]'))b.onclick=()=>step(+b.dataset.shift);
 $('.ax-marks').innerHTML=steps.slice(1,-1).map(d=>'<i style="left:'+day(d)/day(LAST)*100+'%"></i>').join('');
 range.oninput=()=>{clearTimeout(defer);dates(dateAt(+range.value));if(view==='time'||view==='scans'){setDate(date);return}body.classList.add('ax-busy');defer=setTimeout(()=>setDate(date),120)};
 range.onchange=()=>setDate(dateAt(+range.value));
 cal.onchange=()=>{if(cal.validity.valid&&cal.value)setDate(cal.value)};
 $('#ax-reset').onclick=()=>setDate(LAST);
 $('#ax-link').onclick=async e=>{
  const b=e.currentTarget,old=b.textContent;
  try{await navigator.clipboard.writeText(location.href);b.textContent=t('Skopiowano','Copied');setTimeout(()=>b.textContent=old,1800)}
  catch{window.prompt(t('Link do widoku','View URL'),location.href)}
 };
 dates(date);sync();redraw();
 return ()=>{closed=true;clearTimeout(defer);if(typeof cleanup==='function')cleanup()};
}
