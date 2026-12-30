// One document keeps the reading position, expanded papers and language intact.
(() => {
  const root = document.documentElement;
  const key = 'zhe-dual-view';
  const pixelStyle = document.getElementById('pixel-style');
  const requested = new URLSearchParams(location.search).get('view');
  let remembered;
  try { remembered = localStorage.getItem(key); } catch {}
  const initial = ['professional', 'pixel'].includes(requested) ? requested : remembered;
  const isPixel = () => root.dataset.view === 'pixel';
  root.dataset.view = initial === 'professional' ? 'professional' : 'pixel';
  pixelStyle.disabled = !isPixel();

  document.addEventListener('DOMContentLoaded', () => {
    const byId = id => document.getElementById(id);
    const control = byId('view-switch');
    const header = byId('site-header');
    const contact = byId('contact');
    const station = document.querySelector('.station');
    const nav = byId('navigation');
    const icon = document.querySelector('link[rel="icon"]');
    const prefix = header ? '' : '../';
    const reduced = matchMedia('(prefers-reduced-motion: reduce)');
    const track = control.querySelector('.switch-track');
    const thumb = control.querySelector('.switch-thumb');
    const left = control.querySelector('.professional-option');

    function describe() {
      const zh = root.lang === 'zh-CN';
      control.setAttribute('aria-label', zh ? '像素版' : 'Pixel view');
      control.title = zh ? '向左滑动切换到专业版，向右滑动切换到像素版' :
        'Slide left for Professional or right for Pixel';
    }
    new MutationObserver(describe).observe(root, {attributeFilter:['lang'], attributes:true});
    describe();

    function sync() {
      const pixel = isPixel();
      control.setAttribute('aria-checked', String(pixel));
      pixelStyle.disabled = !pixel;
      if (header) {
        header.className = pixel ? 'mast' : 'rail';
        if (pixel) station.querySelector('p').before(contact);
        else nav.append(contact);
      }
      icon.href = prefix + (pixel ? 'art/bot.svg' : 'assets/mark.svg');
    }
    sync();

    // A visitor can move the slider before an in-page smooth scroll has settled.
    let pending;
    document.addEventListener('click', event => {
      const link = event.target.closest('a[href^="#"]');
      if (link && !event.defaultPrevented && !event.metaKey && !event.ctrlKey) {
        pending = { hash:link.hash, until:performance.now() + 1400 };
      }
    });
    // A previous smooth scroll can fire scrollend *after* the next link click.
    // Drop the target on manual scrolling instead.
    document.addEventListener('wheel', () => { pending = null; }, {passive:true});
    document.addEventListener('touchstart', e => {
      if (!control.contains(e.target)) pending = null;
    }, {passive:true});
    document.addEventListener('keydown', e => {
      if (!control.contains(e.target)) pending = null;
    });

    // Re-anchor on a visible item, including when a hash no longer matches
    // because the reader has manually scrolled beyond the original target.
    function mark() {
      if (pending && pending.until > performance.now() && location.hash === pending.hash) {
        const anchor = byId(pending.hash.slice(1));
        if (anchor) return () => anchor.scrollIntoView({block:'start',behavior:'instant'});
      }
      if (scrollY < 4) return () => scrollTo({top:0,behavior:'instant'});
      const nodes = [...document.querySelectorAll(
        'main>section, main>.post-meta, .post-body>* , .news li, .publication, #work article, .timeline li, .awards li, .posts li, main>footer'
      )];
      const line = 116;
      const item = nodes.filter(el => el.getBoundingClientRect().top <= line).at(-1);
      if (!item) return () => {};
      const rect = item.getBoundingClientRect();
      const offset = Math.max(0, line - rect.top);
      const fraction = offset / Math.max(1,rect.height);
      const bottom = Math.abs(document.documentElement.scrollHeight - innerHeight - scrollY) < 3;
      const target = document.querySelector('#navigation [aria-current]')?.hash;
      return () => {
        const box = item.getBoundingClientRect();
        if (bottom) {
          const selected = target && byId(target.slice(1));
          if (selected && location.hash === target && selected.getBoundingClientRect().top > line)
            selected.scrollIntoView({block:'start',behavior:'instant'});
          else scrollTo({top:root.scrollHeight,behavior:'instant'});
        } else {
          const dy = offset < 85 ? offset : fraction * box.height;
          scrollBy({top:Math.round(box.top + dy - line),behavior:'instant'});
        }
      };
    }

    function select(pixel) {
      if (pixel === isPixel()) return;
      const restore = mark();
      root.classList.add('changing-view');
      root.dataset.view = pixel ? 'pixel' : 'professional';
      sync();
      try { localStorage.setItem(key, root.dataset.view); } catch {}
      // Carry the edition explicitly on shareable URLs, even without storage.
      const url = new URL(location.href);
      url.searchParams.set('view', root.dataset.view);
      try { history.replaceState(history.state, '', url); } catch {}
      restore();
      document.dispatchEvent(new Event('viewchange'));
      requestAnimationFrame(() => {
        restore();
        root.classList.remove('changing-view');
      });
      if (!reduced.matches && document.querySelector('main').animate) {
        document.querySelector('main').animate([{opacity:.73},{opacity:1}],{duration:200,easing:'ease-out'});
      }
    }

    // Keep pointer capture until release so fast drags beyond the pill still work.
    let drag = null;
    function finish(event, cancelled=false) {
      if (!drag || event.pointerId !== drag.id) return;
      const {start, split, active, moved} = drag;
      drag = null;
      control.classList.remove('dragging');
      thumb.style.removeProperty('left');
      thumb.style.removeProperty('width');
      if (!cancelled) {
        const delta = event.clientX - start;
        const flick = moved && Math.abs(delta) > 24 && ((active && delta < 0) || (!active && delta > 0));
        const centerTap = !moved && Math.abs(event.clientX - dragCenter()) < 7;
        select(flick || centerTap ? !active : event.clientX >= split);
      }
    }
    function dragCenter() {
      const rect = control.getBoundingClientRect();
      return rect.left + rect.width / 2;
    }
    control.addEventListener('pointerdown', event => {
      if (!event.isPrimary || event.button !== 0 || drag) return;
      const bounds = track.getBoundingClientRect();
      const split = left.getBoundingClientRect().right;
      drag = {id:event.pointerId, start:event.clientX, split, active:isPixel(),
              moved:false, width:bounds.width, leftWidth:split - bounds.left};
      control.setPointerCapture(event.pointerId);
    });
    control.addEventListener('pointermove', event => {
      if (!drag || event.pointerId !== drag.id) return;
      const dx = event.clientX - drag.start;
      if (!drag.moved && Math.abs(dx) < 4) return;
      drag.moved = true;
      control.classList.add('dragging');
      const p = Math.max(0,Math.min(1,Number(drag.active) + 2 * dx / drag.width));
      thumb.style.left = (p * drag.leftWidth) + 'px';
      thumb.style.width = (drag.leftWidth + p * (drag.width - 2 * drag.leftWidth)) + 'px';
    });
    control.addEventListener('pointerup', event => finish(event));
    for (const name of ['pointercancel','lostpointercapture']) {
      control.addEventListener(name, event => finish(event,true));
    }
    control.addEventListener('keydown', event => {
      if (['ArrowLeft','ArrowRight','Home','End'].includes(event.key)) {
        event.preventDefault();
        select(event.key === 'ArrowRight' || event.key === 'End');
      }
    });
    // Native button activation handles Space, Enter and assistive technology.
    control.addEventListener('click', event => { if (!event.detail) select(!isPixel()); });
  });
})();
