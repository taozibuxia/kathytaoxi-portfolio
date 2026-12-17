/* Disclosure navigation: regular links remain real links, including keyboard and touch. */
(()=>{
 const group=document.querySelector('.work-nav-group');if(!group)return;
 const trigger=group.querySelector('.work-nav-toggle'),panel=group.querySelector('.work-subnav'),nav=document.querySelector('#primary');
 const links=[...panel.querySelectorAll('a')];const wide=matchMedia('(min-width:701px) and (hover:hover) and (pointer:fine)');
 let timer=0,hoverOpened=false,suppressHover=false;
 function open(hover=false){clearTimeout(timer);hoverOpened=hover;panel.hidden=false;trigger.setAttribute('aria-expanded','true');group.classList.add('is-open')}
 function close(focus=false){if(focus)suppressHover=true;clearTimeout(timer);hoverOpened=false;panel.hidden=true;trigger.setAttribute('aria-expanded','false');group.classList.remove('is-open');if(focus)trigger.focus()}
 close();
 trigger.addEventListener('click',()=>{if(panel.hidden)open();else if(hoverOpened){hoverOpened=false;open()}else close()});
 group.addEventListener('pointerenter',e=>{if(wide.matches&&e.pointerType==='mouse'&&!suppressHover){clearTimeout(timer);if(panel.hidden)open(true)}});
 group.addEventListener('pointerleave',e=>{suppressHover=false;if(wide.matches&&e.pointerType==='mouse'&&!group.contains(document.activeElement))timer=setTimeout(()=>close(),160)});
 group.addEventListener('focusout',e=>{if(e.relatedTarget&&!group.contains(e.relatedTarget))close()});
 group.addEventListener('keydown',e=>{if(e.key==='Escape'&&!panel.hidden){e.preventDefault();e.stopPropagation();close(true);return}if(['ArrowDown','ArrowUp','Home','End'].includes(e.key)){e.preventDefault();if(panel.hidden)open();const i=links.indexOf(document.activeElement);links[e.key==='Home'?0:e.key==='End'?links.length-1:e.key==='ArrowUp'?(i<=0?links.length-1:i-1):(i+1)%links.length].focus()}});
 document.addEventListener('pointerdown',e=>{if(!group.contains(e.target))close()});
 new MutationObserver(()=>{if(!nav.classList.contains('open')&&matchMedia('(max-width:700px)').matches)close()}).observe(nav,{attributes:true,attributeFilter:['class']});
 window.addEventListener('pageshow',()=>close());wide.addEventListener?.('change',()=>close());
})();
