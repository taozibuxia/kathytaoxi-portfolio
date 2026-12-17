(() => {
  "use strict";
  const en=document.documentElement.lang==="en";
  if (document.querySelector(".seascape")) {
    const part = location.hash.slice(1);
    const bio = ["profile","about","education-history","strengths","experience","method","skills"];
    if (bio.includes(part)) location.replace((en?"en-about.html":"about.html") + (part === "profile" ? "" : location.hash));
    if (["results","work","collection"].includes(part) || part.startsWith("gallery-")) {
      location.replace((en?"en-work.html":"work.html") + location.hash);
    }
    return;
  }
  const menu = document.querySelector(".menu");
  const nav = document.querySelector("#primary");
  function closeMenu() {
    nav.classList.remove("open");
    menu.setAttribute("aria-expanded", "false");
  }
  menu.addEventListener("click", () => {
    menu.setAttribute("aria-expanded", String(nav.classList.toggle("open")));
  });
  nav.addEventListener("click", (event) => { if (event.target.closest("a[href]")) closeMenu(); });
  document.addEventListener("keydown", (event) => {
    if (event.key === "Escape" && nav.classList.contains("open")) {
      closeMenu();
      menu.focus();
    }
  });
  document.addEventListener("click", (event) => {
    if (!event.target.closest(".mast")) closeMenu();
  });
  const progress = document.querySelector(".read-progress");
  let frame = 0;
  function paintHeader() {
    frame = 0;
    document.body.classList.toggle("scrolled", scrollY > 5);
    const range = document.documentElement.scrollHeight - innerHeight;
    progress.style.setProperty("--read", range > 0 ? Math.min(1, Math.max(0,scrollY/range)) : 0);
  }
  function requestHeader() {
    if (!frame) frame = requestAnimationFrame(paintHeader);
  }
  paintHeader();
  window.addEventListener("scroll", requestHeader, {passive:true});
  window.addEventListener("resize", requestHeader);
  if (window.ResizeObserver) new ResizeObserver(requestHeader).observe(document.body);

  const search = document.getElementById("search");
  if (search) {
    const area = document.getElementById("area");
    const buttons = [...document.querySelectorAll("[data-type]")];
    const entries = [...document.querySelectorAll(".catalog li")];
    const clear = document.getElementById("clear-filter");
    let kind = new URLSearchParams(location.search).get("type") || "全部"; if(!buttons.some(b=>b.dataset.type===kind))kind="全部";
    const requested = new URLSearchParams(location.search).get("area");
    search.value=new URLSearchParams(location.search).get("q")||"";
    if ([...area.options].some((o) => o.value === requested))
      area.value = requested;
    function filter() {
      const query = search.value.trim().toLocaleLowerCase();
      let count = 0;
      entries.forEach((li) => {
        const show =
          (kind === "全部" || li.dataset.kind === kind) &&
          (!area.value || li.dataset.areas.split(" ").includes(area.value)) &&
          (!query || ((li.dataset.keywords||li.textContent)+" "+li.dataset.kind+" "+(li.dataset.kind==="视频"?"Video":"")).toLocaleLowerCase().includes(query));
        li.hidden = !show;
        if (show) count++;
      });
      document.getElementById("matches").textContent = count
        ? en ? count + (count===1?" result":" results") : "共 " + count + " 个链接"
        : en ? "No matches. Try another search." : "没有找到匹配的公开资料。";
      clear.hidden = !(query || area.value || kind !== "全部");
      buttons.forEach((b) =>
        b.setAttribute("aria-pressed", String(b.dataset.type === kind)),
      );
    }
    buttons.forEach((b) =>
      b.addEventListener("click", () => {
        kind = b.dataset.type;
        filter();
      }),
    );
    area.addEventListener("change", filter);
    search.addEventListener("input", filter);
    clear.addEventListener("click", () => {
      kind = "全部";
      area.value = "";
      search.value = "";
      filter();
      search.focus();
    });
    filter();
  }
})();

(() => {
  "use strict";
  document.querySelectorAll("[data-explorer]").forEach((explorer) => {
    const controls = [...explorer.querySelectorAll("[data-choice]")];
    const panels = [...explorer.querySelectorAll("[data-choice-panel]")];
    function select(index, motion=false) {
      if (motion && !panels[index].hidden) return;
      controls.forEach((button, i) =>
        button.setAttribute("aria-pressed", String(i === index)),
      );
      panels.forEach((panel, i) => {
        panel.hidden = i !== index;
      });
      if (motion && !matchMedia("(prefers-reduced-motion: reduce)").matches) {
        panels[index].getAnimations().forEach(a=>a.cancel());
        panels[index].animate(
          [
            { opacity: 0.5, transform: "translateY(4px)" },
            { opacity: 1, transform: "translateY(0)" },
          ],
          { duration: 190, easing:"cubic-bezier(.23,1,.32,1)" },
        );
      }
    }
    controls.forEach((button, i) => {
      button.addEventListener("click", e => select(i,e.detail>0));
      button.addEventListener("keydown", (event) => {
        if (!["ArrowRight", "ArrowLeft", "Home", "End"].includes(event.key))
          return;
        event.preventDefault();
        let next =
          (i + (event.key === "ArrowLeft" ? -1 : 1) + controls.length) %
          controls.length;
        if (event.key === "Home") next = 0;
        if (event.key === "End") next = controls.length - 1;
        select(next);
        controls[next].focus();
      });
    });
    select(0);
  });
})();

(() => {
  const track = document.querySelector(".collection-track");
  if (!track) return;
  const controls = document.querySelector(".rail-controls");
  const previous = controls.querySelector('[data-step="-1"]');
  const next = controls.querySelector('[data-step="1"]');
  const playback = controls.querySelector(".rail-playback");
  const region = track.closest(".libband");
  const cards = [...track.children];
  const reduced = matchMedia("(prefers-reduced-motion: reduce)");
  function maxScroll() {
    return Math.max(0, track.scrollWidth - track.clientWidth);
  }
  function update() {
    previous.disabled = track.scrollLeft <= 2;
    next.disabled = track.scrollLeft >= maxScroll() - 2;
    controls.hidden = maxScroll() < 3;
    if (playback) playback.disabled = maxScroll() < 3;
  }
  function slide(direction) {
    const start = track.getBoundingClientRect().left;
    const positions = cards.map(
      (card) => card.getBoundingClientRect().left - start + track.scrollLeft,
    );
    const left =
      direction > 0
        ? (positions.find((x) => x > track.scrollLeft + 3) ?? maxScroll())
        : (positions.reverse().find((x) => x < track.scrollLeft - 3) ?? 0);
    track.scrollTo({
      left: Math.min(maxScroll(), Math.max(0, left)),
      behavior: reduced.matches ? "instant" : "smooth",
    });
  }
  // Native scrolling handles touch and trackpads. Mouse drags settle on the nearest work.
  let gesture = null;
  let ignoreClick = false;
  track.addEventListener("dragstart", event => event.preventDefault());
  track.addEventListener("pointerdown", event => {
    ignoreClick = false;
    if (event.pointerType !== "mouse" || event.button !== 0 || event.ctrlKey || event.metaKey) return;
    gesture = {id:event.pointerId, x:event.clientX, left:track.scrollLeft, dragging:false};
  });
  track.addEventListener("pointermove", event => {
    if (!gesture || gesture.id !== event.pointerId) return;
    const distance = gesture.x - event.clientX;
    if (!gesture.dragging) {
      if (Math.abs(distance) < 7) return;
      gesture.dragging = true;
      track.classList.add("dragging");
      track.setPointerCapture(event.pointerId);
    }
    track.scrollLeft = gesture.left + distance;
  });
  function finishDrag(event) {
    if (!gesture || gesture.id !== event.pointerId) return;
    const wasDragging = gesture.dragging;
    gesture = null;
    if (!wasDragging) return;
    ignoreClick = true;
    const left = track.scrollLeft;
    const origin = track.getBoundingClientRect().left;
    const positions = cards.map(card => Math.min(maxScroll(), left + card.getBoundingClientRect().left - origin));
    const nearest = positions.reduce((a,b) => Math.abs(a-left) <= Math.abs(b-left) ? a : b);
    if (track.hasPointerCapture(event.pointerId)) track.releasePointerCapture(event.pointerId);
    track.classList.remove("dragging");
    track.scrollTo({left:nearest,behavior:reduced.matches ? "instant" : "smooth"});
  }
  window.addEventListener("pointerup", finishDrag);
  window.addEventListener("pointercancel", finishDrag);
  track.addEventListener("click", event => {
    if (ignoreClick && event.detail) {
      event.preventDefault();
      ignoreClick = false;
    }
  }, true);
  let playing = !!playback && !reduced.matches;
  let inView = false;
  let hovering = false;
  let direction = 1;
  let timer;
  let delay = 3200;
  function spotlight() {
    const start = track.getBoundingClientRect().left;
    const first = cards.find(card => card.getBoundingClientRect().left >= start - 3);
    cards.forEach(card => card.classList.toggle("spotlight",card === first));
  }
  spotlight();
  track.addEventListener("scrollend",spotlight);
  function scheduleAdvance() {
    clearTimeout(timer);
    if (!playing || !inView || hovering || document.hidden || !maxScroll()) return;
    if (region.contains(document.activeElement) && document.activeElement.matches(":focus-visible")) return;
    timer = setTimeout(() => {
      delay = 3600;
      if (track.scrollLeft >= maxScroll() - 2) direction = -1;
      if (track.scrollLeft <= 2) direction = 1;
      slide(direction);
      scheduleAdvance();
    }, delay);
  }
  function setPlaying(value) {
    playing = value;
    if (!playback) { scheduleAdvance(); return; }
    playback.textContent = value ? "Ⅱ" : "▶";
    playback.setAttribute("aria-label", document.documentElement.lang==="en" ? (value?"Pause slideshow":"Play slideshow") : value ? "暂停自动轮播" : "播放自动轮播");
    playback.title = playback.getAttribute("aria-label");
    scheduleAdvance();
  }
  playback?.addEventListener("click", () => setPlaying(!playing));
  reduced.addEventListener("change", () => setPlaying(false));
  track.addEventListener("pointerenter", event => {
    hovering = event.pointerType === "mouse" || event.pointerType === "pen";
    scheduleAdvance();
  });
  track.addEventListener("pointerleave", () => {
    hovering = false;
    scheduleAdvance();
  });
  track.addEventListener("pointerdown", () => clearTimeout(timer));
  track.addEventListener("pointerup", scheduleAdvance);
  track.addEventListener("pointercancel",scheduleAdvance);
  region.addEventListener("focusin", scheduleAdvance);
  region.addEventListener("focusout", () => queueMicrotask(scheduleAdvance));
  track.addEventListener("scrollend", scheduleAdvance);
  document.addEventListener("visibilitychange", scheduleAdvance);
  if ("IntersectionObserver" in window) {
    new IntersectionObserver(([entry]) => {
      inView = entry.isIntersecting;
      scheduleAdvance();
    }, { threshold: 0.35 }).observe(track);
  }
  setPlaying(playing);
  previous.addEventListener("click", () => slide(-1));
  next.addEventListener("click", () => slide(1));
  track.addEventListener("scroll", update, { passive: true });
  track.addEventListener("keydown", (event) => {
    if (
      event.target !== track ||
      !["ArrowLeft", "ArrowRight"].includes(event.key)
    )
      return;
    event.preventDefault();
    slide(event.key === "ArrowRight" ? 1 : -1);
  });
  if (window.ResizeObserver) new ResizeObserver(update).observe(track);
  else window.addEventListener("resize", update);
  update();
})();

(() => {
  const rows = document.querySelectorAll(".metric-line:not(.results2 .metric-line)");
  if (!rows.length || !window.IntersectionObserver) return;
  const reduced = matchMedia("(prefers-reduced-motion: reduce)");
  const observer = new IntersectionObserver(entries => {
    for (const entry of entries) {
      if (!entry.isIntersecting) continue;
      observer.unobserve(entry.target);
      if (reduced.matches) continue;
      const values = [...entry.target.querySelectorAll("[data-count]")];
      const start = performance.now();
      function count(now) {
        let finished = true;
        values.forEach((label, index) => {
          const raw = label.dataset.count;
          const progress = reduced.matches ? 1 : Math.max(0, Math.min(1,(now-start-index*45)/620));
          finished &&= progress === 1;
          label.textContent = progress === 1 ? raw :
            (Number(raw)*(1-(1-progress)**3)).toFixed(raw.includes(".") ? 1 : 0);
        });
        if (!finished) requestAnimationFrame(count);
      }
      requestAnimationFrame(count);
    }
  }, {threshold:.35});
  rows.forEach(row => observer.observe(row));
})();

(() => {
  const nav = document.querySelector(".bio-nav");
  if (!nav) return;
  const links = [...nav.children];
  const marker = document.createElement("i");
  marker.setAttribute("aria-hidden", "true");
  nav.append(marker);
  const sections = links.map(a => document.querySelector(a.hash));
  function positionMarker(link) {
    marker.style.transform = "translate(" + link.offsetLeft + "px," + link.offsetTop + "px)";
    marker.style.width = link.offsetWidth + "px";
    marker.style.height = link.offsetHeight + "px";
  }
  if (window.ResizeObserver) {
    const watch = new ResizeObserver(() => positionMarker(links[current] || links[0]));
    links.forEach(link => watch.observe(link));
    watch.observe(nav);
  }
  
  let current = -1;
  let frame = 0;
  function sync() {
    frame = 0;
    let index = 0;
    sections.forEach((section, i) => {
      if (section.getBoundingClientRect().top < innerHeight*.37) index = i;
    });
    if (scrollY + innerHeight >= document.documentElement.scrollHeight - 4) index=links.length-1;
    if (index === current) return;
    current = index;
    links.forEach((link,i) => {
      if (index === i) link.setAttribute("aria-current","location");
      else link.removeAttribute("aria-current");
    });
    const link = links[index];
    positionMarker(link);
    if (nav.scrollWidth > nav.clientWidth) nav.scrollLeft = link.offsetLeft - (nav.clientWidth - link.offsetWidth)/2;
  }
  sync();
  window.addEventListener("scroll", () => {
    if (!frame) frame = requestAnimationFrame(sync);
  }, {passive:true});
})();

// The painterly highlights follow the ocean, including when the artwork is cropped.
(() => {
  const canvas = document.querySelector(".tide");
  if (!canvas) return;
  const ctx = canvas.getContext("2d");
  const art = document.querySelector(".sea-art");

  const reduced = matchMedia("(prefers-reduced-motion: reduce)");
  const glints = Array.from({length:230}, () => ({
    x:Math.random(), y:.647+Math.random()*.22, phase:Math.random()*Math.PI*2,
    speed:1+Math.random()*1.6, size:.002+Math.random()*.008,
  })).filter(p => p.y < .97 - .32*Math.pow(p.x,2) && (p.x<.62 || p.y>.68));
  let box;
  let time = 0;
  let lastFrame = 0;
  let frame;
  let paused = reduced.matches;
  const pointer = {x:-500,y:-500};
  function resize() {
    const ratio = Math.min(devicePixelRatio,2);
    canvas.width = Math.round(canvas.clientWidth*ratio);
    canvas.height = Math.round(canvas.clientHeight*ratio);
    ctx.setTransform(ratio,0,0,ratio,0,0);
    box = art.getBoundingClientRect();
    draw();
  }
  function draw() {
    ctx.clearRect(0,0,canvas.clientWidth,canvas.clientHeight);
    const {width,height,left,top} = box;
    ctx.fillStyle = "#fff9d9";
    for(const light of glints) {
      const wave = time*light.speed+light.phase;
      const x = left + width*light.x + Math.cos(wave)*3;
      const y = top + height*light.y + Math.sin(wave)*1.5;
      const wind = Math.max(0,1-Math.hypot(pointer.x-x,pointer.y-y)/110);
      const intensity = Math.max(0,Math.sin(wave))**4;
      ctx.globalAlpha = Math.min(.95, intensity*(.66+wind));
      ctx.beginPath();
      ctx.ellipse(x,y,width*light.size*(.38+.6*intensity+wind),.45+intensity*.8,-.11,0,Math.PI*2);
      ctx.fill();
    }
    ctx.strokeStyle = "#223e50";
    ctx.lineCap = "round";
    ctx.globalAlpha = .76;
    // A loose group, with slightly different wingbeats and gliding intervals.
    const compact = canvas.clientWidth/canvas.clientHeight < 1.2;
    for (let i=0;i<3;i++) {
      const scale = Math.min(1.25,Math.max(.5,width/1500)) * [1,.72,.54][i];
      const flap = Math.sin(time*3.6+i)*Math.pow(Math.max(0,Math.cos(time*.83+i)),2);
      const x = canvas.clientWidth * (compact ? .77 : .536) + (Math.sin(time*.24)*30+i*33)*scale;
      const y = canvas.clientHeight * (compact ? .109 : .20) + ([2,-22,8][i]+Math.sin(time*.53+i)*6)*scale;
      ctx.save();
      ctx.translate(x,y);
      ctx.scale(scale,scale);
      ctx.rotate(-.14+Math.sin(time*.52+i)*.13);
      ctx.lineWidth = 1.9;
      ctx.beginPath();
      ctx.moveTo(-12,-5-6*flap);
      ctx.quadraticCurveTo(-5,-6,0,0);
      ctx.quadraticCurveTo(4,-6,12,-5-6*flap);
      ctx.stroke();
      ctx.restore();
    }
    ctx.globalAlpha = 1;
  }
  function tick(now) {
    if (now-lastFrame >= 32) {
      time += Math.min(55,now-lastFrame)/1000;
      lastFrame = now;
      draw();
    }
    frame = requestAnimationFrame(tick);
  }
  function playback() {
    cancelAnimationFrame(frame);
    if (!paused && !document.hidden) frame = requestAnimationFrame(tick);
  }

  reduced.addEventListener("change", () => {paused = reduced.matches;playback()});
  window.addEventListener("pointermove", event => {
    pointer.x=event.clientX;
    pointer.y=event.clientY;
  }, {passive:true});
  document.addEventListener("visibilitychange",playback);
  window.addEventListener("resize",resize);
  resize();
  playback();
})();
