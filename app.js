import {ash} from './ash.js';
import {scrollModel} from './scroll.js?v=3';
const $=s=>document.querySelector(s),all=s=>[...document.querySelectorAll(s)];
let paused=matchMedia('(prefers-reduced-motion: reduce)').matches,pl=false,step=0;
import {create} from './papyrus.js';
try{paused||=localStorage.getItem('cm-pause')==='yes'}catch{}
ash($('#home'),()=>paused);const hero=scrollModel($('#viewer'),()=>paused),lab=create($('#labview'),false,()=>false);
const slider=all('aside input');function refresh(){lab.update(...slider.map(s=>{s.previousElementSibling.value=s.value+'%';return s.value/100}),+$("#layer").value)}
slider.forEach(s=>s.oninput=refresh);$('#restart').onclick=()=>{$("#layer").value=0;slider.forEach(s=>s.value=s.defaultValue);lab.reset();refresh()};$('#reset').onclick=hero.reset;
function playLabel(){$('#pause').textContent=paused?'▷':'Ⅱ';$('#pause').ariaLabel=paused?(pl?'Wznów':'Play'):(pl?'Pauza':'Pause')}playLabel();$('#pause').onclick=()=>{paused=!paused;playLabel();try{localStorage.setItem('cm-pause',paused?'yes':'no')}catch{}};

const examples=['luke-submission.webp','przekroj.png','field.webp','luke-boxes.webp'];
const stages=[["A missing piece", "A single curve might be part of several letters. Which readings still fit?"], ["A false join", "Two strokes seem to meet. What if one belongs to the page underneath?"], ["A convincing shape", "If the same shape appears all along a fiber, could we be seeing the papyrus itself?"], ["One writer, many shapes", "Even the same scribe can write a letter differently. What features recur across the line?"]];
const etapy=[["Brakujący kawałek", "Ocalał tylko łuk. Do ilu różnych liter mógł należeć?"], ["Pozorne połączenie", "Dwie kreski tworzą kąt. A jeśli jedna z nich jest na stronie pod spodem?"], ["Złudzenie", "Ten sam kształt powtarza się wzdłuż włókna. Może patrzymy na sam papirus?"], ["Charakter pisma", "Nawet jeden skryba pisze tę samą literę na kilka sposobów. Po czym poznać jego rękę w całym wierszu?"]];
function show(){let [a,b]=(pl?etapy:stages)[step];$('#step').innerHTML='<small>0'+(step+1)+' / 04　'+a+'</small>'+b;$('#example').src=examples[step];$('#example').alt=a;
 const credit=step===0||step===3?'<a href="https://scrollprize.org/firstletters" target="_blank" rel="noopener">First Letters · Vesuvius Challenge ↗</a>':step===1?'PHerc. Paris 1 · fr. 34':'PHerc. 1447 · w060';
 $('#step').insertAdjacentHTML('beforeend','<div class="refs">'+credit+'</div>')}show();$('#next').onclick=()=>{step=(step+1)%4;show()};

const labels={
'nav a':['Projekt','Historia','Od zwoju do litery','Badania','Minilaboratorium','Mapy','Biblioteka'],
'.contact':['Kontakt '],'.intro small':[' Niezależny projekt badawczy · Herkulanum'],
'.intro p':['Badamy starożytne zwoje z Herkulanum. Chcemy odzyskać zapisane w nich teksty bez rozwijania kruchych, zwęglonych oryginałów.'],
'.actions a':['Od zwoju do litery ','Nasze badania '],'.caption small':['PHerc. Paris 4 / TK · 1A'],'.spin':['Przeciągnij, by obrócić'],'.scroll':['O projekcie'],
'#research small':[" Nasze badania · Carbon Memory"],'#research h2':["Dlaczego tak trudno", "zobaczyć litery?"],
'article h3':["01　Czarne na czarnym", "02　Dwie strony w jednej", "03　Pęknięcie czy litera?"],
'article p':["Starożytni pisali atramentem zawierającym węgiel. Po wybuchu wulkanu zwęglił się też papirus. Na skanie widać warstwy, a pismo niemal zlewa się z tłem.", "Kolorowe linie pokazują, którędy mogą biec kolejne warstwy. Jeśli pomylimy dwie z nich, na jednej cyfrowej stronie znajdą się kawałki różnych wierszy.", "W powiększeniu widać mnóstwo krótkich kresek. Podobny ślad może zostawić pióro, pęknięcie albo włókno papirusu. Jak je rozróżnić, gdy ocalał tylko skrawek znaku?"],
'#project>div:first-child small':[' O projekcie Carbon Memory'],'#project h2':['Jak odczytać zwęglone zwoje?'],'#project p':['Carbon Memory to niezależny projekt badawczy z Polski. W badaniach nad starożytnymi zwojami łączymy tomografię rentgenowską, rekonstrukcję trójwymiarową i metody sztucznej inteligencji.',
'Interesuje nas, ile da się odczytać z kilku ocalałych kresek. Uczenie maszynowe pomaga nam dostrzec wśród tysięcy włókien subtelne ślady przypominające pismo. Sprawdzamy, czy podobny wzór mógł powstać w samym papirusie.',
'Nawet urwany ślad może być cenną wskazówką. Dlatego zachowujemy go do dalszych badań i wyraźnie oddzielamy to, co widać na skanie, od możliwych odczytów.'],
'#next':["Kolejna trudność →"],'#lab small':[' Minilaboratorium · PHerc. Paris 1 / fr. 34'],'#lab h2':["Jak wygląda cyfrowe rozwijanie?"],'aside h3':["Od zagiętego arkusza do płaskiej strony"],'aside p':["To uproszczony model sześciu warstw papirusu. W komputerze możemy je rozsunąć i rozprostować jedną z nich tak, jak rozkłada się pogniecioną kartkę. Dzięki temu fragmenty tego samego wiersza, ukryte w różnych fałdach, mogą znów znaleźć się obok siebie.", "Kształt i fakturę warstw odtworzyliśmy z tomografii. Ruch i odstępy między nimi ilustrują zasadę rozwijania. Oryginał pozostaje nienaruszony."],
'aside label':['Prostowanie ','Odstęp warstw ','Przekrój '],'#restart':['Przywróć widok ↺'],
'#about small':[' Wyniki badań'],'#about h2':['Co już wiemy?'],'#about h3':["Co udostępniliśmy"],'#about p':["Na jednym fragmencie ustaliliśmy, gdzie przy cyfrowym rozwijaniu najłatwiej pomylić sąsiednie warstwy. Na mapach dwóch innych papirusów skorygowaliśmy przesunięcie, przez które program sprawdzał sąsiednie miejsca. Nadal szukamy fragmentu tekstu, którego odczyt mogliby niezależnie potwierdzić inni badacze.", "Opublikowaliśmy narzędzie Surface Origin wraz z przykładem, na którym można sprawdzić wynik. Zgłosiliśmy je do Vesuvius Challenge. Jeśli pracujesz z podobnymi skanami lub rozpoznajesz dawne pismo, chętnie porównamy obserwacje."],
'#about a':['Zobacz na GitHubie ↗'],'footer small':[" Carbon Memory"],'footer h2':["Kontakt"]};
const translations=Object.entries(labels).flatMap(([s,list])=>all(s).flatMap(e=>[...e.childNodes].filter(t=>t.nodeType===3&&t.textContent.trim())).map((t,i)=>[t,t.textContent,list[i]]));
function setLanguage(){
 pl=CM.code==='pl';
 $('#library').href='library/?lang='+CM.code;
 if(pl)translations.forEach(([t,en,pol])=>t.textContent=pol);
 show();localize();
 document.title='Carbon Memory · '+CM.pick('Herkulanum','Herculaneum','Ercolano','Herculanum','Herculaneum','Ηράκλειο');
 CM.start();
 document.querySelector('meta[name=description]').content=$('.intro p').textContent;
}

import './sections.js';
$('#layer').onchange=refresh;
function localize(){playLabel();$('#reset').ariaLabel=pl?'Przywróć':'Reset'}
import './layers.js?v=6';
import './challenges.js';
import './archive.js';
refresh();
setLanguage();
const observer=new IntersectionObserver(entries=>entries.forEach(e=>{if(e.isIntersecting){e.target.classList.add('seen');observer.unobserve(e.target)}}),{threshold:0.06});
all('.hist, .display, .comparison, .bend, #plans .cols>div,.block>h2,article,.console,.labgrid,#project>div,#proof img,.stat,.two>div,footer h2').forEach(el=>{el.classList.add('enter');observer.observe(el)});


import {letters} from './letters.js?v=3';
letters(()=>paused);
