const $=s=>document.querySelector(s);
const bi=(p,e)=>'<span class="pl">'+p+'</span><span class="en">'+e+'</span>';
const text=(p,e)=>'<p>'+bi(p,e)+'</p>';
const heading=(p,e)=>'<h2>'+bi(p,e)+'</h2>';
const tag=(p,e)=>'<small><b></b>'+bi(p,e)+'</small>';
$('#research h2').insertAdjacentHTML('afterend',text(
 'Na poprzednich zdjęciach widać, co udało się odczytać uczestnikom Vesuvius Challenge. W Carbon Memory zajmujemy się tym, co wciąż utrudnia lekturę. Zanim zapytamy, jaką literę widzimy, musimy wiedzieć, czy jej kreski w ogóle leżą na tej samej stronie.',
 'The images above show what Vesuvius Challenge participants have read. At Carbon Memory we study what still gets in the way. Before we can ask which letter we see, we need to know whether its strokes even belong on the same page.'));
$('#scan').insertAdjacentHTML('afterend',`<section class="block" id="evidence">
${tag('Co ustaliliśmy · fragment 34','What we learned · fragment 34')}
${heading('Jak zgubić pół litery','How half a letter can disappear')}
<div class="problem">
<div>${text('Wyobraź sobie dwie kartki sklejone w rogu. Na pierwszej ktoś napisał literę A. Jeśli na zagięciu komputer przejdzie na drugą kartkę, na obrazie może zostać tylko jedna nóżka litery. Reszta wciąż jest na papirusie.',
'Imagine two pages stuck together at a corner. Someone wrote an A on the first. If the computer crosses onto the other page at a fold, only one leg of the A may appear in the image. The rest is still on the papyrus.')}
${text('Na zagięciu najłatwiej pobiec wzrokiem prosto. Sprawdziliśmy, czy komputer też może się tym kierować. Na tym fragmencie przy takim założeniu stracilibyśmy prawie dwie trzecie poprawnych połączeń między kawałkami tej samej warstwy.',
'At a fold, it feels natural to follow a straight line. We tested whether a computer could rely on that instinct. On this fragment, it would have discarded nearly two thirds of the correct connections along the same layer.')}
</div>
<figure class="bend">
<svg viewBox="0 0 540 240" aria-hidden="true">
<g fill="none" stroke-width="9" stroke-linecap="round">
<path d="M22 60 Q160 72 224 80 C334 92 299 197 514 197" stroke="#26251f"/>
<path d="M22 24 C295 28 271 80 372 91 L516 104" stroke="#aaa79e"/>
<path d="M223 80 L424 96" stroke="#e34a1a" stroke-dasharray="7 14" stroke-width="6"/>
<path d="M406 81 L426 96 L403 110" stroke="#e34a1a" stroke-width="5"/>
</g>
<circle cx="224" cy="80" r="10" fill="#e34a1a"/>
<text x="35" y="115" font-size="26">A</text><text x="462" y="175" font-size="26">A</text><text x="470" y="72" font-size="26" fill="#78756f">B</text>
</svg><figcaption>${bi('Schemat. Czarna linia to kartka A. Pomarańczowa strzałka prowadzi prosto na kartkę B.','Illustration. The black line follows page A. The orange arrow leads straight onto page B.')}</figcaption></figure>
</div>
<div class="finding">${text('Gdzie najłatwiej pomylić strony? Prawie 99 na 100 błędnych połączeń, które komputer uznał za możliwe, przypadało na miejsca, gdzie warstwy były wyjątkowo blisko siebie. Właśnie tam szukamy dodatkowych wskazówek, takich jak kierunek włókien.',
'Where did the pages get mixed up? Almost 99 out of every 100 wrong connections the computer accepted were in places where the layers were especially close. That is where we look for other clues, such as the direction of the fibers.')}</div>
${text('Porównaliśmy wynik z obrysami sześciu warstw jednego fragmentu. Same obrysy też mogą być niedokładne. Nie wiemy, ile liter w rzeczywistych zwojach mogło w ten sposób zniknąć z obrazu.',
'We compared the result with outlines of six layers in one fragment. The outlines can contain errors too. We do not know how many letters might be missing from images of actual scrolls for this reason.')}
</section>`);
// Illustrative comparison only. Measured values are in the expandable panel.
function alignment(after){
 const x=after?190:244;
 return `<figure><h3>${after?bi('Po poprawce','After'):bi('Przed poprawką','Before')}</h3>
 <svg viewBox="0 0 400 150" aria-hidden="true">
 <rect width="400" height="150" rx="14" fill="#e2daca"/>
 <g stroke="#b09a78" stroke-width="1.25" fill="none" opacity=".55">
 ${Array.from({length:18},(_,i)=>'<path d="M0 '+(6+i*8)+' q80 '+(i%4-2)*5+' 180 0 t220 -3"/>').join('')}
 </g>
 <path d="M80 111 Q126 103 162 89 T280 29" stroke="#282520" fill="none" stroke-width="10" stroke-linecap="round"/>
 <g transform="translate(${x} 75)" stroke="${after?'#006950':'#d43c0d'}" fill="none" stroke-width="3">
 <circle r="22"/><path d="M0 -34V-13M0 13V34M-34 0H-13M13 0H34"/></g>
 </svg>
 <figcaption>${after?bi('Program trafia w kreskę.','The program samples the stroke.'):bi('Program sprawdza tło obok kreski.','The program samples the background beside the stroke.')}</figcaption></figure>`
}
$('#maps').insertAdjacentHTML('afterend',`<section id="proof" class="block">
${tag('Co poprawiliśmy · Surface Origin','What we improved · Surface Origin')}
${heading('Jak można przeoczyć kreskę?','How can a stroke go missing?')}
${text('Wyobraź sobie, że chcesz sprawdzić, czy w konkretnym miejscu na papirusie jest ślad atramentu. Jeśli program zajrzy odrobinę za daleko, trafi na puste tło. Kreska wciąż tam jest, ale na obrazie może jej zabraknąć.','Imagine checking a particular spot on the papyrus for a trace of ink. If the software looks just a little too far to one side, it finds bare papyrus. The stroke is still there, but it may be missing from the image.')}
<div class="comparison">${alignment(false)}${alignment(true)}</div>
<div class="refs">${bi('Przykład poglądowy. Celownik pokazuje, skąd program pobiera informację. Dla czytelności powiększyliśmy przesunięcie.', 'Illustration. The crosshair shows where the program looks. The shift is exaggerated for clarity.')}</div>
${text('W mapach dwóch papirusów zauważyliśmy takie przesunięcie. Nasza poprawka, Surface Origin, pomaga programowi trafić we właściwe miejsce. Dzięki temu mamy większą pewność, że porównujemy ten sam fragment arkusza. To nadal za mało, żeby rozpoznać literę.','We found this kind of shift in maps of two papyri. Our correction, Surface Origin, helps the software find the intended spot. It gives us more confidence that we are comparing the same part of a sheet. Identifying a letter is a separate challenge.')}
<details><summary>${bi('Co pokazał test na dwóch papirusach?','What did the test on two papyri show?')}</summary>
${text('Sprawdziliśmy 24 570 punktów na mapach papirusów PHerc. 211 i PHerc. 139. Przed poprawką w 13 914 punktach jasność różniła się od niezależnie obliczonej wartości o więcej niż jeden odcień szarości. Po poprawce takich różnic było zero. W 68 punktach pozostała różnica o jeden odcień.','We checked 24,570 points on maps of PHerc. 211 and PHerc. 139. Before the correction, 13,914 differed from an independent calculation by more than one shade of gray. Afterwards none did. A difference of one shade remained at 68 points.')}
${text('Dwie ostatnie kolumny pokazują różnice przed poprawką i po niej. Im ciemniejsze pole, tym bliżej oczekiwanej wartości. Sprawdzaliśmy położenie warstw. W tym teście nie szukaliśmy atramentu.','The last two columns show differences before and after the correction. Darker areas are closer to the expected value. This test checked the position of layers. It did not look for ink.')}
<div class="tools"><button aria-pressed="true" data-level="2">${bi('Poziom 2','Level 2')}</button><button aria-pressed="false" data-level="3">${bi('Poziom 3','Level 3')}</button></div>
<a id="full" href="level-2.png" target="_blank"><img loading="lazy" src="level-2.png" alt="Surface Origin • PHerc. 211 / 139"></a>
</details></section>`);
