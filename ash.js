export function ash(home,paused){
 const c=document.createElement('canvas');c.id='ash';c.setAttribute('aria-hidden','true');home.prepend(c);const ctx=c.getContext('2d');
 let w,h,pts=[],active=false,mx=-999,my=-999,t=0;
 new ResizeObserver(()=>{
  w=home.clientWidth;h=home.clientHeight;c.width=w;c.height=h;
  pts=Array.from({length:Math.min(1900,w*1.1)|0},(_,i)=>[Math.random(),Math.random(),Math.random()*6.28])
  draw()
 }).observe(home);
 home.addEventListener('pointermove',e=>{let b=c.getBoundingClientRect();mx=e.clientX-b.left;my=e.clientY-b.top});
 home.onpointerleave=()=>mx=my=-999;
 new IntersectionObserver(([e])=>active=e.isIntersecting).observe(c);
 function draw(){
  ctx.clearRect(0,0,w,h);
  pts.forEach(([a,b,r],i)=>{
   let X=a*w+24*Math.sin(t+r),Y=b*h+25*Math.cos(t*.8+r)+24*Math.sin(10*a+t);
   let dx=X-mx,dy=Y-my,k=Math.max(0,1-Math.hypot(dx,dy)/148);
   X+=k*dx;Y+=k*dy;
   ctx.fillStyle=i%4?'#211e1a':'#ef5126';ctx.globalAlpha=(X<w*.42?.18:.55)*(.42+.58*b);
   let size=1+r*.35;ctx.fillRect(X,Y,size,size)
  })
 }
 let last=0;function loop(now){requestAnimationFrame(loop);if(active&&!paused()&&now-last>32){last=now;t+=.022;draw()}}requestAnimationFrame(loop)
}
