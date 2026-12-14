(()=>{
const $=(s,p=document)=>p.querySelector(s), all=(s,p=document)=>Array.from(p.querySelectorAll(s));
const en=document.documentElement.lang==='en', calm=matchMedia('(prefers-reduced-motion:reduce)');
const lang=$('.language'), base=lang.href;
const gallery=$('.gallery-pair'), menu=$('#area'), notes=$('.definition');
const url=new URL(location.href);
if(notes && url.searchParams.get('notes')==='1')notes.open=true;
const localeHref=()=>{
  const next=new URL(base);
  if(menu){
    const k=$('[data-type][aria-pressed=true]')?.dataset.type;
    if(k&&k!=='全部')next.searchParams.set('type',k);
    if(menu.value)next.searchParams.set('area',menu.value);
    if($('#search').value)next.searchParams.set('q',$('#search').value);
  }
  if(notes?.open)next.searchParams.set('notes','1');
  if(scrollY>60){
    const names=all('main section[id],.focus-row,.finding[id],#features[open],.essay .experiment[id]');
    const inFrame=names.filter(n=>n.offsetWidth&&n.getBoundingClientRect().top<innerHeight*.58&&n.getBoundingClientRect().bottom>innerHeight*.23);
    const current=$('.focus-row.chosen');
    const activeFolio=$('.folio-row.is-active'), stage=$('.folio-stage');
    const currentPanel=activeFolio && stage?.getBoundingClientRect().bottom>80 && stage?.getBoundingClientRect().top<innerHeight ? activeFolio : $('.gallery-stop.is-active');
    const top=current?.getBoundingClientRect().top;
    if(currentPanel)next.hash=currentPanel.id;
    else if(current && top>-current.offsetHeight && top<innerHeight)next.hash=current.id;
    else if(inFrame.length)next.hash=inFrame.at(-1).id;
    else if(location.hash&&document.getElementById(location.hash.slice(1))?.getBoundingClientRect().bottom>0) next.hash=location.hash;
  }
  lang.href=next.href;
};
['pointerenter','focus','click'].forEach(t=>lang.addEventListener(t,localeHref));
if(menu){
 const box=menu.parentElement;
 const trigger=document.createElement('button'),panel=document.createElement('div');
 trigger.type='button';trigger.className='area-pick';trigger.setAttribute('aria-expanded','false');trigger.setAttribute('aria-controls','areas');
 trigger.innerHTML='<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" aria-hidden="true"><path d="M3 8h4m5 0h9M3 16h9m5 0h4"/><circle cx="9" cy="8" r="2.5"/><circle cx="15" cy="16" r="2.5"/></svg><span id="chosen-area"></span><i></i>';
 trigger.setAttribute('aria-labelledby','area-label chosen-area');
 panel.id='areas';panel.hidden=true;menu.hidden=true;box.append(trigger,panel);
 const options=Array.from(menu.options).map(o=>{
   const button=document.createElement('button');button.textContent=o.text;button.type='button';panel.append(button);
   button.onclick=()=>{menu.value=o.value;menu.dispatchEvent(new Event('change',{bubbles:true}));close(true);};
   return button;
 });
 function close(focus=false){panel.hidden=true;trigger.setAttribute('aria-expanded','false');if(focus)trigger.focus({preventScroll:true})}
 function sync(){options.forEach((o,i)=>o.setAttribute('aria-pressed',String(i===menu.selectedIndex)));$('#chosen-area').textContent=menu.selectedOptions[0].text}
 function open(){panel.hidden=false;trigger.setAttribute('aria-expanded','true');options[menu.selectedIndex].focus({preventScroll:true})}
 trigger.onclick=()=>panel.hidden?open():close();
 box.addEventListener('keydown',e=>{
   if(e.key==='Escape'){close(true);return}
   if(!['ArrowUp','ArrowDown','Home','End'].includes(e.key))return;
   e.preventDefault();if(panel.hidden){open();return}
   const i=options.indexOf(document.activeElement);
   options[e.key==='Home'?0:e.key==='End'?options.length-1:(i+options.length+(e.key==='ArrowUp'?-1:1))%options.length].focus()
 });
 box.addEventListener('focusout',e=>{if(e.relatedTarget&&!box.contains(e.relatedTarget))close()});
 document.addEventListener('pointerdown',e=>{if(!box.contains(e.target))close()});
 menu.addEventListener('change',sync);$('#clear-filter').addEventListener('click',sync);sync();
}
if(gallery){
 const rows=all('.focus-row',gallery),art=all('.scene img',gallery),keys=all('.easel button',gallery),mast=$('.mast'),easel=$('.easel');
 const mobile=matchMedia('(max-width:760px)');
 let selected=-1,frame=0,manual=-1,timer,hoverTimer;
 function select(i){
   if(i<0||i===selected)return;
   selected=i;
   rows.forEach((r,n)=>{const on=i===n;r.classList.toggle('chosen',on);art[n].classList.toggle('current',on);keys[n].setAttribute('aria-pressed',String(on))})
 }
 function anchor(){
   const top=mast.offsetHeight+(mobile.matches?easel.offsetHeight:0);
   return top+(innerHeight-top)*(mobile.matches?.33:.47);
 }
 function sync(){
   frame=0;
   if(manual>=0)return;
   const mark=anchor();
   const i=rows.findIndex(r=>r.getBoundingClientRect().bottom>mark);
   select(i<0?4:i)
 }
 function request(){if(!frame)frame=requestAnimationFrame(sync)}
 function unlock(){clearTimeout(timer);manual=-1;request()}
 keys.forEach((k,i)=>{
   k.onclick=e=>{
     clearTimeout(timer);manual=i;select(i);
     const r=rows[i].getBoundingClientRect();
     const top=scrollY+r.top+Math.min(r.height*.5,innerHeight*.18)-anchor();
     window.scrollTo({top,behavior:calm.matches||!e.detail?'instant':'smooth'});
     timer=setTimeout(unlock,1000)
   }
 });
 rows.forEach((r,i)=>{
   r.addEventListener('pointermove',e=>{
     if(e.pointerType!=='mouse'||manual>=0||mobile.matches||selected===i||hoverTimer)return;
     hoverTimer=setTimeout(()=>{select(i);hoverTimer=0},55)
   });
   r.addEventListener('pointerleave',()=>{clearTimeout(hoverTimer);hoverTimer=0});
   r.addEventListener('focusin',()=>select(i));
 });
 window.addEventListener('scroll',()=>{clearTimeout(hoverTimer);hoverTimer=0;request()},{passive:true});
 ['touchstart','wheel','keydown'].forEach(t=>window.addEventListener(t,()=>{if(manual>=0)unlock()},{passive:true}));
 ['resize','pageshow','hashchange'].forEach(t=>window.addEventListener(t,request));
 new ResizeObserver(request).observe(gallery);
 sync();
}
})();
