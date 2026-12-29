import {historyPanel} from './evidence.js?v=9';
// Rectangles in percentages of the published figures, manually located for navigation.
// They identify passages, not individual glyph masks or coordinates in CT.
function passages(t){
 return {
 'scroll5-title-boxes.webp':[
  ['read',6,15,70,41,'ΦΙΛΟΔΗΜΟΥ',t('Imię autora w pierwszym wierszu. Papirolodzy VC zgodnie rozpoznali Filodemosa.','Name in the first line. The VC papyrologists agreed on Philodemus.')],
  ['read',10,51,53,33,'ΚΑΚΙΩΝ',t('Drugi wiersz tytułu „O wadach”.','Second line of the title On Vices.')],
  ['maybe',62,50,13,35,t('Numer księgi','Book number'),t('W pierwszym ogłoszeniu z 5 maja 2025 odczyt numeru I był mniej pewny.','The original 5 May 2025 announcement marked the reading of Book I as less certain.')]],
 'pherc0846a-chen.webp':[
  ['read',9,44,74,22,t('Wiersz drugi','Second line'),t('Rozpoznano wyrażenie o człowieku. Istnieją różne rekonstrukcje początku.','The phrase refers to a man. The opening can be restored in several ways.')],
  ['maybe',12,66,65,20,t('Wiersz trzeci','Third line'),t('Zaproponowano słowo oznaczające usposobienie. Interpretacja jest niepewna.','A word for disposition has been proposed. This reading is uncertain.')]],
 'pherc0846b-koenders.webp':[
  ['maybe',26,6,40,16,'α̣παντα',t('Pierwszy znak i podział na słowa dopuszczają różne interpretacje.','The first letter and the word division allow several interpretations.')],
  ['read',39,22,27,14,'εστιν',t('Sekwencja oznaczona na opublikowanym obrazie.','Sequence marked on the published image.')]],
 'fig4.webp':[
  ['read',1.2,51,97.5,47,t('Tytuł i autor','Title and author'),t('Dolny panel przedstawia końcowy zapis dzieła Filodemosa. Górny panel pokazuje powierzchnię.','The lower panel shows the end title of the work by Philodemus. The upper panel shows the surface.')]],
 'pherc0306b-warner-bodill.webp':[
  ['read',19,49,80,24,t('Wiersz na w074','Line on w074'),t('Kadr zespołu pokazuje zapis w górnej części zwoju. Transkrypcja znajduje się poniżej.','The team’s image shows writing in the upper half of the roll. The transcription is printed underneath.')]],
 'pherc0211-priyank.webp':[
  ['read',0,0,100,46,t('Opublikowany wiersz','Published line'),t('Wąski pas ponad transkrypcją. Kolor pokazuje wynik modelu.','Narrow band above the transcription. Colour represents model output.')]],
 'pherc0125-stewart.webp':[
  ['read',17,24,55,26,t('Owinięcia 68–96','Wraps 68–96'),t('Przybliżony obszar wiersza w opublikowanym kadrze.','Approximate line region in the published crop.')]]
 };
}
import {showFrame} from './frames.js?v=4';
export function mountInk(root,ctx){
 const {t,date,today,card:d,cards,events,go,esc,source,sub,setSub,download,dateText}=ctx;
 const rows=CMHistory.readings(events).filter(e=>e[1]===d.id&&e[0]<=date);
 const labels=passages(t);
 const names={read:t('Opublikowany odczyt','Published reading'),maybe:t('Hipoteza','Tentative reading'),model:t('Predykcja modelu','Model prediction')};
 const views=[];
 for(const [k,p] of d.photos.entries()){
  const row=rows.find(e=>e[3]===p.f);
  if(!row||d.id==='PHercParis4')continue;
  const type=p.f==='0172_banner_full.jpg'?'model':'read';
  views.push({...p,key:'p'+k,type,row});
 }
 if(date===today){
  for(const [k,p] of d.photos.entries()){
   if(['banner-full.webp','0172_ink.jpg'].includes(p.f))views.push({...p,key:'p'+k,type:p.f.startsWith('0172')?'model':'read',row:rows[0]});
  }
  for(const [k,s] of d.seg.entries()){
   if(s[3])views.push({key:'s'+k,type:'model',f:s[3],u:s[4],c:s[1]+' · '+s[0],segment:s});
  }
 }
 const [key,px,py]=sub.split('~');
 // A date selected on the timeline should open the image published on that day.
 const recent=views.filter(v=>v.row&&v.key.startsWith('p')).sort((a,b)=>b.row[0].localeCompare(a.row[0]))[0];
 const start=views.find(v=>v.key===key)||(date<today&&recent)||views.find(v=>labels[v.f])||views[0];
 const alternatives=cards.filter(x=>CMHistory.readings(events).some(e=>e[1]===x.id&&e[0]<=date)||date===today&&x.seg.some(s=>s[3]));
 const strip='<details class="ax-fold"><summary>'+t('Obiekty z dostępnymi świadectwami','Objects with evidence')+'</summary><div class="ax-strip">'+alternatives.map(x=>'<a class="'+(x===d?'ax-selected':'')+'" href="'+go('ink',x.id)+'">'+x.label+'</a>').join('')+'</div></details>';
 if(!start||(date<today&&rows[0]&&!rows[0][3])){
  historyPanel(root,ctx,true);
  if(date===today&&d.elsewhere.length)root.insertAdjacentHTML('beforeend','<div class="ax-strip">'+d.elsewhere.map(p=>source(p.u,p.c)).join(' ')+'</div>');
  if(alternatives.some(x=>x!==d))root.insertAdjacentHTML('beforeend',strip);
  return;
 }
 root.innerHTML=`<div class="ax-header"><h2>${t('Mapa atramentu','Ink map')}</h2><select id="ax-figure" aria-label="${t('Ilustracja','Figure')}">${views.map(x=>'<option value="'+x.key+'">'+names[x.type]+' · '+esc(x.c)+'</option>').join('')}</select></div>
 <div class="ax-ink"><div><div class="ax-stage" id="ax-stage"><div id="ax-paper" class="ax-paper"></div></div>
 <div class="ax-header"><div class="inline"><button class="btn" data-z="0.5">−</button><button class="btn" data-z="1">100%</button><button class="btn" data-z="2">+</button></div><code id="ax-coords"></code></div>
 <p class="ax-note">${t('Kliknij obraz, aby wskazać punkt. X i Y liczymy w pikselach tej ilustracji od lewego górnego rogu. Po powiększeniu przewijaj kadr.','Click the image to mark a point. X and Y are pixels of this illustration from the top left. Scroll to pan when zoomed.')}</p></div>
 <aside role="none"><div id="ax-explain"></div><details class="ax-fold"><summary>${CM.pick("Notatka i eksport","Note and export","Nota ed esportazione","Note et export","Notiz und Export","Σημείωση και εξαγωγή")}</summary><label class="ax-field">${t('Własna notatka · wyłącznie w eksporcie JSON','Personal note · only in the JSON export')}<textarea id="ax-memo" maxlength="3000"></textarea></label><div class="ax-tools"><button class="btn" data-save-point>JSON ↓</button><button class="btn" data-erase>${t('Usuń punkt','Clear point')}</button></div></details></aside></div>${strip}`;
 const $=s=>root.querySelector(s),paper=$('#ax-paper'),stage=$('#ax-stage'),picker=$('#ax-figure');
 let current,zoom=1,point=null;
 const fit=()=>{
  const img=paper.querySelector('img');if(!img?.naturalWidth)return;
  const w=Math.min(stage.clientWidth-4,(stage.clientHeight-4)*img.naturalWidth/img.naturalHeight)*zoom;
  paper.style.width=w+'px';paper.style.height=w*img.naturalHeight/img.naturalWidth+'px';
  $('[data-z="1"]').textContent=Math.round(100*zoom)+'%';
 };
 function mark(x,y,persist=true){
  point=x==null?null:[x,y];
  const img=paper.querySelector('img'),pin=$('#ax-pin');
  pin.hidden=!point;
  if(point){pin.style.left=(x+.5)/img.naturalWidth*100+'%';pin.style.top=(y+.5)/img.naturalHeight*100+'%'}
  $('#ax-coords').textContent=point?'X '+x+' · Y '+y+' px':img.naturalWidth+' × '+img.naturalHeight+' px';
  $('[data-erase]').disabled=!point;
  if(persist)setSub(current.key+(point?'~'+x+'~'+y:''));
 }
 function show(v){
  current=v;picker.value=v.key;$('#ax-memo').value='';zoom=1;point=null;
  const regions=labels[v.f]||[];
  const img=new Image();img.alt=v.c;img.draggable=false;
  paper.replaceChildren(img);
  paper.insertAdjacentHTML('beforeend',regions.map(([k,x,y,w,h,title],n)=>'<button data-region="'+n+'" aria-label="'+esc(title)+'" class="ax-rect ax-'+k+'" style="left:'+x+'%;top:'+y+'%;width:'+w+'%;height:'+h+'%"><span>'+(n+1)+'</span></button>').join('')+'<i id="ax-pin" hidden></i>');
  img.onload=()=>{
   if(img!==paper.firstChild)return;
   fit();stage.scrollTo(0,0);
   if(v.key===key&&sub===location.hash.split('/').at(-1)&&/^\d+$/.test(px)&&/^\d+$/.test(py)&&+px<img.naturalWidth&&+py<img.naturalHeight)mark(+px,+py,false);else mark(null,null,false);
  };
  img.src='media/'+v.f;
  const href=v.row?.[4]||d.links[0][1];
  const for1447=d.id==='PHerc1447'&&v.segment?.[2]==='20260928183145-w062';
  const note1447=CM.pick('Organizatorzy ogłosili znalezienie liter w PHerc. 1447. Dla tego kadru w062 nie znaleźliśmy opublikowanej transkrypcji. Jasne miejsca wskazują, gdzie model Reader v3 przewiduje atrament.','Organisers reported letters in PHerc. 1447. We found no published transcription of this w062 image. Bright areas mark ink predicted by Reader v3.','Gli organizzatori hanno segnalato lettere nel PHerc. 1447. Non abbiamo trovato una trascrizione pubblicata di questo riquadro di w062. Le aree chiare indicano l’inchiostro previsto da Reader v3.','Les organisateurs ont signalé des lettres dans le PHerc. 1447. Nous n’avons trouvé aucune transcription publiée de cette vue de w062. Les zones claires indiquent l’encre prédite par Reader v3.','Die Veranstalter meldeten Buchstaben in PHerc. 1447. Für diesen Ausschnitt von w062 fanden wir keine veröffentlichte Transkription. Helle Bereiche zeigen die Tintenvorhersage von Reader v3.','Οι διοργανωτές ανακοίνωσαν γράμματα στον PHerc. 1447. Δεν βρήκαμε δημοσιευμένη μεταγραφή αυτής της εικόνας του w062. Οι φωτεινές περιοχές δείχνουν μελάνι κατά την πρόβλεψη του Reader v3.');
  $('#ax-explain').innerHTML='<div class="ax-inktype ax-'+v.type+'">'+names[v.type]+'</div><h3>'+esc(v.c)+'</h3>'+
   (for1447?'<p>'+note1447+'</p><div class="cm-sources"><a class="link" href="'+go('time',d.id)+'">'+t('Oś czasu','Timeline')+' →</a><a class="link" href="#nagrody/'+d.id+'">'+CMPrizes.label+' →</a></div>':'')+
   (v.segment?'<code>'+esc(v.segment[2])+'</code><div class="pt-frame"></div>':'')+
   (for1447?'':'<p class="ax-note">'+(v.type==='model'?t('Ta mapa to wynik modelu. Nie pozwala sama potwierdzić litery.','The map is a model output. It cannot confirm letters on its own.'):t('Odczyt dotyczy fragmentu ilustracji. Ramki wyznaczono ręcznie na potrzeby nawigacji. Nie są maskami znaków.','The reading applies to part of the figure. Hand-placed navigation boxes do not delineate individual glyphs.'))+'</p>')+
   (regions.length?'<div class="inline">'+['read','maybe'].filter(k=>regions.some(r=>r[0]===k)).map(k=>'<label class="ax-inktype ax-'+k+'"><input checked type="checkbox" data-show="'+k+'">'+names[k]+'</label>').join('')+'</div>':'')+
   regions.map(([k,x,y,w,h,title,note],n)=>'<button class="ax-reading ax-'+k+'" data-jump="'+n+'"><b>'+(n+1)+' · '+esc(title)+'</b><br>'+esc(note)+'</button>').join('')+
   '<div class="ax-foot">'+source(href,v.row?dateText(v.row[0]):'VC · '+d.label)+' · '+source(v.u,t('Źródło obrazu','Image source'))+'</div>';
  if(v.segment&&date===today)showFrame($('.pt-frame'),d.id,today,v.segment);
  for(const box of root.querySelectorAll('[data-show]'))box.onchange=()=>{
   for(const e of root.querySelectorAll('.ax-rect.ax-'+box.dataset.show+',.ax-reading.ax-'+box.dataset.show))e.hidden=!box.checked;
  };
  for(const b of root.querySelectorAll('[data-jump]'))b.onclick=()=>{
   const r=regions[+b.dataset.jump];if(!img.naturalWidth)return;
   mark(Math.floor((r[1]+r[3]/2)*img.naturalWidth/100),Math.floor((r[2]+r[4]/2)*img.naturalHeight/100));
   pan();
  };
 }
 function pan(){
  const pin=$('#ax-pin');
  stage.scrollTo(point?paper.offsetLeft+pin.offsetLeft-stage.clientWidth/2:(stage.scrollWidth-stage.clientWidth)/2,point?paper.offsetTop+pin.offsetTop-stage.clientHeight/2:(stage.scrollHeight-stage.clientHeight)/2);
 }
 paper.onclick=e=>{
  const img=paper.firstChild,r=img.getBoundingClientRect();
  if(!img.naturalWidth)return;
  const coord=(value,size)=>Math.max(0,Math.min(size-1,Math.floor(value*size)));
  const number=e.target.closest('[data-region]')?.dataset.region;
  if(number!==undefined&&e.detail===0){$('[data-jump="'+number+'"]').click();return}
  mark(coord((e.clientX-r.left)/r.width,img.naturalWidth),coord((e.clientY-r.top)/r.height,img.naturalHeight));
 };
 $('[data-save-point]').onclick=()=>download(d.id+'-'+current.key+'.json',JSON.stringify({object:d.id,as_of:date,source:current.u,publication:current.row?.[4],asset:current.f,segment:current.segment?.[2],kind:current.type,space:'illustration pixels, top left origin, zero based, not volume XYZ',width:paper.firstChild.naturalWidth,height:paper.firstChild.naturalHeight,selected_xy:point,note:$('#ax-memo').value,link:location.href},null,2));
 $('[data-erase]').onclick=()=>mark(null,null);
 for(const b of root.querySelectorAll('[data-z]'))b.onclick=()=>{zoom=b.dataset.z==='1'?1:Math.max(1,Math.min(16,zoom*+b.dataset.z));fit();pan()};
 picker.onchange=()=>{setSub(picker.value);show(views.find(v=>v.key===picker.value))};
 const size=new ResizeObserver(fit);size.observe(stage);show(start);
 return ()=>size.disconnect();
}
