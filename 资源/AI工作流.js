/* Progressive enhancement: real tabs, illustrative change-impact demo, reversible reveals. */
(() => {
 'use strict';
 const root=document.querySelector('.ai-lab'); if(!root)return;
 const calm=matchMedia('(prefers-reduced-motion: reduce)');
 const ease='cubic-bezier(.22,1,.36,1)';
 const motion=(el,frames,options)=>{if(calm.matches||!el.animate)return;el.animate(frames,{easing:ease,...options})};
 const library=root.querySelector('.lab-library');
 const tabs=[...library.querySelectorAll('[role=tab]')],panels=tabs.map(t=>document.getElementById(t.getAttribute('aria-controls')));
 let active=-1;
 function select(i,animate=true){if(i===active||i<0||i>=tabs.length)return;active=i;tabs.forEach((t,j)=>{t.setAttribute('aria-selected',String(i===j));t.tabIndex=i===j?0:-1;panels[j].hidden=i!==j});if(animate){panels[i].getAnimations().forEach(a=>a.cancel());motion(panels[i],[{opacity:.1,translate:'0 12px'},{opacity:1,translate:'0 0'}],{duration:420})}}
 library.classList.add('is-enhanced');select(0,false);
 tabs.forEach((t,i)=>{t.addEventListener('click',()=>select(i));t.addEventListener('keydown',e=>{let n=i;if(['ArrowRight','ArrowDown'].includes(e.key))n=(i+1)%tabs.length;else if(['ArrowLeft','ArrowUp'].includes(e.key))n=(i+tabs.length-1)%tabs.length;else if(e.key==='Home')n=0;else if(e.key==='End')n=tabs.length-1;else return;e.preventDefault();select(n);tabs[n].focus({preventScroll:true})})});
 const demo=root.querySelector('.lab-demo'),buttons=[...demo.querySelectorAll('[data-lab-state]')];let state='base';
 buttons.forEach(b=>b.addEventListener('click',()=>{const next=b.dataset.labState;if(next===state)return;state=next;buttons.forEach(x=>x.setAttribute('aria-pressed',String(x.dataset.labState===state)));demo.querySelectorAll('[data-state]').forEach(x=>x.hidden=x.dataset.state!==state);demo.querySelectorAll('.lab-impact-row').forEach((x,i)=>{x.getAnimations().forEach(a=>a.cancel());motion(x,[{opacity:.2,translate:'0 7px'},{opacity:1,translate:'0 0'}],{duration:380,delay:i*35,fill:'backwards'})})}));
 if('IntersectionObserver'in window){const nodes=[...root.querySelectorAll('[data-lab-reveal]')],armed=new WeakSet(nodes),running=new WeakMap();const entry=new IntersectionObserver(es=>{let n=0;es.filter(e=>e.isIntersecting&&armed.has(e.target)).forEach(e=>{const x=e.target;armed.delete(x);if(calm.matches||!x.animate)return;const a=x.animate([{opacity:.12,translate:'0 20px'},{opacity:1,translate:'0 0'}],{duration:580,delay:Math.min(n++,4)*65,fill:'backwards',easing:ease});running.set(x,a)})},{threshold:.05});const exit=new IntersectionObserver(es=>es.forEach(e=>{if(!e.isIntersecting){running.get(e.target)?.cancel();armed.add(e.target)}}),{rootMargin:'90px 0px',threshold:0});nodes.forEach(n=>{entry.observe(n);exit.observe(n)});root.addEventListener('focusin',e=>{for(const n of nodes)if(n.contains(e.target)){running.get(n)?.cancel();armed.delete(n)}});calm.addEventListener?.('change',()=>{if(calm.matches)nodes.forEach(n=>running.get(n)?.cancel())});}
 const links=[...root.querySelectorAll('.lab-nav a')],sections=links.map(a=>root.querySelector(a.getAttribute('href')));let pending=false;
 function highlight(){pending=false;let ix=0;const top=(document.querySelector('.mast')?.offsetHeight||65)+125;sections.forEach((s,i)=>{if(s&&s.getBoundingClientRect().top<=top)ix=i});links.forEach((a,i)=>{a.classList.toggle('is-current',i===ix);if(i===ix)a.setAttribute('aria-current','location');else a.removeAttribute('aria-current')})}
 window.addEventListener('scroll',()=>{if(!pending){pending=true;requestAnimationFrame(highlight)}},{passive:true});highlight();
})();
