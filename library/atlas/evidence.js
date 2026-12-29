import {slices} from './slices.js';
const dateFromId=id=>id.slice(0,4)+'-'+id.slice(4,6)+'-'+id.slice(6,8);
const chip=(v,k)=>'<div><span>'+k+'</span> <strong>'+v+'</strong></div>';
const jump=(ctx,view,id,text)=>'<a class="btn" href="'+ctx.go(view,id)+'">'+text+' ↗</a>';
const msg=s=>'<div class="fact">'+s+'</div>';
function datesTo(ctx,d){return CMHistory.coverage(ctx.events).filter(e=>e[1]===d.id&&e[0]<=ctx.date)}
// A timestamp embedded in a volume ID is independent of the public record.
export function publications(events){return CMHistory.entries(events)}
export function historyPanel(root,ctx,ink=false){
 const {date,today,t,card:d,events,go,dateText,esc,source}=ctx;
 const p=CM.pick;
 const related=(ink?CMHistory.readings(events):publications(events,t)).filter(e=>e[1]===d.id).sort((a,b)=>b[0].localeCompare(a[0]));
 const seen=related.filter(e=>e[0]<=date);
 const next=related.filter(e=>e[0]>date).at(-1);
 const scans=d.scans.map(s=>dateFromId(s[0])).filter(x=>x<=date).sort();
 const hasModel=d.photos.some(x=>x.f.endsWith('-model.webp'));
 const modelNote=hasModel?p('Mamy jedną wersję modelu 3D. Nie wiemy, jak wyglądał w wybranym dniu.','We have one version of the 3D model. Its state on this date is unknown.','Abbiamo una sola versione del modello 3D. Non sappiamo come fosse alla data scelta.','Nous disposons d’une seule version du modèle 3D. Son état à cette date est inconnu.','Uns liegt eine Version des 3D-Modells vor. Der Stand am gewählten Tag ist unbekannt.','Έχουμε μία εκδοχή του τρισδιάστατου μοντέλου. Δεν γνωρίζουμε τη μορφή του την επιλεγμένη ημέρα.'):t('Brak modelu 3D w katalogu VC.','No 3D model in the VC catalogue.');
 const heading=p('Co było wtedy wiadomo?','What was known then?','Che cosa si sapeva allora?','Que savait-on alors ?','Was war damals bekannt?','Τι γνωρίζαμε τότε;');
 const noEntry=p('Do tego dnia nie mamy wpisu o tym obiekcie w wybranych publikacjach.','The selected publications have no entry for this object by this date.','Le pubblicazioni selezionate non riportano ancora notizie su questo oggetto.','À cette date, les publications retenues ne mentionnent pas encore cet objet.','Bis zu diesem Tag gibt es in den ausgewählten Quellen keinen Eintrag zu diesem Objekt.','Μέχρι τότε δεν υπάρχει καταχώριση για το αντικείμενο στις επιλεγμένες δημοσιεύσεις.');
 const purple=ink&&d.id==='PHercParis4'&&seen.some(e=>e[0]==='2023-10-12');
 const readNote=p('Luke Farritor rozpoznał słowo związane z purpurą. Kropki pod literami oznaczają niepewny odczyt. Zdjęcie i komentarz papirologów są w publikacji.','Luke Farritor identified a word associated with purple. Dots below letters mark uncertainty. The publication includes the image and the papyrologists’ comments.','Luke Farritor ha riconosciuto una parola legata alla porpora. I punti sotto le lettere segnalano una lettura incerta. La pubblicazione contiene l’immagine e il commento dei papirologi.','Luke Farritor a identifié un mot lié à la pourpre. Les points sous les lettres indiquent une lecture incertaine. La publication présente l’image et le commentaire des papyrologues.','Luke Farritor erkannte ein Wort für Purpur. Punkte unter Buchstaben kennzeichnen unsichere Lesungen. Die Publikation enthält das Bild und den papyrologischen Kommentar.','Ο Luke Farritor αναγνώρισε μια λέξη σχετική με την πορφύρα. Οι τελείες κάτω από τα γράμματα δηλώνουν αβεβαιότητα. Η δημοσίευση περιέχει την εικόνα και τα σχόλια των παπυρολόγων.');
 const scanNote=p('Daty z identyfikatorów skanów. Data udostępnienia może być późniejsza.','Dates from scan IDs. Public release may have been later.','Date ricavate dagli identificativi delle scansioni. La pubblicazione può essere successiva.','Dates issues des identifiants des scans. Leur diffusion a pu être plus tardive.','Daten aus den Scan-IDs. Die Veröffentlichung kann später erfolgt sein.','Ημερομηνίες από τα αναγνωριστικά σαρώσεων. Η δημοσίευση ίσως έγινε αργότερα.');
 const cardLink=(href,text,style='')=>'<a class="btn '+style+'" href="'+href+'">'+text+'</a>';
 const future=next?cardLink(go('time',d.id,next[0]),'<span>'+t('Kolejny wpis','Next event')+'</span> '+dateText(next[0])+' →','cm-next'):'';
 root.innerHTML='<section class="cm-past"><h2>'+(ink?t('Mapa atramentu','Ink map'):heading)+'</h2>'+
 (ink?'':'<p>'+modelNote+'</p>')+
 (purple?'<div class="cm-word"><span lang="grc" translate="no">πορφυ̣ρ̣ας̣</span><p>'+readNote+'</p></div>':ink?'<p>'+t('Brak datowanej ilustracji w tym zestawieniu. Brak ilustracji nie wyklucza pisma.','No dated illustration here. This does not rule out writing.')+'</p>':'')+
 '<div class="cm-actions">'+(!ink&&hasModel?cardLink(go('model',d.id,today),'3D · '+dateText(today)+' →','cm-primary'):'')+future+'</div>'+
 '<div class="cm-evidence"><div class="'+(seen.length?'':'cm-later')+'"><h3>'+t('Oś czasu','Timeline')+'</h3>'+
 (seen.length?seen.map(e=>'<div class="cm-event"><time datetime="'+e[0]+'">'+dateText(e[0])+'</time><div>'+source(e[4],e[2])+(e[5]?'<p>'+esc(e[5])+'</p>':'')+'</div></div>').join(''):'<p>'+noEntry+'</p>')+
 '<a class="link" href="'+go('time',d.id)+'">'+t('Oś czasu','Timeline')+' · '+esc(d.label)+' →</a></div>'+
 (!ink&&scans.length?'<div><h3>'+t('Historia TK','Scan history')+' · '+scans.length+'</h3><p>'+scanNote+'</p><div class="ax-strip">'+
 [...new Set(scans)].map(x=>'<a href="'+go('scans',d.id,x)+'">'+dateText(x)+' →</a>').join('')+'</div></div>':'')+'</div></section>';
}

export function mountTime(root,ctx){
 const {t,date,today,card,cards,events,dateText,go,source,esc,csv}=ctx;
 const near=publications(events,t).filter(e=>!card||card.id===e[1]);
 const rows=near.filter(e=>e[0]<=date);
 const objects=new Set(rows.map(e=>e[1]).filter(Boolean));
 const mapping=new Map(cards.map(d=>[d.id,d]));
 const progress=id=>{
  if(id==='PHerc1667'&&date>='2024-06-03'&&date<'2026-06-25')return '≈75% · 2024';
  if(id==='PHerc1667'&&date>='2026-06-25')return '100% · '+t('ocalały rdzeń','surviving core');
  if(id==='PHerc0172'&&date>='2026-01-13')return '≈70%';
  if(id==='PHerc0139'&&date===today)return '≈20%';
  if(id==='PHercParis4'&&date>='2024-02-05'&&date<'2026-06-25')return '≈5% · 2024';
  return '—';
 };
 const summary=(day,d,title)=>{
  if(day==='2024-06-03')return t('Stan z czerwca 2024 r. Ówczesne oszacowanie powierzchni nie musi być porównywalne z nowszymi pomiarami.','June 2024 report. The area estimate may not be comparable with later measurements.');
  if(day==='2025-05-05')return t('Filodemos · O wadach. W chwili ogłoszenia numer księgi był niepewny.','Philodemus · On Vices. The book number was still uncertain at this announcement.');
  if(day==='2024-02-05')return t('Pierwsze 15 kolumn, wówczas ok. 5% zwoju.','The first 15 columns, about 5% of the scroll at that time.');
  if(day==='2023-10-12')return t('Luke Farritor zidentyfikował słowo związane z purpurą.','Luke Farritor identified a word for purple.');
  if(day==='2026-01-13')return t('Dolna część zwoju · około 7 m długości z przerwami.','Lower section of the roll · about 7 m long with gaps.');
  if(d.id==='PHercParis4')return t('Atrament wyraźnie widoczny w nowym skanie.','Ink directly visible in a new scan.');
  return day<'2026-10-01'?d.title:d.by;
 };
 root.innerHTML=`<div class="ax-header"><h2>${t('Co już wtedy ogłoszono?','What had been announced?')}</h2><button class="btn" data-export>CSV ↓</button></div>
 <details class="ax-fold"><summary>${CM.pick('Jak czytać oś czasu','Reading the timeline','Come leggere la cronologia','Lire la chronologie','Die Zeitleiste lesen','Πώς διαβάζεται το χρονολόγιο')}</summary><p class="ax-note">${CM.pick('Suwak pokazuje informacje dostępne do wskazanej daty według publikacji i wersji danych. Daty z ID skanów są osobno w Historii TK.','Steps follow publications and data revisions up to the selected date. Scan IDs are listed in Scan history.','Le tappe seguono le pubblicazioni e le versioni dei dati fino alla data scelta. Gli ID delle scansioni sono nella cronologia TC.','Les étapes suivent les publications et les versions des données jusqu’à la date choisie. Les identifiants figurent dans l’historique des scans.','Die Schritte zeigen Publikationen und Datenversionen bis zum gewählten Datum. Die Scan-IDs stehen im Scanverlauf.','Τα βήματα δείχνουν δημοσιεύσεις και εκδόσεις δεδομένων έως την επιλεγμένη ημερομηνία. Τα αναγνωριστικά βρίσκονται στο ιστορικό σαρώσεων.')}</p></details>
 <div class="ax-counters">${chip(rows.length,t('Ogłoszone wydarzenia','Published events'))+chip(objects.size,t('Obiekty z wpisem','Objects with events'))+chip(rows.length?dateText(rows[0][0]):'—',t('Ostatni wpis','Last event'))}</div>
 ${card?'<div class="inline"><a class="link" href="'+go('time','all')+'">'+t('Cała historia','Full timeline')+' →</a></div>':''}
 <div class="ax-line">${rows.map(([day,id,title,f,url,body,kind])=>{
   const d=mapping.get(id);
   const image=day===rows[0][0]&&id!=='PHercParis4'&&f&&d.photos.find(photo=>photo.f===f);
   const thumb=image?'<a class="ax-thumb" href="'+go('ink',id,day)+'"><img loading="lazy" src="media/'+esc(f)+'" alt="'+esc(d.label+' · '+image.c)+'"></a>':'';
   return '<article data-day="'+day+'" class="'+(day===rows[0][0]?'ax-recent':'')+'"><time datetime="'+day+'">'+dateText(day)+'</time><div>'+(d?'<a href="'+go('time',id,day)+'"><b>'+d.label+'</b></a>':'<b>'+CMHistory.labels[kind]+'</b>')+'<h3>'+esc(title)+'</h3>'+thumb+'<span>'+esc(body||summary(day,d,title))+'</span></div><div class="ax-actions">'+source(url,t('Publikacja','Source'))+CMPrizes.link(id,day)+(f&&id!=='PHercParis4'?'<a class="link" href="'+go('ink',id,day)+'">'+t('Atrament','Ink map')+' ↗</a>':'')+'</div></article>'
 }).join('')||msg(t('Brak wpisów do wybranej daty. Nie rozstrzyga to o braku badań.','No events by this date. Work may still have taken place.'))}</div>
 ${objects.size?'<h3>'+t('Znane wtedy oszacowania','Unwrapping estimates at the selected date')+'</h3><div class="ax-strip">'+[...objects].map(id=>'<a href="'+go('gaps',id)+'">'+mapping.get(id).label+' · <b>'+progress(id)+'</b></a>').join('')+'</div>':''}`;
 for(const b of root.querySelectorAll('[data-when]'))b.onclick=()=>setDate(b.dataset.when);
 root.querySelector('[data-export]').onclick=()=>csv('timeline-'+date+'.csv',[['as_of','publication','object','event','source'],...rows.map(([day,id,a,f,u])=>[date,day,id,a,u])]);
}
export function mountScans(root,ctx){
 const {t,en,esc,card:d,date,dateText,source,setDate,sub,setSub,csv,cards,go}=ctx;
 const scans=d.scans.filter(s=>dateFromId(s[0])<=date).sort((a,b)=>a[0].localeCompare(b[0]));
 const n=v=>Number(v).toLocaleString(CM.locale,{maximumFractionDigits:3});
 const preview=s=>slices[d.id+'-'+s[0]];
 const currentPreview=CM.pick('Współczesny podgląd ze skanu','Present-day preview of this scan','Anteprima attuale della scansione','Aperçu actuel du scan','Heutige Scanvorschau','Σημερινή προεπισκόπηση σάρωσης');
 const label=s=>(preview(s)?'▧ ':'')+dateText(dateFromId(s[0]))+' · '+(s[1]?n(s[1])+' µm':'—')+' · '+s[0].slice(8);
 const more=cards.filter(x=>x.scans.filter(s=>dateFromId(s[0])<=date).length>1);
 const note=t('Daty odczytano z identyfikatorów pomiaru VC. To techniczna historia skanowania, niezależna od dat publikacji. Jeden obiekt może mieć kilka pomiarów z tego samego dnia.','Dates come from VC scan identifiers. This technical acquisition history is separate from release dates. One object can have several scans on the same day.');
 root.innerHTML='<div class="ax-header"><h2>'+t('Porównaj skanowania','Compare scans')+'</h2>'+source(d.links[0][1],'VC · '+d.label)+'</div><div class="ax-scans"></div><p class="ax-note">'+note+'</p><details class="ax-fold"><summary>'+t('Obiekty z wieloma pomiarami','Objects with multiple scans')+'</summary><div class="ax-strip">'+more.map(x=>'<a class="'+(x===d?'ax-selected':'')+'" href="'+go('scans',x.id)+'">'+x.label+'</a>').join('')+'</div></details>';
 const box=root.querySelector('.ax-scans');
 if(!scans.length){
  box.innerHTML=msg(d.scans.length?t('Do tego dnia nie ma pomiaru z datowanym ID.','No dated scan ID by this day.'):t('Archiwum starszego typu. Brak identyfikatorów w tym zestawieniu.','Legacy archive. No dated IDs here.'))+
   (d.scans.length?'<button class="btn">'+t('Pokaż pierwszy pomiar','Show first scan')+'</button>':source(d.links.find(x=>x[0].includes('volpkg'))?.[1]||d.links[0][1],t('Archiwum','Archive')));
  if(box.querySelector('button'))box.querySelector('button').onclick=()=>setDate(d.scans.map(s=>dateFromId(s[0])).sort()[0]);
  return;
 }
 const ids=sub.split('~');
 const pick=ids.map(x=>scans.find(s=>s[0]===x));
 const images=scans.filter(preview);
 const preferred=date===ctx.today&&images.length>=2?images:scans;
 const latestDay=dateFromId(scans.at(-1)[0]);
 const group=scans.filter(s=>dateFromId(s[0])===latestDay);
 // On phones the first tile is the one visible while dragging.
 const focus=date===ctx.today?preferred.at(-1):group.at(-1);
 const other=date===ctx.today?preferred[0]:preferred.at(-2)||focus;
 const sel=[pick[0]||focus,pick[1]||other];
 if(scans.length>1&&sel[0]===sel[1])sel[1]=scans.find(s=>s!==sel[0]);
 const field=(k,v)=>'<div><span>'+k+'</span><b>'+esc(v)+'</b></div>';
 function tile(s,i){
  const [id,px,energy,loc,vols]=s,cut=preview(s);
  const imageURL='atlas/ct/'+d.id+'-'+id+'.webp';
  return '<section><label>'+String.fromCharCode(65+i)+' · '+t('Wybierz pomiar','Select a scan')+
   '<select data-slot="'+i+'">'+scans.map((a,j)=>'<option value="'+j+'" '+(a===s?'selected':'')+'>'+label(a)+'</option>').join('')+'</select></label>'+
   (cut?(date!==ctx.today?'<small class="ax-preview-now">'+currentPreview+'</small>':'')+'<a class="ax-cut" target="_blank" rel="noopener" href="'+imageURL+'"><img src="'+imageURL+'" alt="'+d.label+' · XY · '+cut.vol+'"><b>'+n(px)+' µm ↗</b></a><small>XY · Z '+cut.z+' / '+cut.depth+' · L5 · '+source(cut.source+'.zarray',cut.vol)+'</small>':
   '<p class="ax-unavailable">'+CM.pick('Brak przekroju TK dla tego pomiaru.','No CT preview for this scan.','Nessuna anteprima TC per questa scansione.','Aucun aperçu pour ce scan.','Für diesen Scan liegt keine CT-Vorschau vor.','Δεν υπάρχει προεπισκόπηση για αυτή τη σάρωση.')+(px?' · '+n(px)+' µm':'')+'</p>')+
   field('ID',id)+field(t('Ośrodek','Facility'),loc||'—')+field(t('Energia','Energy'),energy?n(energy)+' keV':'—')+field(t('Piksele na 1 mm','Pixels per mm'),px?n(1000/px):'—')+(date===ctx.today?field(t('ID wolumenów','Volume IDs'),vols.join(' · ')||'—'):'')+'</section>';
 }
 function render(){
  const [a,b]=sel;
  const ratio=a[1]&&b[1]?Math.max(a[1],b[1])/Math.min(a[1],b[1]):null;
  const duo=scans.length>1;
  box.innerHTML='<div class="ax-compare'+(duo?'':' single')+'">'+tile(a,0)+(duo?tile(b,1):'')+'</div>'+
   msg((duo&&ratio?'<b>'+n(ratio)+'×</b> · '+t('stosunek wielkości pikseli. ','pixel pitch ratio. '):'')+t('Podano wielkość piksela w skanie źródłowym. Mniejszy piksel nie gwarantuje lepszej widoczności pisma.','Pixel sizes refer to the original scans. Smaller pixels do not guarantee clearer writing.')+
   (sel.some(preview)?' '+t('▧ oznacza środkowy przekrój XY wybranego wolumenu na poziomie 5. Kontrast dobrano osobno. Widoki nie są dopasowane przestrzennie i mogą obejmować inne części papirusu.','▧ marks the central XY slice of a selected volume at level 5. Contrast is adjusted separately. Views are not spatially registered and can show different parts of the papyrus.')+' '+source('atlas/ct/sources.csv','© VC · CSV'):''))+
   (d.id==='PHercParis4'&&date===ctx.today?'<div class="inline">'+d.elsewhere.filter(p=>/^image[56]/.test(p.f)).map(p=>source(p.u,p.c)).join('')+'</div>':'')+
   '<div class="ax-header"><h3>'+t('Pomiary','Scans')+' · '+scans.length+'</h3><button data-export class="btn">CSV ↓</button></div><div class="ax-strip">'+scans.map((s,i)=>'<button data-row="'+i+'" class="'+(sel.includes(s)?'ax-selected':'')+'">'+label(s)+'</button>').join('')+'</div>'+
   (date===ctx.today?'<div class="inline">'+d.wk.map(x=>source(x.url,x.name)).join(' ')+'</div>':'');
  function choose(i,s){
   if(s===sel[1-i])sel[1-i]=sel[i];
   sel[i]=s;setSub(sel.map(x=>x[0]).join('~'));render();
  }
  for(const s of box.querySelectorAll('select'))s.onchange=()=>choose(+s.dataset.slot,scans[+s.value]);
  for(const b of box.querySelectorAll('[data-row]'))b.onclick=()=>choose(1,scans[+b.dataset.row]);
  box.querySelector('[data-export]').onclick=()=>csv(d.id+'-scans-'+date+'.csv',[['object','as_of','date_from_id','scan_id','pixel_um','keV','facility','volumes','source'],...scans.map(s=>[d.id,date,dateFromId(s[0]),...s.slice(0,4),date===ctx.today?s[4].join(' '):'',d.links[0][1]])]);
 }
 render();
}

export function mountCoverage(root,ctx){
 const {t,date,today,card:d,cards,source,go,csv,sub,setSub,esc}=ctx;
 const historic=date<today;
 const evidence=datesTo(ctx,d);
 const pts=new AbortController();
 const g=CMGuide.t;
 const deep=!historic&&/^(ZX|ZY|XY)(~[0-9]+)?$/.test(sub);
 const fold=CMGuide.fold;
 const lead=historic?'':CMGuide.embedded(d,{cards,events:ctx.events,esc,ext:source});
 const map='<div class="ax-mapbox"></div>';
 const chart=fold(g('coverage'),'<p class="cg-note">'+g('legend')+'</p>'+map,'id="cg-chart"'+(deep?' open':''));
 const details=fold(g('wrap'),'<div class="ax-wraps"></div>','hidden')+fold(g('docs'),'<div class="ax-all"></div>');
 root.innerHTML=(historic?map:deep?'':lead)+'<section class="cg-extra">'+
   (historic?'':chart)+details+'</section>'+(deep?fold(g('plan'),lead):'');
 const mapBox=root.querySelector('.ax-mapbox'),wraps=root.querySelector('.ax-wraps'),all=root.querySelector('.ax-all');
 const grid=cards.map(x=>{
  const listed=ctx.events.some(e=>e[1]===x.id&&e[0]<=date),manual=datesTo(ctx,x).length>0;
  const type=listed?4:historic?(manual?2:0):x.seg.some(s=>s[4])?3:x.seg.length?2:x.vol?1:0;
  return {x,type};
 });
 const states=[t('Brak wpisu','No entry'),t('Wolumen','Volume'),historic?t('Ręczna segmentacja','Manual segmentation'):t('Segmenty','Segments'),t('Predykcja','Prediction'),CM.pick('Datowana publikacja','Dated publication','Pubblicazione datata','Publication datée','Datierte Publikation','Χρονολογημένη δημοσίευση')];
 const report=grid.map(({x,type})=>[date,x.id,states[type],...(historic?['','','']:[x.vol,x.seg.length,x.seg.filter(s=>s[4]).length]),x.links[0][1]]);
 all.innerHTML='<div class="ax-header"><h3>'+t('Mapa dokumentacji · 60 obiektów','Evidence index · 60 objects')+'</h3><button class="btn" data-export>CSV ↓</button></div><p class="ax-note">'+
 (historic?t('Wcześniejszy stan obejmuje wyłącznie datowane ogłoszenia. Grupa odniesienia to 60 dzisiejszych kart.','Earlier views include dated announcements only. The reference set is the current 60 records.'):t('Kolor oznacza rodzaj dostępnej dokumentacji. Brak wpisu może oznaczać także brak publicznych danych lub archiwum starszego typu.','Colours indicate the available documentation. Missing entries may reflect unpublished material or a legacy archive.'))+
 '</p><div class="ax-strip">'+states.map((s,i)=>!historic||i===0||i===2||i===4?'<span class="ax-ev ax-e'+i+'">'+s+' · '+grid.filter(x=>x.type===i).length+'</span>':'').join('')+'</div><div class="ax-grid">'+grid.map(({x,type})=>'<a class="ax-e'+type+(x===d?' chosen':'')+'" title="'+esc(x.label+' · '+states[type])+'" aria-label="'+esc(x.label+' · '+states[type])+'" href="'+go('gaps',x.id)+'">'+esc(x.label.replace('PHerc. ',''))+'</a>').join('')+'</div>';
 all.querySelector('[data-export]').onclick=()=>csv('coverage-'+date+'.csv',[['as_of','id','documentation','volumes','segments','preview_links','source'],...report]);
 if(historic){
  mapBox.innerHTML=(evidence.length?'<div class="ax-history-list">'+evidence.map(e=>'<p>'+source(e[4],e[0]+' · '+e[2])+'</p>').join('')+'</div>':'')+msg(t('Brak datowanych map 3D dla tego dnia. Poniżej widać tylko stan potwierdzony wybranymi publikacjami.','No dated 3D map for this day. The index below uses only selected published events.'))+jump(ctx,'time',d.id,t('Wydarzenia','Events'));
  return;
 }
 const windings=new Map();
 d.seg.forEach((s,i)=>{
  const m=s[1].match(/^w(\d{1,3})(?:-w?(\d{1,3}))?(?!\d)/i);
  if(!m)return;
  const last=+(m[2]||m[1]);if(last>300||last<+m[1])return;
  for(let n=+m[1];n<=last;n++){if(!windings.has(n))windings.set(n,[]);windings.get(n).push([s,i])}
 });
 if(windings.size>1){
  wraps.closest('details').hidden=false;
  const first=Math.min(...windings.keys()),last=Math.max(...windings.keys());
  const wind=n=>'w'+String(n).padStart(3,'0');
  wraps.innerHTML='<h3>'+t('Numery owinięć w nazwach segmentów','Wrap numbers in segment names')+'</h3><p class="ax-note">'+t('Kreskowanie oznacza numer niewystępujący w rozpoznanych nazwach. Numeracja bywa nieciągła. Luka nie dowodzi, że nikt nie zbadał tego miejsca.','Hatching marks a missing number among recognised labels. Numbering can skip values. A gap does not prove that the region is unexplored.')+'</p><div class="ax-grid">'+
   Array.from({length:last-first+1},(_,i)=>{const n=i+first,items=windings.get(n);
    return '<button class="ax-e'+(items?2:0)+'" data-wrap="'+n+'">'+wind(n)+'</button>'}).join('')+'</div><div class="ax-wrap-info"></div>';
  for(const b of wraps.querySelectorAll('button'))b.onclick=()=>{
   const items=windings.get(+b.dataset.wrap)||[];
   for(const a of wraps.querySelectorAll('button'))a.classList.toggle('chosen',a===b);
   wraps.querySelector('.ax-wrap-info').innerHTML=msg(b.textContent+' · '+(items.map(([s,i])=>s[3]?'<a class="link" href="'+go('ink',d.id,date,'s'+i)+'">'+esc(s[2])+' ↗</a>':esc(s[2])).join('<br>')||t('Brak numeru w nazwach.','No matching label.')));
  }
 }
 mapBox.textContent=t('Wczytywanie współrzędnych…','Loading coordinates…');
 const url=new URL('./geo/',import.meta.url);
 async function data(file,json=false){
  const r=await fetch(new URL(file,url),{signal:pts.signal});if(!r.ok)throw Error(r.status);
  return json?r.json():r.arrayBuffer();
 }
 async function build(){
  const manifest=await data('manifest.json',true);
  const map=manifest[d.id]?.map;
  if(!map){
   mapBox.innerHTML=msg(t('Brak siatki punktów przypisanej do jednej rekonstrukcji. Nie da się wyznaczyć granic niezbadanego obszaru.','No point map aligned with a single reconstruction. Unexplored areas cannot be delineated here.'))+
    '<div class="ax-strip">'+Object.keys(manifest).filter(key=>manifest[key].map).map(id=>'<a href="'+go('gaps',id)+'">'+esc(cards.find(x=>x.id===id)?.label)+'</a>').join('')+'</div>';
   return;
  }
  const points=new Uint16Array(await data(d.id+'.xyz'));
  if(points.length!==3*map.segments.reduce((s,x)=>s+x.count,0))throw Error('Size');
  const planes=['ZX','ZY','XY'];
  let [plane,cell]=sub.split('~');
  if(!planes.includes(plane))plane='ZX';
  const notice=CMGuide.t('explain');
  const scope='<details class="cg-scope"><summary>'+g('index')+'</summary><p>'+g('segments')+' · '+map.segments.length+
    '<br>'+g('points')+' · '+(points.length/3).toLocaleString(CM.locale)+'</p>'+
    (d.grand?'<p>'+t('Indeks pomija jedną trzecią zakresu Z o najniższych wartościach. Może zawierać punkty z obszaru oceny 3D Ink. Nie używaj go do treningu modeli w tym konkursie.','This index omits the lowest third of Z. It may include points reserved for 3D Ink evaluation. Do not use it to train models for that prize.')+'</p>':'')+'</details>';
  const labels={ZX:CMGuide.t('side'),ZY:CMGuide.t('other'),XY:CMGuide.t('end')};
  function draw(){
   const [u,v]=[...plane].map(a=>'XYZ'.indexOf(a)),sx=map.shape[u],sy=map.shape[v];
   const nx=Math.max(8,Math.round(52*sx/Math.max(sx,sy))),ny=Math.max(8,Math.round(52*sy/Math.max(sx,sy)));
   const bins=Array.from({length:nx*ny},()=>({n:0,ids:new Set()}));
   let base=0;
   map.segments.forEach((s,j)=>{
    for(let i=0;i<s.count;i++){
     const x=Math.min(nx-1,Math.floor(points[base+u]/65535*nx)),y=Math.min(ny-1,Math.floor(points[base+v]/65535*ny));
     const bin=bins[y*nx+x];bin.n++;bin.ids.add(j);base+=3;
    }
   });
   // The index already excludes low-Z surfaces. Do not mask valid samples
   // in the first bin that straddles the boundary.
   const blocked=i=>d.grand&&((u===2&&(i%nx+1)/nx<=1/3)||(v===2&&(Math.floor(i/nx)+1)/ny<=1/3));
   const pos=i=>[i%nx,Math.floor(i/nx)];
   const range=(x,n,size)=>[Math.floor(x*size/n),Math.ceil((x+1)*size/n)-1];
   const info=i=>{
    const [x,y]=pos(i);
    return [plane[0],...range(x,nx,sx),plane[1],...range(y,ny,sy),blocked(i)?'excluded':bins[i].n,blocked(i)?'':[...bins[i].ids].map(j=>map.segments[j].folder).join(' | ')];
   };
   mapBox.innerHTML='<div class="ax-header"><div class="inline">'+planes.map(k=>'<button class="tag '+(plane===k?'active':'')+'" aria-pressed="'+(plane===k)+'" data-axis="'+k+'">'+labels[k]+' · '+k+'</button>').join('')+'</div><button class="btn" data-grid>CSV ↓</button></div>'+
    '<div class="ax-projection"><div><div class="ax-plot"><canvas width="'+nx*16+'" height="'+ny*16+'" tabindex="0" aria-label="'+t('Przesuwaj kursor strzałkami','Move cursor with arrow keys')+'"></canvas></div><div class="ax-meta">→ '+plane[0]+' · ↓ '+plane[1]+' · '+nx+' × '+ny+' · '+(map.um*sx/nx/1000).toFixed(2)+' × '+(map.um*sy/ny/1000).toFixed(2)+' mm / '+t('pole','cell')+'</div></div>'+
    '<aside role="none"><div class="kicker">'+t('Wolumen','Volume')+' · '+map.vol+'</div><p class="ax-note">'+notice+'</p>'+scope+'<div class="ax-cell" aria-live="polite"></div>'+jump(ctx,'model',d.id,t('Widok przestrzenny','3D view'))+'</aside></div>';
   const canvas=mapBox.querySelector('canvas'),g=canvas.getContext('2d');
   const max=Math.log1p(Math.max(...bins.map(x=>x.n)));
   const start=bins.findIndex((b,i)=>!!b.n&&!blocked(i));
   let cursor=cell!==undefined&&Number.isInteger(+cell)&&+cell>=0&&+cell<bins.length?+cell:Math.max(0,start);
   function highlight(i,update){
    cursor=i;
    g.fillStyle='#192623';g.fillRect(0,0,canvas.width,canvas.height);
    bins.forEach((b,j)=>{
     const [x,y]=pos(j),z=Math.log1p(b.n)/Math.max(1,max);
     g.fillStyle=blocked(j)?'#525552':b.n?'hsl(165 48% '+(24+z*48)+'%)':'#233430';
     g.fillRect(16*x,16*y,15,15);
    });
    const [x,y]=pos(i);g.strokeStyle='#ffae57';g.lineWidth=3;g.strokeRect(16*x+1.5,16*y+1.5,13,13);
    const [x0,x1,x2,y0,y1,y2,count,keys]=info(i);
    mapBox.querySelector('.ax-cell').innerHTML='<b>'+x0+' '+x1+'–'+x2+' · '+y0+' '+y1+'–'+y2+' vx</b><p>'+(blocked(i)?t('Wyłączone','Excluded'):count+' '+t('pkt w próbce','sample points'))+'</p><small>'+esc(keys||'—')+'</small>';
    if(update)setSub(plane+'~'+i);
   }
   canvas.onclick=e=>{const r=canvas.getBoundingClientRect();const i=Math.floor((e.clientX-r.left)*nx/r.width)+nx*Math.floor((e.clientY-r.top)*ny/r.height);if(bins[i])highlight(i,true)};
   canvas.onkeydown=e=>{const delta={ArrowLeft:-1,ArrowRight:1,ArrowUp:-nx,ArrowDown:nx}[e.key];if(delta){e.preventDefault();if(Math.abs(delta)===1&&Math.floor(cursor/nx)!==Math.floor((cursor+delta)/nx))return;if(bins[cursor+delta])highlight(cursor+delta,true)}};
   highlight(cursor,false);
   for(const b of mapBox.querySelectorAll('[data-axis]'))b.onclick=()=>{plane=b.dataset.axis;cell=undefined;setSub(plane);draw();mapBox.querySelector('[aria-pressed=true]').focus({preventScroll:true})};
   mapBox.querySelector('[data-grid]').onclick=()=>csv(d.id+'-'+plane+'-sample.csv',[['as_of','object','volume','axis_u','min_u_vx','max_u_vx','axis_v','min_v_vx','max_v_vx','sample_points','segment_ids'],...bins.map((_,i)=>[date,d.id,map.vol,...info(i)])]);
  }
  draw();
 }
 const chartPanel=root.querySelector('#cg-chart');
 let loaded=false;
 function toggle(){
  if(pts.signal.aborted)return;
  if(!chartPanel.open){setSub('');return}
  if(loaded){setSub(mapBox.querySelector('[aria-pressed=true]')?.dataset.axis||'ZX');return}
  loaded=true;
  if(!deep)setSub('ZX');
  build().catch(e=>{if(!pts.signal.aborted)mapBox.textContent=t('Nie udało się wczytać mapy. Odśwież stronę.','Unable to load map. Reload the page.')});
 }
 chartPanel.ontoggle=toggle;
 return ()=>pts.abort();
}
