"use strict";
CM.start();
const isEN=CM.code!=='pl';
const L=(pl,en)=>isEN?en:pl;
const T=s=>isEN&&Object.hasOwn(window.english,s)?window.english[s]:s;
if(isEN){
 document.documentElement.lang=CM.code;
 for(const d of window.ARCHIWUM.cards){
  for(const name of ['title','by','stage','desc','note','type','city','access'])d[name]=T(d[name]);
  for(const p of d.photos.concat(d.elsewhere)){p.t=T(p.t);p.c=T(p.c)}
  for(const link of d.links)link[0]=T(link[0]);
 }
 for(const e of window.ARCHIWUM.events)e[2]=T(e[2]);
 document.getElementById('back').href='../?lang='+CM.code;
 document.getElementById('libName').textContent='Herculaneum Library';
 document.getElementById('info').textContent='Sources and image credits ↗';
 document.getElementById('nav').ariaLabel='Library';
 document.getElementById('viewer').ariaLabel='Enlarged image';
}
function languageLink(){
 const a=$('nav').querySelector('.on');if(a)a.setAttribute('aria-current','page');
}

"use strict";
const {cards,events}=window.ARCHIWUM,$=id=>document.getElementById(id);
const app=$("app"), all=new Map(cards.map(d=>[d.id,d])), dates=new Map(CMHistory.entries(events).reverse().map(e=>[e[1],e[0]]));
const paths={search:'<circle cx="10" cy="10" r="7"/><path d="m15 15 6 6"/>',left:'<path d="m15 6-6 6 6 6"/>',right:'<path d="m9 6 6 6-6 6"/>',arrow:'<path d="M4 12h16m-6-6 6 6-6 6"/>',back:'<path d="M20 12H4m6-6-6 6 6 6"/>',next:'<path d="M5 19 19 5M6 5h13v13"/>',save:'<path d="M6 3h12v18l-6-4-6 4z"/>',grid:'<path d="M3 3h7v7H3zM14 3h7v7h-7zM3 14h7v7H3zM14 14h7v7h-7z"/>',list:'<path d="M4 5h16M4 12h16M4 19h16"/>',zoom:'<path d="M3 10V3h7m11 7V3h-7M3 14v7h7m11-7v7h-7"/>',close:'<path d="M5 5l14 14M19 5 5 19"/>',empty:'<rect x="4" y="3" width="16" height="18" rx="1"/><path d="M8 8h8M8 12h8m-8 4h4"/>'};
const icon=k=>'<svg aria-hidden="true" class="icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round">'+paths[k]+'</svg>';
const esc=s=>String(s??'').replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;');
const norm=x=>String(x).toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g,"").replaceAll("ł","l").replace(/[^a-z0-9α-ω]+/g,'');
const ext=(u,s)=>'<a class="link" target="_blank" rel="noopener noreferrer" href="'+esc(u)+'">'+esc(s)+' ↗</a>';
const ss=(a,b)=>a===b?' selected':'',hit=(a,b)=>a===b?' active':'';
const opt=(k,s,v)=>'<option value="'+esc(k)+'"'+ss(k,v)+'>'+esc(s)+'</option>';
const choose=(id,v,title,arr)=>'<select id="'+id+'" aria-label="'+title+'">'+arr.map(x=>Array.isArray(x)?opt(...x,v):opt(x,x,v)).join("")+'</select>';
const searchBox=(id,val,label)=>'<label class="search">'+icon('search')+'<input type="search" autocomplete="off" id="'+id+'" value="'+esc(val)+'" aria-label="'+esc(label)+'" placeholder="'+esc(label)+'"></label>';
const num=n=>n.toLocaleString(CM.locale),stamp=s=>s.split('-').reverse().join('.');
const blank=t=>'<div class="nodata">'+t+'</div>',missing='<div class="missing">'+icon("empty")+L('Brak ilustracji</div>',"No local image</div>");
const pic=(f,t,cl='',lazy=true)=>'<img '+(lazy?'loading="lazy" ':'')+'class="'+cl+'" src="media/'+esc(f)+'" alt="'+esc(t)+'">';
const get=id=>all.get(id),ln=d=>'#obiekt/'+d.id;
const group=d=>[T('Odczyt rdzenia'),T('Odczytany tytuł'),T('Kolumny tekstu')].includes(d.stage)?'text':d.stage===T('Pierwsze litery')?'letters':d.stage===T('Sygnał atramentu')||d.stage===T('Mapa predykcji')?'signal':'scan';
const badge=d=>'<span class="badge" data-type="'+group(d)+'">'+d.stage+'</span>';
const pct=d=>d.pct?(d.pct===100?'':'≈ ')+d.pct+'%':T('Brak oszacowania');
const getSaved=()=>{try{return new Set(JSON.parse(localStorage.getItem('herculaneum-v1')||'[]').filter(i=>all.has(i)))}catch{return new Set}};
const saved=getSaved();let page='',idx=0,mode='grid',tab='data',sel=0,focusId='',prevList='zbiory',pair=['PHerc0846A','PHerc0846B'],pairview=[0,0],restoreY=0,lastGrid='';
const defaults={q:'',cat:'all',access:'',loc:'',sort:'',style:'auto'},F={...defaults};
const links=[['badania',CMGuide.t('start')],['zbiory',T('Zbiory')],['atlas',L('Atlas','Atlas')],['odkrycia',T('Odkrycia')],['nagrody',CMPrizes.label],['aktualnosci',L('Nowości','News')],['inwentarz',T('Inwentarz')],['porownaj',T('Porównaj')],['zapisane',T('Zapisane')],['zrodla',T('Źródła')]];
const cssImage=f=>f?.t===T('Fotografia')?'white':/Bryła|Fotogrametria|Model|Photogrammetry/.test(f?.t)?'dark':f?'ink':'';
const aliasOf=d=>(d.alias||'').replace(/^Scroll /,CM.pick('Zwój ','Scroll ','Rotolo ','Rouleau ','Rolle ','Κύλινδρος '));
const catalogSearch=d=>norm([d.id,d.label,d.alias,aliasOf(d),d.site,d.city,d.title,d.by,d.desc,d.stage,d.type,d.note,...d.scans.flat(3),...d.seg.map(s=>s.slice(0,3))].join(" "));
const words=new Map(cards.map(d=>[d.id,catalogSearch(d)+norm([d.city,d.title,d.by,d.desc,d.type,d.stage].filter(Boolean).map(CM.tr).join(' '))]));
const fullHeader=matchMedia('(min-width:1321px)');
fullHeader.addEventListener('change',()=>{nav();languageLink()});
document.addEventListener('click',e=>{
 const m=$('nav').querySelector('.cm-more');
 if(m&&!m.contains(e.target))m.open=false;
});
document.addEventListener('keydown',e=>{
 const m=$('nav').querySelector('.cm-more[open]');
 if(m&&e.key==='Escape'){m.open=false;m.querySelector('summary').focus()}
});
function nav(){
 $('nav').innerHTML=links.map(([k,label])=>'<a href="#'+k+'" class="'+(k===(page==='obiekt'?prevList:page)?'on':'')+'">'+(k==='zapisane'?icon('save'):'')+label+(k==='zapisane'&&saved.size?' ('+saved.size+')':'')+'</a>').join('');
 if(fullHeader.matches){
  const menu=document.createElement('details');
  menu.className='cm-more';
  menu.innerHTML='<summary>'+CM.pick('Więcej','More','Altro','Plus','Mehr','Περισσότερα')+'</summary><div></div>';
  for(const a of [...$('nav').children])if(['#porownaj','#aktualnosci','#inwentarz','#zrodla','#zapisane'].includes(a.hash))menu.lastChild.append(a);
  $('nav').append(menu);
 }
}
let toastTimer;
function toast(msg){$('toast').textContent=msg;clearTimeout(toastTimer);toastTimer=setTimeout(()=>$('toast').textContent='',2250)}
function fav(d,inCard=true){
 const set=saved.has(d.id),t=set?T('Usuń z zapisanych'):T('Zapisz obiekt');
 return '<button class="'+(inCard?'circle fav':'btn')+(set?' chosen':'')+'" data-save="'+d.id+'" aria-label="'+t+' · '+d.label+'" aria-pressed="'+set+'" title="'+t+'">'+icon('save')+(inCard?'':set?T('Zapisano'):T('Zapisz'))+'</button>';
}
function changeSave(id,button){
 if(saved.has(id))saved.delete(id);else saved.add(id);
 let persisted=true;try{localStorage.setItem('herculaneum-v1',JSON.stringify([...saved]))}catch{persisted=false}
 toast((saved.has(id)?T('Dodano do zapisanych'):T('Usunięto z zapisanych'))+(persisted?'':L(' · tylko do zamknięcia strony'," · until the page is closed")));
 nav();languageLink();if(page==='zapisane')renderGrid();else button.outerHTML=fav(get(id),button.classList.contains('fav'));
}
const heroCopy=[[T('Ocalały rdzeń rozwinięty w całości'),T('Z ocalałego rdzenia odzyskano 1,4 metra papirusu z dolnymi częściami 22 kolumn greckiego tekstu.')],[T('O wadach  ·  księga I'),T('Na końcu zwoju z Oksfordu zachował się tytuł dzieła Filodemosa. Rozwinięto około 70% geometrii.')],[T('O bogach  ·  księga VIII'),T('Kilka wierszy na końcu papirusu wystarczyło, aby ustalić autora i tytuł ósmej księgi traktatu.')],[T('Pierwsze słowo z zamkniętego zwoju'),T('Ślad greckiego słowa oznaczającego purpurę otworzył drogę do odczytania kolejnych kolumn.')]];
function feature(){
 const d=cards[idx],h=heroCopy[idx];
 // The fourth featured scroll has no indexed XYZ grids in this release.
 const teaser=app.querySelector('.atlasTease');
 const rows=[
  ['3D','model',L('Obróć zwój','Rotate a scroll')],
  d.id==='PHercParis4'?['CT','scans',L('Historia TK','Scan history')]:
    ['XYZ','point',CM.pick('Znajdź punkt','Locate a point','Trova un punto','Situer un point','Punkt finden','Εντοπισμός σημείου')],
  ['XY','ink',L('Zbadaj pismo','Explore the writing')],
  ['Δt','time',L('Cofnij czas','Go back in time')]
 ];
 teaser.innerHTML=rows.map(([sym,v,label])=>'<a data-view="'+v+'" href="#atlas/'+v+'/'+d.id+'"><span>'+sym+'</span>'+label+icon('next')+'</a>').join('');
 $('hero').innerHTML='<article><div class="kicker">'+h[0]+'</div><h2>'+d.label+'</h2><p>'+h[1]+'</p><div class="inline"><a class="btn" href="'+ln(d)+L('">Obejrzyj zwój ',"\">View scroll ")+icon('arrow')+L('</a><div class="navar"><button class="circle" aria-label="Poprzedni zwój" data-slide="-1">',"</a><div class=\"navar\"><button class=\"circle\" aria-label=\"Previous scroll\" data-slide=\"-1\">")+icon('left')+'</button>0'+(idx+1)+L(' / 04<button class="circle" aria-label="Następny zwój" data-slide="1">'," / 04<button class=\"circle\" aria-label=\"Next scroll\" data-slide=\"1\">")+icon('right')+L('</button></div></div></article><a class="bigpic" aria-label="Obejrzyj bryłę ',"</button></div></div></article><a class=\"bigpic\" aria-label=\"View model of ")+d.label+'" href="'+ln(d)+'/model">'+pic(d.id+'-model.webp',L('Bryła ',"Model ")+d.label,'',false)+L('<span class="sig">Widok modelu · ',"<span class=\"sig\">Model view · ")+[d.alias,d.city].filter(Boolean).join(' / ')+'</span></a>';
}
const categories=[['all',T('Wszystkie'),d=>true],['s',T('Zwoje'),d=>d.type===T('Zwój')],['f',T('Fragmenty'),d=>d.type==='Fragment'],['text',T('Odczyt tekstu'),d=>group(d)==='text'],['letters',T('Pierwsze litery'),d=>group(d)==='letters'],['ink',T('Mapy predykcji'),d=>d.seg.some(s=>s[4])],['pc',T('Znany procent'),d=>d.pct],['grand','Grand 2027',d=>d.grand]];
function bits(){
 return '<div class="tools">'+searchBox('search',F.q,T('Sygnatura, fragment, tytuł lub numer segmentu…'))+choose('loc',F.loc,T('Kolekcja'),[['',T('Wszystkie kolekcje')],T('Neapol'),T('Oksford'),T('Paryż'),['?',T('Bez przypisania')]])+choose('access',F.access,T('Dostęp do TK'),[['',T('Dostęp do TK')],...new Set(cards.map(d=>d.access))])+choose('style',F.style,T('Rodzaj ilustracji'),[['auto',T('Fotografie i bryły')],['model',T('Modele brył')],['ink',T('Kadry pisma')]])+choose('sort',F.sort,T('Kolejność'),[['',T('Polecane')],['num',T('Numer PHerc.')],['pct',T('Rozwinięcie ↓')],['seg',T('Segmenty ↓')],['date',T('Ostatnie odkrycie')]])+'</div><div class="tags" id="tags"></div>';
}
let filtersOpen=false;
function lookupIntro(){
 const p=CM.pick;
 return '<section class="cm-find"><div class="kicker">'+p('Biblioteka Herkulanum','Herculaneum Library','Biblioteca di Ercolano','Bibliothèque d’Herculanum','Bibliothek von Herculaneum','Βιβλιοθήκη του Ερκουλάνου')+'</div><h1>'+p('Co wiadomo o zwoju?','What do we know about a scroll?','Cosa sappiamo del rotolo?','Que sait-on du rouleau ?','Was wissen wir über die Rolle?','Τι γνωρίζουμε για τον κύλινδρο;')+'</h1></section>';
}
function quickLinks(){
 const p=CM.pick;
 return '<div class="cm-examples"><a href="#zbiory/PHerc1447">PHerc. 1447</a><a href="#zbiory/PHerc0172">PHerc. 172</a><a href="#zbiory/20261223111419">'+p('Przykład ID wolumenu','Example volume ID','Esempio di ID volume','Exemple d’ID de volume','Beispiel einer Volumen-ID','Παράδειγμα ID τόμου')+'</a><a href="#demo">'+p('Znajdź segment po XYZ','Find a segment by XYZ','Trova un segmento da XYZ','Trouver un segment par XYZ','Segment über XYZ finden','Εύρεση τμήματος με XYZ')+' ↗</a></div>';
}
function quickAnswer(d,q){
 const p=CM.pick,id=d.id,prize='#nagrody/'+id;
 const volumeIds=d.scans.flatMap(scan=>scan[4]);
 const volumes=CMPrizes.volumes[id];
 const focus=volumeIds.find(v=>q===v);
 const matches=d.seg.map((seg,i)=>seg.slice(0,3).some(s=>norm(s)===q)?i:-1).filter(i=>i>=0);
 const match=matches.length===1?matches[0]:-1;
 const selected=match>=0&&d.seg[match][3]?match:d.seg.findIndex(s=>s[3]);
 const published=events.find(e=>e[1]===id&&id!=='PHercParis4'&&d.photos.some(x=>x.f===e[3]));
 const image=match>=0||focus?null:published;
 const surface=!focus&&!image&&matches.length<2&&selected>=0&&!(match>=0&&!d.seg[match][3]);
 const f=image?.[3]||(surface?d.seg[selected][3]:d.photos[0]?.f);
 const target=image?'#atlas/ink/'+id+'/'+image[0]:surface?'#atlas/ink/'+id+'/2026-12-29/s'+selected:ln(d);
 const asPic=image?image[2]:surface?T('Predykcja')+' · '+d.seg[selected][1]:d.photos[0]?.c;
 const winners=CMPrizes.past(id),issued=winners.find(w=>w.prize==='First Letters'||w.prize==='First Title'||w.prize==='2023 Grand Prize');
 const note=id==='PHerc1447'?p('W zwoju dostrzeżono litery. Dla kadru w062 nie znaleźliśmy opublikowanej transkrypcji.','Letters have been reported. We found no published transcription of the w062 image.','Sono state segnalate lettere. Non abbiamo trovato una trascrizione pubblicata dell’immagine w062.','Des lettres ont été repérées. Nous n’avons trouvé aucune transcription publiée de l’image w062.','Es wurden Buchstaben gemeldet. Für den Ausschnitt w062 fanden wir keine veröffentlichte Transkription.','Αναφέρθηκαν γράμματα. Δεν βρήκαμε δημοσιευμένη μεταγραφή της εικόνας w062.'):issued?p(...issued.result):d.desc||d.stage;
 const yes=p('Na liście','Listed','In elenco','Admis','Zugelassen','Στη λίστα'),no=p('Poza listą','Not listed','Fuori elenco','Hors liste','Nicht gelistet','Εκτός λίστας');
 const extra=focus?'<p>'+p('Ten obiekt jest poza wykazem Grand Prize 2027 i 3D Ink.','This object is outside the Grand Prize 2027 and 3D Ink list.','Questo oggetto non figura nell’elenco del Grand Prize 2027 e di 3D Ink.','Cet objet ne figure pas sur la liste du Grand Prize 2027 et de 3D Ink.','Dieses Objekt steht nicht auf der Liste für Grand Prize 2027 und 3D Ink.','Το αντικείμενο βρίσκεται εκτός του καταλόγου Grand Prize 2027 και 3D Ink.')+' '+ext('https://scrollprize.org/prizes#2027-grand-prize','VC · 29.12.2026')+'</p>':'';
 const keyline=volumes?'<div class="cm-check"><a class="link" href="'+prize+'">Grand Prize 2027 · 3D Ink ↗</a>'+
  volumeIds.map(v=>'<div class="'+(v===focus?'cm-focusvol':'')+'"><code>'+v+'</code> <span class="'+(volumes.includes(v)?'cm-yes':'cm-no')+'">'+(volumes.includes(v)?'✓ '+yes:'× '+no)+'</span></div>').join('')+
  '<small>29.12.2026 · '+ext('https://scrollprize.org/prizes#2027-grand-prize',p('Wykaz VC','VC list','Elenco VC','Liste VC','VC-Liste','Κατάλογος VC'))+'</small></div>':extra;
 const result=issued?'<p class="cm-paid"><a class="link" href="'+prize+'">'+esc(issued.winners)+' · '+num(issued.amount)+' USD ↗</a></p>':'';
 const caution=['PHerc0343P','PHerc0343'].includes(id)?'<p class="fact">'+p('PHerc. 343P to otwarty fragment. PHerc. 343 jest osobnym zwojem.','PHerc. 343P is an opened fragment. PHerc. 343 is a separate scroll.','PHerc. 343P è un frammento aperto. PHerc. 343 è un rotolo distinto.','PHerc. 343P est un fragment ouvert. PHerc. 343 est un rouleau distinct.','PHerc. 343P ist ein geöffnetes Fragment. PHerc. 343 ist eine eigene Rolle.','Ο PHerc. 343P είναι ανοιγμένο απόσπασμα. Ο PHerc. 343 είναι ξεχωριστός κύλινδρος.')+'</p>':'';
 const line=match>=0?'<p><code>'+esc(d.seg[match][2])+'</code></p>':'';
 const jump=surface||image?'<a class="link" href="'+target+'">'+L('Mapa atramentu','Ink map')+' →</a>':focus&&selected>=0?'<a class="link" href="#atlas/ink/'+id+'">'+p('Atrament na zwoju','Ink on the scroll','Inchiostro sul rotolo','Encre sur le rouleau','Tinte auf der Rolle','Μελάνι στον κύλινδρο')+' →</a>':'';
 const history=historyEntries.some(e=>e[1]===id)?'<a class="link" href="#atlas/time/'+id+'">'+T('Odkrycia')+' →</a>':'';
 const scan=focus?d.scans.find(s=>s[4].includes(focus)):null,pitch=scan?.[1];
 const provenance=focus?'<p><a class="link" href="#atlas/scans/'+id+'/2026-12-29/'+scan[0]+'">'+focus+(pitch?' · '+num(pitch)+' µm':'')+' ↗</a></p>':'';
 return '<article class="cm-answer"><div><div class="kicker">'+d.stage+'</div><h2><a href="'+ln(d)+'">'+d.label+' ↗</a></h2>'+provenance+caution+line+
 (focus?keyline:'')+'<p>'+esc(note)+'</p>'+result+(!focus?keyline:'')+
 '<div class="cm-sources"><a class="btn hot" href="'+ln(d)+'">'+p('Karta obiektu','Record','Scheda','Fiche','Eintrag','Καρτέλα')+' →</a>'+jump+history+
 (!volumes?'<a class="link" href="'+prize+'">'+CMPrizes.label+' →</a>':'')+ext(d.links[0][1],'Data Browser')+'</div></div>'+
 (f?'<a href="'+target+'" class="cm-sample"><img src="media/'+esc(f)+'" alt="'+esc(d.label+' · '+asPic)+'"><span>'+esc(asPic)+' · © VC ↗</span></a>':'')+'</article>';
}
function home(initial){
 if(lastGrid!==page){Object.assign(F,defaults);lastGrid=page}
 const browse=page==='zbiory';
 if(browse&&initial&&/^[a-z0-9._-]{1,90}$/i.test(initial)){Object.assign(F,defaults,{q:get(initial)?.label||initial});mode='grid';filtersOpen=false}
 const heading=browse?lookupIntro():L('<h1 class="kicker">Prywatna półka</h1>',"<h1 class=\"kicker\">Your shelf</h1>");
 app.innerHTML=heading+bits()+(browse?quickLinks():'')+
 '<div class="title"><h2>'+(page==='zbiory'?T('Katalog zwojów'):T('Zapisane obiekty'))+'<span role="status" id="cnt"></span></h2><div class="buttonset">'+[['grid',T('Siatka')],['list',T('Tabela')]].map(([k,t])=>'<button data-mode="'+k+'" title="'+t+'" aria-label="'+t+'">'+icon(k)+'</button>').join('')+'</div></div>'+'<section id="result"></section>';
 if(browse){
  $('result').before(document.createElement('details'));
  const box=$('result').previousElementSibling;
  box.className='cm-feature';
  box.innerHTML='<summary>'+CM.pick('Cztery historie zwojów','Four scroll stories','Storie di quattro rotoli','Quatre histoires de rouleaux','Vier Rollengeschichten','Ιστορίες τεσσάρων κυλίνδρων')+'</summary><section id="hero" class="hero"></section><section class="atlasTease"></section>';
  feature();
 }
 const toggle=document.createElement('button');toggle.className='cm-filter';toggle.id='cm-filters';
 toggle.setAttribute('aria-controls','tags loc access style sort');
 toggle.onclick=()=>{filtersOpen=!filtersOpen;updateFilters()};
 $('search').parentElement.after(toggle);
 $('search').placeholder=CM.pick('Szukaj zwoju…','Find a scroll…','Cerca rotolo…','Rechercher…','Rolle suchen…','Αναζήτηση…');
 if(browse){
  $('search').placeholder=matchMedia('(max-width:580px)').matches?CM.pick('Zwój lub ID','Scroll or ID','Rotolo o ID','Rouleau ou ID','Rolle oder ID','Κύλινδρος ή ID'):CM.pick('Numer zwoju, ID wolumenu lub segmentu','Scroll number, volume or segment ID','Numero del rotolo, ID volume o segmento','Numéro de rouleau, ID du volume ou du segment','Rollennummer, Volumen- oder Segment-ID','Αριθμός κυλίνδρου, ID τόμου ή τμήματος');
  $('search').setAttribute('aria-label',$('search').placeholder);
 }
 $('search').oninput=e=>{
  F.q=e.target.value;
  if(browse&&location.hash.startsWith('#zbiory/'))history.replaceState(null,'','#zbiory');
  renderGrid();
 };
 for(const k of ['access','loc','sort','style'])$(k).onchange=e=>{F[k]=e.target.value;renderGrid()};
 renderGrid();
}
function cover(d){
 if(F.style==='model')return d.photos.find(p=>cssImage(p)==='dark');
 if(F.style==='ink')return d.photos.find(p=>p.t===T('Pismo'))||d.photos.find(p=>p.t===T('Predykcja'))||segmentPhotos(d)[0];
 return d.photos[0];
}
function gridCard(d,i){
 const p=cover(d),label=d.alias||d.type;
 return '<article class="card"><div class="art '+cssImage(p)+'">'+(p?pic(p.f,p.c,'',i>=8):(d.elsewhere.length?'<div class="missing">'+icon('next')+L('Zobacz w źródle</div>',"View at source</div>"):missing))+'<span class="stamp">'+esc(label)+(F.style!=='auto'&&p?' · '+p.t:cssImage(p)==='dark'?' · model':'')+'</span></div>'+fav(d)+'<div class="bodycard"><div class="bar"><h3><a href="'+ln(d)+(p&&F.style!=='auto'?'/'+p.f:'')+'">'+d.label+'</a></h3></div><p>'+esc(d.title||d.city||d.access)+'</p><div class="cardfoot">'+badge(d)+(d.pct?L('<span class="pct" title="Udział rozwiniętej geometrii"><i><b style="width:',"<span class=\"pct\" title=\"Proportion digitally unwrapped\"><i><b style=\"width:")+d.pct+'%"></b></i>'+pct(d)+'</span>':'<span>'+(d.seg.length?'Seg. '+d.seg.length:(d.vol?T('TK dostępna'):d.alias?T('Archiwum'):T('Brak wolumenu')))+'</span>')+'</div></div></article>';
}
function table(headers,rows){return '<div class="scroll" tabindex="0"><table><thead><tr>'+headers.map(t=>'<th>'+t+'</th>').join('')+'</tr></thead><tbody>'+rows.map(row=>'<tr>'+row.map(t=>'<td>'+t+'</td>').join('')+'</tr>').join('')+'</tbody></table></div>'}
function updateFilters(){
 const toggle=$('cm-filters');
 const count=Object.keys(F).filter(k=>k!=='q'&&F[k]!==defaults[k]).length;
 toggle.setAttribute('aria-expanded',String(filtersOpen));
 toggle.textContent=CM.pick('Filtry','Filters','Filtri','Filtres','Filter','Φίλτρα')+(count?' ('+count+')':'')+(filtersOpen?' −':' +');
}
function renderGrid(){
 updateFilters();
 const src=cards.filter(d=>page!=='zapisane'||saved.has(d.id)),q=norm(F.q);
 const exact=q.startsWith('pherc')&&src.find(d=>norm(d.id)===q||norm(d.label)===q);
 let a=src.filter(d=>(exact?d===exact:!q||(/^(?:pherc)?\d{1,4}[abp]?$/.test(q)?[d.id,d.label].some(t=>norm(t).includes(q.replace(/^pherc/,''))):words.get(d.id).includes(q)))&&(!F.loc||(d.city||'?')===F.loc)&&(!F.access||d.access===F.access)&&(F.style==='auto'||cover(d)));
 $('tags').innerHTML=categories.map(([k,t,ok])=>'<button data-c="'+k+'" class="tag'+hit(F.cat,k)+'">'+t+' <span>'+a.filter(ok).length+'</span></button>').join('')+(Object.keys(F).some(k=>F[k]!==defaults[k])?L('<button class="tag" data-reset>Wyczyść ×</button>',"<button class=\"tag\" data-reset>Clear ×</button>"):'');
 a=a.filter(categories.find(v=>v[0]===F.cat)[2]);
 if(F.sort)a.sort((x,y)=>F.sort==='num'?x.label.localeCompare(y.label,'pl',{numeric:true}):F.sort==='pct'?y.pct-x.pct:F.sort==='seg'?y.seg.length-x.seg.length:(dates.get(y.id)||'').localeCompare(dates.get(x.id)||''));
 $('cnt').textContent=a.length+' / '+src.length;
 for(let e of document.querySelectorAll('[data-mode]')){e.classList.toggle('active',e.dataset.mode===mode);e.setAttribute('aria-pressed',String(e.dataset.mode===mode))}
 const single=page==='zbiory'&&mode==='grid'&&a.length===1&&q;
 const featureBox=app.querySelector('.cm-feature');
 if(featureBox)featureBox.hidden=!!q;
 app.querySelector('.title').hidden=!!single;
 $('result').innerHTML=single?quickAnswer(a[0],q):!a.length?blank(!src.length?L('Wybierz ikonę zakładki przy obiekcie w <a href="#zbiory">katalogu</a>.',"Use the bookmark icon on a card in the <a href=\"#zbiory\">catalogue</a>."):L('Brak pasujących kart. <button data-reset class="txt">Wyczyść filtry</button> lub zobacz <a href="#inwentarz">inwentarz Chartes</a>.',"No matching records. <button data-reset class=\"txt\">Clear filters</button> or check the <a href=\"#inwentarz\">Chartes inventory</a>.")):mode==='grid'?'<div class="grid">'+a.map(gridCard).join('')+'</div>':table([T('Obiekt'),T('Kolekcja'),T('Stan badań'),T('Rozwinięto'),T('Segmenty'),T('Dostęp'),''],a.map(d=>{
 const p=cover(d);return ['<a href="'+ln(d)+'">'+(p?pic(p.f,'','mini '+cssImage(p)):'')+d.label+'</a>',d.city||'—',badge(d),pct(d),d.seg.length,d.access,fav(d)]}));
 const titles=[...$('result').querySelectorAll('th')].map(e=>CM.tr(e.textContent));
 for(const td of $('result').querySelectorAll('td:not(:first-child):not(:last-child)'))td.dataset.title=titles[td.cellIndex];
 for(const tag of $('tags').querySelectorAll('[data-c]'))tag.setAttribute('aria-pressed',String(tag.dataset.c===F.cat));
}
function segmentPhotos(d){return d.seg.filter(s=>s[3]).map(s=>({f:s[3],c:L('Przewidywany atrament · ',"Predicted ink · ")+s[1]+' · '+s[0],t:T('Predykcja'),u:s[4]}))}
const illustrations=d=>d.photos.concat(segmentPhotos(d));
function block(d,k,comp=-1){
 const p=illustrations(d)[k];
 return p?'<button class="mediaStage '+(cssImage(p)==='dark'?'':'light')+'" data-zoom="'+d.id+'" data-n="'+k+L('" aria-label="Powiększ · ',"\" aria-label=\"Zoom in · ")+esc(p.c)+'">'+pic(p.f,p.c,'',false)+'<span class="circle">'+icon('zoom')+'</span></button><div class="caption"><span>'+esc(p.c)+' · '+'<a class="link" href="#zrodla">© VC</a>'+'</span>'+ext(p.u,cssImage(p)==='dark'?T('Siatka PLY'):T('Oryginał'))+'</div>':'<div class="mediaStage light">'+missing+'</div>';
}
function gallery(d){
 $('gallery').innerHTML=block(d,sel)+'<div class="thumbs">'+d.photos.map((p,j)=>'<button data-pic="'+j+'" class="thumb'+hit(sel,j)+'" title="'+esc(p.c)+'">'+pic(p.f,p.c,cssImage(p)==='dark'?'slate':'')+p.t+'</button>').join('')+'</div>'+
 (d.elsewhere.length?L('<div class="external"><b>Ilustracje u źródła</b><div class="inline">',"<div class=\"external\"><b>Images at source</b><div class=\"inline\">")+d.elsewhere.map(p=>ext(p.u,p.c)).join('')+'</div></div>':'');
}
function detail(d,what){
 if(!d)return;
 focusId=d.id;
 sel=Math.max(0,illustrations(d).findIndex(p=>what==='model'?cssImage(p)==='dark':p.f===what));
 tab='data';
 const siblings=cards.filter(x=>d.family&&x.family===d.family&&x!==d);
 const pctVal=d.pct?'<div class="track"><span style="width:'+d.pct+'%"></span></div>':'';
 app.innerHTML='<a class="back" href="'+esc(lastRoute)+'">'+icon('back')+L(' Wróć do kolekcji</a><section class="detail"><div id="gallery"></div><article><div class="kicker">'," Back to collection</a><section class=\"detail\"><div id=\"gallery\"></div><article><div class=\"kicker\">")+[d.type,d.alias,d.city].filter(Boolean).join(' · ')+'</div><h1>'+d.label+'</h1><div class="meta">'+badge(d)+' <span>'+esc(d.access)+'</span>'+'</div>'+
 (d.title?'<h2>'+esc(d.title)+'</h2><small>'+esc(d.by)+'</small>':'')+
 '<p>'+esc(d.desc)+L('</p><div class="meter"><span>Rozwinięcie cyfrowe</span><strong>',"</p><div class=\"meter\"><span>Virtually unwrapped</span><strong>")+pct(d)+'</strong>'+pctVal+'</div>'+
 (d.note?'<div class="fact">'+esc(d.note)+'</div>':'')+
 (siblings.length?L('<p>Powiązane sygnatury &nbsp;',"<p>Related shelfmarks &nbsp;")+siblings.map(x=>'<a class="link" href="'+ln(x)+'">'+x.label+'</a>').join(' · ')+'</p>':'')+
 '<div class="infoBox">'+[[d.scans.length,T('Skanowania')],[d.vol,T('Wolumeny')],[d.seg.length,T('Segmenty')]].map(([n,t])=>'<div><b>'+n+'</b>'+t+L(' w VC</div>'," in VC</div>")).join('')+'</div><div class="inline" style="margin-top:19px">'+fav(d,false)+'<a href="#porownaj/'+d.id+L('" class="btn">Porównaj</a><a href="',"\" class=\"btn\">Compare</a><a href=\"")+d.links[0][1]+'" class="xlink" target="_blank" rel="noopener">Data Browser '+icon('next')+'</a></div></article></section><div class="tabrow" id="tabs"></div><div id="inside"></div>';
 app.querySelector('.detail .meta').insertAdjacentHTML('afterend',CMPrizes.brief(d.id));
 gallery(d);detailTab(d);
 const linksTo=[['model',L('Bryła 3D','3D model')],['ink',L('Mapa atramentu','Ink map')],['gaps',L('Pokrycie','Coverage')],['scans',L('Historia TK','Scan history')],['joins',L('Fragmenty','Fragments')],['time',L('Historia odkryć','Timeline')]];
 $('tabs').insertAdjacentHTML('beforebegin','<div class="goAtlas"><strong>Atlas</strong>'+linksTo.map(([k,t])=>'<a href="#atlas/'+k+'/'+d.id+'">'+t+' ↗</a>').join('')+'</div>');

}
function detailTab(d){
 const j=historyEntries.filter(t=>t[1]===d.id);
 $('tabs').innerHTML=[['data',T('Skanowania')],['seg',L('Segmenty (',"Segments (")+d.seg.length+')'],['event',L('Odkrycia (',"Discoveries (")+j.length+')'],['sources',T('Źródła i prawa')]].map(([k,t])=>'<button class="'+hit(tab,k)+'" data-tab="'+k+'" aria-pressed="'+(k===tab)+'">'+t+'</button>').join('');
 const target=$('inside');
 if(tab==='seg'){
 target.innerHTML='<div class="tools">'+searchBox('segSearch','',T('Filtruj po nazwie lub ID segmentu'))+L('<span id="segCount" class="small"></span></div><p class="lead">Miniatury pokazują predykcje modeli. Obecność mapy nie przesądza o odczytaniu liter. Każdy segment ma własny identyfikator.</p><div id="segList" class="seg"></div>',"<span id=\"segCount\" class=\"small\"></span></div><p class=\"lead\">Thumbnails show model predictions. A map alone cannot establish that letters have been read. Each segment has its own identifier.</p><div id=\"segList\" class=\"seg\"></div>");
 const render=()=>{
 let n=d.photos.length;
 const items=d.seg.map(([s,name,long,file,url])=>{
 const index=file?n++:-1;
 if(!norm(s+' '+long+' '+name).includes(norm($('segSearch').value)))return '';
 return '<div>'+(file?'<button data-zoom="'+d.id+'" data-n="'+index+'">'+pic(file,L('Predykcja dla ',"Prediction for ")+name)+'</button>':missing)+'<section><b>'+esc(name)+'</b><code>'+esc(long)+'</code>'+(url?ext(url,T('Podgląd JPG')):T('Bez miniatury w VC'))+'</section></div>';
 }).filter(Boolean);
 $('segCount').textContent=items.length+' / '+d.seg.length;$('segList').innerHTML=items.join('')||blank(d.seg.length?T('Brak dopasowania.'):T('Brak segmentów w tej wersji katalogu VC.'));
 };$('segSearch').oninput=render;render();
 }else if(tab==='event')target.innerHTML=j.length?j.map(e=>rowEvent(e,true)).join(''):blank(T('Brak odrębnego wpisu w wybranej chronologii. Zobacz status na karcie.'));
 else if(tab==='data'){
 target.innerHTML='<div class="bar"><span class="small">'+esc(d.site||T('Brak informacji o miejscu przechowywania w katalogu VC'))+'</span><span class="k">'+d.id+'</span></div>'+
 (d.scans.length?table([T('ID skanu'),T('Ośrodek'),T('Piksel'),T('Energia'),T('Wolumeny z tego pomiaru')],d.scans.map(([id,px,en,loc,v])=>['<code>'+esc(id)+'</code>',esc(loc||'—'),px?String(px).replace('.',isEN?'.':',')+' µm':'—',en?en+' keV':'—',v.map(x=>'<code>'+esc(x)+'</code>').join(' · ')||T('Brak na liście')])):blank(L('Skan wskazano w starszym archiwum. ',"This scan is listed in the earlier archive. ")+ext(d.links.find(l=>l[0].includes('volpkg'))[1],T('Otwórz archiwum'))))+
 L('<p class="small">Jeden pomiar może mieć kilka rekonstrukcji. Liczniki dotyczą tej karty VC. Plików objętościowych nie dołączono.</p>',"<p class=\"small\">A single scan can have multiple reconstructions. Counts refer to this VC record. This gallery does not store volume files.</p>")+
 (d.wk.length?L('<div class="panel"><h2>Widoki online</h2><div class="inline">',"<div class=\"panel\"><h2>Online viewers</h2><div class=\"inline\">")+d.wk.map(x=>ext(x.url,x.name)).join('')+'</div></div>':'');
 }else{
 const item=d.family;
 target.innerHTML=L('<div class="cards2"><div class="panel"><h2>Źródła karty</h2><ul>',"<div class=\"cards2\"><div class=\"panel\"><h2>Sources for this object</h2><ul>")+d.links.map(([n,u])=>'<li>'+ext(u,n)+'</li>').join('')+(item?'<li>'+ext(chartes(item),'Chartes · PHerc. '+item)+L(' <small>Możliwe różne części tej samej sygnatury.</small></li>'," <small>A shelfmark may cover several parts.</small></li>"):'')+L('</ul></div><div class="panel"><h2>Warunki materiałów</h2><p>© Vesuvius Challenge · Carbon Memory · ',"</ul></div><div class=\"panel\"><h2>Terms of use</h2><p>© Vesuvius Challenge · Carbon Memory · ")+ext('credits.csv',T('Pełna lista źródeł'))+' · '+ext(cc,'CC BY-NC 4.0')+'</p>'+
 (d.licenses.length?d.licenses.map(l=>'<p>'+ext(l.url,l.name)+' '+esc(d.rights?.[l.name]||'')+'</p>').join(''):L('<p>Brak wskazanej licencji w karcie.</p>',"<p>No licence listed for this record.</p>"))+
 (d.id==='PHercParis4'?L('<div class="fact">Dla PHerc. Paris 4 obowiązuje dodatkowe zastrzeżenie publikacji naukowej do 25 VI 2027. Sprawdź aktualne warunki organizatorów przed dalszym użyciem.</div>',"<div class=\"fact\">PHerc. Paris 4 has additional academic publication terms until 25 June 2027. Check the current conditions before reuse.</div>"):'')+L('<p>Przed publikacją lub redystrybucją sprawdź warunki dla konkretnego materiału.</p></div></div>',"<p>Check the terms of each asset before publishing or sharing it.</p></div></div>");
 }
}
const historyEntries=CMHistory.entries(events);
function rowEvent([day,id,title,f,u,body,kind],local=false){
 const d=get(id),label=d?.label||CMHistory.labels[kind],link='href="#atlas/time/'+(id||'all')+'/'+day+'"';
 const go=!f?link:local?'data-zoom="'+id+'" data-n="'+d.photos.findIndex(p=>p.f===f)+'" href="#obiekt/'+id+'/'+f+'"':'href="'+ln(d)+'/'+f+'"';
 const text=body||(day==='2023-10-12'?T('Luke Farritor rozpoznał greckie słowo związane z purpurą.'):
 day==='2024-02-05'?CM.pick('Zespół odtworzył około 5% zwoju. Grecki tekst porusza m.in. temat przyjemności.','The team recovered about 5% of the scroll. The Greek text discusses pleasure.','Il gruppo ha recuperato circa il 5% del rotolo. Il testo greco parla del piacere.','L’équipe a retrouvé environ 5 % du rouleau. Le texte grec traite du plaisir.','Das Team erschloss etwa 5 % der Rolle. Der griechische Text handelt unter anderem von Lust.','Η ομάδα ανέκτησε περίπου το 5% του κυλίνδρου. Το ελληνικό κείμενο αναφέρεται στην ηδονή.'):
 day==='2025-05-05'?CM.pick('Papirolodzy odczytali imię Filodemosa i tytuł dzieła „O wadach”. Numer księgi pozostawał niepewny.','The title names Philodemus and his work On Vices. The book number was still uncertain.','Nel titolo si leggono il nome di Filodemo e l’opera Sui vizi. Il numero del libro era ancora incerto.','Le titre donne le nom de Philodème et celui de son traité Des vices. Le numéro du livre restait incertain.','Der Titel nennt Philodem und sein Werk Über die Laster. Die Buchnummer war noch unsicher.','Στον τίτλο διαβάζονται το όνομα του Φιλοδήμου και το έργο Περὶ κακιῶν. Ο αριθμός του βιβλίου παρέμενε αβέβαιος.'):
 day==='2026-01-13'?d.note:day==='2026-06-25'&&id==='PHercParis4'?T('Przekrój o wyższej rozdzielczości ujawnił atrament na powierzchni papirusu.'):d.desc);
 const image=f&&id!=='PHercParis4';
 return '<article class="event'+(image?'':' cm-entry')+'">'+(image?pic(f,title):'')+'<div><div class="kicker"><time datetime="'+day+'">'+stamp(day)+'</time> · '+label+(kind&&d?' · '+CMHistory.labels[kind]:'')+'</div><h2>'+esc(title)+'</h2><p>'+esc(text)+'</p><div class="cm-sources">'+ext(u,T('Publikacja'))+CMPrizes.link(id,day)+'</div></div><a '+go+L(' aria-label="Otwórz '," aria-label=\"Open ")+label+' · '+esc(title)+'">'+icon('arrow')+'</a></article>';
}
function headline(eyebrow,title,desc){return '<div class="kicker" style="margin:8px 0 11px">'+eyebrow+'</div><h1>'+title+'</h1><p class="lead">'+desc+'</p>'}
function discoveries(){
 const years=[...new Set(historyEntries.map(e=>e[0].slice(0,4)))];
 const p=CM.pick;
 app.innerHTML=headline(years.at(-1)+' – '+years[0],T('Odkrycia na zwojach'),p('Odczyty, skany i narzędzia według daty publikacji lub zapisu wersji danych. Jeden artykuł może opisywać kilka zwojów.','Readings, scans and tools by publication or data revision date. One article may cover several scrolls.','Letture, scansioni e strumenti per data di pubblicazione o di revisione dei dati. Un articolo può riguardare più rotoli.','Lectures, scans et outils par date de publication ou de révision des données. Un article peut concerner plusieurs rouleaux.','Lesungen, Scans und Werkzeuge nach Publikationsdatum oder Datenstand. Ein Artikel kann mehrere Rollen behandeln.','Αναγνώσεις, σαρώσεις και εργαλεία ανά ημερομηνία δημοσίευσης ή έκδοσης δεδομένων. Ένα άρθρο μπορεί να αφορά πολλούς κυλίνδρους.'))+
 '<div class="tags cm-years">'+['all',...years].map((v,i)=>'<button data-year="'+v+'" aria-pressed="'+!i+'" class="tag '+(i?'':'active')+'">'+(i?v:T('Wszystkie'))+' <span>'+(i?historyEntries.filter(e=>e[0].startsWith(v)).length:historyEntries.length)+'</span></button>').join('')+'</div><div id="ev">'+historyEntries.map(e=>rowEvent(e)).join('')+'</div>';
}
const comparisonModes=[
 ['letters',CM.pick('Pismo','Writing','Scrittura','Écriture','Schrift','Γραφή'),x=>x.t===T('Pismo')],
 ['photo',CM.pick('Zdjęcia','Photos','Foto','Photos','Fotos','Φωτογραφίες'),x=>x.t===T('Fotografia')],
 ['side',CM.pick('Widok z boku','Side view','Vista laterale','Vue de côté','Seitenansicht','Πλάγια όψη'),x=>x.f.endsWith('-model.webp')],
 ['end',CM.pick('Od czoła','End view','Vista frontale','Vue de face','Stirnansicht','Μετωπική όψη'),x=>x.f.endsWith('-bok.webp')],
 ['model',CM.pick('Predykcje','Predictions','Previsioni','Prédictions','Vorhersagen','Προβλέψεις'),x=>x.t===T('Predykcja')]
];
function compare(preferred=''){
 const p=CM.pick,items=pair.map(get),photos=items.map(illustrations);
 const choices=comparisonModes.map(([key,name,test])=>[key,name,photos.map(set=>set.findIndex(test))]).filter(([, ,ns])=>ns.every(n=>n>=0));
 const special=pair.includes('PHerc0846A')&&pair.includes('PHerc0846B');
 if(preferred){
  const match=choices.find(c=>c[0]===preferred)||choices[0];
  pairview=match?match[2]:[0,0];
 }
 const current=choices.find(c=>c[2].every((n,i)=>n===pairview[i]))?.[0];
 const list=cards.map(d=>[d.id,d.label+(d.alias?' · '+d.alias:'')]);
 const subject=special?p('Która część zwoju była u góry?','Which part was at the top?','Quale parte era in alto?','Quelle partie était en haut ?','Welcher Teil lag oben?','Ποιο τμήμα ήταν επάνω;'):T('Porównaj obiekty');
 const source=events.find(e=>e[1]==='PHerc0846A')[4];
 const guide=special?p('Kierunek pisma pokazał, że część B znajdowała się nad A. Podobny kształt liter w obu częściach przemawia za tym, że pochodzą z jednego zwoju.','The orientation of the writing places B above A. Similar letter shapes support the idea that both came from one scroll.','L’orientamento della scrittura colloca B sopra A. La forma simile delle lettere suggerisce che le due parti appartenessero allo stesso rotolo.','L’orientation du texte place B au-dessus de A. La forme semblable des lettres renforce l’hypothèse d’un même rouleau.','Die Ausrichtung der Schrift zeigt, dass B über A lag. Ähnliche Buchstabenformen sprechen für eine gemeinsame Rolle.','Ο προσανατολισμός της γραφής τοποθετεί το Β πάνω από το Α. Η ομοιότητα των γραμμάτων δείχνει ότι τα δύο τμήματα ανήκαν στον ίδιο κύλινδρο.')+' '+ext(source,T('Publikacja')):p('Wybierz dwa obiekty. Zestaw ich obrazy, stan odczytu i parametry skanów.','Select two objects to compare images, readings and scan details.','Scegli due oggetti per confrontare immagini, letture e dati delle scansioni.','Comparez les images, les lectures et les paramètres des scans de deux objets.','Vergleichen Sie Bilder, Lesungen und Scandaten zweier Objekte.','Επιλέξτε δύο αντικείμενα για σύγκριση εικόνων, αναγνώσεων και σαρώσεων.');
 const detail=d=>d.id==='PHerc0846A'?p('Na dole zwoju, w drugim wierszu, papirolodzy odczytali wyrażenie „tego człowieka”. Początek można uzupełnić na kilka sposobów.','In the lower portion, line two reads “of this man”. The opening can be restored in several ways.','Nella parte inferiore, la seconda riga contiene «di quest’uomo». L’inizio ammette più integrazioni.','Dans la partie basse, la deuxième ligne contient « de cet homme ». Plusieurs restitutions du début sont possibles.','Im unteren Teil steht in Zeile zwei „dieses Mannes“. Für den Anfang gibt es mehrere Ergänzungen.','Στο κάτω τμήμα η δεύτερη γραμμή δίνει «αυτού του ανθρώπου». Η αρχή επιδέχεται διάφορες συμπληρώσεις.'):p('U góry zwoju papirolodzy rozpoznali 15 pewnych znaków. W pierwszym wierszu podział na słowa pozostaje niepewny.','In the upper portion, papyrologists identified 15 characters with confidence. Word boundaries in the first line remain uncertain.','Nella parte superiore i papirologi hanno identificato 15 caratteri con certezza. Nella prima riga la divisione delle parole resta incerta.','Dans la partie haute, les papyrologues ont identifié 15 lettres avec certitude. La coupe des mots de la première ligne reste incertaine.','Oben erkannten die Papyrologen 15 Zeichen sicher. In der ersten Zeile bleiben die Wortgrenzen unklar.','Στο άνω τμήμα οι παπυρολόγοι αναγνώρισαν με βεβαιότητα 15 χαρακτήρες. Τα όρια των λέξεων στην πρώτη γραμμή παραμένουν αβέβαια.');
 const scale=p('Każdy obraz ma własną skalę. Nie można z nich wyznaczyć rozmiarów ani dopasowania krawędzi.','Each image has its own scale. Sizes and edge fit cannot be measured here.','Ogni immagine ha una scala propria. Non si possono misurare le dimensioni o la corrispondenza dei bordi.','Chaque image a sa propre échelle. On ne peut mesurer ni les dimensions ni la concordance des bords.','Jedes Bild hat seinen eigenen Maßstab. Maße und Passgenauigkeit der Kanten lassen sich hier nicht bestimmen.','Κάθε εικόνα έχει δική της κλίμακα. Δεν μπορούν να μετρηθούν οι διαστάσεις ή η εφαρμογή των άκρων.');
 const row=(name,fn)=>'<tr><th scope="row">'+name+'</th>'+items.map((d,k)=>'<td>'+fn(d,k)+'</td>').join('')+'</tr>';
 const scans=d=>'<a class="link" href="#atlas/scans/'+d.id+'">'+d.scans.length+' ↗</a>';
 const pitch=d=>[...new Set(d.scans.map(s=>s[1]).filter(x=>x>0))].sort((a,b)=>a-b).map(num).join(' · ')||'—';
 const facts='<table class="cm-facts"><caption>'+p('Co wiemy o obu obiektach?','What do we know about each object?','Cosa sappiamo dei due oggetti?','Que sait-on de ces deux objets ?','Was wissen wir über beide Objekte?','Τι γνωρίζουμε για τα δύο αντικείμενα;')+'</caption><thead><tr><td></td>'+items.map(d=>'<th scope="col"><a class="link" href="'+ln(d)+'">'+d.label+' ↗</a></th>').join('')+'</tr></thead><tbody>'+
 row(p('Stan odczytu','Reading status','Stato della lettura','État de la lecture','Lesestand','Κατάσταση ανάγνωσης'),d=>d.stage)+
 row(p('Rozwinięto','Unwrapped','Svolto','Déroulé','Entrollt','Ξετυλιγμένο τμήμα'),pct)+
 row(p('Pomiary TK','CT scans','Scansioni TC','Scans TDM','CT-Messungen','Σαρώσεις CT'),scans)+
 row(p('Rozmiar piksela','Pixel size','Dimensione del pixel','Taille du pixel','Pixelgröße','Μέγεθος εικονοστοιχείου')+' · µm',pitch)+
 row(CMPrizes.label,d=>'<a class="link" href="#nagrody/'+d.id+'">'+CMPrizes.label+' ↗</a>')+row(T('Wolumeny')+' · VC',d=>d.vol)+row(T('Segmenty')+' · VC',d=>d.seg.length)+'</tbody></table>';
 app.innerHTML='<section class="cm-compare">'+headline(special?'PHerc. 846 A + B':T('Dwa widoki'),subject,guide)+
 '<div class="tags">'+choices.map(([key,name])=>'<button class="tag '+(current===key?'active':'')+'" data-both="'+key+'" aria-pressed="'+(current===key)+'">'+name+'</button>').join('')+'</div>'+
 '<div class="cards2">'+items.map((d,k)=>{
  const opts=photos[k].map((x,j)=>[j,x.t+' · '+x.c]);
  if(!opts.length)opts.push([0,T('Brak ilustracji')]);
  const letter=special&&photos[k][pairview[k]]?.t===T('Pismo');
  return '<div><div class="cm-side">'+choose('obj'+k,d.id,L('Obiekt ',"Item ")+(k+1),list)+choose('view'+k,pairview[k],L('Widok ',"View ")+(k+1),opts)+'</div>'+block(d,pairview[k])+
  (letter?'<p>'+detail(d)+' <a class="link" href="#atlas/ink/'+d.id+'">'+p('Pokaż wiersze','Show lines','Mostra le righe','Voir les lignes','Zeilen anzeigen','Εμφάνιση γραμμών')+' →</a></p>':'')+'</div>'
 }).join('')+'</div><p class="small cm-scale">'+scale+'</p>'+facts+
 (special?'<a class="link" href="#atlas/joins/all/2026-12-29/846">'+p('Jak połączono A i B?','How were A and B linked?','Come sono stati collegati A e B?','Comment a-t-on relié A et B ?','Wie wurden A und B zugeordnet?','Πώς συνδέθηκαν τα Α και Β;')+' →</a>':'')+'</section>';
 function update(mode){
  compare(mode);
  history.replaceState(null,'','#porownaj/'+pair.join('/')+'/'+pairview.join('/'));
 }
 for(const btn of app.querySelectorAll('[data-both]'))btn.onclick=()=>{
  update(btn.dataset.both);
  app.querySelector('[data-both="'+btn.dataset.both+'"]').focus({preventScroll:true});
 };
 for(const k of [0,1]){
  $('obj'+k).onchange=e=>{pair[k]=e.target.value;update(current||'auto')};
  $('view'+k).onchange=e=>{pairview[k]=Number(e.target.value);update()};
 }
}
const chartesURL='https://www.chartes.it/index.php?r=';
const chartes=n=>chartesURL+'document/index&segnatura='+encodeURIComponent(n);
const cc='https://creativecommons.org/licenses/by-nc/4.0/';
const VC='https://scrollprize.org/';
function historyPage(){
 const sh=chartesURL+'document/index';
 const section=(name,body,items)=>'<section class="panel"><h2>'+name+'</h2><p>'+body+'</p><div class="inline">'+items.map(([name,url])=>ext(url,name)).join('')+'</div></section>';
 const stat=(n,title,source)=>'<a href="'+source+'" target="_blank" rel="noopener noreferrer"><strong>'+n+'</strong><span>'+title+' ↗</span></a>';
 app.innerHTML=headline('Carbon Memory · Herculaneum',L('Ile było zwojów?','How many scrolls were there?'),L('Jeden zwój mógł rozpaść się na wiele części. W inwentarzu zdarzają się również fragmenty kilku zwojów pod jednym numerem. Każdy z liczników poniżej odpowiada na inne pytanie.','One scroll could break into many pieces. Fragments of different scrolls can also share an inventory number. Each figure below answers a different question.'))+
 '<div class="figures">'+
 stat('950–970',L('szacowana liczba pierwotnych zwojów wśród znalezisk','estimated original rolls represented by the finds'),'https://ojs.pensamultimedia.it/index.php/atene-roma/article/download/8176/7215#page=2')+
 stat('1 836',L('rekordów w inwentarzu Chartes','inventory records in Chartes'),sh)+
 stat('5 633',L('rekordy części w Chartes','piece records in Chartes'),chartesURL+'piece/index')+
 stat('60',L('próbek w katalogu VC, w tym 17 fragmentów','samples in the VC catalogue, including 17 fragments'),VC+'data_browser')+'</div>'+
 '<section class="panel"><h2>'+L('Znajdź papirus w Chartes','Find a papyrus in Chartes')+'</h2><p>'+L('Podaj numer główny z sygnatury PHerc. Dla 846A i 846B wpisz 846. Wyniki otworzą się we włoskim katalogu CISPE.','Enter the main PHerc. number. For 846A and 846B use 846. Results open in the Italian CISPE catalogue.')+'</p>'+
 '<form class="inline" id="look" target="_blank" rel="noopener noreferrer" method="get" action="https://www.chartes.it/index.php"><input type="hidden" name="r" value="document/index"><label class="search">PHerc. <input id="histQ" autocomplete="off" type="text" inputmode="numeric" name="segnatura" aria-label="PHerc." placeholder="846" maxlength="4" pattern="[0-9]{1,4}" required></label><button class="btn" type="submit">'+L('Wyszukaj w Chartes','Search Chartes')+' ↗</button></form></section>'+
 '<div class="cards2">'+
 section(L('Fizyczne rozwinięcie','Physical opening'),L('Chartes opisuje zachowanie i losy papirusów. Wśród 659 pozycji nierozwiniętych fizycznie są również papirusy odczytane cyfrowo.','Chartes records the state and treatment of the papyri. The 659 physically unopened entries include papyri that have already been read digitally.'),[L('659 nierozwiniętych','659 unopened'),L('169 prób','169 attempts'),L('210 częściowo','210 partial'),L('798 rozwiniętych','798 opened')].map((s,k)=>[s,sh+'&svolgimento='+(k+1)]))+
 section(L('Tomografia i udostępnianie','CT scans and releases'),L('W 2025 r. VC wyznaczyło cel skanowania 300 zwojów. W marcu 2026 r. zespół potwierdził, że część skanów wciąż czeka na opracowanie. Katalog liczy 43 zwoje i 17 fragmentów. Na tej podstawie nie można wyliczyć liczby oczekujących zwojów.','In 2025 VC set a goal of scanning 300 scrolls. In March 2026 the team reported that some scans were still being processed. The catalogue lists 43 scrolls and 17 fragments. These counts cannot establish how many rolls are waiting to be scanned.'),[[L('Plan','Plan'),VC+'master_plan'],[L('Stan w marcu 2026','March 2026 update'),'https://scrollprize.substack.com/p/we-are-cooking'],['Data Browser',VC+'data_browser']])+
 section(L('Gdzie są zdjęcia?','Where are the images?'),L('W Chartes obejrzysz zdjęcia wielospektralne części papirusów. W Oksfordzie zachowały się rysunki wykonane przy pierwszych próbach otwierania zwojów. Prowadzimy do oryginałów w obu zbiorach.','Chartes hosts multispectral images of papyrus pieces. Oxford holds drawings made when the rolls were first opened. Follow the links to the original collections.'),[['Chartes · Immagini',chartesURL+'image/index'],['Oxford Facsimiles','https://www.sds.ox.ac.uk/oxford-facsimiles-herculaneum-papyri']])+
 section(L('Teksty i połączone fragmenty','Texts and reunited fragments'),L('Baza THV obejmuje 190 tekstów powiązanych z 316 sygnaturami. Osobna lista w Chartes pokazuje, które fragmenty badacze przypisali do wspólnego zwoju.','THV covers 190 texts associated with 316 inventory numbers. A separate list in Chartes shows which pieces researchers have attributed to the same roll.'),[['THV','https://holgeressler.github.io/thv'],['Rotoli Ricongiunti',chartesURL+'rotolo/index'],['CoPhiViewer','https://www.ilc.cnr.it/en/cophi-viewer/']])+
 section(L('Inne opublikowane badania TK','Other published CT studies'),L('W literaturze opisano również skany PHerc. 375 i 495 oraz fragmentów PHerc. 110 i 1103. Nie ma ich wśród tych 60 kart. Dlatego brak wpisu w VC nie rozstrzyga, czy obiekt był skanowany.','Researchers have separately published scans of PHerc. 375 and 495, and fragments PHerc. 110 and 1103. None of these appears among the 60 records here. Absence from VC alone cannot establish whether a papyrus has been scanned.'),[['PHerc. 375, 495 · 2016','https://doi.org/10.1038/srep27227'],['PHerc. 110, 1103 · 2021','https://doi.org/10.1038/s41598-020-80458-z']])+
 section(L('Zwoje w innych projektach','Other ways to explore the scrolls'),L('W przeglądarce Unroll możesz samodzielnie rozwinąć warstwy PHerc. 139. W latach 2026–2031 zespół UnLost planuje stworzyć otwartą bibliotekę z możliwością przeszukiwania i tłumaczenia tekstów.','Use Unroll to explore the layers of PHerc. 139 interactively. The UnLost project (2026–2031) aims to build an open library where researchers can search and translate recovered texts.'),[['Unroll · PHerc. 139','https://huggingface.co/spaces/SharpMeow/unroll'],['UnLost · ERC','https://cordis.europa.eu/project/id/101167454'],['University of Kentucky','https://uknow.uky.edu/node/255631']])+
 '</div><p class="fact">'+L('Szacunek 950–970 pochodzi z rekonstrukcji inwentarza z 1782 r. według S. Carrellego, przytoczonej przez F. Nicolardi (2024, s. 122). Obejmuje odkryte materiały. Liczba dzieł i wielkość całej starożytnej biblioteki pozostają niepewne.','The estimate of 950–970 comes from S. Carrelli’s reconstruction of the 1782 inventory, cited by F. Nicolardi (2024, p. 122). It concerns the finds. The number of works and the size of the original library remain uncertain.')+'</p>';
 $('look').addEventListener('submit',()=>{$('histQ').value=$('histQ').value.padStart(4,'0')});
}

function sourcesPage(){
 const section=(name,body,items)=>'<section class="panel"><h2>'+name+'</h2><p>'+body+'</p><div class="inline">'+items.map(([name,url])=>ext(url,name)).join('')+'</div></section>';
 app.innerHTML=headline('Carbon Memory · 29 XII 2026',L('Źródła i prawa','Sources and rights'),L('Niezależna biblioteka edukacyjna przygotowana na podstawie publicznych materiałów. Każda karta prowadzi do oryginału. Chronologia obejmuje wybrane publikacje.','An independent educational guide to public material. Every record links to the original. The timeline covers selected publications.'))+
 '<div class="cards2">'+
 section(L('Katalog i odczyty','Records and readings'),L('Zestawienie obejmuje 60 kart VC i 330 segmentów. Identyfikatory segmentów pochodzą z katalogu z 13 XII 2026. Poszczególne zestawy mogą się zmieniać. Miniatury predykcji pokazują wyniki modeli. Potwierdzone odczyty mają osobne opisy i źródła.','These 60 VC records list 330 segments. Segment IDs come from the 13 December 2026 catalogue. Individual datasets may change. Prediction thumbnails show model outputs. Published readings have separate descriptions and sources.'),[['Data Browser',VC+'data_browser'],['VC · Open data','https://github.com/ScrollPrize/open-data'],['VC · Winners',VC+'winners']])+
 section(L('Jak czytać procenty','How to read percentages'),L('Podajemy odsetek rozwiniętej geometrii. W PHerc. 1667 wartość 100% dotyczy ocalałego rdzenia. Dla PHerc. 172 i 139 dostępne są oszacowania. Przy braku wiarygodnej miary pozostawiamy udział nieznany. Nie da się na tej podstawie wyliczyć odsetka odczytanych znaków.','Percentages refer to the unwrapped surface. For PHerc. 1667, 100% refers to the surviving core. Estimates are available for PHerc. 172 and 139. Unknown values remain unknown. The proportion of letters read cannot be inferred from these figures.'),[['PHerc. 1667',VC+'firstscroll'],['PHerc. 172',VC+'data_browser/PHerc0172'],['PHerc. 139',VC+'data_browser/PHerc0139']])+
 section(L('Atlas · 3D i przekroje','Atlas · 3D and CT sections'),L('Na podstawie danych VC przygotowaliśmy 46 uproszczonych brył i próbki 218 siatek powierzchni w 13 wolumenach. Oba widoki mają odrębne układy odniesienia. Z 28 pomiarów wybrano po jednym środkowym przekroju XY, dopasowano kontrast i zapisano jako WebP. Wykazy zawierają źródła i parametry.','We simplified 46 VC models and sampled 218 segmented surfaces in 13 volumes. The two views use separate coordinate systems. Each of 28 scans is represented by one central XY slice, windowed for contrast and encoded in WebP. See the source lists for details.'),[['XYZ · CSV','atlas/geo/coordinates.csv'],['CT · CSV','atlas/ct/sources.csv'],['© VC · CC BY-NC 4.0',cc]])+
 section(L('Czas i aktualizacje','Timeline and updates'),CM.pick('Odkrycia i Oś czasu korzystają z tych samych publikacji. Ramki na ilustracjach przygotowało Carbon Memory. Nowości pobierają metadane VC i nie zmieniają kart automatycznie.','Discoveries and the timeline use the same publications. Carbon Memory added navigation boxes. News retrieves VC metadata without updating records automatically.','Scoperte e cronologia usano le stesse pubblicazioni. Carbon Memory ha aggiunto i riquadri. Le novità recuperano i metadati VC senza modificare le schede.','Les découvertes et la chronologie utilisent les mêmes publications. Carbon Memory a ajouté les cadres. Les actualités consultent les métadonnées VC sans modifier les fiches.','Entdeckungen und Zeitleiste nutzen dieselben Publikationen. Die Rahmen stammen von Carbon Memory. Neuigkeiten laden VC-Metadaten, ohne Einträge zu ändern.','Οι ανακαλύψεις και το χρονολόγιο αντλούν από τις ίδιες δημοσιεύσεις. Το Carbon Memory πρόσθεσε τα πλαίσια. Τα νέα ανακτούν μεταδεδομένα από το VC χωρίς να αλλάζουν τις καρτέλες.'),[['VC · 2024','https://scrollprize.substack.com/p/state-of-segmentation-and-rendering'],['VC · News',VC+'data/latestPosts.json'],['VC · Index',VC+'data_browser/index.json']])+
 section(L('Pochodzenie 378 ilustracji','Credits for 378 images'),L('© Vesuvius Challenge i wymienieni twórcy. Carbon Memory przygotowało dwa ujęcia każdej z 46 siatek VC, z własnym oświetleniem. Zdjęcia i predykcje prezentujemy w formie podglądów, w tym w formacie WebP. Wykaz podaje źródło, kolekcję, autorów i zmiany.','© Vesuvius Challenge and credited creators. Carbon Memory rendered two views of each of 46 VC meshes with custom lighting. Photographs and predictions are shown as previews, including WebP versions. The credits list sources, collections, creators and transformations.'),[[L('Wykaz ilustracji · CSV','Image credits · CSV'),'credits.csv'],['CC BY-NC 4.0',cc],['VC · Data',VC+'data#licenses']])+
 section(L('Archiwa i licencje','Archives and licences'),L('Do zdjęć EduceLab oraz materiałów pisma z Paris 4 prowadzą odnośniki. Obrazy Chartes pozostają w archiwum CISPE. Przed ponownym użyciem sprawdź warunki dla konkretnego materiału, w tym ograniczenia dotyczące publikacji naukowych.','We link to EduceLab photographs and Paris 4 writing at source. Chartes images remain with CISPE. Check the original terms for each item before reuse, including restrictions on academic publications.'),[['EduceLab','https://dl.ash2txt.org/LICENSE.txt'],['Paris 4',VC+'data_browser/PHercParis4'],['Chartes · CISPE',chartesURL+'site/page&view=about']])+
 '</div><div class="fact">'+ext(VC+'data#how-to-cite','G. Angelotti et al. · Vesuvius Challenge – CT Scans of Herculaneum Papyri')+'<br>'+ext('https://doi.org/10.48550/arXiv.2304.02084','S. Parsons et al. · EduceLab-Scrolls (2023)')+'</div>';
}

const viewer=$('viewer');let photos=[],photoNo=0,zoom=1,tx=0,ty=0,down=null,owner;
function position(){const el=$('bigImage');if(!el)return;el.style.transform='translate('+tx+'px,'+ty+'px) scale('+zoom+')';$('zoomPct').textContent=Math.round(zoom*100)+'%'}
function scale(k,dx=0,dy=0){const prev=zoom;zoom=Math.max(1,Math.min(32,k));tx=zoom===1?0:(tx-dx)*(zoom/prev)+dx;ty=zoom===1?0:(ty-dy)*(zoom/prev)+dy;position()}
function display(){
 const p=photos[photoNo];tx=ty=0;zoom=1;
 viewer.innerHTML='<div class="bar"><b>'+owner.label+' · '+esc(p.c)+L('</b><div class="inline"><button class="circle" data-v="prev" aria-label="Wstecz">',"</b><div class=\"inline\"><button class=\"circle\" data-v=\"prev\" aria-label=\"Previous\">")+icon('left')+'</button><span class="zoomNum">'+(photoNo+1)+' / '+photos.length+L('</span><button class="circle" data-v="next" aria-label="Dalej">',"</span><button class=\"circle\" data-v=\"next\" aria-label=\"Next\">")+icon('right')+L('</button><button class="circle" data-v="minus" aria-label="Pomniejsz">−</button><button class="btn" id="zoomPct" data-v="reset" title="Dopasuj">100%</button><button class="circle" data-v="plus" aria-label="Powiększ">+</button><button class="circle" data-v="close" aria-label="Zamknij">',"</button><button class=\"circle\" data-v=\"minus\" aria-label=\"Zoom out\">−</button><button class=\"btn\" id=\"zoomPct\" data-v=\"reset\" title=\"Fit\">100%</button><button class=\"circle\" data-v=\"plus\" aria-label=\"Zoom in\">+</button><button class=\"circle\" data-v=\"close\" aria-label=\"Close\">")+icon('close')+'</button></div></div><div id="stage"><img id="bigImage" src="media/'+esc(p.f)+'" alt="'+esc(p.c)+L('"></div><div class="hint">Powiększ kółkiem lub przyciskami · Przeciągnij kadr · ← → zmieniają obraz · Esc zamyka</div>',"\"></div><div class=\"hint\">Wheel or buttons to zoom · Drag to pan · ← → to browse · Esc to close</div>");
 const st=$('stage');
 st.onpointerdown=e=>{down=[e.clientX-tx,e.clientY-ty];st.setPointerCapture(e.pointerId)};
 st.onpointermove=e=>{if(down&&zoom>1){tx=e.clientX-down[0];ty=e.clientY-down[1];position()}};
 st.onpointerup=st.onpointercancel=st.onlostpointercapture=()=>down=null;
 st.onwheel=e=>{e.preventDefault();const rect=st.getBoundingClientRect();scale(zoom*(e.deltaY>0?.81:1.24),e.clientX-rect.x-rect.width/2,e.clientY-rect.y-rect.height/2)};
 st.ondblclick=()=>scale(zoom===1?3:1);
}
function command(k){
 if(k==='close')viewer.close();
 if(k==='plus')scale(zoom*1.5);
 if(k==='minus')scale(zoom/1.5);
 if(k==='reset')scale(1);
 if(k==='next'||k==='prev'){photoNo=(photoNo+(k==='next'?1:-1)+photos.length)%photos.length;display()}
}
document.addEventListener('keydown',e=>{if(viewer.open){
 const k={ArrowRight:'next',ArrowLeft:'prev','+':'plus','=':'plus','-':'minus','0':'reset'}[e.key];if(k){e.preventDefault();command(k)}
}else if(e.key==='/'&&!/INPUT|SELECT/.test(document.activeElement.tagName)){
 const box=document.querySelector('input[type=search]');if(box){e.preventDefault();box.focus()}}
});
document.addEventListener('click',e=>{
 const b=e.target.closest('button,a');if(!b)return;
 const t=b.dataset;
 if(t.zoom){e.preventDefault();owner=get(t.zoom);photos=illustrations(owner);photoNo=Number(t.n);display();viewer.showModal();return}
 if(t.v)command(t.v);
 if(t.save)changeSave(t.save,b);
 if(t.slide){idx=(idx+Number(t.slide)+4)%4;feature();$('hero').querySelector('[data-slide="'+t.slide+'"]')?.focus({preventScroll:true})}
 if(t.mode){mode=t.mode;renderGrid()}
 if(t.c){F.cat=t.c;renderGrid();$('tags').querySelector('.active')?.focus({preventScroll:true})}
 if('reset'in t){Object.assign(F,defaults);if(page==='zbiory')history.replaceState(null,'','#zbiory');home()}
 if(t.pic){sel=Number(t.pic);const d=get(focusId);gallery(d);history.replaceState(null,'',ln(d)+'/'+d.photos[sel].f);languageLink()}
 if(t.tab){tab=t.tab;detailTab(get(focusId));$('tabs').querySelector('.active')?.focus({preventScroll:true})}
 if(t.year){
  document.querySelectorAll('[data-year]').forEach(n=>{n.classList.toggle('active',n===b);n.setAttribute('aria-pressed',String(n===b))});
  $('ev').innerHTML=historyEntries.filter(e=>t.year==='all'||e[0].startsWith(t.year)).map(e=>rowEvent(e)).join('');
  history.replaceState(null,'',t.year==='all'?'#odkrycia':'#odkrycia/'+t.year);
 }
 if(b.hash?.startsWith('#obiekt/')&&page!=='obiekt'){prevList=page;restoreY=window.scrollY;lastRoute=location.hash||'#zbiory'}
});
let priorHash,closeAtlas, routeRun=0,lastRoute='#zbiory';
function route(){
 if(location.hash==='#demo')history.replaceState(null,'','#atlas/point/PHerc0500P2/2026-12-29/v20250820143440~p30967~935.0413208007812~1283.6982421875~4129.51025390625');
 const run=++routeRun;
 closeAtlas?.();closeAtlas=null;

 if(viewer.open)viewer.close();
 const [p,id,f]=location.hash.slice(1).split('/'),old=page;
 page=!p?'badania':p==='obiekt'&&all.has(id)?p:links.some(e=>e[0]===p)?p:'zbiory';
 nav();languageLink();
 document.title=(page==='obiekt'?get(id).label:links.find(e=>e[0]===page)[1])+L(' · Biblioteka Herkulanum · Carbon Memory'," · Herculaneum Library · Carbon Memory");
 if(page==='badania')CMGuide.render(app,id,f,{cards,events,esc,ext});
 if(page==='zbiory'||page==='zapisane'){if(old&&page==='zbiory'&&!id&&old!=='obiekt'){F.q=''}home(id)}
 if(page==='obiekt'){
  if(old&&old!=='obiekt'){if(prevList!==old||!lastRoute.startsWith('#'+old))lastRoute=priorHash||'#zbiory';prevList=old;restoreY=window.scrollY;nav()}
  detail(get(id),f);
 }
 priorHash=location.hash;
 if(page==='odkrycia'){
  discoveries();
  if(/^202[3-6]$/.test(id))document.querySelector('[data-year="'+id+'"]')?.click();
  $('ev').parentElement.querySelector('.tags').insertAdjacentHTML('afterbegin','<a class="btn hot" href="#atlas/time">'+L('Cofnij czas','Explore the timeline')+' →</a>');
 }
 if(page==='atlas'||page==='aktualnosci'){
   const isAtlas=page==='atlas';
   app.innerHTML='<div class="atlasRoot" aria-live="polite">…</div>';
   const root=app.firstElementChild;
   import(isAtlas?'./atlas/atlas.js?v=9':'./atlas/updates.js?v=3').then(m=>{
     if(run!==routeRun)return;
     const destroy=isAtlas?m.mountAtlas(root,{cards,events,en:isEN,languageLink}):m.mountUpdates(root,{en:isEN});
     if(typeof destroy==='function')closeAtlas=destroy;
   }).catch(err=>{
     if(run===routeRun)root.innerHTML=blank(L('Nie udało się otworzyć widoku. Spróbuj odświeżyć stronę.','Unable to open the view. Try reloading this page.'));
     console.error(err);
   });
 }
 if(page==='nagrody')CMPrizes.render(get(id),{app,cards,choose,ext,esc,headline});
 if(page==='inwentarz')historyPage();
 if(page==='zrodla')sourcesPage();
 if(page==='porownaj'){
  const indices=location.hash.split('/').slice(3,5).map(Number);
  if(all.has(id)&&all.has(f)){
   pair=[id,f];
   const valid=indices.length===2&&indices.every((n,i)=>Number.isInteger(n)&&n>=0&&n<illustrations(get(pair[i])).length);
   if(valid)pairview=indices;
   compare(valid?'':'auto');
  }else if(all.has(id)){
   if(pair[1]===id)pair[1]=pair[0];pair[0]=id;compare('auto');
  }else{pair=['PHerc0846A','PHerc0846B'];compare('auto')}
 }
 window.scrollTo(0,old==='obiekt'&&page===prevList?restoreY:0);
}
history.scrollRestoration='manual';window.addEventListener('hashchange',route);route();

// Carry controls across a language change in this tab. The URL already holds Atlas coordinates.
// No note contents are stored or included in links.
const restoreKey='cm-language-view-v1';
document.getElementById('cm-languages').addEventListener('click',event=>{
 const link=event.target.closest('a');if(!link||event.ctrlKey||event.metaKey||event.shiftKey)return;
 const item={lang:link.lang,hash:location.hash,page,mode,idx,tab,filtersOpen,pair,pairview,cat:F.cat,
  selection:['loc','access','style','sort'].map(id=>$(id)?.selectedIndex),query:$('search')?.value,
  scroll:scrollY,year:document.querySelector('[data-year].active')?.dataset.year};
 try{sessionStorage.setItem(restoreKey,JSON.stringify(item))}catch{}
});
function restoreView(){
 let state;
 try{state=JSON.parse(sessionStorage.getItem(restoreKey));sessionStorage.removeItem(restoreKey)}catch{return}
 if(!state||state.lang!==CM.code||state.hash!==location.hash||state.page!==page)return;
 if(page==='porownaj'&&Array.isArray(state.pair)&&state.pair.length===2&&state.pair.every(id=>all.has(id))){
  pair=state.pair;
  pairview=pair.map((id,k)=>{
   const i=state.pairview?.[k];
   return Number.isInteger(i)&&i>=0&&i<illustrations(get(id)).length?i:0;
  });
  compare();
 }
 if(page==='obiekt'&&['seg','sources','event'].includes(state.tab)){tab=state.tab;detailTab(get(focusId))}
 if(page==='odkrycia'&&/^202[3-6]$/.test(state.year))document.querySelector('[data-year="'+state.year+'"]')?.click();
 if(page==='zbiory'||page==='zapisane'){
  filtersOpen=!!state.filtersOpen;
  mode=state.mode==='list'?'list':'grid';
  if(Number.isInteger(state.idx)&&state.idx>=0&&state.idx<4&&$('hero')){idx=state.idx;feature()}
  F.q=$('search').value=typeof state.query==='string'?state.query:'';
  if(categories.some(([key])=>key===state.cat))F.cat=state.cat;
  ['loc','access','style','sort'].forEach((id,k)=>{
   const i=state.selection?.[k];
   if(Number.isInteger(i)&&$(id).options[i]){$(id).selectedIndex=i;F[id]=$(id).value}
  });
  renderGrid();
 }
 if(Number.isFinite(state.scroll)&&state.scroll>0&&page!=='atlas')requestAnimationFrame(()=>scrollTo(0,state.scroll));
}
restoreView();
