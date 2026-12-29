// A single drawing loop for the visible letters. No mouse targets over page controls.
export function letters(paused,field=null){
 const alphabet=Array.from('πΩφαΣδλΘΨβΓρξΔμωΠηΛκχζ');
 const motion=matchMedia('(prefers-reduced-motion: reduce)');
 const sample=document.createElement('canvas');
 sample.width=sample.height=150;
 const pen=sample.getContext('2d',{willReadFrequently:true}),forms=new Map();
 function shape(ch){
  if(forms.has(ch))return forms.get(ch);
  pen.clearRect(0,0,150,150);
  pen.font='118px Georgia, serif';pen.textAlign='center';pen.textBaseline='middle';
  pen.fillText(ch,75,71);
  const a=pen.getImageData(0,0,150,150).data,points=[];
  let l=150,r=0,t=150,b=0;
  for(let y=0;y<150;y++)for(let x=0;x<150;x++){
   if(a[(y*150+x)*4+3]<120)continue;
   l=Math.min(l,x);r=Math.max(r,x);t=Math.min(t,y);b=Math.max(b,y);
   if(Math.random()<.19)points.push([x,y])
  }
  const scale=1/Math.max(r-l,b-t);
  const form=points.map(([x,y])=>[(x-(l+r)/2)*scale,(y-(b+t)/2)*scale]);
  forms.set(ch,form);return form
 }
 const active=new Set(),glyphs=new Map();
 const observer=new IntersectionObserver(entries=>{
  for(const entry of entries){
   const item=glyphs.get(entry.target);
   if(entry.isIntersecting)active.add(item);else active.delete(item);
  }
 });
 let index=0,clock=0;
 for(const section of field?[field]:document.querySelectorAll('#home,.block,footer')){
  section.classList.add('letter-field');
  for(const slot of ['left','right','extra']){
   const hero=section.id==='home'||section===field;
   if(field&&slot!=='right')continue;
   if(hero&&slot==='left'||!hero&&slot==='extra'&&!section.matches('#research,#proof,#plans,#history,#lab,#maps,#tour'))continue;
   const c=document.createElement('canvas');
   c.className='greek '+slot;c.setAttribute('aria-hidden','true');
   c.width=c.height=320;
   const n=index++,big=hero&&slot==='right';
   c.style.setProperty('--pos',(slot==='left'?22+n*17%36:57+n*11%31)+'%');
   c.style.setProperty('--size',(3.05+n%4*.39)+'vw');
   section.prepend(c);
   const item={c,ctx:c.getContext('2d'),n,big,phase:n*1.72,hit:null,visible:true};
   glyphs.set(c,item);observer.observe(c)
  }
 }
 function hit(e){
  if(paused()||motion.matches)return;
  for(const g of active){
   if(g.hit!==null)continue;
   const box=g.c.getBoundingClientRect();
   if(!box.width||Math.hypot(e.clientX-box.left-box.width/2,e.clientY-box.top-box.height/2)>box.width*.245)continue;
   g.hit=clock;g.c.dataset.state='burst';
   if(motion.matches)g.ctx.clearRect(0,0,320,320)
  }
 }
 document.addEventListener('pointermove',hit,{passive:true});
 document.addEventListener('pointerdown',hit,{passive:true});
 function paint(g){
  const {ctx,n,phase,big}=g;
  const age=g.hit===null?-1:clock-g.hit;
  if(age>850){
   if(g.c.dataset.state!=='gone'){ctx.clearRect(0,0,320,320);g.c.dataset.state='gone'}
   if(age<10500)return;
   g.n+=7;g.hit=null;g.c.dataset.state='forming';return
  }
  const cycle=motion.matches?0:(clock/12200+phase*.31)%1;
  const scatter=age>=0?Math.min(1,age/820):Math.pow(Math.max(0,1-Math.abs(cycle-.7)*7),2);
  const points=shape(alphabet[(n+(cycle>.7?1:0)+Math.floor(clock/12200+phase*.31))%alphabet.length]);
  ctx.clearRect(0,0,320,320);
  const tick=motion.matches?0:clock*.001;
  ctx.fillStyle=big?'#f05528':(n%3===2?'#9a9287':'#f06839');
  const size=big?3.5:5.7;
  const k=big?1:2;
  for(let i=0;i<points.length;i+=k){
   const [x,y]=points[i],angle=i*2.39996+phase,dist=(45+(i*83%124))*scatter;
   const X=160+x*116+Math.cos(angle)*dist+Math.sin(tick+angle)*1.8;
   const Y=160+y*116+Math.sin(angle)*dist+Math.cos(tick*.84+phase)*6;
   ctx.globalAlpha=(big?.82:.61)*(1-scatter)*(.55+.45*(i%7)/6);
   ctx.fillRect(X,Y,size,size)
  }
 }
 let last=0;
 function loop(now){
  requestAnimationFrame(loop);
  if(now-last<33)return;
  const dt=Math.min(60,now-last);last=now;
  if(!paused()&&!motion.matches)clock+=dt;
  for(const g of active){
   if((paused()||motion.matches)&&g.visible===false&&g.hit===null)continue;
   paint(g);g.visible=false;
  }
 }
 requestAnimationFrame(loop)
}
