import * as T from './three.js';
const $=s=>document.querySelector(s);
const bi=(p,e)=>'<span class="pl">'+p+'</span><span class="en">'+e+'</span>';
const items=[
  [
    "field.webp",
    "Skan",
    "Scan",
    "To fragment papirusu widziany w tomografii. Spróbuj wypatrzyć długą linię. Czy ktoś ją narysował, czy tak układają się włókna?",
    "This is a CT image of a patch of papyrus. Pick a long line. Did someone draw it, or is it part of the fibers?"
  ],
  [
    "texture.webp",
    "Drobne szczegóły",
    "Fine detail",
    "Na tym obrazie lepiej widać drobne nierówności. Krótki odcinek włókna łatwo wziąć za ślad pióra.",
    "This view brings out tiny irregularities. A short length of fiber can easily look like a pen stroke."
  ],
  [
    "wide.webp",
    "Szerszy widok",
    "Wider patterns",
    "Patrzymy na ten sam obszar. Widać dłuższe pasma. Czy upatrzona kreska biegnie razem z nimi?",
    "The same area now shows broader bands. Does the line you picked follow one of them?"
  ],
  [
    "edges.png",
    "Krawędzie",
    "Edges",
    "Komputer zaznaczył miejsca, gdzie jasność nagle się zmienia. Widać mnóstwo kresek, choć do ich powstania wystarczy sama faktura papirusu.",
    "The computer marked sudden changes in brightness. The texture of papyrus alone can produce all sorts of lines."
  ],
  [
    "",
    "Połączenia 3D",
    "3D links",
    "Co dzieje się z kreską w głębi papirusu? Pomarańczowe linie łączą krawędzie leżące jedna nad drugą, turkusowe biegną na ukos. To tylko część możliwych połączeń.",
    "Does the line continue deeper into the papyrus? Orange links join edges directly above one another. Turquoise links run diagonally. This is a sample of possible links."
  ],
  [
    "heat.png",
    "Zagęszczenie",
    "Density",
    "Ciepłe kolory pokazują, gdzie wiele krawędzi powtarza się w tym samym miejscu na kolejnych przekrojach. Tak może wyglądać choćby głębokie pęknięcie.",
    "Warm colors show where many edges recur at the same spot in successive slices. A deep crack can produce this pattern."
  ],
  [
    "response.png",
    "Możliwy atrament",
    "Possible ink",
    "Jaśniejsze miejsca komputer uznał za bardziej podobne do atramentu. Zobacz, jak wiele z nich pokrywa się z nierównościami arkusza.",
    "The computer rated brighter areas as more ink-like. See how many overlap with irregularities in the sheet."
  ],
  [
    "",
    "Razem",
    "Overlay",
    "Czy kilka obrazów wskazuje ten sam ślad? Nawet wtedy możemy się pomylić. Wszystkie powstały z tego samego skanu i na każdym może wyróżniać się to samo pęknięcie.",
    "Do several images point to the same mark? They can still be misleading. All come from one scan, so the same crack can stand out in every view."
  ]
];
$('#lab').insertAdjacentHTML('afterend',`<section class="block dark" id="maps"><small><b></b>${bi('Pracownia · inny papirus','Workstation · another papyrus')} / PHerc. 1447 · w060</small>
<h2>${bi('Co tu przypomina pismo?','What looks like writing here?')}</h2>
<p>${bi('Na tych ośmiu obrazach widać ten sam fragment papirusu. Kreska, która na jednym z nich przypomina literę, na innym może okazać się częścią długiego włókna. Dlatego porównujemy różne widoki, zanim uznamy ślad za możliwe pismo.','All eight images show the same patch. A mark that looks like a letter in one view may turn out to be part of a long fiber in another. That is why we compare views before proposing a possible trace of ink.')}</p>
<div class="tabs">${items.map(a=>'<button>'+bi(a[1],a[2])+'</button>').join('')}</div>
<div class="display"><div class="map-image"><div id="stack"><img src="field.webp" alt="TK 11"><canvas width="1120" height="630" id="links"></canvas></div>
<div class="map-mix" hidden><label for="blend">${bi('Widoczność nakładki','Opacity over CT')}<output for="blend" id="alpha">100%</output></label>
<div class="mix-track"><button type="button" data-mix="0">${bi('Skan','Scan')} · 0%</button><input type="range" min="0" max="100" value="100" id="blend"><button type="button" data-mix="100">100%</button></div></div></div>
<div><small id="pos"></small><h3 id="mode"></h3><p id="why"></p><div id="kinds" hidden><div class="tabs"><button aria-pressed="true">${bi('Oba kierunki','Both')}</button><button>${bi('Proste','Vertical')}</button><button>${bi('Ukośne','Diagonal')}</button></div></div><div class="tools"><button id="sequence"></button><button id="advance" aria-label="→">→</button></div>
</div></div></section>`);
const box=$('#stack'),canvas=$('#links'),buttons=[...document.querySelectorAll('#maps > .tabs button')];
const planes=items.map(([src],i)=>{
 if(!i||!src)return null;
 const img=document.createElement('img');img.alt='';img.loading='lazy';img.src=src;img.dataset.plane=i;
 box.append(img);return img
});
const blend=$('#blend'),base=box.querySelector('img'),mix=$('.map-mix');
function paint(){
 const opacity=blend.valueAsNumber/100;
 $('#alpha').textContent=blend.value+'%';
 blend.setAttribute('aria-valuetext',blend.value+'%');
 // Show the exact binary edge mask against a progressively dimmer CT.
 // At zero the unmodified scan is the only visible layer in every mode.
 base.style.opacity=current===3?1-.69*opacity:1;
 planes.forEach((img,j)=>{
  if(!img)return;
  const weight=current===7?({3:.68,5:.36,6:.86}[j]||0):Number(j===current);
  img.style.opacity=opacity*weight;
  img.style.mixBlendMode=j===3||j===6&&current===7?'screen':'normal';
 });
 canvas.style.opacity=current===4?opacity:0;
 canvas.style.pointerEvents=current===4&&opacity?'auto':'none';
}
let current=0,auto=!matchMedia('(prefers-reduced-motion: reduce)').matches,visible=false,last=0,paths;
function set(i){
 const next=i%items.length;
 if(next!==current&&next&&blend.valueAsNumber===0)blend.value=100;
 current=next;
 $('#kinds').hidden=current!==4;
 buttons.forEach((b,j)=>b.ariaPressed=String(j===current));
 $('#pos').textContent='0'+(current+1)+' / 08   ·   1600 × 900';
 $('#mode').innerHTML=bi(items[current][1],items[current][2]);
 $('#why').innerHTML=bi(items[current][3],items[current][4]);
 $('#sequence').innerHTML=auto?bi('Ⅱ Pauza','Ⅱ Pause'):bi('▷ Odtwórz','▷ Play');
 mix.hidden=!current;
 blend.disabled=!current;
 paint();
 last=performance.now();
 if(current===4&&paths instanceof Uint16Array)draw(0);
 if(current===4&&!paths)paths=fetch('links.bin').then(r=>r.arrayBuffer()).then(buf=>{paths=new Uint16Array(buf);draw(0)});
}
buttons.forEach((b,i)=>b.onclick=()=>{auto=false;set(i)});
$('#sequence').onclick=()=>{auto=!auto;set(current)};
$('#advance').onclick=()=>{auto=false;set(current+1)};
function stopPlayback(){
 if(!auto)return;
 auto=false;
 $('#sequence').innerHTML=bi('▷ Odtwórz','▷ Play');
}
blend.onpointerdown=stopPlayback;
blend.oninput=()=>{stopPlayback();paint()};
for(const b of mix.querySelectorAll('[data-mix]'))b.onclick=()=>{
 blend.value=b.dataset.mix;stopPlayback();paint();
};
let gl,graph,camera,turn=0,drag=null,kind=0;
const kinds=[...document.querySelectorAll('#kinds button')];
kinds.forEach((b,j)=>b.onclick=()=>{
 kind=j;auto=false;set(4);kinds.forEach((x,i)=>x.ariaPressed=String(i===j))
});
canvas.onpointerdown=e=>{drag=e.clientX;canvas.setPointerCapture(e.pointerId);auto=false;set(4)};
canvas.onpointermove=e=>{if(drag===null)return;turn+=(e.clientX-drag)*.009;drag=e.clientX;draw(0)};
canvas.onlostpointercapture=()=>drag=null;
function draw(t){
 if(!(paths instanceof Uint16Array))return;
 if(!gl){
  gl=new T.WebGLRenderer({canvas,antialias:true,preserveDrawingBuffer:true});gl.setClearColor(0x101210);
  graph=new T.Scene();camera=new T.OrthographicCamera(-1020,1020,574,-574,1,4000);camera.position.z=2000;
  for(let type=1;type<=2;type++){const pos=[],color=[];
  const orange=new T.Color(0xff9337),blue=new T.Color(0x47e9e3);
  for(let i=0;i<paths.length;i+=5){if((paths[i]===paths[i+2]?1:2)!==type)continue;const k=pos.length;
   for(let j=0;j<2;j++){
    const q=k+3*j;pos[q]=paths[i+j*2]-800;pos[q+1]=450-paths[i+1+j*2];pos[q+2]=(paths[i+4]-5+j)*38;
    (paths[i]===paths[i+2]?orange:blue).toArray(color,q)
   }
  }
  const geo=new T.BufferGeometry();geo.setAttribute('position',new T.Float32BufferAttribute(pos,3));geo.setAttribute('color',new T.Float32BufferAttribute(color,3));
  graph.add(new T.LineSegments(geo,new T.LineBasicMaterial({vertexColors:true,transparent:true,opacity:type===1?.56:.19,depthWrite:false})));
 }
 }
 graph.children.forEach((c,i)=>c.visible=!kind||i+1===kind);
 graph.rotation.set(.94,0,turn+.23*Math.sin(t*.00065));gl.render(graph,camera)
}
new IntersectionObserver(([e])=>{visible=e.isIntersecting;last=performance.now()},{threshold:.25}).observe(box);
let tick=0;
function loop(t){
 requestAnimationFrame(loop);if(!visible||!auto)return;
 if(t-last>4600)set(current+1);
 if(current===4&&t-tick>60){draw(t);tick=t}
}
set(0);requestAnimationFrame(loop);
