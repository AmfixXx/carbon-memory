// Orthographic CPU renderer. Mesh space and scan space deliberately never share a transform.
const folder = new URL('./geo/', import.meta.url)
const source = 'https://vesuvius-challenge-open-data.s3.us-east-1.amazonaws.com/'
const clamp = (x, a, b) => Math.min(b, Math.max(a, x))
const textURL = value => encodeURIComponent(value)
const credits = '<a target="_blank" rel="noopener" href="https://creativecommons.org/licenses/by-nc/4.0/">CC BY-NC 4.0 ↗</a>'
const deadline = '2026-12-29'
const palette = [[112,218,190],[247,190,103],[126,184,232],[241,145,112],[205,202,157],[175,180,251]]
function mesh(buffer, {n, f, texture}, pixels) {
  const pos = new Int16Array(buffer,0,n*3), tri = new Uint16Array(buffer,n*6,f*3)
  const norm = new Int8Array(buffer,(n+f)*6,n*3)
  const uv = texture ? new Uint16Array(buffer, (n*9+f*6+1)&~1, n*2) : null
  return {pos,tri,norm,uv,pixels,n,f,tmp:new Float32Array(n*4)}
}
function drawMesh(model, image, depth, rot, scale, ox, oy) {
  const {pos,tri,norm,uv,pixels,n,tmp:p}=model
  const {width:w,height:h,data}=image
  const [a,b,c,d,e,f,g,j,k]=rot
  for(let i=0,t=0,l=0; i<n; i++,t+=3,l+=4) {
    const x=pos[t],y=pos[t+1],z=pos[t+2]
    p[l]=ox+(a*x+b*y+c*z)*scale
    p[l+1]=oy-(d*x+e*y+f*z)*scale
    p[l+2]=g*x+j*y+k*z
    const u=norm[t],v=norm[t+1],q=norm[t+2]
    const nx=(a*u+b*v+c*q)/127, ny=(d*u+e*v+f*q)/127, nz=(g*u+j*v+k*q)/127
    const light=Math.max(0,-.55*nx+.72*ny+.42*nz)
    const rim=Math.max(0,.82*nx+.50*ny-.15*nz)
    const spec=Math.pow(Math.max(0,-.32*nx+.42*ny+.85*nz),16)
    p[l+3]=.17+.77*light+.28*rim+.13*spec
  }
  for(let i=0;i<tri.length;i+=3) {
    const A=tri[i]*4,B=tri[i+1]*4,C=tri[i+2]*4
    const x0=p[A],x1=p[B],x2=p[C],y0=p[A+1],y1=p[B+1],y2=p[C+1]
    const det=(y1-y2)*(x0-x2)+(x2-x1)*(y0-y2)
    if(Math.abs(det)<.00001)continue
    const left=Math.max(0,Math.ceil(Math.min(x0,x1,x2))),right=Math.min(w-1,Math.floor(Math.max(x0,x1,x2)))
    const top=Math.max(0,Math.ceil(Math.min(y0,y1,y2))),bottom=Math.min(h-1,Math.floor(Math.max(y0,y1,y2)))
    for(let y=top;y<=bottom;y++)for(let x=left;x<=right;x++) {
      const u=((y1-y2)*(x-x2)+(x2-x1)*(y-y2))/det, v=((y2-y0)*(x-x2)+(x0-x2)*(y-y2))/det, s=1-u-v
      if(u<-.00001||v<-.00001||s<-.00001)continue
      const pi=y*w+x, z=u*p[A+2]+v*p[B+2]+s*p[C+2]
      if(z<=depth[pi])continue
      depth[pi]=z
      const l=u*p[A+3]+v*p[B+3]+s*p[C+3],ix=4*pi
      if(pixels){
        const tx=Math.round((u*uv[A/2]+v*uv[B/2]+s*uv[C/2])*(pixels.width-1)/65535)
        const ty=Math.round((1-(u*uv[A/2+1]+v*uv[B/2+1]+s*uv[C/2+1])/65535)*(pixels.height-1))
        const b=4*(ty*pixels.width+tx)
        for(let h=0;h<3;h++)data[ix+h]=pixels.data[b+h]*(.72+.65*l)+6
      }else{
        data[ix]=l*221;data[ix+1]=l*186+2;data[ix+2]=l*145+5
      }
      data[ix+3]=255
    }
  }
}
function rotation(yaw,pitch) {
  const x=Math.cos(pitch),y=Math.sin(pitch),z=Math.cos(yaw),w=Math.sin(yaw)
  return [z,w*y,w*x,0,x,-y,-w,z*y,z*x]
}
function drawPoints(map, points, image, depth, rot, scale, ox, oy, selected, focus, cut, hits) {
  const {width:w,height:h,data}=image
  const [a,b,c,d,e,f,g,j,k]=rot
  const [sx,sy,sz]=map.shape, max=Math.max(sx,sy,sz)
  const narrow=cut!==null, half=Math.max(1,Math.round(1000/map.um))
  let count=0
  // Reorient scanner XYZ to display Z along the page and X across the roll (right-handed).
  let start=0
  for(let seg=0;seg<map.segments.length;seg++){
    const end=start+3*map.segments[seg].count
    const active=selected===seg, dim=selected>=0&&!active
    const color=dim?[92,121,120]:active?[255,192,103]:palette[seg%palette.length]
    if(!dim||!focus)for(let i=start;i<end;i+=3){
      const vx=points[i]*sx/65535,vy=points[i+1]*sy/65535,vz=points[i+2]*sz/65535
      if(narrow&&Math.abs(vz-cut)>half)continue
      count++
      const x=vz-sz/2, y=vx-sx/2, z=vy-sy/2
      const xx=Math.round(ox+scale*(a*x+b*y+c*z)), yy=Math.round(oy-scale*(d*x+e*y+f*z))
      if(xx<0||xx>=w-1||yy<0||yy>=h-1)continue
      const pi=yy*w+xx, dist=(g*x+j*y+k*z)/max
      const light=clamp(.85+.55*dist,.48,1.15)
      const rank=dist+(active?3:0)
      for(let m=0;m<4;m++){
        const off=pi+(m&1)+(m>>1)*w
        if(depth[off]>=rank)continue
        depth[off]=rank
        if(hits)hits[off]=1+i/3
        const ptr=4*off
        data[ptr]=color[0]*light;data[ptr+1]=color[1]*light;data[ptr+2]=color[2]*light;data[ptr+3]=255
      }
    }
    start=end
  }
  return count
}
function drawFrame(ctx,map,rot,scale,ox,oy,cut){
  const [a,b,c,d,e,f]=rot,[sx,sy,sz]=map.shape
  function vertex(i) {
    const x=(i&1?sz:0)-sz/2,y=(i&2?sx:0)-sx/2,z=(i&4?sy:0)-sy/2
    return [ox+scale*(a*x+b*y+c*z),oy-scale*(d*x+e*y+f*z)]
  }
  ctx.strokeStyle='rgba(200,218,208,.42)'
  ctx.lineWidth=1;ctx.beginPath()
  for(let i=0;i<8;i++)for(let bit=1;bit<8;bit*=2)if(!(i&bit)){
    ctx.moveTo(...vertex(i));ctx.lineTo(...vertex(i|bit))
  }
  ctx.stroke()
  if(cut!==null){
    const x=cut-sz/2
    ctx.beginPath()
    for(const [y,z] of [[-sx/2,-sy/2],[sx/2,-sy/2],[sx/2,sy/2],[-sx/2,sy/2]]) {
      ctx.lineTo(ox+scale*(a*x+b*y+c*z),oy-scale*(d*x+e*y+f*z))
    }
    ctx.closePath();ctx.setLineDash([6,5]);ctx.strokeStyle='#ffcb7a';ctx.stroke();ctx.setLineDash([])
  }
  const tick=[1,2,5,10,20,50,100].filter(n=>n*1000/map.um*scale<ctx.canvas.width*.2).pop()
  if(tick){
    const len=tick*1000/map.um*scale, ratio=ctx.canvas.width/ctx.canvas.clientWidth
    ctx.fillStyle='#ffeed6';ctx.font=(12*ratio)+'px monospace'
    ctx.fillText(tick+' mm',16*ratio,ctx.canvas.height-22*ratio)
    ctx.fillRect(16*ratio,ctx.canvas.height-15*ratio,len,2*ratio)
  }
}
async function loadTexture(file,signal) {
  const image=new Image()
  image.src=new URL(file,folder)
  await image.decode()
  if(signal.aborted)return null
  const canvas=document.createElement('canvas')
  canvas.width=image.naturalWidth;canvas.height=image.naturalHeight
  const ctx=canvas.getContext('2d')
  ctx.drawImage(image,0,0)
  return ctx.getImageData(0,0,canvas.width,canvas.height)
}

import {file,pointID} from './locator.js?v=4'
export function mountGeometry(root, card, {en=false,date=deadline,sub='',setSub}={}) {
  const t=(pl,eng)=>en?eng:pl, id=card.id
  const host=document.createElement('section')
  host.className='geo-view'
  host.setAttribute('aria-label',t('Geometria zwoju','Scroll geometry'))
  root.replaceChildren(host)
  const ctl=new AbortController(), {signal}=ctl
  let frame=0, observer
  const $=q=>host.querySelector(q)
  const stop=()=>{ctl.abort();observer?.disconnect();cancelAnimationFrame(frame);host.remove()}
  const status=msg=>{host.textContent=msg;host.className='geo-view geo-message'}
  if(date && date<deadline){
    status(t('Widok 3D jest dostępny dla stanu z 29.12.2026. Daty wcześniejszej publikacji siatek są nieznane.','3D is available for the 29 Dec 2026 snapshot. Earlier mesh release dates are unknown.'))
    return stop
  }
  if(!id||!/^[a-zA-Z0-9]+$/.test(id)){
    status(t('Brak modelu 3D w katalogu VC.','No 3D model in the VC catalogue.'))
    return stop
  }
  async function load(file,json=false){
    const response=await fetch(new URL(file,folder),{signal})
    if(!response.ok)throw Error('Missing asset')
    return json?response.json():response.arrayBuffer()
  }
  status(t('Wczytywanie geometrii…','Loading geometry…'))
  setup().catch(()=>{if(!signal.aborted)status(t('Nie udało się otworzyć modelu 3D. Sprawdź połączenie.','Unable to open the 3D model. Check your connection.'))})
  return stop
  async function setup() {
    const index=await file('manifest.json',signal)
    const item=index[id]
    if(!Object.hasOwn(index,id)){
      status(t('Brak publicznej bryły 3D i zarejestrowanych powierzchni w tym wydaniu.','No public 3D body or registered surfaces in this edition.'))
      return
    }
    const {map}=item
    const [bin,pixels]=await Promise.all([load(id+'.bin'),item.texture?loadTexture(id+'.webp',signal).catch(()=>null):null])
    if(signal.aborted)return
    const model=mesh(bin,item,pixels)
    const btn=(name,label,caption=label)=>'<button type="button" data-geo="'+name+'" title="'+caption+'" aria-label="'+caption+'">'+label+'</button>'
    host.className='geo-view'
    host.innerHTML='<div class="geo-head"><h2>'+t('Geometria 3D','3D geometry')+'</h2><div class="geo-tabs">'+btn('body',t('Bryła','Body'))+(map?btn('map',t('Powierzchnie','Surfaces')):'')+'</div></div>'+
      '<div class="pt-pick" hidden>'+btn('pick',CM.pick('Wskaż punkt','Pick a point','Scegli un punto','Choisir un point','Punkt wählen','Επιλογή σημείου'))+'<span role="status"></span><a class="link" href="#atlas/point/'+id+'/'+deadline+'">XYZ → TIFF</a></div>'+
      '<div class="geo-stage"><canvas tabindex="0" aria-label="'+t('Obracaj strzałkami. Powiększaj klawiszami plus i minus.','Rotate with arrow keys. Zoom with plus and minus.')+'"></canvas><div class="geo-marker"></div><div class="geo-status" role="status"></div><div class="geo-zoom">'+
      btn('out','−',t('Oddal','Zoom out'))+btn('in','+',t('Przybliż','Zoom in'))+btn('reset','↺',t('Przywróć widok','Reset view'))+'</div></div>'+
      '<div class="geo-toolbar"><div class="geo-poses">'+btn('front',t('Wzdłuż','Side'))+btn('end',t('Od czoła','End'))+btn('other',t('Z góry','Top'))+btn('fit',t('Dopasuj do próbek','Fit samples'))+'</div><small>'+t('Przeciągnij, aby obrócić. Shift lub dwa palce przesuwają widok.','Drag to rotate. Shift or two fingers to pan.')+'</small></div>'+
      '<div class="geo-slice" hidden><label>'+t('Segment','Segment')+'<select></select></label><label><input type="checkbox" name="single">'+t('Tylko wybrany','Isolate')+'</label>'+
      '<label><input type="checkbox" name="cut">'+t('Warstwa 2 mm','2 mm slab')+'</label><label class="geo-z"><output></output><input type="range" min="0" step="1" aria-label="Z"></label></div>'+
      '<div class="geo-track" hidden><div class="geo-track-cells" aria-hidden="true"></div>'+
      '<div><span>Z 0</span><span class="geo-track-key"></span><span class="geo-track-end"></span></div></div>'+
      '<p class="geo-detail"></p><div class="geo-credit"></div>'
    const canvas=$('canvas'), ctx=canvas.getContext('2d'), menu=$('select'), slit=$('[name=cut]'), focus=$('[name=single]'), slider=$('[type=range]')
    const tips=$('.geo-detail'), refs=$('.geo-credit'), statusBar=$('.geo-status')
    const button=name=>$('[data-geo="'+name+'"]')
    let hits, tap, picking=false
    const pickBar=$('.pt-pick'),pickHelp=$('.pt-pick span')
    function pickMode(on){
      picking=on;hits=null;tap=null
      button('pick').setAttribute('aria-pressed',String(on))
      pickHelp.textContent=on?CM.pick('Dotknij próbki na mapie.','Tap a sample on the map.','Tocca un campione sulla mappa.','Touchez un échantillon sur la carte.','Tippe auf einen Punkt.','Αγγίξτε ένα σημείο στον χάρτη.'):''
      canvas.classList.toggle('pt-cross',on)
      schedule()
    }
    function pickAt(ev){
      if(!hits||!points||!surface||!picking)return
      const r=canvas.getBoundingClientRect(),w=canvas.width,h=canvas.height
      const x=(ev.clientX-r.left)*w/r.width,y=(ev.clientY-r.top)*h/r.height
      const d=Math.ceil(8*Math.max(w/r.width,h/r.height))
      let best=64,hit=0
      for(let j=Math.max(0,Math.floor(y)-d);j<=Math.min(h-1,y+d);j++)
       for(let i=Math.max(0,Math.floor(x)-d);i<=Math.min(w-1,x+d);i++){
        const key=hits[j*w+i]
        if(!key)continue
        const score=((i+.5-x)*r.width/w)**2+((j+.5-y)*r.height/h)**2
        if(score<best){best=score;hit=key}
       }
      if(!hit){pickHelp.textContent=CM.pick('Puste miejsce. Wskaż kolorowy punkt.','No sample here. Tap a coloured point.','Tocca un punto colorato.','Touchez un point coloré.','Einen farbigen Punkt wählen.','Αγγίξτε ένα χρωματιστό σημείο.');return}
      location.hash='#atlas/point/'+id+'/'+deadline+'/'+pointID(map.vol,hit-1)
    }
    let surface=false, points, pending=false, yaw=.34,pitch=.38,zoom=1, dx=0,dy=0
    const selected=()=>Number(menu.value)
    if(map){
      menu.add(new Option(t('Wszystkie','All segments'),'-1'))
      map.segments.forEach((s,i)=>menu.add(new Option(s.folder,String(i))))
      slider.max=String(map.shape[2]-1)
      slider.value=String(Math.round(map.shape[2]/2))
      focus.disabled=true
    }
    function remember(){
      if(signal.aborted||!setSub)return
      if(!surface){setSub('');return}
      const record=map.segments[selected()]?.folder.slice(0,14)||'all'
      setSub(['xyz',record,focus.checked?1:0,slit.checked?slider.value:'all'].join('.'))
    }
    function schedule(){if(!frame&&!signal.aborted)frame=requestAnimationFrame(draw)}
    function draw() {
      frame=0
      const w=canvas.clientWidth,h=canvas.clientHeight
      if(!w||!h||signal.aborted)return
      const ratio=Math.min(1.7,devicePixelRatio,1520/w)
      const W=Math.round(w*ratio),H=Math.round(h*ratio)
      if(canvas.width!==W||canvas.height!==H){canvas.width=W;canvas.height=H}
      const image=ctx.createImageData(W,H),depth=new Float32Array(W*H).fill(-Infinity)
      const rot=rotation(yaw,pitch)
      const ox=W*(.5+dx),oy=H*(.5+dy)
      const cut=surface&&slit.checked?Number(slider.value):null
      let scale
      if(surface){
        if(!points)return
        const [U,V,Z]=map.shape,extent=[Z,U,V]
        const span=i=>extent.reduce((v,s,l)=>v+Math.abs(rot[i+l]*s),0)
        scale=.83*zoom*Math.min(W/span(0),H/span(3))
        if(picking){if(hits?.length!==W*H)hits=new Uint32Array(W*H);else hits.fill(0)}
        const count=drawPoints(map,points,image,depth,rot,scale,ox,oy,selected(),focus.checked,cut,hits)
        statusBar.textContent=count?'':t('Brak próbek w tym zakresie','No samples in this range')
      }else{
        const {pos}=model
        let rx=0,ry=0
        for(let i=0;i<pos.length;i+=3){
          const x=pos[i],y=pos[i+1],z=pos[i+2]
          rx=Math.max(rx,Math.abs(rot[0]*x+rot[1]*y+rot[2]*z))
          ry=Math.max(ry,Math.abs(rot[3]*x+rot[4]*y+rot[5]*z))
        }
        scale=.42*zoom*Math.min(W/rx,H/ry)
        drawMesh(model,image,depth,rot,scale,ox,oy)
      }
      ctx.putImageData(image,0,0)
      if(surface)drawFrame(ctx,map,rot,scale,ox,oy,cut)
      button('in').disabled=zoom>=12;button('out').disabled=zoom<=.5
    }
    const track=$('.geo-track'), cells=$('.geo-track-cells')
    function traceZ(){
      if(!points||!surface)return
      track.hidden=false
      const bins=96, present=new Uint8Array(bins)
      let start=0
      map.segments.forEach((s,i)=>{
        const end=start+s.count*3
        for(let l=start+2;l<end;l+=3){
          const bin=Math.floor(bins*points[l]/65536)
          if(i===selected())present[bin]=2
          else if(!present[bin])present[bin]=1
        }
        start=end
      })
      cells.replaceChildren(...Array.from(present,v=>{
        const el=document.createElement('i')
        el.className=['','geo-hit','geo-picked'][v]
        return el
      }))
      $('.geo-track-key').textContent=t('Zielony oznacza obecność próbek','Green indicates samples')+
        (selected()>=0?t(' · złoty oznacza wybór',' · gold marks selection'):'')
      $('.geo-track-end').textContent='Z '+(map.shape[2]-1)
      if(!slit.checked){
        let near=-1
        for(let b=0;b<bins;b++)if(present[b]===(selected()>=0?2:1)&&(near===-1||Math.abs(b+.5-bins/2)<Math.abs(near+.5-bins/2)))near=b
        if(near>=0)slider.value=String(Math.round((near+.5)*map.shape[2]/bins))
      }
      position()
    }
    function sourceLink() {
      const link=(url,caption)=>'<a target="_blank" rel="noopener" href="'+url+'">'+caption+' ↗</a>'
      let main=link('https://scrollprize.org/data_browser/'+id,'Vesuvius Challenge')
      if (!surface) {
        const base='https://scrollprize.org/img/data_browser/meshes/'+id
        main+=' · '+link(base+'.ply','PLY')+(pixels?' · '+link(base+'.webp',t('Tekstura','Texture')):'')
      } else {
        const seg=map.segments[selected()]
        main+=' · '+link(new URL('coordinates.csv',folder).href,t('Źródła XYZ','XYZ sources'))+' · '+(seg?link(source+seg.key.split('/').map(textURL).join('/')+'meta.json','meta.json'):
          link('https://vesuvius-challenge-open-data.s3.amazonaws.com/index.html#'+id+'/segments/',t('Katalog segmentów','Segment directory')))
      }
      refs.innerHTML=main+' · '+credits
    }
    function reset(name='reset'){
      yaw=name==='end'?Math.PI/2:name==='reset'?.34:0
      pitch=name==='other'?Math.PI/2:name==='reset'?.38:0
      zoom=1;dx=0;dy=0;schedule()
    }
    function position(){
      $('.geo-z').hidden=!slit.checked
      cells.classList.toggle('geo-cutting',slit.checked)
      cells.style.setProperty('--cursor',Number(slider.value)/Number(slider.max)*100+'%')
      const half=Math.max(1,Math.round(1000/map.um))
      const z=Number(slider.value)
      $('output').textContent='Z '+Math.max(z-half,0)+'–'+Math.min(z+half,map.shape[2]-1)+' vx'
      schedule()
    }
    async function show(isMap,keepView=false){
      surface=isMap
      button('body').setAttribute('aria-pressed',String(!surface))
      button('map')?.setAttribute('aria-pressed',String(surface))
      button('fit').hidden=!surface
      button('fit').disabled=!points
      $('.geo-slice').hidden=!surface
      pickBar.hidden=!surface
      if(!surface)pickMode(false)
      track.hidden=!surface||!points
      for (const [cmd,label,plane] of [['front',t('Wzdłuż','Side'),'XZ'],['end',t('Od czoła','End'),'XY'],['other',t('Z góry','Top'),'YZ']]){
        const b=button(cmd);b.textContent=surface?plane:label;b.setAttribute('aria-label',b.textContent);b.title=b.textContent
      }
      statusBar.textContent=''
      const mark=$('.geo-marker')
      if(surface){
        mark.textContent=map.vol+' · '+map.um.toLocaleString(CM.locale)+' µm · '+map.segments.length+'/'+card.seg.length+' '+t('segm.','seg.')
        tips.textContent=t('Punkty pochodzą z publicznych siatek segmentów w jednym wolumenie TK. Ramka wyznacza granice wolumenu, sześć kolorów powtarza się między segmentami. Puste miejsce oznacza brak pokazanych próbek. Nie rozstrzyga, czy dany obszar rozwinięto.',
          'Points sample public segment grids from one CT volume. The frame bounds the volume and six colours repeat across segments. Blank space means no samples are shown there. The area may still have been unwrapped.')
        if(card.grand)tips.textContent+=' '+t('Indeks pomija jedną trzecią zakresu Z o najniższych wartościach. Może zawierać punkty z obszaru oceny 3D Ink. Nie używaj go do treningu modeli w tym konkursie.','This index omits the lowest third of Z. It may include points reserved for 3D Ink evaluation. Do not use it to train models for that prize.')
        if(selected()>=0)tips.textContent+=' '+t('Wybrany segment ma kolor złoty i jest widoczny przez pozostałe.','The selected segment is gold and remains visible through the others.')
        traceZ()
      }else{
        mark.textContent=card.label+' · '+item.f.toLocaleString(CM.locale)+' '+t('trójkątów','triangles')
        tips.textContent=t('Zewnętrzna siatka VC po zmianie orientacji i kompresji współrzędnych. ','Outer mesh from VC, reoriented with compressed coordinates. ')+
          (map?t('Powierzchnie otworzysz osobno. Nie ma potwierdzonego dopasowania tej bryły do współrzędnych TK.','View the surfaces separately. This mesh has no verified alignment to the CT coordinates.'):
          t('To wydanie nie zawiera mapy XYZ dla tej bryły.','This edition has no XYZ map for this body.'))
      }
      sourceLink()
      if(!keepView)reset()
      else schedule()
      if(!surface||points)return
      ctx.clearRect(0,0,canvas.width,canvas.height)
      statusBar.textContent=t('Wczytywanie powierzchni…','Loading surfaces…')
      if(pending)return
      pending=true
      try{
        const data=await file(id+'.xyz',signal)
        if(signal.aborted)return
        if(data.byteLength!==map.segments.reduce((n,s)=>n+6*s.count,0))throw Error('Invalid point data')
        points=data
        button('fit').disabled=false
        traceZ();schedule()
      }catch{
        if(surface&&!signal.aborted)statusBar.textContent=t('Nie udało się wczytać mapy. Spróbuj ponownie.','Unable to open the map. Please retry.')
      }finally{pending=false}
    }
    function fitSamples() {
      if(!surface||!points)return
      const w=canvas.clientWidth,h=canvas.clientHeight
      const [U,V,Z]=map.shape,rot=rotation(yaw,pitch)
      const [a,b,c,d,e,f]=rot
      const span=i=>[Z,U,V].reduce((v,s,l)=>v+Math.abs(rot[i+l]*s),0)
      const unit=.83*Math.min(w/span(0),h/span(3))
      const half=Math.max(1,Math.round(1000/map.um))
      let start=0,loX=Infinity,hiX=-Infinity,loY=Infinity,hiY=-Infinity
      map.segments.forEach((s,i)=>{
        const end=start+s.count*3
        if(selected()<0||i===selected())for(let j=start;j<end;j+=3) {
          const vz=points[j+2]*Z/65535
          if(slit.checked&&Math.abs(vz-Number(slider.value))>half)continue
          const x=vz-Z/2,y=points[j]*U/65535-U/2,z=points[j+1]*V/65535-V/2
          const u=a*x+b*y+c*z,v=d*x+e*y+f*z
          loX=Math.min(loX,u);hiX=Math.max(hiX,u)
          loY=Math.min(loY,v);hiY=Math.max(hiY,v)
        }
        start=end
      })
      if(!isFinite(loX))return
      zoom=clamp(.78*Math.min(w/(hiX-loX),h/(hiY-loY))/unit,.5,12)
      dx=-unit*zoom*(hiX+loX)/2/w
      dy=unit*zoom*(hiY+loY)/2/h
      schedule()
    }
    function magnify(ratio){
      const next=clamp(zoom*ratio,.5,12)
      dx*=next/zoom;dy*=next/zoom;zoom=next
      schedule()
    }
    host.addEventListener('click',ev=>{
      const cmd=ev.target.closest('[data-geo]')?.dataset.geo
      if(!cmd)return
      if(cmd==='map'||cmd==='body'){show(cmd==='map');remember()}
      else if(cmd==='pick')pickMode(!picking)
      else if(cmd==='fit')fitSamples()
      else if(cmd==='in'||cmd==='out')magnify(cmd==='in'?1.32:1/1.32)
      else reset(cmd)
    })
    menu.onchange=()=>{
      focus.disabled=selected()<0
      if(focus.disabled)focus.checked=false
      show(true,true);remember()
    }
    slider.oninput=position
    slider.onchange=remember
    cells.onclick=event=>{
      const rect=cells.getBoundingClientRect()
      slider.value=String(Math.round((event.clientX-rect.left)/rect.width*(map.shape[2]-1)))
      if(!slit.checked){slit.checked=true;reset('end')}
      position();remember()
    }
    slit.onchange=()=>{position();reset(slit.checked?'end':'reset');remember()}
    focus.onchange=()=>{schedule();remember()}
    canvas.onkeydown=ev=>{
      const key=ev.key
      if(key==='+'||key==='=')magnify(1.32)
      else if(key==='-')magnify(1/1.32)
      else if(key==='Home')reset()
      else if(['ArrowRight','ArrowLeft','ArrowUp','ArrowDown'].includes(key)){
        yaw+=key==='ArrowRight'?.12:key==='ArrowLeft'?-.12:0
        pitch+=key==='ArrowDown'?.12:key==='ArrowUp'?-.12:0
      }else return
      ev.preventDefault();ev.stopPropagation();schedule()
    }
    const pointers=new Map()
    const pairDistance=()=>{
      const [a,b]=pointers.values()
      return Math.max(1,Math.hypot(a[0]-b[0],a[1]-b[1]))
    }
    canvas.onpointerdown=ev=>{
      if(ev.button!==0||pointers.size>=2)return
      pointers.set(ev.pointerId,[ev.clientX,ev.clientY])
      tap=picking&&pointers.size===1?[ev.clientX,ev.clientY]:null
      canvas.setPointerCapture(ev.pointerId)
    }
    canvas.onpointermove=ev=>{
      const last=pointers.get(ev.pointerId)
      if(!last)return
      if(tap&&Math.hypot(ev.clientX-tap[0],ev.clientY-tap[1])<5)return
      tap=null
      const x=ev.clientX-last[0], y=ev.clientY-last[1]
      const prev=pointers.size===2?pairDistance():null
      pointers.set(ev.pointerId,[ev.clientX,ev.clientY])
      if(prev||ev.shiftKey){
        if(prev)magnify(pairDistance()/prev)
        dx=clamp(dx+x/canvas.clientWidth/pointers.size,-6,6)
        dy=clamp(dy+y/canvas.clientHeight/pointers.size,-6,6)
      }else{yaw+=x*.009;pitch+=y*.009}
      schedule()
    }
    canvas.onpointerup=ev=>{
      if(pointers.delete(ev.pointerId)&&tap&&Math.hypot(ev.clientX-tap[0],ev.clientY-tap[1])<5)pickAt(ev)
      tap=null
    }
    canvas.onpointercancel=canvas.onlostpointercapture=ev=>{pointers.delete(ev.pointerId);tap=null}
    canvas.ondblclick=()=>reset()
    observer=new ResizeObserver(schedule)
    observer.observe(canvas)
    const [mode,record,solo,z]=sub.split('.')
    if(map&&mode==='xyz'){
      const i=map.segments.findIndex(s=>s.folder.slice(0,14)===record)
      menu.value=String(i)
      focus.disabled=i<0;focus.checked=i>=0&&solo==='1'
      slit.checked=/^\d+$/.test(z)&&Number(z)<map.shape[2]
      if(slit.checked)slider.value=z
      show(true)
      if(slit.checked)reset('end')
    }else show(false)
  }
}
