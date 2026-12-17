/* Cross-document shared-art transitions. This script registers before pagereveal.
   It changes no routes: native links, back/forward and direct URLs still work. */
(() => {
  'use strict';
  const calm=matchMedia('(prefers-reduced-motion: reduce)');
  const workKeys=['promotion','launch','education','revenue','ecosystem'];
  const caseKeys=['case-launch','case-pay','case-guide','read-demo','read-mcp','ai-workflow'];
  const basename=url=>{try{return new URL(url,location.href).pathname.split('/').pop().replace(/^en-/,'').replace(/\.html$/,'')||'index'}catch(_){return ''}};
  const visible=el=>!!el&&el.getClientRects().length>0&&getComputedStyle(el).visibility!=='hidden';
  const onScreen=el=>{if(!visible(el))return false;const r=el.getBoundingClientRect();return r.width>0&&r.height>0&&r.bottom>0&&r.right>0&&r.top<innerHeight&&r.left<innerWidth};
  let clicked=null,assigned=null;
  const indexKeys=['work','directions','cases'];
  const isIndex=key=>indexKeys.includes(key);
  function isWork(url){return isIndex(basename(url))}
  function anchorKey(url){try{return new URL(url,location.href).hash.replace('#gallery-','')}catch(_){return ''}}
  function galleryArt(key,activate=true){
    const i=workKeys.indexOf(key);if(i<0)return null;
    const listArt=document.querySelector(`.direction-card img[data-art-key="${key}"]`);if(listArt)return listArt;
    if(activate)window.kathyFolio?.select(i);
    const scene=document.querySelector(`.folio-scene[data-scene="${i}"] img`),thumb=document.querySelector(`.folio-thumb[data-art-key="${key}"]`);
    // Desktop shares the active full painting; mobile shares its row thumbnail.
    return visible(document.querySelector('.folio-art'))&&scene?scene:thumb;
  }
  function cardArt(key){return document.querySelector(`.case-tile img[data-case-art="${key}"]`)}
  function hero(){return document.querySelector('[data-share-hero]')}
  function candidateForLink(link,key){
    if(isWork(location.href))return workKeys.includes(key)?galleryArt(key):cardArt(key);
    const child=link?.querySelector('img');if(child)return child;
    const h=hero();if(h&&h.dataset.shareHero===key)return h;
    return null;
  }
  function setName(el,transition){
    if(!onScreen(el))return;
    if(assigned&&assigned!==el)assigned.style.viewTransitionName='';
    assigned=el;el.style.viewTransitionName='kathy-shared-art';
    const clean=()=>{if(el.style.viewTransitionName==='kathy-shared-art')el.style.viewTransitionName='';if(assigned===el)assigned=null;};
    transition.finished.then(clean,clean);
  }
  // Normal navigation leaves a small fallback hint only for a matching artwork.
  document.addEventListener('click',e=>{
    const a=e.target.closest?.('a[href]');if(!a||e.defaultPrevented||e.button!==0||e.ctrlKey||e.metaKey||e.altKey||e.shiftKey||a.target==='_blank'||a.hasAttribute('download')||calm.matches)return;
    let target;try{target=new URL(a.href,location.href)}catch(_){return}
    if(target.origin!==location.origin||target.pathname===location.pathname)return;
    const key=basename(target.href);if(![...workKeys,...caseKeys,...indexKeys].includes(key))return;
    const h=hero();
    // Links into a specific subsection should behave as normal reading navigation.
    if(target.hash&&!isWork(target.href))return;
    if(isWork(location.href)&&!a.hasAttribute('data-shared-link'))return;
    if(isWork(location.href)&&workKeys.includes(key)){document.querySelector('.folio-track')?.classList.add('is-leaving');window.kathyFolio?.select(workKeys.indexOf(key));}
    const el=isWork(target.href)?h:candidateForLink(a,key);
    clicked={link:a,key,el,target:target.href};
    if(onScreen(el)){
      const r=el.getBoundingClientRect();
      if(r.width>0&&r.height>0&&r.bottom>0&&r.top<innerHeight){
        try{sessionStorage.setItem('kathy:shared:v31',JSON.stringify({target:target.pathname,source:location.pathname,key:isIndex(key)?h?.dataset.shareHero:key,rect:{x:r.x,y:r.y,w:r.width,h:r.height},at:Date.now(),vw:innerWidth,vh:innerHeight}))}catch(_){}
      }
    }
  },true);
  window.addEventListener('pageswap',e=>{
    if(!e.viewTransition||calm.matches)return;
    const destination=e.activation?.entry?.url||clicked?.target;if(!destination)return;
    const key=basename(destination),current=basename(location.href);
    let el=null;
    if(isIndex(current)){
      if(clicked?.key===key)el=clicked.el;
      else if(e.activation?.navigationType==='traverse')el=workKeys.includes(key)?galleryArt(key):caseKeys.includes(key)?cardArt(key):null;
    }else if(isIndex(key))el=hero();
    else if(clicked?.key===key)el=clicked.el;
    if(el)setName(el,e.viewTransition);
  });
  let nativeArrival=false;
  window.addEventListener('pagereveal',e=>{
    if(!e.viewTransition||calm.matches)return;
    nativeArrival=true;
    const from=window.navigation?.activation?.from?.url||document.referrer;
    const previous=basename(from),here=basename(location.href);
    let hint=null;try{hint=JSON.parse(sessionStorage.getItem('kathy:shared:v31')||'null')}catch(_){}
    const matching=hint&&hint.target===location.pathname&&Date.now()-hint.at<4500;
    let el=null;
    if(isIndex(here)){
      const hash=anchorKey(location.href),key=workKeys.includes(hash)?hash:previous;
      if(workKeys.includes(key)){
        // The gallery's normal hash handling locates the selected scene; do it before the snapshot.
        if(location.hash.startsWith('#gallery-'))window.kathyFolio?.locate(workKeys.indexOf(key));
        el=galleryArt(key);
      }else if(caseKeys.includes(key))el=cardArt(key);
    }else if(!location.hash&&[...workKeys,...caseKeys].includes(here)&&(matching||window.navigation?.activation?.navigationType==='traverse'&&isIndex(previous)))el=hero();
    if(el)setName(el,e.viewTransition);
    try{sessionStorage.removeItem('kathy:shared:v31')}catch(_){}
  });
  // File previews and browsers without cross-document transitions retain a lightweight FLIP-style
  // image arrival when storage is available. Ordinary navigation is always the final fallback.
  function fallback(){
    if(calm.matches||!Element.prototype.animate)return;
    let hint;try{hint=JSON.parse(sessionStorage.getItem('kathy:shared:v31')||'null');sessionStorage.removeItem('kathy:shared:v31')}catch(_){return}
    if(nativeArrival||!hint||hint.target!==location.pathname||Date.now()-hint.at>4500||Math.abs(innerWidth-hint.vw)>50||Math.abs(innerHeight-hint.vh)>80)return;
    const here=basename(location.href);const dest=isIndex(here)?(workKeys.includes(hint.key)?galleryArt(hint.key):cardArt(hint.key)):hero();
    if(!visible(dest)||!isIndex(here)&&dest.dataset.shareHero!==hint.key)return;
    const end=dest.getBoundingClientRect(),start=hint.rect;if(end.width<1||end.height<1||end.bottom<0||end.top>innerHeight||!start.w||!start.h)return;
    const ghost=dest.cloneNode();ghost.removeAttribute('id');ghost.removeAttribute('data-share-hero');ghost.setAttribute('aria-hidden','true');
    Object.assign(ghost.style,{position:'fixed',left:end.left+'px',top:end.top+'px',width:end.width+'px',height:end.height+'px',maxWidth:'none',maxHeight:'none',margin:'0',objectFit:'cover',borderRadius:'7px',transformOrigin:'0 0',zIndex:'999',pointerEvents:'none',opacity:'1'});
    document.body.append(ghost);const before=dest.style.visibility;dest.style.visibility='hidden';
    const anim=ghost.animate([{transform:`translate(${start.x-end.left}px,${start.y-end.top}px) scale(${start.w/end.width},${start.h/end.height})`},{transform:'none'}],{duration:660,easing:'cubic-bezier(.22,1,.36,1)',fill:'both'});
    const clean=()=>{dest.style.visibility=before;ghost.remove()};anim.finished.then(clean,clean);
    window.addEventListener('scroll',()=>anim.finish(),{once:true,passive:true});
  }
  window.addEventListener('pageshow',()=>{document.querySelector('.folio-track')?.classList.remove('is-leaving');clicked=null});
  document.addEventListener('DOMContentLoaded',()=>requestAnimationFrame(()=>requestAnimationFrame(fallback)),{once:true});
})();
