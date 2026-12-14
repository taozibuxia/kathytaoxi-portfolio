/* Motion is progressive enhancement: no content is pre-hidden, no scroll hijacking,
   and every control works without a third-party animation framework. */
(() => {
  'use strict';
  const calm=matchMedia('(prefers-reduced-motion: reduce)');
  const ease='cubic-bezier(.22,1,.36,1)';
  const $=(selector,scope=document)=>scope.querySelector(selector),all=(selector,scope=document)=>[...scope.querySelectorAll(selector)];
  const canAnimate=!!Element.prototype.animate;
  const motions=new Set();
  function move(el,frames,options){
    if(calm.matches||!canAnimate||!el||!el.getClientRects().length)return null;
    const a=el.animate(frames,{easing:ease,...options});motions.add(a);a.finished.then(()=>{motions.delete(a);a.cancel()},()=>motions.delete(a));return a;
  }
  function lift(el,delay=0,dist=17){return move(el,[{opacity:.12,translate:`0 ${dist}px`},{opacity:1,translate:'0 0'}],{duration:650,delay,fill:'backwards'});}
  calm.addEventListener?.('change',()=>{if(calm.matches)for(const a of motions)a.finish()});
  // Reveal sections in editorial order. Never conceal anything until it enters the viewport.
  if(!calm.matches&&canAnimate){
    const nodes=new Set();
    const add=s=>all(s).forEach(e=>nodes.add(e));
    add('.biography>section:not(#about) > .panel-title,.skill-family,.chronicle article,.approach li,.campus>*,#insights .thought,.journal-links .note-entry');
    add('.work-cover>*,.results2>h2,.results2 .metric-line,.folio-heading,.case-tile,.collection-card');
    add('.page-detail #projects > .chapter > h2,.page-detail #projects > .chapter > .lead,.page-detail #projects > .chapter > .visual,.page-detail #projects > .chapter > .decide,.page-detail #projects > .chapter > .public-shelf,.page-detail #projects > .chapter > .more-read');
    add('.page-cases .two-col article section,.page-cases .case-public,.direction-bottom .direction-step,.case-bottom .case-step');
    add('.archive-heading,.filter-row');
    const observer=new IntersectionObserver(entries=>{
      let visible=entries.filter(e=>e.isIntersecting).sort((a,b)=>a.boundingClientRect.top-b.boundingClientRect.top||a.boundingClientRect.left-b.boundingClientRect.left);
      visible.forEach((entry,i)=>{observer.unobserve(entry.target);if(calm.matches||entry.boundingClientRect.bottom<0)return;lift(entry.target,Math.min(i,4)*52,entry.target.matches('h2')?12:17)});
    },{rootMargin:'0px 0px -22px 0px',threshold:0.015});
    nodes.forEach(el=>observer.observe(el));
    // Header content is not hidden during image transfer. Its stagger ends in under 0.8s.
    const hero=$('.frontispiece')||$('.essay .issue');if(hero){
      const children=hero.matches('.frontispiece')?[...hero.querySelectorAll('.synopsis h1,.synopsis p,.headline-facts')]:[...hero.querySelectorAll('.kicker,h1,p,.evidence-link')];
      children.forEach((el,i)=>lift(el,i*65,12));
    }
    const portrait=$('.portrait-page');if(portrait)all('h1,b,p',portrait).slice(0,4).forEach((el,i)=>lift(el,i*60,12));
  }
  // In-flow accordions. Native <details> remains the fallback for keyboard and no-JS readers.
  const active=new WeakMap();
  all('.note-entry').forEach(entry=>{
    const summary=$('summary',entry),body=$('.note-body',entry);
    summary.addEventListener('click',e=>{
      if(calm.matches||!canAnimate)return;
      e.preventDefault();const old=active.get(entry),opening=old?old.closing:!entry.open;
      const start=entry.getBoundingClientRect().height;
      old?.animation.cancel();entry.style.overflow='hidden';entry.style.height=start+'px';
      if(opening)entry.open=true;
      const end=opening?summary.getBoundingClientRect().height+body.getBoundingClientRect().height:summary.getBoundingClientRect().height;
      const animation=entry.animate([{height:start+'px'},{height:end+'px'}],{duration:400,easing:ease,fill:'forwards'});
      const state={animation,closing:!opening};active.set(entry,state);
      if(opening)move(body,[{opacity:.1,translate:'0 6px'},{opacity:1,translate:'0 0'}],{duration:380,delay:45,fill:'backwards'});
      animation.finished.then(()=>{if(active.get(entry)!==state)return;entry.open=opening;entry.style.height='';entry.style.overflow='';animation.cancel();active.delete(entry)},()=>{});
    });
  });
  // A horizontal shelf, with real native swipes, keyboard scrolling and optional desktop drag.
  all('[data-public-shelf]').forEach(shelf=>{
    const track=$('.shelf-track',shelf),prev=$('[data-shelf-step="-1"]',shelf),next=$('[data-shelf-step="1"]',shelf);
    if(!track||!prev||!next)return;
    const max=()=>Math.max(0,track.scrollWidth-track.clientWidth);
    const update=()=>{prev.disabled=track.scrollLeft<=2;next.disabled=track.scrollLeft>=max()-2;const controls=$('.shelf-controls',shelf);if(controls)controls.style.visibility=max()<3?'hidden':'visible';};
    const step=()=>{const first=track.firstElementChild;return (first?.getBoundingClientRect().width||220)+(parseFloat(getComputedStyle(track).columnGap)||18)};
    function go(direction){track.scrollBy({left:direction*step()*Math.max(1,Math.floor(track.clientWidth/step())-1),behavior:calm.matches?'instant':'smooth'})}
    prev.addEventListener('click',()=>go(-1));next.addEventListener('click',()=>go(1));
    track.addEventListener('keydown',e=>{if(e.target!==track)return;if(e.key==='ArrowLeft'||e.key==='ArrowRight'){e.preventDefault();go(e.key==='ArrowLeft'?-1:1)}else if(e.key==='Home'||e.key==='End'){e.preventDefault();track.scrollTo({left:e.key==='Home'?0:max(),behavior:calm.matches?'instant':'smooth'})}});
    track.addEventListener('scroll',update,{passive:true});if(window.ResizeObserver)new ResizeObserver(update).observe(track);update();
    let drag=null,suppressClick=false;
    track.addEventListener('pointerdown',e=>{if(e.pointerType!=='mouse'||e.button!==0)return;drag={id:e.pointerId,x:e.clientX,left:track.scrollLeft,dragging:false};suppressClick=false});
    track.addEventListener('pointermove',e=>{if(!drag||drag.id!==e.pointerId)return;const delta=drag.x-e.clientX;if(!drag.dragging&&Math.abs(delta)<7)return;if(!drag.dragging){drag.dragging=true;track.classList.add('is-dragging');track.setPointerCapture(e.pointerId)}e.preventDefault();track.scrollLeft=drag.left+delta});
    function stop(e){if(!drag||drag.id!==e.pointerId)return;const moved=drag.dragging;drag=null;track.classList.remove('is-dragging');if(moved){suppressClick=true;const n=Math.max(0,Math.min(max(),Math.round(track.scrollLeft/step())*step()));track.scrollTo({left:n,behavior:calm.matches?'instant':'smooth'});setTimeout(()=>suppressClick=false,100)}}
    track.addEventListener('pointerup',stop);track.addEventListener('pointercancel',stop);track.addEventListener('lostpointercapture',stop);track.addEventListener('pointerleave',e=>{if(drag&&!drag.dragging)drag=null});track.addEventListener('click',e=>{if(suppressClick){e.preventDefault();e.stopPropagation();suppressClick=false}},true);track.addEventListener('dragstart',e=>e.preventDefault());
  });
  // Existing interactive product demos are retained. Make their panel switches share the same easing.
  if(canAnimate&&!calm.matches){
    const panelObserver=new MutationObserver(records=>{
      const shown=new Set();records.forEach(r=>{const el=r.target;if(r.attributeName==='hidden'&&!el.hidden&&el.matches('[data-choice-panel],.switch-body,[data-experiment-panel]'))shown.add(el)});
      shown.forEach(el=>move(el,[{opacity:.25,translate:'0 7px'},{opacity:1,translate:'0 0'}],{duration:390,fill:'backwards'}));
    });
    all('[data-choice-panel],.switch-body,[data-experiment-panel]').forEach(el=>panelObserver.observe(el,{attributes:true,attributeFilter:['hidden']}));
  }
})();
