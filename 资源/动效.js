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
  function lift(el,delay=0,dist=25){return move(el,[{opacity:0,translate:`0 ${dist}px`},{opacity:1,translate:'0 0'}],{duration:680,delay,fill:'backwards'});}
  calm.addEventListener?.('change',()=>{if(calm.matches)for(const a of motions)a.finish()});
  // Re-arm only after leaving a padded viewport. Reverse scrolling works without
  // flicker at the edge; no content is hidden while waiting for a reveal.
  const armed=new WeakSet(),running=new WeakMap(),covers=new Set(),counts=new WeakMap();
  function cancel(el){for(const a of running.get(el)||[])a?.cancel();running.delete(el);}
  function count(el,delay){
    all('[data-count]',el).forEach((label,index)=>{
      const raw=label.dataset.count,value=Number(raw);if(!Number.isFinite(value))return;
      counts.get(label)?.();const digits=raw.includes('.')?raw.split('.')[1].length:0;
      const start=performance.now()+delay+index*35,duration=720;
      const width=label.getBoundingClientRect().width;label.style.minWidth=width+'px';let frame;
      const finish=()=>{cancelAnimationFrame(frame);label.textContent=raw;label.style.minWidth='';counts.delete(label)};counts.set(label,finish);
      label.textContent=Number(0).toFixed(digits);
      const tick=now=>{const t=calm.matches?1:Math.max(0,Math.min(1,(now-start)/duration));if(t===1){finish();return;}label.textContent=(value*(1-(1-t)**3)).toFixed(digits);frame=requestAnimationFrame(tick)};
      frame=requestAnimationFrame(tick);
    });
  }
  function appear(el,delay=0){
    if(!armed.has(el)||calm.matches)return;armed.delete(el);cancel(el);const animations=[];
    const show=(target,wait=0,dist=16)=>animations.push(lift(target,delay+wait,dist));
    if(el.matches('.approach')){
      // Three stages are intentionally staggered rather than revealed as a single block.
      all(':scope > li',el).forEach((li,i)=>show(li,i*230,26));
    }else if(el.matches('.folio-stage')){
      const art=$('.folio-art',el);if(art?.getClientRects().length)show(art,0,32);
      all('.folio-row',el).forEach((row,i)=>show(row,90+i*95,24));
    }else if(el.matches('.notes-grid,.ideas,.release-loop')){
      [...el.children].forEach((item,i)=>show(item,Math.min(i,4)*95,22));
    }else if(covers.has(el)){
      animations.push(move(el,[{opacity:.08,clipPath:'inset(0 12% 0 12% round 5px)'},{opacity:1,clipPath:'inset(0 0 0 0 round 5px)'}],{duration:780,delay,fill:'backwards'}));
      const img=$('img',el);if(img)animations.push(move(img,[{scale:1.045},{scale:1}],{duration:950,delay,fill:'backwards'}));
    }else if(el.matches('.case-tile')){
      show(el,0,18);const img=$('.case-art img',el);if(img)animations.push(move(img,[{scale:1.04},{scale:1}],{duration:840,delay,fill:'backwards'}));
    }else show(el,0,el.matches('h1,h2,.panel-title,.headrow,.folio-heading')?20:25);
    running.set(el,animations);
    if(el.matches('.results2 .metric-line a'))count(el,delay+60);
  }
  if(canAnimate&&'IntersectionObserver' in window){
    const nodes=new Set();const add=selector=>all(selector).forEach(el=>nodes.add(el));
    add('.page-directions .direction-card');
    add('.work-cover h1,.work-cover p,.work-cover figure,.results2>h2,.results2 .metric-line a,.results2 .definition,.folio-heading,#selected>h2,.case-tile,#collection .headrow,#collection .collection-card,#collection .text-link');
    add('.portrait-page h1,.portrait-page b,.portrait-page p,.portrait-page .portrait,.biography>section:not(#about)>.panel-title,.skill-family,.biography #experience blockquote,.chronicle article,.campus .school-list article,#insights .thought,.journal-links .note-entry,.manifesto');
    add('.page-detail #projects > .chapter > :is(h2,h3,p,.lead,.visual,.decide,.public-shelf,.more-read,.field-figure,.work-sample)');
    add('.page-detail .chapter .notes-grid,.page-detail .chapter .ideas,.page-detail .chapter .release-loop');
    add('.page-cases .two-col article section,.page-cases .case-public,.direction-bottom .direction-step,.case-bottom .case-step,.archive-heading h1,.archive-heading .kicker,.archive-heading p');
    add('.frontispiece .synopsis h1,.frontispiece .synopsis p,.frontispiece .headline-facts,.frontispiece figure,.essay .issue>img,.essay .issue h1,.essay .issue p,.essay .issue .evidence-link');
    all('.work-cover figure,.portrait-page .portrait,.frontispiece figure,.essay .issue>img').forEach(el=>covers.add(el));
    const grouped=matchMedia('(min-width:900px) and (min-height:620px) and (prefers-reduced-motion:no-preference)');
    const observed=new Set();
    const entry=new IntersectionObserver(entries=>{
      const incoming=entries.filter(e=>e.isIntersecting&&armed.has(e.target)).sort((a,b)=>a.boundingClientRect.top-b.boundingClientRect.top||a.boundingClientRect.left-b.boundingClientRect.left);
      incoming.forEach((e,i)=>appear(e.target,Math.min(i,4)*55));
    },{rootMargin:'0px 0px -18px 0px',threshold:.06});
    const exit=new IntersectionObserver(entries=>entries.forEach(e=>{
      if(!e.isIntersecting){cancel(e.target);armed.add(e.target);all('[data-count]',e.target).forEach(label=>counts.get(label)?.());}
    }),{rootMargin:'100px 0px 100px 0px',threshold:0});
    function setup(){
      for(const el of observed){entry.unobserve(el);exit.unobserve(el);cancel(el)}observed.clear();
      const current=new Set(nodes);all(grouped.matches?'.folio-stage,.approach':'.folio-row,.approach > li').forEach(el=>current.add(el));
      for(const el of current){
        if([...current].some(parent=>parent!==el&&parent.contains(el)))continue;
        armed.add(el);observed.add(el);entry.observe(el);exit.observe(el);
      }
    }
    setup();grouped.addEventListener?.('change',setup);
    calm.addEventListener?.('change',()=>{if(calm.matches){for(const el of observed){cancel(el);all('[data-count]',el).forEach(label=>counts.get(label)?.());}}else setup()});
    window.addEventListener('pageshow',e=>{if(e.persisted)setup()});
    document.addEventListener('focusin',e=>{for(const el of observed)if(el.contains(e.target)){cancel(el);armed.delete(el)}});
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
      shown.forEach(el=>move(el,[{opacity:.08,translate:'0 18px'},{opacity:1,translate:'0 0'}],{duration:530,fill:'backwards'}));
    });
    all('[data-choice-panel],.switch-body,[data-experiment-panel]').forEach(el=>panelObserver.observe(el,{attributes:true,attributeFilter:['hidden']}));
  }
})();
