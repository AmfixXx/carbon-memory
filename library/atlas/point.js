import {indexed,example,openIndex,decode,pointID,prediction} from './locator.js?v=4';
import {plan,openBounds} from './bounds.js?v=4';
import {bytes} from './sizes.js?v=4';
import {frames} from './frames.js?v=4';
const p=CM.pick;
const fmt=(x,n=3)=>x.toLocaleString(CM.locale,{maximumFractionDigits:n});
const instructions='https://github.com/AmfixXx/carbon-memory/tree/main/tools';
const demoXYZ=[935.0413208007812,1283.6982421875,4129.51025390625];
const demoQuestion=p('Która siatka zawiera ten punkt?','Which grid contains this point?','Quale griglia contiene questo punto?','Quelle grille contient ce point ?','Welches Gitter enthält diesen Punkt?','Ποιο πλέγμα περιέχει αυτό το σημείο;');
const demoText=p('Cel pochodzi z jednego z 46 segmentów. Najbliższa próbka sugeruje inny segment. Sprawdź, co zmieni odczyt oryginalnych plików.','The target is a real node in one of 46 grids. The closest preview sample points to a different grid. Try the original files to see what changes.','Il punto appartiene a una delle 46 griglie. Il campione più vicino ne indica un’altra. Confronta i file originali.','Ce point appartient à l’une des 46 grilles. Le point échantillonné le plus proche en indique une autre. Vérifiez avec les fichiers d’origine.','Der Punkt liegt auf einem von 46 Gittern. Die nächste Stichprobe verweist auf ein anderes. Prüfe die Originaldateien.','Το σημείο ανήκει σε ένα από τα 46 πλέγματα. Το κοντινότερο δείγμα δείχνει άλλο πλέγμα. Ελέγξτε τα αρχικά αρχεία.');
const demoAnswer=p('Cel odnaleziony','Target recovered','Punto ritrovato','Point retrouvé','Ziel gefunden','Βρέθηκε ο στόχος');
const demoLink=p('Wypróbuj przykład','Try an example','Prova un esempio','Essayer un exemple','Beispiel ausprobieren','Δοκιμή παραδείγματος');
const demoSummary=p('Pełne wyszukiwanie wskazało inny segment. Odległość do celu spadła z 0,235 mm dla próbki do zera.','The full search found a different grid. The sample was 0.235 mm away. This node matches the target exactly.','La ricerca ha trovato un’altra griglia. La distanza è scesa da 0,235 mm a zero.','La recherche a trouvé une autre grille. La distance est passée de 0,235 mm à zéro.','Die Suche fand ein anderes Gitter. Der Abstand sank von 0,235 mm auf null.','Βρέθηκε άλλο πλέγμα. Η απόσταση μειώθηκε από 0,235 mm στο μηδέν.');
const pName=p('Znajdź punkt','Locate a point','Trova un punto','Situer un point','Punkt finden','Εντοπισμός σημείου');
const choose=p('Wybierz inny obiekt','Choose another object','Scegli un altro oggetto','Choisir un autre objet','Anderes Objekt wählen','Επιλέξτε άλλο αντικείμενο');
const cannot=p('Nie można potwierdzić tego adresu w wydaniu z 29.12.2026. Sprawdź obiekt, wolumen i numer próbki.','This address could not be verified in the 29 Dec 2026 edition. Check the object, volume and sample number.','Indirizzo non verificato al 29/12/2026. Controlla oggetto, volume e campione.','Adresse non vérifiée dans l’édition du 29/12/2026. Vérifiez l’objet, le volume et l’échantillon.','Adresse in der Ausgabe vom 29.12.2026 nicht bestätigt. Objekt, Volumen und Punktnummer prüfen.','Η διεύθυνση δεν επαληθεύτηκε στην έκδοση 29/12/2026. Ελέγξτε αντικείμενο, όγκο και δείγμα.');
const sampleLabel=p('Próbka','Sample','Campione','Échantillon','Stichprobe','Δείγμα');
const gridLabel=p('Siatka źródłowa','Source grid','Griglia di origine','Grille source','Quellgitter','Αρχικό πλέγμα');
const exampleLabel=p('Przykład','Example','Esempio','Exemple','Beispiel','Παράδειγμα');
const pickLabel=p('Wskaż na mapie 3D','Pick on the 3D map','Scegli sulla mappa 3D','Choisir sur la carte 3D','Auf 3D-Karte wählen','Επιλογή στον χάρτη 3D');
const nearestLabel=p('Najbliższe próbki z różnych siatek','Nearest samples from different grids','Campioni più vicini da griglie diverse','Échantillons les plus proches par grille','Nächste Punkte je Gitter','Πλησιέστερα δείγματα ανά πλέγμα');
const colLabel=p('Kolumna','Column','Colonna','Colonne','Spalte','Στήλη');
const rowLabel=p('Wiersz','Row','Riga','Ligne','Zeile','Γραμμή');
const targetLabel=p('Szukany punkt','Target','Obiettivo','Cible','Ziel','Στόχος');
const distanceLabel=p('Odległość od celu','Distance to target','Distanza dal punto','Distance à la cible','Abstand zum Ziel','Απόσταση από τον στόχο');
const bad=p('Podaj współrzędne w podanym zakresie.','Enter coordinates within the ranges shown.','Inserisci coordinate negli intervalli indicati.','Saisissez des coordonnées dans les limites indiquées.','Koordinaten in den angegebenen Bereichen eingeben.','Δώστε συντεταγμένες εντός των ορίων.');
const outside=p('Brak siatek z indeksem dla tego obiektu.','No indexed grids for this object.','Nessuna griglia indicizzata.','Aucune grille indexée pour cet objet.','Keine indizierten Gitter für dieses Objekt.','Δεν υπάρχουν διαθέσιμα πλέγματα.');
const note=p('Wynik dotyczy próbek. Najbliższy węzeł pełnej siatki i właściwa warstwa mogą być inne.','The search covers samples. The closest full-grid node and the correct sheet can differ.','La ricerca usa campioni. Il nodo più vicino della griglia completa e lo strato corretto possono essere diversi.','Recherche sur échantillons. Le nœud le plus proche de la grille complète et la bonne couche peuvent différer.','Die Suche nutzt Stichproben. Der nächste Knoten des gesamten Gitters und die richtige Schicht können abweichen.','Η αναζήτηση καλύπτει δείγματα. Ο πλησιέστερος κόμβος του πλήρους πλέγματος και η σωστή στρώση μπορεί να διαφέρουν.');
const shortName=folder=>folder.match(/-(w\d+)(?:_|$)/)?.[1]||folder.match(/_gen_(\d+)_/)?.[1]?.replace(/^0+/,'#')||folder.slice(0,14);
function project(canvas,idx,a,b,rec,query){
 // Equal physical scale on each axis within a panel. Projections include all depths.
 const {points,map,spans}=idx,shape=map.shape;
 const w=540,h=420;canvas.width=w;canvas.height=h;
 const c=canvas.getContext('2d',{alpha:false});
 c.fillStyle='#192529';c.fillRect(0,0,w,h);
 const s=Math.min((w-52)/shape[a],(h-62)/shape[b]),ox=(w-s*shape[a])/2,oy=(h-s*shape[b])/2-5;
 c.strokeStyle='#405052';c.lineWidth=1;c.strokeRect(ox,oy,s*shape[a],s*shape[b]);
 const scaleX=s*shape[a]/65535,scaleY=s*shape[b]/65535;
 for(const active of [false,true]){
  c.fillStyle=active?'#ff9b61':'rgba(167,203,202,.29)';
  for(const {start,end,seg} of spans){
   if((seg.folder===rec.segment)!==active)continue;
   for(let i=start;i<end;i++){
    c.fillRect(Math.floor(ox+points[3*i+a]*scaleX),Math.floor(oy+points[3*i+b]*scaleY),2,2);
   }
  }
 }
 const x=ox+s*rec.xyz[a],y=oy+s*rec.xyz[b];
 c.lineWidth=3;c.strokeStyle='#111a1d';c.beginPath();c.arc(x,y,11,0,Math.PI*2);c.stroke();
 c.lineWidth=4;c.strokeStyle='white';c.beginPath();c.arc(x,y,15,0,Math.PI*2);c.stroke();
 c.fillStyle='white';c.fillRect(x-3,y-3,6,6);
 if(query){
  const tx=ox+s*query[a],ty=oy+s*query[b];
  c.fillStyle='#7effde';c.fillRect(tx-10,ty-2,20,4);c.fillRect(tx-2,ty-10,4,20);
 }
 const perMM=s*1000/map.um,mm=[20,10,5,2,1,.5].find(n=>perMM*n<150)??.1;
 c.font='600 25px monospace';c.fillStyle='#fff';
 c.font='23px monospace';c.fillText(mm+' mm',w-100,h-13);c.fillRect(w-116-mm*perMM,h-23,mm*perMM,4);
}
export function mountPoint(panel,ctx,invalid){
 const {card,cards,go,esc,today}=ctx;
 const controller=new AbortController();
 let end;
 const stop=()=>{controller.abort();end?.()};
 const fail=msg=>{
  panel.innerHTML='<div class="fact" role="alert">'+msg+'</div><h2>'+choose+'</h2><div class="ax-strip">'+cards.filter(c=>indexed(c.id)).map(c=>'<a href="'+go('point',c.id,today)+'">'+esc(c.label)+'</a>').join('')+'</div>';
 };
 if(invalid)fail(cannot);
 else if(!indexed(card.id))fail(outside);
 else Promise.all([openIndex(card.id,controller.signal),openBounds(card.id,controller.signal)]).then(([idx,bounds])=>{
  if(controller.signal.aborted)return;
  const [i,q]=ctx.sub?decode(ctx.sub,idx.map,idx.total):[example[card.id]??Math.floor(idx.total/2),null];
  end=render(panel,ctx,idx,i,q,bounds);
 }).catch(err=>{if(!controller.signal.aborted){if(err.message!=='Invalid point or index')console.error(err);fail(cannot)}});
 return stop;
}
const sampleOnly=p('Podgląd','Preview','Anteprima','Aperçu','Vorschau','Προεπισκόπηση');
const resultLabel=p('Wynik z TIFF','TIFF result','Risultato TIFF','Résultat TIFF','TIFF-Ergebnis','Αποτέλεσμα TIFF');
const verifyLabel=p('Sprawdź tę siatkę','Check this grid','Verifica la griglia completa','Vérifier la grille complète','Gesamtes Gitter prüfen','Έλεγχος πλήρους πλέγματος');
const verifiedLabel=p('Sprawdzono cztery pliki','Four files verified','Quattro file verificati','Quatre fichiers vérifiés','Vier Dateien geprüft','Επαληθεύτηκαν τέσσερα αρχεία');
const exactLabel=p('Najbliższy węzeł tej siatki','Nearest node in this grid','Nodo più vicino della griglia','Nœud le plus proche de cette grille','Nächster Knoten dieses Gitters','Πλησιέστερος κόμβος σε αυτό το πλέγμα');
const stopLabel=p('Anuluj','Cancel','Annulla','Annuler','Abbrechen','Ακύρωση');
const noVerify=p('Weryfikacja nie powiodła się. Sprawdź połączenie lub użyj weryfikatora offline.','Verification failed. Check the connection or use the offline verifier.','Verifica fallita. Controlla la rete o usa lo strumento offline.','Échec de la vérification. Vérifiez la connexion ou utilisez l’outil hors ligne.','Prüfung fehlgeschlagen. Verbindung prüfen oder lokal verifizieren.','Η επαλήθευση απέτυχε. Ελέγξτε τη σύνδεση ή χρησιμοποιήστε το εργαλείο εκτός σύνδεσης.');
const loading=p('Pobieranie i odczyt siatki…','Fetching and reading grid…','Lettura della griglia…','Lecture de la grille…','Gitter wird geladen…','Φόρτωση πλέγματος…');
const allLabel=p('Sprawdź wszystkie siatki','Check all grids','Verifica tutte le griglie','Vérifier toutes les grilles','Alle Gitter prüfen','Έλεγχος όλων των πλεγμάτων');
const across=p('Najbliższy węzeł we wszystkich siatkach tego obiektu w Atlasie','Nearest node across all indexed grids of this object','Nodo più vicino in tutte le griglie indicizzate di questo oggetto','Nœud le plus proche parmi les grilles indexées de cet objet','Nächster Knoten aller indizierten Gitter dieses Objekts','Πλησιέστερος κόμβος σε όλα τα πλέγματα του αντικειμένου στο ευρετήριο');
const downloaded=p('Pobrane siatki','Grids fetched','Griglie scaricate','Grilles téléchargées','Geladene Gitter','Ληφθέντα πλέγματα');
const proofHelp=p('Pozostałe siatki wykluczono na podstawie granic odległości. Bliskość nie potwierdza warstwy papirusu.','Distance bounds rule out any remaining grids. Proximity does not establish sheet identity.','I limiti di distanza escludono le altre griglie. La vicinanza non identifica lo strato.','Les bornes de distance excluent les autres grilles. La proximité ne permet pas d’identifier la couche.','Distanzgrenzen schließen übrige Gitter aus. Nähe allein bestimmt die Schicht nicht.','Τα όρια απόστασης αποκλείουν τα υπόλοιπα πλέγματα. Η εγγύτητα δεν ταυτοποιεί τη στρώση.');
function verifyUI(get,rec,ref,copy,candidates,onWinner,winner,count){
 const btn=get('[data-verify]'),other=get('[data-all]'),out=get('.pt-checked'),price=get('.pt-size');
 let worker=null;
 function stop(){
  worker?.terminate();worker=null;btn.textContent=verifyLabel;other.textContent=allLabel;out.textContent='';
  btn.disabled=false;other.disabled=false;
 }
 function fail(){stop();out.textContent=noVerify}
 function success(r,proof){
  stop();btn.hidden=price.hidden=true;
  rec.full_grid=r;
  if(proof){
   rec.index_search={...proof,grids:count};
   get('.pt-all').hidden=true;
  }
  const exact=r.nearest;
  get('.pt-kicker').textContent=resultLabel+' · '+shortName(rec.segment);
  get('.pt-address').innerHTML=`<span>${rowLabel} <b>${exact.row}</b></span><span>${colLabel} <b>${exact.col}</b></span>`;
  get('.pt-coord').textContent='XYZ ≈ '+exact.xyz.map(x=>fmt(x,5)).join(' · ');
  get('.pt-coord + p').textContent=distanceLabel+' '+fmt(exact.distance_mm,6)+' mm';
  get('[data-copy]').onclick=e=>copy(e,exact.xyz);
  get('[data-copy]').textContent=p('Kopiuj XYZ węzła','Copy node XYZ','Copia XYZ del nodo','Copier XYZ du nœud','Knoten-XYZ kopieren','Αντιγραφή XYZ κόμβου');
  const desc=(label,a)=>`<div><strong>${label}</strong> · ${fmt(a.distance_mm,6)} mm<br>${rowLabel} <b>${a.row}</b> · ${colLabel} <b>${a.col}</b><br><span>XYZ ${a.xyz.map(x=>fmt(x,5)).join(' · ')}</span></div>`;
  out.innerHTML=`<div class="pt-success">
    <strong>✓ ${proof?downloaded+' · '+proof.checked.length+' / '+count+' · '+fmt(proof.source_bytes/1e6,2)+' MB':verifiedLabel} · SHA-256</strong>
    <div><strong>${proof?across:exactLabel}</strong></div>
    <details><summary>${sampleLabel} · ${rec.sample_index}</summary>${desc('TIFF',r.sample)}</details>
    <small>${p('Węzły','Nodes','Nodi','Nœuds','Knoten','Κόμβοι')} · ${fmt(r.valid_nodes)} · ${p('Remisy','Ties','Pari merito','Ex æquo','Gleichstände','Ισοπαλίες')} · ${proof?.tie_count??r.tie_count}</small>
    ${proof?'<p>'+proofHelp+'</p>':''}
    </div>`;
  out.tabIndex=-1;out.focus({preventScroll:true});
 }
 function start(all){
  if(worker){stop();return}
  try{
   worker=new Worker(new URL('./full-grid.js?v=4',import.meta.url),{type:'module'});
   const current=worker;
   (all?other:btn).textContent=stopLabel;(all?btn:other).disabled=true;
   out.textContent=loading;
   worker.onerror=()=>{if(current===worker)fail()};
   worker.onmessage=({data})=>{
    if(current!==worker)return;
    if(data.n){out.textContent=loading+' '+data.n+' / '+data.total;return}
    if(data.winner){stop();onWinner(data.winner);return}
    if(data.result)success(data.result);
    else fail();
   };
   worker.postMessage(all?{candidates}:{rec,ref});
  }catch{fail()}
 }
 btn.onclick=()=>start(false);
 other.onclick=()=>start(true);
 if(winner)success(winner.grid,winner.proof);
 return stop;
}
function render(panel,ctx,idx,i,q,bounds){
 const {map,id,grand,total}=idx,{source,esc,setSub,card,download,go,today}=ctx;
 const first=idx.record(i,q);
 let stopVerify=()=>{};
 const sizes=bytes[id];
 const limits=map.shape.map((n,k)=>(grand&&k===2?n+'/3 < ':'0 ≤ ')+'XYZ'[k]+' < '+n);
 const model=go('model',id,today,'xyz');
 panel.className='pt-root';
 panel.innerHTML=`<div class="pt-intro"><h2>${pName}</h2><div class="pt-tools"><a href="#demo" class="link">${demoLink}</a><a class="link" href="${model}">${pickLabel} ↗</a></div></div>
 <div class="pt-example"></div>
 <details class="pt-search-options" open><summary>${p('Wpisz własny punkt','Enter your own point','Inserisci un punto','Saisir un autre point','Eigenen Punkt eingeben','Εισαγωγή σημείου')}</summary>
 <form class="pt-find">
  <div class="pt-volume"><b>${esc(card.label)} · ${map.vol}</b><span>XYZ · ${p('woksele','voxels','voxel','voxels','Voxel','βόξελ')} · L0 · ${fmt(map.um)} μm</span></div>
  ${limits.map((lim,k)=>`<label>${'XYZ'[k]}<input name="${'xyz'[k]}" required inputmode="decimal" autocomplete="off" spellcheck="false" aria-describedby="pt-limit" maxlength="24"></label>`).join('')}
  <button class="btn" type="submit">${p('Szukaj','Search','Cerca','Chercher','Suchen','Αναζήτηση')} →</button>
 </form>
 <div id="pt-limit">${limits.map(s=>'<span>'+s+'</span>').join('')}</div>
 ${grand?'<p class="ax-note">'+esc(ctx.t('Indeks pomija jedną trzecią zakresu Z o najniższych wartościach. Może zawierać punkty z obszaru oceny 3D Ink. Nie używaj go do treningu modeli w tym konkursie.','This index omits the lowest third of Z. It may include points reserved for 3D Ink evaluation. Do not use it to train models for that prize.'))+'</p>':''}
 </details>
 <div role="alert" class="pt-error"></div>
 <div class="pt-results"></div>`;
 const get=s=>panel.querySelector(s),form=get('form'),result=get('.pt-results'),error=get('.pt-error');
 const input=Array.from(form.querySelectorAll('input'));
 function show(rec,query,focus,winner){
  error.textContent='';
  const xyz=rec.query_xyz;
  const candidates=plan(idx,bounds,xyz);
  const ceiling=fmt(Math.ceil(candidates.reduce((n,a)=>n+a.bytes,0)/1e4)/100,2);
  const demo=id==='PHerc0500P2'&&demoXYZ.every((x,j)=>x===xyz[j])&&(winner||rec.sample_index===30967);
  const options=get('.pt-search-options');
  options.classList.toggle('optional',demo);
  options.open=!demo;
  const intro=get('.pt-example');
  get('a[href="#demo"]').hidden=!!demo&&!winner;
  intro.innerHTML=demo?(winner?`<div role="status"><strong>✓ ${demoAnswer} · ${rowLabel} ${winner.grid.nearest.row} · ${colLabel} ${winner.grid.nearest.col}</strong><p>${demoSummary}</p><code>20250611153346 → ${esc(rec.segment.slice(0,14))}</code></div>`:`<div><strong>${demoQuestion}</strong><p>${demoText}</p></div><button class="btn" type="button" data-demo>${allLabel} · ≤ ${ceiling} MB</button><span class="pt-live" role="status"></span>`):'';
  const near=idx.nearest(xyz),pt=rec.sample_index;
  const link=pointID(map.vol,pt,query);
  const pred=card.seg.find(s=>s[2]===rec.segment);
  const k=card.seg.indexOf(pred);
  const mesh=rec.key.split('/').at(-2);
  const dist=Math.hypot(...rec.xyz.map((x,j)=>x-xyz[j]))*map.um/1000;
  setSub(link);
  rec.link=location.href;
  rec.prediction_volume=prediction(pred);
  rec.distance_mm=dist;
  const axes=['XY','XZ','YZ'];
  const nearest=near.slice(0,4);
  const segIndex=map.segments.findIndex(s=>s.folder===rec.segment);
  const ref=idx.spans[segIndex].r;
  const size=fmt(Math.ceil(sizes[segIndex]/1e4)/100,2);
  const volume=rec.zarr;
  input.forEach((v,j)=>{v.value=String(query?xyz[j]:Number(xyz[j].toFixed(3)));v.dataset.xyz=String(xyz[j]);v.dataset.display=v.value});
  const coord=rec.xyz.map(x=>fmt(x)).join('  ·  ');
  function copyButton(){return '<button type="button" class="link" data-copy>'+p('Kopiuj XYZ','Copy XYZ','Copia XYZ','Copier XYZ','XYZ kopieren','Αντιγραφή XYZ')+'</button>'}
  const linkTo=(num)=>go('point',id,today,pointID(map.vol,num,xyz));
  result.innerHTML=`<div class="pt-layout">
   <div class="pt-plot">
    <div class="pt-planes">${axes.map(pair=>`<button class="pt-plane" aria-label="${pair}" aria-pressed="false" title="${pair}"><canvas aria-hidden="true" data-plane="${pair}"></canvas><span>${pair}</span></button>`).join('')}</div>
    <div class="pt-legend"><span>○ ${sampleLabel} · ${pt}</span>${query?'<span>＋ '+targetLabel+'</span>':''}<span>● ${esc(shortName(rec.segment))}</span></div>
    <div class="pt-caption">${p('Rzuty próbek ze wszystkich głębokości','Sample projections across all depths','Proiezioni dei campioni a tutte le profondità','Projections des points à toutes les profondeurs','Projektionen der Punkte aus allen Tiefen','Προβολές δειγμάτων από όλα τα βάθη')} · ${fmt(total)} · ${map.segments.length} TIFXYZ</div>
    <div class="pt-choice"><h3>${nearestLabel}</h3>
     <div class="pt-list">${nearest.map(({dist,index,seg})=>`<a href="${linkTo(index)}" ${seg.folder===rec.segment?'aria-current="true"':''} title="${esc(seg.folder)}"><b>${esc(shortName(seg.folder))}</b>${shortName(seg.folder)!==seg.folder.slice(0,14)?'<small>'+seg.folder.slice(0,14)+'</small>':''} ${fmt(dist,5)} mm</a>`).join('')}</div>
     <p>${note}</p></div>
   </div>
   <div class="pt-grid">
    <div class="pt-kicker" tabindex="-1" role="status">${sampleOnly} · ${gridLabel} · ${esc(shortName(rec.segment))}</div>
    <div class="pt-address"><span>${rowLabel} <b>${rec.row}</b></span><span>${colLabel} <b>${rec.col}</b></span></div>
    <div class="pt-file">${esc(mesh)}</div>
    <p>${rec.width} × ${rec.height} · ${p('indeksy od zera','zero-based indices','indici da zero','indices à partir de zéro','Indizes ab null','δείκτες από το μηδέν')}</p>
    <div class="pt-coord">XYZ ≈ ${coord}</div>
    <p>${query?distanceLabel+' <b>'+fmt(dist,6)+' mm</b><br>':''}${p('Błąd zaokrąglenia','Rounding error','Errore di arrotondamento','Erreur d’arrondi','Rundungsfehler','Σφάλμα στρογγυλοποίησης')} ≤ ${fmt(Math.ceil(rec.rounding_bound_um*10000)/10000,4)} μm</p>
    <div class="pt-check"><button type="button" class="btn" data-verify>${verifyLabel}</button> <span class="pt-size">VC · ${size} MB ↓</span></div>
    <div class="pt-check pt-all" ${map.segments.length<2?'hidden':''}><button class="btn" type="button" data-all>${allLabel}</button> <span>VC ≤ ${ceiling} MB ↓</span></div>
    <div class="pt-checked" role="status"></div>
    <div class="pt-tools"><button class="btn" data-save>point.json ↓</button>${copyButton()}</div>
    <div class="pt-source">${Object.entries(rec.sources).map(([name,url])=>source(url,name)).join(' ')} ${source(volume+'/0/.zarray','Zarr L0')}</div>
    <a class="link" href="${go('model',id,today,'xyz.'+rec.segment.slice(0,14)+'.1')}">${p('Pokaż segment w 3D','Show segment in 3D','Segmento in 3D','Segment en 3D','Segment in 3D','Τμήμα σε 3D')} ↗</a>
   </div>
  </div>
  <div class="pt-info">
    <div><h3>${p('Jak sprawdzić wynik','Check the result','Verifica il risultato','Vérifier le résultat','Ergebnis prüfen','Έλεγχος αποτελέσματος')}</h3>
     <p>${p('Zapisz point.json i cztery pliki siatki w oryginalnym folderze TIFXYZ. Weryfikator sprawdzi ich sumy SHA-256, odczyta dokładne XYZ i przeszuka wszystkie poprawne węzły tej siatki.','Save point.json. Put the four grid files in their original TIFXYZ folder. The verifier checks the SHA-256 hashes, reads exact XYZ values and searches all valid nodes in this grid.','Salva point.json e i quattro file nella cartella TIFXYZ originale. Il verificatore controlla gli hash SHA-256, legge le coordinate esatte e cerca tra tutti i nodi validi di questa griglia.','Enregistrez point.json et les quatre fichiers dans le dossier TIFXYZ d’origine. Le vérificateur contrôle les empreintes SHA-256, lit les coordonnées exactes et parcourt les nœuds valides de cette grille.','Speichere point.json und die vier Dateien im ursprünglichen TIFXYZ-Ordner. Das Prüfprogramm prüft SHA-256, liest die exakten XYZ-Werte und durchsucht alle gültigen Knoten dieses Gitters.','Αποθηκεύστε το point.json και τα τέσσερα αρχεία στον αρχικό φάκελο TIFXYZ. Ο έλεγχος συγκρίνει τα SHA-256, διαβάζει τα ακριβή XYZ και εξετάζει όλους τους έγκυρους κόμβους του πλέγματος.')}</p>
     <code>python tools/verify_point.py point.json ${esc(mesh)}</code>
     ${source(instructions,p('Instrukcja i kod','Guide and code','Guida e codice','Guide et code','Anleitung und Code','Οδηγίες και κώδικας')+' · EN')}
    </div>
    <div>${frames(id,map.vol,pred)}
    ${pred?.[3]?'<a class="link" href="'+go('ink',id,today,'s'+k)+'">'+p('Zobacz ilustrację','View illustration','Apri immagine','Voir l’image','Abbildung ansehen','Προβολή εικόνας')+' ↗</a>':''}
    <p>${exampleLabel} · <a class="link" href="${go('point','PHerc0139',today,'v20250728140407~p144925')}">PHerc. 139 / w035</a></p>
    </div>
  </div>
  <div class="pt-credit">${esc(rec.credit)} · ${source('https://scrollprize.org/data_browser/'+id,'Data Browser')} · ${source(rec.data_terms,'CC BY-NC 4.0')} · ${source('https://github.com/AmfixXx/carbon-memory/blob/main/validation/REPORT.md','90 / 217 · '+p('Audyt','Audit','Verifica','Audit','Prüfung','Έλεγχος')+' EN')}</div>`;
  for(const canvas of result.querySelectorAll('canvas')){
   const [u,v]=Array.from(canvas.dataset.plane,ch=>'XYZ'.indexOf(ch));
   project(canvas,idx,u,v,rec,query);
  }
  get('[data-save]').onclick=()=>download('point.json',JSON.stringify(rec,null,2)+'\n');
  for(const button of result.querySelectorAll('.pt-plane'))button.onclick=()=>{
   const zoom=button.getAttribute('aria-pressed')!=='true';
   for(const other of result.querySelectorAll('.pt-plane'))other.setAttribute('aria-pressed',String(zoom&&other===button));
  };
  async function copy(ev,pos){
   const button=ev.currentTarget,old=button.textContent,raw=pos.join(', ');
   try{await navigator.clipboard.writeText(raw);button.textContent=ctx.t('Skopiowano','Copied');setTimeout(()=>button.textContent=old,1800)}
   catch{window.prompt('XYZ',raw)}
  };
  get('[data-copy]').onclick=e=>copy(e,rec.xyz);
  stopVerify();stopVerify=verifyUI(get,rec,ref,copy,candidates,win=>{
   show(idx.record(win.index,xyz),xyz,false,win);
   if(demo)get('.pt-example').scrollIntoView({block:'center'});
  },winner,map.segments.length);
  if(get('[data-demo]')){
   const act=get('[data-demo]'),live=get('.pt-live'),all=get('[data-all]');
   const mirror=()=>{
    act.disabled=all.disabled;
    act.textContent=all.textContent===stopLabel?stopLabel:allLabel+' · ≤ '+ceiling+' MB';
    live.textContent=get('.pt-checked')?.querySelector('.pt-success')?'':get('.pt-checked')?.textContent;
   };
   const observer=new MutationObserver(mirror);
   observer.observe(all,{attributes:true,childList:true});
   observer.observe(get('.pt-checked'),{childList:true});
   act.onclick=()=>all.click();
   const old=stopVerify;
   stopVerify=()=>{observer.disconnect();old()};
  }
  if(focus)get('.pt-kicker').focus({preventScroll:true});
 }
 function dirty(){
  stopVerify();
  get('.pt-example').replaceChildren();result.hidden=true;
  const copy=document.getElementById('ax-link');
  if(copy)copy.disabled=true;
 }
 form.oninput=dirty;
 form.onpaste=e=>{
  const parts=e.clipboardData?.getData('text')?.trim().replace(/^[\[(]|[\])]$/g,'').split(/[,;\s]+/);
  if(parts?.length!==3||!parts.every(x=>/^\d+(?:\.\d+)?$/.test(x)&&x.length<=24))return;
  e.preventDefault();dirty();
  input.forEach((el,j)=>{el.value=parts[j];el.dataset.xyz=parts[j];el.dataset.display=parts[j]});
 };
 form.onsubmit=e=>{
  e.preventDefault();
  const values=input.map(el=>el.value===el.dataset.display?el.dataset.xyz:el.value.trim().replace(',','.'));
  const query=values.map(Number);
  if(!values.every(v=>/^\d+(?:\.\d+)?(?:e-\d+)?$/.test(v))||!idx.safe(query)){
   dirty();error.textContent=bad;return;
  }
  const hit=idx.nearest(query)[0];
  if(!hit){dirty();error.textContent=cannot;return}
  result.hidden=false;
  document.getElementById('ax-link').disabled=false;
  show(idx.record(hit.index,query),query,true);
 };
 show(first,q,false);
 return ()=>stopVerify();
}
