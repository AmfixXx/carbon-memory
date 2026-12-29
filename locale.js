// Public site and library share one locale. Stable catalogue identifiers are never translated.
globalThis.CMLex=[];
globalThis.CM=(()=>{
 const languages={pl:'Polski',en:'English',it:'Italiano',fr:'Français',de:'Deutsch',el:'Ελληνικά'};
 const lang=new URL(location.href).searchParams.get('lang');
 const code=Object.hasOwn(languages,lang)?lang:'pl';
 document.documentElement.lang=code;
 const locale={pl:'pl-PL',en:'en-GB',it:'it-IT',fr:'fr-FR',de:'de-DE',el:'el-GR'}[code];
 const pick=(...texts)=>texts[Object.keys(languages).indexOf(code)];
 const keyIndex=Object.keys(languages).indexOf(code)-2;
 const normalize=s=>s.trim().replace(/\s+/gu,' ');
 const exact=new Map(),templates=[],memo=new Map();
 function compile(){
  if(keyIndex<0)return;
  for(const entry of CMLex)for(const [source,values] of Object.entries(entry)){
   const key=normalize(source),value=values[keyIndex];
   if(!key||!value)continue;
   if(!/\{\d+\}/.test(key)){exact.set(key,value);continue}
   const indices=[];
   const parts=key.split(/(\{\d+\})/).map((part,i)=>{
    if(i%2){indices.push(part);return '(.+?)'}
    return part.replace(/[.*+?^$\x7b\x7d()|[\]\\]/g,'\\$&');
   });
   templates.push({regex:new RegExp('^'+parts.join('')+'$'),indices,value,weight:key.replace(/\{\d+\}/g,'').length});
  }
  templates.sort((a,b)=>b.weight-a.weight);
 }
 function resolve(s,depth=0){
  if(exact.has(s))return exact.get(s);
  if(!/[a-zA-Z]{2}/.test(s)||depth>3||s.length>2400)return s;
  if(memo.has(s))return memo.get(s);
  let translated=s;
  for(const {regex,indices,value} of templates){
   const match=regex.exec(s);
   if(!match)continue;
   translated=value.replace(/\{\d+\}/g,part=>{
    const v=match[indices.indexOf(part)+1];
    return v===s?v:resolve(v,depth+1);
   });
   break;
  }
  if(translated===s){
   const edge=s.match(/^([←↓↗→↑•·›✓\s]*)(.+?)([\s↗↑→↓←·:…×]+| \(\d+\))?$/u);
   if(edge&&edge[2]!==s)translated=edge[1]+resolve(edge[2],depth+1)+(edge[3]||'');
   else if(s.includes(' · '))translated=s.split(' · ').map(x=>resolve(x,depth+1)).join(' · ');
  }
  if(memo.size<5000)memo.set(s,translated);
  return translated;
 }
 function tr(text){
  if(keyIndex<0||!text)return text;
  const key=normalize(text),value=resolve(key);
  return key===value?text:text.replace(text.trim(),()=>value);
 }
 const attrs=['alt','aria-label','placeholder','title','aria-valuetext'];
 const skip='script,style,noscript,.pl,code,textarea,[translate="no"]';
 const originals=new WeakMap();
 function translate(node){
  if(keyIndex<0||!node.isConnected)return;
  if(node.nodeType===3){
   if(!node.parentElement||node.parentElement.closest(skip))return;
   const before=node.data;
   if(originals.get(node)===before)return;
   const value=tr(before);
   if(value!==before){originals.set(node,value);node.data=value}
  }else if(node.nodeType===1&&!node.matches(skip)){
   for(const a of attrs)if(node.hasAttribute(a)){
    const before=node.getAttribute(a),value=tr(before);if(before!==value)node.setAttribute(a,value);
   }
   for(const child of node.childNodes)translate(child);
  }
 }
 function watch(){
  if(keyIndex<0)return;
  translate(document.body);
  translate(document.querySelector('title'));
  const observer=new MutationObserver(records=>{
   for(const r of records){
    if(r.type==='childList')for(const node of r.addedNodes)translate(node);
    else if(r.type==='attributes'){
     const key=r.attributeName,val=r.target.getAttribute(key);
     if(val&&tr(val)!==val)r.target.setAttribute(key,tr(val));
    }else translate(r.target);
   }
  });
  const conf={subtree:true,childList:true,characterData:true,attributes:true,attributeFilter:attrs};
  observer.observe(document.body,conf);
  observer.observe(document.querySelector('title'),conf);
 }
 function dialog(id,title){
  const el=document.createElement('dialog');el.className='cm-sheet';el.id=id;
  el.setAttribute('aria-labelledby',id+'-heading');
  el.innerHTML='<div class="cm-cap"><h2 id="'+id+'-heading"></h2><button class="cm-close" type="button" aria-label="'+pick('Zamknij','Close','Chiudi','Fermer','Schließen','Κλείσιμο')+'">×</button></div>';
  el.querySelector('h2').textContent=title;
  el.querySelector('button').onclick=()=>el.close();
  el.addEventListener('click',e=>{
   const b=el.getBoundingClientRect();
   if(e.target===el&&(e.clientX<b.left||e.clientX>b.right||e.clientY<b.top||e.clientY>b.bottom))el.close();
  });
  document.body.append(el);
  return el;
 }
 function start(){
  compile();
  const isLibrary=!!document.querySelector('#app');
  const label=pick('Język','Language','Lingua','Langue','Sprache','Γλώσσα');
  const btn=document.querySelector(isLibrary?'#switch':'#lang');
  const sheet=dialog('cm-languages',label);
  sheet.translate=false;
  for(const [id,name] of Object.entries(languages)){
   const a=document.createElement('a');a.textContent=name;a.lang=id;a.hreflang=id;
   if(id===code)a.setAttribute('aria-current','true');
   sheet.append(a);
  }
  btn.textContent=code.toUpperCase();btn.classList.add('cm-lang');
  btn.setAttribute('aria-label',label+' · '+languages[code]);
  btn.setAttribute('aria-haspopup','dialog');btn.setAttribute('aria-controls',sheet.id);
  btn.onclick=()=>{
   const url=new URL(location.href);
   for(const a of sheet.querySelectorAll('a')){url.searchParams.set('lang',a.lang);a.href=url.href}
   sheet.showModal();sheet.querySelector('[aria-current]').focus();
  };
  const nav=document.querySelector('header nav'),menu=document.getElementById('menu');
  nav.id||='main-nav';menu.setAttribute('aria-controls',nav.id);
  const close=()=>{nav.classList.remove('open');menu.setAttribute('aria-expanded','false')};
  close();
  menu.onclick=e=>{
   const open=nav.classList.toggle('open');menu.setAttribute('aria-expanded',String(open));
   if(open&&e.detail===0)nav.querySelector('a')?.focus();
  };
  nav.onclick=close;
  document.addEventListener('keydown',e=>{if(e.key==='Escape'&&nav.classList.contains('open')){close();menu.focus()}});
  const outside=e=>{if(!nav.contains(e.target)&&!menu.contains(e.target))close()};
  document.addEventListener('click',outside);document.addEventListener('focusin',outside);
  menu.addEventListener('keydown',e=>{if(e.key==='Tab'&&!e.shiftKey&&nav.classList.contains('open')){e.preventDefault();nav.querySelector('a')?.focus()}});
  const skipLink=document.createElement('a');skipLink.className='cm-skip';
  skipLink.textContent=pick('Przejdź do treści','Skip to content','Vai al contenuto','Aller au contenu','Zum Inhalt','Μετάβαση στο περιεχόμενο');
  const main=document.querySelector('main');main.id||='main';main.tabIndex=-1;
  skipLink.href='#'+main.id;
  skipLink.onclick=e=>{e.preventDefault();main.focus();main.scrollIntoView()};
  document.body.prepend(skipLink);
  watch();
 }
 return {code,locale,pick,tr,dialog,start};
})();
