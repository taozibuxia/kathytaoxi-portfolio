(()=>{
 const calm=matchMedia('(prefers-reduced-motion:reduce)');
 const mast=document.querySelector('.mast');
 if(mast) new ResizeObserver(()=>document.documentElement.style.setProperty('--mast-height',mast.offsetHeight+'px')).observe(mast);
 const catalog=document.querySelector('.catalog');
 if(catalog){
   const animate=()=>{
     if(calm.matches)return;
     [...catalog.children].filter(el=>!el.hidden).slice(0,9).forEach((el,i)=>{
       el.getAnimations().forEach(a=>a.cancel());
       el.animate([{opacity:.15,translate:'0 10px'},{opacity:1,translate:'0'}],{duration:265,delay:i*20,easing:'cubic-bezier(.23,1,.32,1)',fill:'backwards'});
     })
   };
   document.querySelector('.type-pills').addEventListener('click',e=>{if(e.target.closest('button')&&e.detail)animate()});
   document.getElementById('area').addEventListener('change',animate);
 }
})();
