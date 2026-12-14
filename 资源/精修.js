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
    let played=false;try{played=sessionStorage.getItem('kathy:intro:v31')==='yes';}catch(_){}
    if(!played&&!calm.matches&&Element.prototype.animate){
      const name=home.querySelector('.home-greeting'),art=home.querySelector('.home-art'),message=home.querySelector('.home-message'),mast=home.querySelector('.home-mast');
      const r=name.getBoundingClientRect();
      const maxW=Math.min(innerWidth*.86,1190),maxH=innerHeight*.55;
      const scale=Math.max(1,Math.min(maxW/Math.max(1,r.width),maxH/Math.max(1,r.height),3.6));
      const x=(innerWidth-r.width*scale)/2-r.left,y=(innerHeight-r.height*scale)/2-r.top;
      const start=`translate(${x}px,${y}px) scale(${scale})`;
      const animations=[
        name.animate([{transform:start,offset:0},{transform:start,offset:.26},{transform:'none',offset:1}],{duration:1470,easing:ease,fill:'both'}),
        art.animate([{opacity:0,clipPath:'inset(0 100% 0 0)'},{opacity:1,clipPath:'inset(0 0 0 0)'}],{duration:900,delay:720,easing:ease,fill:'both'}),
        message.animate([{opacity:0,transform:'translateY(16px)'},{opacity:1,transform:'none'}],{duration:690,delay:1100,easing:ease,fill:'both'}),
        mast.animate([{opacity:0},{opacity:1}],{duration:470,delay:930,easing:ease,fill:'both'})
      ];
      let done=false;
      const settle=()=>{if(done)return;done=true;animations.forEach(a=>a.cancel());try{sessionStorage.setItem('kathy:intro:v31','yes')}catch(_){};document.removeEventListener('pointerdown',settle);document.removeEventListener('keydown',settle);window.removeEventListener('resize',settle);calm.removeEventListener?.('change',settle)};
      animations[2].finished.then(settle,()=>{});
      document.addEventListener('pointerdown',settle,{once:true});document.addEventListener('keydown',settle,{once:true});window.addEventListener('resize',settle,{once:true});calm.addEventListener?.('change',settle,{once:true});
    }
  }
  const track=document.querySelector('.folio-track');if(!track)return;
  const stage=track.querySelector('.folio-stage'),rows=[...track.querySelectorAll('.folio-row')],scenes=[...track.querySelectorAll('.folio-scene')];
  if(!rows.length||rows.length!==scenes.length)return;
  const mast=document.querySelector('.mast'),desktop=matchMedia('(min-width:900px) and (min-height:620px) and (prefers-reduced-motion:no-preference)');
  let current=-1,frame=0,hover=-1,hoverTimer=0,manual=-1,manualTimer=0;
  const clamp=(n,lo,hi)=>Math.min(hi,Math.max(lo,n));
  const topOffset=()=>parseFloat(track.style.getPropertyValue('--pin-top'))||(mast?.offsetHeight||72)+24;
  const travel=()=>Math.max(1,track.offsetHeight-stage.offsetHeight);
  const startY=()=>scrollY+track.getBoundingClientRect().top-topOffset();
  function select(i){
    i=clamp(i,0,rows.length-1);if(i===current)return;current=i;
    rows.forEach((row,n)=>{const on=i===n;row.classList.toggle('is-active',on);row.querySelector('.folio-pick').toggleAttribute('data-preview-active',on);scenes[n].classList.toggle('is-active',on);scenes[n].setAttribute('aria-hidden',String(!on));scenes[n].querySelector('a').tabIndex=on&&desktop.matches?0:-1;});
  }
  function paint(){frame=0;if(!desktop.matches||manual>=0||hover>=0)return;const progress=clamp((scrollY-startY())/travel(),0,1);select(Math.min(rows.length-1,Math.floor(progress*rows.length)));}
  function request(){if(!frame)frame=requestAnimationFrame(paint)}
  function clearHover(){hover=-1;clearTimeout(hoverTimer)}
  function clearManual(){manual=-1;clearTimeout(manualTimer)}
  function layout(){
    if(desktop.matches){
      const header=mast?.offsetHeight||72,available=innerHeight-header-48,ideal=Math.min(650,Math.max(385,stage.clientWidth*.49)),height=Math.min(available,ideal);
      track.style.setProperty('--stage-h',height+'px');track.style.setProperty('--pin-top',Math.round(header+(innerHeight-header-height)/2)+'px');
      // Five comfortable reading intervals without scroll snapping or intercepting wheel events.
      track.style.setProperty('--travel',clamp(Math.round(innerHeight*1.48),1050,1500)+'px');track.classList.add('is-ready');
    }else{track.classList.remove('is-ready');['--stage-h','--pin-top','--travel'].forEach(k=>track.style.removeProperty(k));}
    scenes.forEach((scene,i)=>scene.querySelector('a').tabIndex=desktop.matches&&i===current?0:-1);
    request();
  }
  function locate(i){
    select(i);if(!desktop.matches)return;
    clearHover();clearManual();manual=i;
    window.scrollTo({top:Math.max(0,startY()+travel()*(i+.5)/rows.length),behavior:'instant'});
    manualTimer=setTimeout(()=>{clearManual();request()},120);
  }
  // Shared-transition code can activate exactly the artwork associated with a clicked link.
  window.kathyFolio={select,locate,get current(){return current},get desktop(){return desktop.matches}};
  rows.forEach((row,i)=>{
    row.addEventListener('pointerenter',e=>{if(!desktop.matches||e.pointerType!=='mouse'||manual>=0)return;clearTimeout(hoverTimer);hoverTimer=setTimeout(()=>{hover=i;select(i)},65)});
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
  window.addEventListener('scroll',()=>{clearHover();request()},{passive:true});
  ['wheel','touchstart'].forEach(t=>window.addEventListener(t,()=>{clearManual();clearHover();request()},{passive:true}));
  window.addEventListener('keydown',e=>{if(['PageDown','PageUp','ArrowDown','ArrowUp','Home','End',' '].includes(e.key)&&!e.target.closest('.folio-pick')){clearManual();clearHover();request()}});
  window.addEventListener('resize',layout,{passive:true});desktop.addEventListener?.('change',layout);
  function hashSelect(){const i=rows.findIndex(r=>location.hash==='#'+r.id);if(i>=0){if(desktop.matches)locate(i);else select(i)}}
  select(0);layout();
  if(location.hash.startsWith('#gallery-'))hashSelect();
  window.addEventListener('hashchange',hashSelect);window.addEventListener('pageshow',()=>{layout();if(location.hash.startsWith('#gallery-'))hashSelect();else request()});
})();
