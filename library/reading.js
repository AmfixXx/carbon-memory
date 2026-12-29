// Progressive enhancement: the original controls remain the source of truth.
(()=>{
 const p=CM.pick;
 const chooseObject=p('Wybierz zwój lub fragment','Choose a scroll or fragment','Scegli un rotolo o un frammento','Choisir un rouleau ou un fragment','Rolle oder Fragment wählen','Επιλογή κυλίνδρου ή αποσπάσματος');
 const findObject=p('Numer, nazwa lub sygnatura','Number, name or shelfmark','Numero, nome o segnatura','Numéro, nom ou cote','Nummer, Name oder Signatur','Αριθμός, όνομα ή κωδικός');
 const filter=p('Filtruj listę','Filter options','Filtra elenco','Filtrer la liste','Liste filtern','Φίλτρο λίστας');
 const none=p('Brak wyników. Spróbuj innego numeru.','No matches. Try a different number.','Nessun risultato. Prova un altro numero.','Aucun résultat. Essayez un autre numéro.','Keine Treffer. Andere Nummer versuchen.','Χωρίς αποτέλεσμα. Δοκιμάστε άλλον αριθμό.');
 const results=p('Wyniki','Results','Risultati','Résultats','Treffer','Αποτελέσματα');
 const sheet=CM.dialog('cm-options',chooseObject);
 sheet.insertAdjacentHTML('beforeend','<label class="cm-query">'+icon('search')+'<input type="search" autocapitalize="off" autocomplete="off"></label><div class="cm-count" role="status" aria-live="polite"></div><div class="cm-list"></div>');
 const query=sheet.querySelector('input'),list=sheet.querySelector('.cm-list');
 let control,trigger,entries=[],objects=false;
 const natural=new Intl.Collator(CM.locale,{numeric:true,sensitivity:'base'});
 const names=new WeakMap();
 function wordsFor(s){
  const label=s.labels?.[0];
  return s.id==='ax-item'?chooseObject:s.getAttribute('aria-label')||label?.firstChild?.textContent.trim()||filter;
 }
 function sync(s){
  const btn=names.get(s);if(!btn)return;
  const label=CM.tr(s.selectedOptions[0]?.textContent.trim()||'—');
  const obj=all.get(s.value);
  const title=wordsFor(s);
  btn.setAttribute('aria-label',CM.tr(title)+' · '+label);
  btn.disabled=s.disabled||s.length<2;
  btn.innerHTML=(obj?icon('search'):'')+'<span>'+esc(label)+'</span><svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="m6 9 6 6 6-6"/></svg>';
 }
 function draw(){
  const q=norm(query.value);
  const matches=entries.filter(item=>!q||item.terms.some(a=>a.includes(q)));
  if(q&&objects)matches.sort((a,b)=>Number(b.terms.includes(q))-Number(a.terms.includes(q)));
  sheet.querySelector('.cm-count').textContent=results+' · '+matches.length+' / '+entries.length;
  list.innerHTML=matches.map(({index,name,obj,group})=>{
   const media=obj?.photos.find(x=>x.f.endsWith('-model.webp'))||obj?.photos[0];
   const selected=index===control.selectedIndex;
   const desc=obj?[obj.alias,obj.type,obj.city].filter(Boolean).join(' · '):group;
   return '<button type="button" class="cm-row" data-index="'+index+'" aria-pressed="'+selected+'">'+
     (media?pic(media.f,'','cm-thumb'):obj?'<span class="cm-thumb">'+icon('empty')+'</span>':'')+
     '<span><strong>'+esc(obj?.label||name)+'</strong>'+(desc?'<small>'+esc(desc)+'</small>':'')+'</span>'+
     (selected?'<span aria-hidden="true">✓</span>':'')+'</button>';
  }).join('')||'<p class="cm-empty">'+none+'</p>';
  list.scrollTop=0;
 }
 function open(s,btn){
  control=s;trigger=btn;objects=s.id==='ax-item'||/^obj\d$/.test(s.id);
  sheet.querySelector('h2').textContent=objects?chooseObject:wordsFor(s);
  entries=Array.from(s.options).filter(o=>!o.disabled).map(o=>{
   const obj=objects?all.get(o.value):null,name=CM.tr(o.textContent.trim());
   const group=o.closest('optgroup')?.label||'';
   const terms=[name,group,o.value,obj?.label,obj?.city,obj?.type,obj?.alias,obj&&aliasOf(obj)].filter(Boolean).flatMap(x=>[norm(x),norm(CM.tr(x))]);
   return {index:o.index,obj,name,terms,group};
  });
  if(objects)entries.sort((a,b)=>a.obj&&b.obj?natural.compare(a.obj.label,b.obj.label):Number(!!a.obj)-Number(!!b.obj));
  query.value='';query.placeholder=objects?findObject:filter;query.setAttribute('aria-label',query.placeholder);
  query.parentElement.hidden=entries.length<6&&!objects;
  sheet.classList.toggle('cm-long',entries.length>7);
  draw();sheet.showModal();
  const current=list.querySelector('[aria-pressed=true]');
  if(!query.parentElement.hidden&&matchMedia('(pointer:fine)').matches)query.focus();
  else if(query.parentElement.hidden)current?.focus();
  if(current)current.scrollIntoView({block:'nearest'});
  fit();
 }
 function fit(){
  if(!sheet.open||!window.visualViewport)return;
  sheet.style.setProperty('--room',Math.floor(visualViewport.height-10)+'px');
  sheet.style.setProperty('--lift',Math.max(0,innerHeight-visualViewport.height-visualViewport.offsetTop)+'px');
 }
 window.visualViewport?.addEventListener('resize',fit);
 query.oninput=draw;
 sheet.onkeydown=e=>{
  if(e.key==='Escape'){e.preventDefault();sheet.close();trigger.focus({preventScroll:true});return}
  const items=Array.from(list.querySelectorAll('button'));
  const i=items.indexOf(e.target);
  if(e.target===query&&e.key==='Enter'&&items.length){e.preventDefault();items[0].click();return}
  if(e.key==='ArrowDown'||e.key==='ArrowUp'){
   e.preventDefault();const n=i+(e.key==='ArrowDown'?1:-1);
   if(n<0&&!query.parentElement.hidden)query.focus();else items[Math.max(0,Math.min(n,items.length-1))]?.focus();
  }
 };
 list.onclick=e=>{
  const row=e.target.closest('button');if(!row)return;
  const s=control,n=+row.dataset.index;
  sheet.close();trigger.focus({preventScroll:true});
  if(n===s.selectedIndex)return;
  s.selectedIndex=n;sync(s);
  s.dispatchEvent(new Event('input',{bubbles:true}));
  s.dispatchEvent(new Event('change',{bubbles:true}));
  if(s.id)requestAnimationFrame(()=>names.get(document.getElementById(s.id))?.focus({preventScroll:true}));
 };
 window.addEventListener('hashchange',()=>{if(sheet.open)sheet.close()});
 function enhance(s){
  if(names.has(s)){sync(s);return}
  if(!s.length||s.multiple)return;
  const btn=document.createElement('button');btn.type='button';
  btn.className='cm-pick'+(s.classList.contains('cmj-select')?' cmj-select':'');
  if(s.id)btn.id='pick-'+s.id;
  btn.setAttribute('aria-haspopup','dialog');btn.setAttribute('aria-controls',sheet.id);
  btn.onclick=()=>open(s,btn);
  names.set(s,btn);sync(s);
  s.after(btn);s.classList.add('cm-native');s.tabIndex=-1;
  s.addEventListener('change',()=>sync(s));
  s.addEventListener('cm-sync',()=>sync(s));
 }
 function scan(node){
  if(node.nodeType!==1||!node.isConnected)return;
  if(node.matches('select'))enhance(node);
  else for(const s of node.querySelectorAll('select'))enhance(s);
 }
 new MutationObserver(records=>{
  const changed=new Set();
  for(const record of records){
   if(record.target.matches?.('select'))changed.add(record.target);
   for(const node of record.addedNodes)scan(node);
  }
  for(const s of changed)if(s.isConnected)enhance(s);
 }).observe(app,{subtree:true,childList:true});
 scan(app);
 const motion=window.matchMedia('(prefers-reduced-motion: reduce)');
 const pause=document.createElement('button');pause.id='cm-motion';pause.type='button';
 const field=document.querySelector('#cm-field');
 document.querySelector('.cm-right').prepend(pause);
 let paused=motion.matches;
 try{paused||=localStorage.getItem('cm-pause')==='yes'}catch{}
 function update(){
  const text=paused?p('Włącz animację','Play animation','Avvia animazione','Activer l’animation','Animation abspielen','Έναρξη κίνησης'):p('Zatrzymaj animację','Pause animation','Ferma animazione','Suspendre l’animation','Animation anhalten','Παύση κίνησης');
  pause.textContent=paused?'▷':'Ⅱ';pause.setAttribute('aria-label',text);pause.title=text;
  pause.hidden=motion.matches;
 }
 pause.onclick=()=>{paused=!paused;update();try{localStorage.setItem('cm-pause',paused?'yes':'no')}catch{}};
 motion.addEventListener('change',()=>{paused=motion.matches;update()});
 update();
 Promise.all([import('../ash.js'),import('../letters.js?v=3')]).then(([a,b])=>{
  const stopped=()=>paused||document.hidden||sheet.open;
  a.ash(field,stopped);b.letters(stopped,field);
 }).catch(()=>{pause.hidden=true});
})();
