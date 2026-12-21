import * as T from './three.js';
const source=fetch('display.bin').then(r=>r.arrayBuffer()).then(buf=>{
 const v=new Uint16Array(buf),layers=[];let off=0;
 for(let l=0;l<6;l++){
  const h=v[off++],w=v[off++],xyz=new Float32Array(w*h*3),flat=xyz.slice(),tri=[],frame=[];
  for(let i=0;i<h;i++){
   let len=0;
   for(let j=0;j<w;j++){
    const p=i*w+j,k=3*p;
    xyz[k]=(v[off++]-2048)/512;
    xyz[k+1]=(v[off++]-2048)/512;
    xyz[k+2]=(v[off++]-2048)/512;
    if(j)len+=Math.hypot(xyz[k]-xyz[k-3],xyz[k+1]-xyz[k-2]);
    flat[k]=len;flat[k+2]=xyz[k+2];
    if(i<h-1&&j<w-1)tri.push(p,p+w,p+1,p+1,p+w,p+w+1);
    if((!i||i===h-1)&&j)frame.push(p-1,p);
    if((!j||j===w-1)&&i)frame.push(p-w,p);
   }
   for(let j=0;j<w;j++)flat[3*(i*w+j)]-=len/2
  }
  const uv=new Float32Array(w*h*2);
  for(let k=0;k<w*h;k++){uv[k*2]=(k%w+.5)/w;uv[k*2+1]=(Math.floor(k/w)+.5)/h}
  const geo=new T.BufferGeometry();geo.setIndex(tri);geo.setAttribute('uv',new T.BufferAttribute(uv,2));geo.setAttribute('position',new T.BufferAttribute(xyz,3));geo.computeVertexNormals();
  const mesh=new T.BufferGeometry();mesh.setIndex(frame);mesh.setAttribute('uv',geo.attributes.uv);mesh.setAttribute('position',geo.attributes.position);
  layers.push({geo,mesh,flat})
 }
 if(off!==v.length)throw Error('VCPS');
 return layers;
});
export function create(el,hero,paused){
 const scene=new T.Scene(),cam=new T.OrthographicCamera(-4,4,4,-4,.1,80),renderer=new T.WebGLRenderer({antialias:true,alpha:true,preserveDrawingBuffer:true});
 el.append(renderer.domElement);cam.position.z=20;
 const root=new T.Group();scene.add(root);root.rotation.order='ZXY';
 const models=[];let pitch=0,yaw=0,drag=null,dirty=true,visible=false,t=0,u=0,g=0,cut=1,selected=0;
 const vert=`attribute vec3 flatPoint;uniform float unwrap;uniform float cut;varying float z;varying vec3 N;varying vec3 P;varying vec2 st;
 void main(){st=uv;P=position;float f=smoothstep(-.16,.16,unwrap*1.35-.17-(position.x+2.7)/5.4);vec3 p=mix(position,flatPoint,f);z=position.z;
 N=normalMatrix*mix(normal,vec3(0.,1.,0.),f*.94);gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);}`;
 const fs=`varying vec3 P;varying vec2 st;varying float z;varying vec3 N;uniform sampler2D tex;uniform float cut,edge,highlight;
 void main(){if(z>cut)discard;float light=abs(dot(normalize(N),normalize(vec3(.35,.8,.42))));
 float density=texture2D(tex,st).r;
 float c=.028+(.32+.52*light)*density;
 vec3 base=vec3(c,c*.96,c*.91);
 if(highlight>.5)base=mix(base,vec3(1.,.34,.10),.12);
 if(edge>.5||abs(z-cut)<.012)base=mix(vec3(.14),vec3(1.,.31,.09),highlight);
 gl_FragColor=vec4(base,1.);}`;
 source.then(layers=>{
 layers.forEach(({geo,mesh,flat},l)=>{
  const flatPoint=new T.BufferAttribute(flat,3);geo.setAttribute('flatPoint',flatPoint);mesh.setAttribute('flatPoint',flatPoint);mesh.setAttribute('normal',geo.attributes.normal);
  const tex=new T.TextureLoader().load('l'+l+'.webp',()=>dirty=true);tex.flipY=false;
  const vars={tex:{value:tex},unwrap:{value:0},cut:{value:4},highlight:{value:0}};
  const material=edge=>new T.ShaderMaterial({vertexShader:vert,fragmentShader:fs,side:T.DoubleSide,uniforms:{...vars,edge:{value:edge}},polygonOffset:!edge,polygonOffsetFactor:1,polygonOffsetUnits:1});
  const obj=new T.Mesh(geo,material(0));obj.add(new T.LineSegments(mesh,material(1)));root.add(obj);models.push({obj,vars});
 });dirty=true;
 }).catch(()=>el.textContent='PHerc. Paris 1 • Data unavailable / Brak danych');
 new ResizeObserver(()=>{let w=el.clientWidth,h=el.clientHeight;if(!w||!h)return;
 renderer.setPixelRatio(Math.min(1.7,devicePixelRatio));renderer.setSize(w,h,false);let span=Math.max(8.15,7.15*w/h);
 cam.left=-span/2;cam.right=span/2;cam.top=span*h/w/2;cam.bottom=-cam.top;cam.updateProjectionMatrix();dirty=true}).observe(el);
 new IntersectionObserver(es=>{visible=es[0].isIntersecting;dirty=true}).observe(el);
 el.onpointerdown=e=>{drag=e;el.setPointerCapture(e.pointerId)};
 el.onpointermove=e=>{if(!drag)return;yaw+=(e.clientX-drag.clientX)*.009;pitch+=(e.clientY-drag.clientY)*.009;drag=e;dirty=true};
 el.onlostpointercapture=()=>drag=null;
 function render(){requestAnimationFrame(render);if(!visible||!models.length)return;
 if(hero&&!paused()&&!drag&&u<.95){t+=.004;dirty=true}if(!dirty)return;dirty=false;
 let angle=1-u;
 root.rotation.set(pitch+.55+u*1.021+Math.sin(t)*.066*angle,yaw-.56*angle+Math.cos(t)*.08*angle,-.09*angle);
 models.forEach(({obj,vars},l)=>{
  vars.unwrap.value=l===selected?u:0;vars.cut.value=6.2*cut-3.1;vars.highlight.value=+(l===selected);
  obj.position.y=(2.5-l)*(g*.52)*(1-u)+(l===selected?0:Math.sign(selected-l)*u*9);
  obj.visible=l===selected||u<.92;
 });
 renderer.render(scene,cam)}
 render();
 return {update(a,b,c,l=0){u=a;g=b;cut=c;selected=l;dirty=true},reset(){pitch=yaw=t=0;dirty=true}};
}

