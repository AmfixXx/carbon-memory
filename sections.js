const $=s=>document.querySelector(s);
const pair=(en,pl)=>'<span class="en">'+en+'</span><span class="pl">'+pl+'</span>';
const text=(en,pl)=>'<p>'+pair(en,pl)+'</p>';
const head=(en,pl)=>'<h2>'+pair(en,pl)+'</h2>';
const tag=(en,pl)=>'<small><b></b>'+pair(en,pl)+'</small>';
$('#research').insertAdjacentHTML('afterend',`<section class="block" id="scan">
${tag('Scan viewer / PHerc. Paris 1 · fr. 34','Przeglądarka TK / PHerc. Paris 1 · fr. 34')}
${head('Can you follow one layer?', 'Czy potrafisz prześledzić jedną warstwę?')}
${text('These 128 images are successive slices of one papyrus fragment. Each colored line traces the likely path of a layer. Without the outlines, it becomes hard to distinguish neighboring layers where the dark gap disappears.','Te 128 obrazów to kolejne przekroje tego samego fragmentu papirusu. Każda kolorowa linia pokazuje przypuszczalny przebieg jednej warstwy. Bez obrysów widać, jak trudno odróżnić dwie sąsiednie warstwy tam, gdzie znika ciemna szczelina.')}
<div class="console"><div class="tools"><strong id="plane">Z 3328</strong><button id="lines" aria-pressed="true">${pair('Outlines','Obrysy')}</button><button id="run">${pair('Play','Odtwórz')}</button></div>
<canvas id="slice" width="648" height="288"></canvas>
<div class="tools"><button id="prev" aria-label="−1">−</button><input id="frame" aria-label="Z" type="range" min="0" max="127" value="0"><button id="forward" aria-label="+1">+</button></div>
<div class="tools"><small>54 keV · 3.24 μm · EduceLab-Scrolls</small><div id="legend"></div></div></div>
<div class="footnote">${pair('X-ray CT and surface annotations','Tomografia i obrysy powierzchni')} · <a href="https://dl.ash2txt.org/fragments/Frag3/PHercParis1Fr34.volpkg/" target="_blank" rel="noopener">Vesuvius Challenge ↗</a>　<a href="przekroj.png" target="_blank">${pair('Original lab figure','Oryginalna plansza z pracowni')} ↗</a></div>
</section>`);
document.addEventListener('DOMContentLoaded',()=>{for(let b of document.querySelectorAll('[data-level]'))b.onclick=()=>{for(const t of b.parentNode.children)t.ariaPressed=String(t===b);$('#full').href=$('#full img').src='level-'+b.dataset.level+'.png'};
});
const colors=['#22dfc4','#ffcb50','#fe8091','#70b8ff','#c5a1ff','#ff9745'];
$('#legend').innerHTML=colors.map((c,i)=>'<em style="color:'+c+'">L'+i+'</em>').join('');
const frame=$('#frame'),cache=new Map(),W=648,H=288;
let token=0,running=false,overlay=true;
async function draw(){
 const n=+frame.value,id=++token,k=n>>3;$('#plane').textContent='Z '+(3328+n);
 if(!cache.has(k)){
  const img=new Image();img.src='plates'+k+'.webp';cache.set(k,img.decode().then(()=>img))
 }
 if(cache.size>3)cache.delete(cache.keys().next().value);
 const img=await cache.get(k);if(id!==token)return;
 const ctx=$('#slice').getContext('2d');
 ctx.drawImage(img,overlay?W:0,(n%8)*H,W,H,0,0,W,H);
 function thumb(name,x,y,w,h){const c=$(name);c.width=w;c.height=h;c.getContext('2d').drawImage(img,x,y,w,h,0,0,w,h)}
 if(!n){thumb('#raw',0,0,W,H);thumb('#detail',298,96,164,97);thumb('#paths',W,0,W,H)}
}
frame.oninput=draw;$('#lines').onclick=()=>{$('#lines').ariaPressed=String(overlay=!overlay);draw()};
function move(d){frame.value=(+frame.value+d+128)%128;return draw()}
$('#prev').onclick=()=>move(-1);$('#forward').onclick=()=>move(1);
let timer;$('#run').onclick=()=>{running=!running;$('#run').ariaPressed=String(running);$('#run').innerHTML=running?'Ⅱ':pair('Play','Odtwórz');clearTimeout(timer);async function tick(){await move(1);if(running)timer=setTimeout(tick,105)}if(running)tick()};
draw();

