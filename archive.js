const $=s=>document.querySelector(s),all=s=>[...document.querySelectorAll(s)];
const bi=(p,e)=>'<span class="pl">'+p+'</span><span class="en">'+e+'</span>';
const block=(p,e)=>'<p>'+bi(p,e)+'</p>';
const h=(p,e)=>'<h2>'+bi(p,e)+'</h2>';
const tag=(p,e)=>'<small><b></b>'+bi(p,e)+'</small>';
const vc='https://scrollprize.org/',first=vc+'firstletters',grand=vc+'grandprize',data='https://dl.ash2txt.org/full-scrolls/Scroll1/PHercParis4.volpkg/volumes_zarr_standardized/';
const ref=(url,name)=>'<a target="_blank" rel="noopener" href="'+url+'">'+name+' ↗</a>';
const plates=[
 ['scroll-1-scale.webp','Zwój','Scroll','Co ocalało z biblioteki?','What survived the library?',
 'To PHerc. Paris 4 z kolekcji Institut de France. W środku wciąż tkwi ciasno zwinięty arkusz. Próba ręcznego rozwinięcia mogłaby je zniszczyć.','This is PHerc. Paris 4 from the Institut de France. Turns of papyrus survive beneath the black crust. Opening it by hand could destroy them.',grand,'Vesuvius Challenge'],
 ['section.png','Przekrój','Section','Wnętrze zwoju','Hundreds of lines in one slice',
 'Tak wygląda wnętrze zwoju w przekroju. Jasne łuki to kolejne warstwy papirusu. Wokół nich widać uchwyt skanera. W miejscach zgniecenia trudno stwierdzić, która z sąsiednich linii jest jego dalszą częścią.','The bright arcs in this cross section are layers of papyrus. The scanner holder surrounds them. Where it folds, which of the neighboring lines continues it?',data,'Scroll 1A · 54 keV · Z 188 · L4'],
 ['sheet.webp','Arkusz','Sheet','Jak zobaczyć całą stronę?','How can we see a whole page?',
 'Tak wygląda cyfrowo rozwinięta część zwoju. Tam, gdzie arkusz jest pofałdowany, nawet drobna pomyłka może przeciąć wiersz w połowie.','Here is part of the scroll, digitally unwrapped. Where the sheet folds, even a small mistake can cut a line of writing in half.',grand,'Vesuvius Challenge'],
 ['pi1.webp','Ślad','Trace','Gdzie kończy się włókno?','Where does the fiber end?',
 'Na powierzchni zwęglonego papirusu węgiel z atramentu słabo odróżnia się od podłoża. Casey Handmer dostrzegł drobne spękania przypominające wyschnięty atrament. Taki wzór dał badaczom punkt zaczepienia.','Carbon ink barely stands out against carbonized fibers. Casey Handmer noticed a crackle resembling dried ink. That texture gave the researchers a starting point.',first,'Vesuvius Challenge · Crackle'],
 ['luke-submission.webp','Pismo','Ink','Kreski układają się w wiersz','Strokes form a line',
 'Luke Farritor wykorzystał przykłady spękań do uczenia modelu. Na jego mapie widać niepełne litery i odstępy. Spójrz na powtarzającą się wysokość znaków oraz na to, jak biegnie cały wiersz.','Luke Farritor trained a model using examples of crackle. His map shows incomplete letters and gaps. Look at the recurring letter height and the direction of the whole line.',first,'Luke Farritor · First Letters'],
 ['luke-boxes.webp','Odczyt','Reading','πορφυ̣ρ̣ας̣','πορφυ̣ρ̣ας̣',
 'Papirolodzy rozpoznali słowo związane z purpurą. Kropki pod literami sygnalizują niepewność. Bez szerszego kontekstu trudno rozstrzygnąć, czy chodzi o barwnik, tkaniny czy określenie koloru. Ten odczyt ogłoszono w 2023 roku w Vesuvius Challenge.','Papyrologists recognized a word related to purple. Dots below letters indicate uncertainty. Dye, cloth or an adjective? The surrounding context matters. The Vesuvius Challenge announced this reading in 2023.',first,'Vesuvius Challenge · First Letters']
];
$('#journey').insertAdjacentHTML('beforeend','<div id="historyNote">'+bi('Model części zwoju z tomografii komputerowej (TK). Na brzegach mogą być widoczne resztki uchwytu skanera.','Partial scroll model from downsampled CT. The estimated outline may retain parts of the holder.')+' '+ref(data,'Scroll 1A')+'</div>');
$('#project').insertAdjacentHTML('afterend',`
<section class="block" id="history">
${tag('Herkulanum · Zatoka Neapolitańska','Herculaneum · Bay of Naples')}
${h('Biblioteka pod popiołem','A library beneath the ash')}
<div class="hist">
<figure><img src="town.jpg" alt="Herculaneum"><figcaption>Diego Delso, ${ref('https://delso.photo','delso.photo')} · ${ref('https://creativecommons.org/licenses/by-sa/4.0/','CC BY-SA 4.0')}</figcaption></figure>
<div><h3>${bi('79 n.e. · Wybuch Wezuwiusza','79 CE · Vesuvius erupts')}</h3>
${block('Gorący materiał wulkaniczny pogrzebał Herkulanum. W nadmorskiej willi żar zwęglił zwoje. Włókna skurczyły się, arkusze popękały, a część warstw skleiła się ze sobą. W środku przetrwało pismo.','Hot volcanic material buried Herculaneum. In a seaside villa, heat carbonized the scrolls. Fibers shrank, sheets cracked and layers stuck together. Writing survived inside.')}
<h3>${bi('1752 · Willa Papirusów','1752 · Villa of the Papyri')}</h3>
${block('Podczas wykopalisk w willi natrafiono na bibliotekę. Wśród tekstów, które udało się później odczytać, znalazły się greckie dzieła filozofa Filodemosa. Każdy zachowany zwój może zawierać kolejne strony zaginionej książki.','Excavators found a library in the villa. Greek works by the philosopher Philodemus were among the texts later recovered. Each surviving scroll may preserve pages of a lost book.')}</div></div>
<div class="hist back"><figure><div class="duo"><img src="piaggio.jpg" alt="Antonio Piaggio"><img src="unrolled-orig.webp" alt="Papyrus fragments"></div><figcaption>${ref('https://commons.wikimedia.org/wiki/File:Abbot_Piaggios_machine_Device-to-unroll-papyri_1756_Vatican.jpg','Antonio Piaggio · 1756 · Public domain')} · ${ref(grand,bi("Skutki ręcznego rozwijania","Physical unrolling"))}</figcaption></figure>
<div><h3>${bi('Nić po nici','Thread by thread')}</h3>
${block('W XVIII wieku Antonio Piaggio skonstruował maszynę, która za pomocą nici powoli unosiła zewnętrzną warstwę. Czasem odrywały się wraz z nią skrawki kolejnego arkusza. Dziś podobny błąd można popełnić cyfrowo, gdy algorytm przeskoczy między warstwami.','In the 18th century Antonio Piaggio used threads to lift the outer sheet slowly. Pieces of the next sheet could come away with it. Its digital counterpart is a tracking algorithm jumping to the next layer.')}
<h3>${bi('2023–2024 · Pierwsze słowo i całe kolumny','2023–2024 · From a word to columns')}</h3>
${block('Dzięki tomografii badacze mogli zajrzeć do zamkniętego zwoju. Po pierwszym słowie przyszedł dłuższy tekst. W 2024 roku Youssef Nader, Luke Farritor i Julian Schilliger zdobyli główną nagrodę Vesuvius Challenge. W odczytanych kolumnach autor rozważa między innymi przyjemność płynącą z muzyki i jedzenia.','X-ray tomography opened a view inside a closed scroll. A first word gave way to passages. In 2024 Youssef Nader, Luke Farritor and Julian Schilliger won the Vesuvius Challenge grand prize. The recovered columns discuss pleasures including music and food.')}
<div class="refs">${ref('https://en.wikipedia.org/wiki/Herculaneum_papyri','Herculaneum papyri')}　${ref(grand,'Vesuvius Challenge')}</div></div></div></section>
<section class="block dark" id="tour">
${tag('Archiwum · PHerc. Paris 4','Archive · PHerc. Paris 4')}
${h('Od zwoju do litery','From scroll to letter')}
${block('Jak odczytać choćby jedno słowo, gdy nawet nie można zajrzeć do książki? Oto historia odkrycia uczestników Vesuvius Challenge, międzynarodowego konkursu poświęconego odczytywaniu zwojów z Herkulanum.','How do you read even one word in a book you cannot open? Follow a discovery from the Vesuvius Challenge, an international competition to read the Herculaneum scrolls.')}
<div class="tabs">${plates.map((p,i)=>'<button>0'+(i+1)+'　'+bi(p[1],p[2])+'</button>').join('')}</div>
<div class="display"><a id="photo" target="_blank"></a><div><small id="number"></small><h3 id="subject"></h3><div id="reading"></div><div class="refs" id="source"></div>
<div class="tools"><button id="back" aria-label="←">←</button><button id="ahead">${bi('Dalej','Next')} →</button></div></div></div>
<div class="refs">${bi('Zdjęcia pokazują różne miejsca zwoju. Nie znamy dokładnego położenia tych liter na naszym modelu 3D.','Different areas of the same scroll illustrate the process. The location of these letters on the 3D model is undetermined.')}</div></section>`);
let stage=0;
function tour(i){
 stage=(i+plates.length)%plates.length;
 let [pic,p,e,title,en,pl,desc,url,author]=plates[stage];
 all('#tour .tabs button').forEach((b,j)=>b.ariaPressed=String(j===stage));
 $('#photo').classList.toggle('print',stage===2||stage===4);$('#photo').href=pic;$('#photo').innerHTML='<img alt="'+p+' / '+e+'" src="'+pic+'">';
 $('#number').textContent='0'+(stage+1)+' / 06';
 $('#subject').innerHTML=bi(title,en);$('#reading').innerHTML=block(pl,desc);
 $('#source').innerHTML=ref(url,author)
}
all('#tour .tabs button').forEach((b,i)=>b.onclick=()=>tour(i));
$('#back').onclick=()=>tour(stage-1);$('#ahead').onclick=()=>tour(stage+1);tour(0);
$('#about').insertAdjacentHTML('beforebegin',`
<section class="block" id="plans">${tag('Dziennik Carbon Memory','Carbon Memory notebook')}
${h('Nad czym teraz pracujemy','Current investigations')}
<div class="cols"><div><h3>${bi('01　Zgniecione strony','01　Crushed pages')}</h3>${block('Dwie warstwy czasem przylegają do siebie tak mocno, że nie widać między nimi szczeliny. Czy po kierunku włókien da się poznać, gdzie kończy się jedna i zaczyna druga?','Some layers press together so tightly that no gap is visible. Can the direction of their fibers tell us where one ends and the next begins?')}</div>
<div><h3>${bi('02　Ułamki liter','02　Pieces of letters')}</h3>${block('Z greckiej albo łacińskiej litery mógł ocaleć tylko krótki łuk. Czy odstępy między sąsiednimi znakami podpowiedzą, gdzie szukać brakującej kreski?','A short curve might be all that survives of a Greek or Latin letter. Can the spacing of nearby letters tell us where to look for a missing stroke?')}</div>
<div><h3>${bi('03　Urwany wiersz','03　A broken line')}</h3>${block('Wiersz urywa się na zagięciu. Czy papirus jest w tym miejscu zniszczony, czy po prostu źle go rozwinęliśmy na ekranie? Może to właśnie pismo pomoże nam odnaleźć dalszy ciąg arkusza.','A line stops at a fold. Is the papyrus damaged there, or did we lose the sheet while unwrapping it on screen? The writing itself might help us find where the page continues.')}</div></div></section>`);
