import * as T from './three.js';
export function scrollModel(host,paused){
 const scene=new T.Scene(),camera=new T.OrthographicCamera(-260,260,240,-240,1,1600);
 let renderer;
 try{renderer=new T.WebGLRenderer({alpha:true,antialias:true})}
 catch{host.classList.add('fallback');return {reset(){}}}
 host.append(renderer.domElement);
 camera.position.z=800;
 const group=new T.Group();scene.add(group);group.rotation.order='ZYX';
 let x=.07,y=.82,t=0,dirty=true,active=false,drag,auto=true;
 new ResizeObserver(()=>{
  const w=host.clientWidth,h=host.clientHeight;
  if(!w||!h)return;
  const span=Math.max(510,410*w/h);
  Object.assign(camera,{left:-span/2,right:span/2,top:span*h/w/2,bottom:-span*h/w/2});
  camera.updateProjectionMatrix();renderer.setPixelRatio(Math.min(1.6,devicePixelRatio));renderer.setSize(w,h,false);dirty=true
 }).observe(host);
 new IntersectionObserver(([e])=>{active=e.isIntersecting;dirty=true}).observe(host);
 let shown=false;
 Promise.all([
  new T.TextureLoader().loadAsync('cap.png'),
  fetch('scroll.bin').then(r=>{if(!r.ok)throw Error('scroll.bin');return r.arrayBuffer()})
 ]).then(([cap,buf])=>{
  cap.flipY=false;
  const n=new Uint32Array(buf,0,1)[0],a=new Uint16Array(buf,4,n*3),p=new Float32Array(n*3);
  for(let i=0;i<a.length;i+=3){p[i]=a[i]/128-169;p[i+1]=119-a[i+1]/128;p[i+2]=a[i+2]/128-127}
  const geo=new T.BufferGeometry();
  geo.setAttribute('position',new T.BufferAttribute(p,3));geo.setIndex(new T.BufferAttribute(new Uint32Array(buf,4+6*n),1));geo.computeVertexNormals();
  const mat=new T.ShaderMaterial({side:T.DoubleSide,uniforms:{cap:{value:cap}},vertexShader:`
  varying vec3 P,N;
  void main(){P=position;N=normalMatrix*normal;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
  fragmentShader:`
  uniform sampler2D cap; varying vec3 P,N;
  void main(){
   vec3 norm=normalize(N);if(norm.z<0.)norm=-norm;
   float light=max(0.,dot(norm,normalize(vec3(-.25,.84,.38))));
   float dust=fract(sin(dot(floor(P*2.),vec3(31.3,18.3,9.7)))*12243.75);
   float lum=.075+light*.31+(.09+dust*.07)*pow(1.-norm.z,3.)+(dust-.5)*.11;
   vec2 uv=vec2((P.z+126.)*2./506.,(118.-P.y)*2./493.);
   float ring=texture2D(cap,uv).r;
   float front=1.-smoothstep(-168.,-167.1,P.x);
   lum=mix(lum,.053+.8*ring,front);
   vec3 shade=vec3(lum,lum*.954,lum*.90);
   if(abs(P.x+167.05)<.3)shade=mix(shade,vec3(1.,.32,.08),.86);
   gl_FragColor=vec4(shade,1.);
  }`});
  group.add(new T.Mesh(geo,mat));dirty=true
 }).catch(()=>host.classList.add('fallback'));
 host.onpointerdown=e=>{drag=e;auto=false;host.setPointerCapture(e.pointerId)};
 host.onpointermove=e=>{if(!drag)return;y+=(e.clientX-drag.clientX)*.009;x+=(e.clientY-drag.clientY)*.009;drag=e;dirty=true};
 host.onlostpointercapture=()=>{drag=null;auto=true};
 function render(){
  requestAnimationFrame(render);if(!active||!group.children.length)return;
  if(!paused()&&auto){t+=.006;dirty=true}
  if(!dirty)return;dirty=false;
  group.rotation.set(x+.075*Math.sin(t*.52),y+.3*Math.sin(t),.37);
  renderer.render(scene,camera);
  if(!shown){shown=true;host.classList.add('loaded')}
 }
 render();return {reset(){x=.07;y=.82;t=0;dirty=true}}
}
