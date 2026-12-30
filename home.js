(() => {
  const root = document.documentElement;
  const params = new URLSearchParams(location.search);
  const get = key => {
    try { return params.get(key) || localStorage.getItem("zhe-dual-" + key); }
    catch { return params.get(key); }
  };
  const save = (key, value) => {
    try { localStorage.setItem("zhe-dual-" + key, value); } catch {}
    if (params.has(key) || location.search) {
      params.set("view",root.dataset.view);
      params.set(key, value);
      history.replaceState(null, "", "?" + params + location.hash);
    }
  };
  root.lang = get("lang") === "zh-CN" ? "zh-CN" : "en";
  root.dataset.theme = get("theme") === "dark" ? "dark" : "light";
  const zh = () => root.lang === "zh-CN";
  const dark = () => root.dataset.theme === "dark";
  const id = key => document.getElementById(key);
  const all = s => Array.from(document.querySelectorAll(s));
  const expanded = el => el.getAttribute("aria-expanded") === "true";
  const expand = (el, state) => el.setAttribute("aria-expanded", String(state));

  document.addEventListener("DOMContentLoaded", () => {
    const nav = id("navigation"), menu = id("menu");
    const entries = all("#navigation a").map(a => [a,id(a.hash.slice(1))]);
    const links = all(".cv-link, .post-link").map(a => [a, a.getAttribute("href")]);
    let active;
    function highlight() {
      if (!entries.length) return;
      const atEnd = innerHeight + scrollY >= root.scrollHeight - 2;
      let current = entries[0][0];
      for (const [link,section] of entries) {
        if(!section.getClientRects().length)continue;
        const top = section.getBoundingClientRect().top;
        if (top <= 115 || atEnd) current = link;
        if (atEnd && location.hash === link.hash && top >= 0) break;
      }
      if (active === current) return;
      active?.removeAttribute("aria-current");
      current.setAttribute("aria-current", "location");
      active = current;
    }
    function preferences() {
      id("theme").setAttribute("aria-pressed",String(dark()));
      id("theme").setAttribute("aria-label",zh()?"深色模式":"Dark mode");
      id("lang").setAttribute("aria-label",zh()?"Switch to English":"切换为中文");
      id("close")?.setAttribute("aria-label",zh()?"关闭":"Close");
      nav?.setAttribute("aria-label",zh()?"页面导航":"Sections");
      menu?.setAttribute("aria-label",zh()?"菜单":"Menu");
      document.querySelector('meta[name="theme-color"]').content=root.dataset.view==="pixel" && (nav || dark()) ? "#141315" : dark()?"#151d1f":"#ffffff";
      for (const [a,href] of links) {
        const url = new URL(href,location.href);
        url.searchParams.set("lang",root.lang);
        url.searchParams.set("theme",root.dataset.theme);
        url.searchParams.set("view",root.dataset.view);
        a.href=url.href;
      }
      const copy=id("copy-email");
      if (copy) {
        copy.title=zh()?"复制邮箱地址":"Copy email address";
        copy.setAttribute("aria-label",copy.title+" "+copy.querySelector(".email-address").textContent);
      }
      const title=document.querySelector(".post-body h1");
      if (title) document.title=title.innerText.trim()+" · Zhe SHUAI";
      highlight();
    }
    document.addEventListener("viewchange",preferences);
    preferences();
    id("theme").onclick=()=>{
      root.dataset.theme=dark()?"light":"dark";
      save("theme",root.dataset.theme);
      preferences();
    };
    id("lang").onclick=()=>{
      root.lang=zh()?"en":"zh-CN";
      save("lang",root.lang);
      preferences();
    };
    if (!menu) return;
    const status=id("email-status");
    let timeout;
    id("copy-email").onclick=async()=>{
      const email=document.querySelector("#contact .email-address");
      try {
        await navigator.clipboard.writeText(email.textContent);
        status.textContent=zh()?"已复制邮箱":"Email copied";
      } catch {
        getSelection().selectAllChildren(email);
        status.textContent=zh()?"邮箱已选中，请复制":"Address selected. Copy to use.";
      }
      clearTimeout(timeout);
      timeout=setTimeout(()=>status.textContent="",2000);
    };
    function toggleMenu(open) {
      nav.classList.toggle("open",open);
      expand(menu,open);
    }
    menu.onclick=e=>{
      toggleMenu(!expanded(menu));
      if (expanded(menu) && !e.detail) entries[0][0].focus();
    };
    for (const event of ["click","focusin"]) document.addEventListener(event,e=>{
      if (!expanded(menu) || menu.contains(e.target)) return;
      if (!nav.contains(e.target) || (event==="click" && e.target.closest("a"))) toggleMenu(false);
    });
    document.addEventListener("keydown",e=>{
      if (e.key==="Escape" && expanded(menu)) { toggleMenu(false); menu.focus(); }
    });
    matchMedia("(max-width:980px)").addEventListener("change",()=>toggleMenu(false));
    matchMedia("(max-width:1050px)").addEventListener("change",()=>toggleMenu(false));
    document.addEventListener("viewchange",()=>toggleMenu(false));
    addEventListener("scroll",highlight,{passive:true});
    addEventListener("hashchange",highlight);
    addEventListener("resize",highlight);
    addEventListener("load",highlight);

    const summaries = all(".abstract"), master = id("summaries");
    function change(button,show) {
      expand(button,show);
      id(button.getAttribute("aria-controls")).hidden=!show;
    }
    master.onclick=()=>{
      const show=!expanded(master);
      summaries.forEach(btn=>change(btn,show));
      expand(master,show);
    };
    for (const btn of all(".abstract,.bib")) btn.onclick=()=>{
      change(btn,!expanded(btn));
      expand(master,summaries.every(expanded));
    };
    for (const btn of all(".authors-toggle")) btn.onclick=()=>{
      const show=!expanded(btn);
      expand(btn,show);
      btn.parentElement.querySelector(".short").hidden=show;
      btn.parentElement.querySelector(".full").hidden=!show;
    };
    for (const btn of all(".copy")) {
      const label=btn.innerHTML;
      let timer;
      btn.onclick=async()=>{
        const pre=btn.nextElementSibling;
        try {
          await navigator.clipboard.writeText(pre.textContent);
          btn.textContent=zh()?"已复制":"Copied";
        } catch {
          getSelection().selectAllChildren(pre);
          btn.textContent=zh()?"请复制选中文本":"Select and copy";
        }
        clearTimeout(timer);
        timer=setTimeout(()=>btn.innerHTML=label,1800);
      };
    }
    const dialog=id("figure-dialog"), image=dialog.querySelector("img");
    for (const link of all(".figure")) link.onclick=e=>{
      if (!dialog.showModal || e.ctrlKey || e.metaKey || e.shiftKey) return;
      e.preventDefault();
      image.src=link.href;
      image.alt=link.querySelector("img").alt;
      dialog.querySelector("p").textContent=image.alt;
      dialog.querySelector("a").href=link.href;
      dialog.showModal();
    };
    id("close").onclick=()=>dialog.close();
    dialog.onclick=e=>{ if(e.target===dialog) dialog.close(); };
  });
})();

// Cursor trail from the original GitHub homepage.
document.addEventListener("DOMContentLoaded", () => {
  const canvas = document.getElementById("cursor-trail");
  const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
  const coarsePointer = window.matchMedia("(pointer: coarse)");
  const noHover = window.matchMedia("(hover: none)");

  if (!canvas || reducedMotion.matches || coarsePointer.matches || noHover.matches) {
    if (canvas) canvas.hidden = true;
    return;
  }

  const context = canvas.getContext("2d", { alpha: true });
  if (!context) return;

  const trail = [];
  const maxPoints = 36;
  const maxAge = 380;
  const trailColor = "#e63946";
  const headRadius = 4;
  let width = 0;
  let height = 0;
  let rafId = null;

  function resizeCanvas() {
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    width = window.innerWidth;
    height = window.innerHeight;
    canvas.width = Math.round(width * dpr);
    canvas.height = Math.round(height * dpr);
    canvas.style.width = `${width}px`;
    canvas.style.height = `${height}px`;
    context.setTransform(dpr, 0, 0, dpr, 0, 0);
  }

  function addPoint(event) {
    if (event.pointerType && event.pointerType !== "mouse") return;

    const now = performance.now();
    trail.push({
      x: event.clientX,
      y: event.clientY,
      time: now,
    });

    if (trail.length > maxPoints) {
      trail.splice(0, trail.length - maxPoints);
    }

    if (!rafId) {
      rafId = requestAnimationFrame(drawTrail);
    }
  }

  function drawTrail(now) {
    context.clearRect(0, 0, width, height);

    while (trail.length && now - trail[0].time > maxAge) {
      trail.shift();
    }

    if (trail.length) {
      const latest = trail[trail.length - 1];
      const headAge = Math.min(1, (now - latest.time) / maxAge);
      const trailOpacity = Math.max(0, (1 - headAge) * 0.56);
      const headOpacity = Math.max(0, (1 - headAge) * 0.82);

      context.lineCap = "round";
      context.lineJoin = "round";

      if (trail.length > 1) {
        context.globalAlpha = trailOpacity;
        context.strokeStyle = trailColor;
        context.lineWidth = 4.2;
        context.beginPath();
        context.moveTo(trail[0].x, trail[0].y);

        for (let index = 1; index < trail.length - 1; index += 1) {
          const current = trail[index];
          const next = trail[index + 1];
          const midpointX = (current.x + next.x) / 2;
          const midpointY = (current.y + next.y) / 2;
          context.quadraticCurveTo(current.x, current.y, midpointX, midpointY);
        }

        context.lineTo(latest.x, latest.y);
        context.stroke();
      }

      context.globalAlpha = headOpacity;
      context.fillStyle = trailColor;
      context.beginPath();
      if (document.documentElement.dataset.view==="pixel") context.rect(latest.x-headRadius, latest.y-headRadius, headRadius*2, headRadius*2);
      else context.arc(latest.x, latest.y, 5.5, 0, Math.PI * 2);
      context.fill();
    }

    context.globalAlpha = 1;

    if (trail.length) {
      rafId = requestAnimationFrame(drawTrail);
    } else {
      rafId = null;
    }
  }

  resizeCanvas();
  window.addEventListener("resize", resizeCanvas, { passive: true });
  window.addEventListener("pointermove", addPoint, { passive: true });
  window.addEventListener("pointerleave", () => {
    trail.length = 0;
  });
});
