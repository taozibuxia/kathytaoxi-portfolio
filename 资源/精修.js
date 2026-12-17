/* Main-page choreography: one greeting, then a reversible native-scroll folio. */
(() => {
  'use strict';
  const calm=matchMedia('(prefers-reduced-motion: reduce)');
  const ease='cubic-bezier(.22,1,.36,1)';
  const home=document.querySelector('.coastal-home');
  if(home){
    const prefix=document.documentElement.lang==='en'?'en-':'';
    const slug=location.hash.slice(1);
    if(slug&&['about','profile','skills','experience','education-history','value','insights','notes'].includes(slug)){location.replace(prefix+'about.html#'+(slug==='profile'?'about':slug));return;}
    if(slug&&(['work','results','selected','collection'].includes(slug)||slug.startsWith('gallery-'))){location.replace(prefix+'work.html#'+slug);return;}
    // The artwork stays full-bleed. Entrance is cinematic, never a loading screen.
    function arrival(){
      if(calm.matches||!Element.prototype.animate)return;
      const art=home.querySelector('.home-art img');
      art.animate([{transform:'scale(1.065)'},{transform:'scale(1)'}],{duration:1550,easing:ease});
      const parts=[home.querySelector('.home-mast'),home.querySelector('.home-prefix'),home.querySelector('.home-name'),home.querySelector('.home-slogan'),...home.querySelectorAll('.home-links a')];
      parts.forEach((el,i)=>el.animate([{opacity:0,translate:'0 '+(i===0?'-10':'25')+'px'},{opacity:1,translate:'0 0'}],{duration:680,delay:70+i*120,easing:ease,fill:'backwards'}));
    }
    arrival();window.addEventListener('pageshow',e=>{if(e.persisted)arrival()});
  }
  const track=document.querySelector('.folio-track');if(!track)return;
  const stage=track.querySelector('.folio-stage'),rows=[...track.querySelectorAll('.folio-row')],scenes=[...track.querySelectorAll('.folio-scene')];
  if(!rows.length||rows.length!==scenes.length)return;
  const mast=document.querySelector('.mast'),desktop=matchMedia('(min-width:900px) and (min-height:620px) and (prefers-reduced-motion:no-preference)');
  let current=-1,frame=0,hover=-1,hoverTimer=0,manual=-1,manualTimer=0,lastScroll=0,lastPointer=null;
  const clamp=(n,lo,hi)=>Math.min(hi,Math.max(lo,n));
  const topOffset=()=>parseFloat(track.style.getPropertyValue('--pin-top'))||(mast?.offsetHeight||72)+24;
  const travel=()=>Math.max(1,track.offsetHeight-stage.offsetHeight);
  const startY=()=>scrollY+track.getBoundingClientRect().top-topOffset();
  function select(i){
    i=clamp(i,0,rows.length-1);if(i===current)return;const previous=current;current=i;
    track.dataset.active=String(i);track.dataset.palette=rows[i].dataset.palette;
    rows.forEach((row,n)=>{const on=i===n;row.classList.toggle('is-active',on);row.querySelector('.folio-pick').toggleAttribute('data-preview-active',on);scenes[n].classList.toggle('is-active',on);scenes[n].setAttribute('aria-hidden',String(!on));});
    // Crossfade the previous painting while the incoming image sweeps into place.
    if(previous>=0&&desktop.matches&&!track.classList.contains('is-leaving')&&Element.prototype.animate){
      const scene=scenes[i],image=scene.querySelector('img'),caption=scene.querySelector('figcaption');
      [image,caption].forEach(el=>el.getAnimations().forEach(a=>{if(a.id==='folio-switch')a.cancel()}));
      const motion=image.animate([{clipPath:'inset(0 '+(i>previous?'100% 0 0':'0 0 100%')+')',transform:'scale(1.085)',opacity:.5},{clipPath:'inset(0 0 0 0)',transform:'scale(1)',opacity:1}],{duration:650,easing:ease,fill:'backwards'});motion.id='folio-switch';
      const cap=caption.animate([{opacity:0,translate:'0 24px'},{opacity:1,translate:'0 0'}],{duration:570,delay:120,easing:ease,fill:'backwards'});cap.id='folio-switch';
    }
  }
  function paint(){frame=0;if(!desktop.matches||manual>=0||hover>=0)return;const progress=clamp((scrollY-startY())/travel(),0,1);select(Math.min(rows.length-1,Math.floor(progress*5.25)));track.classList.toggle('is-ending',progress>=.83);}
  function request(){if(!frame)frame=requestAnimationFrame(paint)}
  function clearHover(){hover=-1;clearTimeout(hoverTimer)}
  function clearManual(){manual=-1;clearTimeout(manualTimer)}
  function layout(){
    if(desktop.matches){
      const header=mast?.offsetHeight||72,available=innerHeight-header-48,ideal=Math.min(document.body.classList.contains("page-directions")?560:650,Math.max(385,stage.clientWidth*.49)),height=Math.min(available,ideal);
      track.style.setProperty('--stage-h',height+'px');track.style.setProperty('--pin-top',Math.round(header+(innerHeight-header-height)/2)+'px');
      // Five comfortable reading intervals without scroll snapping or intercepting wheel events.
      track.style.setProperty('--travel',clamp(Math.round(innerHeight*1.18),820,1220)+'px');track.classList.add('is-ready');
    }else{track.classList.remove('is-ready');['--stage-h','--pin-top','--travel'].forEach(k=>track.style.removeProperty(k));}
    request();
  }
  function locate(i){
    select(i);if(!desktop.matches)return;
    clearHover();clearManual();manual=i;
    window.scrollTo({top:Math.max(0,startY()+travel()*(i+.5)/5.25),behavior:'instant'});
    manualTimer=setTimeout(()=>{clearManual();request()},120);
  }
  // Shared-transition code can activate exactly the artwork associated with a clicked link.
  window.kathyFolio={select,locate,get current(){return current},get desktop(){return desktop.matches}};
  rows.forEach((row,i)=>{
    row.addEventListener('pointermove',e=>{if(!desktop.matches||e.pointerType!=='mouse'||manual>=0||performance.now()-lastScroll<150)return;const pos=[e.clientX,e.clientY];if(lastPointer&&pos[0]===lastPointer[0]&&pos[1]===lastPointer[1])return;lastPointer=pos;if(hover===i||current===i)return;clearTimeout(hoverTimer);hoverTimer=setTimeout(()=>{hover=i;select(i)},45)});
    row.addEventListener('pointerleave',()=>clearTimeout(hoverTimer));
    row.addEventListener('focusin',()=>{if(desktop.matches){hover=i;select(i)}});
    // Links remain ordinary navigational anchors. The arrows are pointer shortcuts.
    row.addEventListener('pointerdown',e=>{if(desktop.matches&&e.button===0&&e.target.closest('a')){clearHover();hover=i;select(i)}});
    row.querySelector('.folio-pick').addEventListener('keydown',e=>{
      if(!['ArrowDown','ArrowUp','Home','End'].includes(e.key)||!desktop.matches)return;
      e.preventDefault();const next=e.key==='Home'?0:e.key==='End'?rows.length-1:clamp(i+(e.key==='ArrowDown'?1:-1),0,rows.length-1);rows[next].querySelector('.folio-pick').focus({preventScroll:true});locate(next);
    });
  });
  stage.addEventListener('pointerleave',()=>{clearHover();request()});stage.addEventListener('focusout',e=>{if(!stage.contains(e.relatedTarget)){clearHover();request()}});
  window.addEventListener('scroll',()=>{lastScroll=performance.now();clearHover();request()},{passive:true});
  ['wheel','touchstart'].forEach(t=>window.addEventListener(t,()=>{clearManual();clearHover();request()},{passive:true}));
  window.addEventListener('keydown',e=>{if(['PageDown','PageUp','ArrowDown','ArrowUp','Home','End',' '].includes(e.key)&&!e.target.closest('.folio-pick')){clearManual();clearHover();request()}});
  window.addEventListener('resize',layout,{passive:true});desktop.addEventListener?.('change',layout);
  function hashSelect(){const i=rows.findIndex(r=>location.hash==='#'+r.id);if(i>=0){if(desktop.matches)locate(i);else select(i)}}
  select(0);layout();
  if(location.hash.startsWith('#gallery-'))hashSelect();
  window.addEventListener('hashchange',hashSelect);window.addEventListener('pageshow',()=>{layout();if(location.hash.startsWith('#gallery-'))hashSelect();else request()});
})();
