// One document keeps the reading position, expanded papers and language intact.
(() => {
  const root = document.documentElement;
  const pixelStyle = document.getElementById('pixel-style');
  const requested = new URLSearchParams(location.search).get('view');
  const isPixel = () => root.dataset.view === 'pixel';
  // A fresh visit always begins with Castor, including for past Pollux visitors.
  root.dataset.view = requested === 'pixel' ? 'pixel' : 'professional';
  // Keep the stylesheet loaded. Re-enabling a disabled external link can
  // otherwise apply it a frame after the browser restores the anchor.
  pixelStyle.media = isPixel() ? 'all' : 'not all';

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
      control.setAttribute('aria-label', zh ? 'Pollux 游戏与生活' : 'Pollux games and life');
      control.setAttribute('aria-description', zh ? '左滑到 Castor 看研究，右滑到 Pollux 玩游戏、翻相册' :
        'Slide left for Castor and research, right for Pollux with games and photos.');
    }
    new MutationObserver(describe).observe(root, {attributeFilter:['lang'], attributes:true});
    describe();

    function sync() {
      const pixel = isPixel();
      control.setAttribute('aria-checked', String(pixel));
      const media = pixel ? 'all' : 'not all';
      if (pixelStyle.media !== media) pixelStyle.media = media;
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

    // Translations hide whole paragraphs. Hold the section steady while the
    // browser reflows them, including when a photo or a year just had focus.
    byId('lang')?.addEventListener('click', () => {
      if(!header || !scrollY)return;
      const current = [...document.querySelectorAll('main > section')]
        .filter(s => s.getClientRects().length && s.getBoundingClientRect().top <= 116).at(-1);
      if (!current) return;
      const top=current.getBoundingClientRect().top;
      root.classList.add('changing-view');
      requestAnimationFrame(()=>{
        scrollBy({top:current.getBoundingClientRect().top-top,behavior:'instant'});
        root.classList.remove('changing-view');
      });
    }, true);

    // Re-anchor on a visible item, including when a hash no longer matches
    // because the reader has manually scrolled beyond the original target.
    function mark() {
      if (pending && pending.hash !== '#life' && pending.until > performance.now() && location.hash === pending.hash) {
        const anchor = byId(pending.hash.slice(1));
        if (anchor) return () => anchor.scrollIntoView({block:'start',behavior:'instant'});
      }
      const life = byId('life');
      if (isPixel() && life && ((pending?.hash === '#life' && pending.until>performance.now())
          || (life.getBoundingClientRect().top < (location.hash==='#life' ? innerHeight : 120)
              && life.getBoundingClientRect().bottom > 90))) {
        return () => scrollTo({top:0,behavior:'instant'});
      }
      if (scrollY < 4) return () => scrollTo({top:0,behavior:'instant'});
      const nodes = [...document.querySelectorAll(
        'main>section, main>.post-meta, .post-body>h1, .post-body>div>*, .news li, .publication, #work article, .timeline li, .awards li, .posts li, main>footer'
      )];
      const line = 116;
      const item = nodes.filter(el => el.getClientRects().length && el.getBoundingClientRect().top <= line).at(-1);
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

    let restoreFrame;
    function select(pixel) {
      if (pixel === isPixel()) return;
      cancelAnimationFrame(restoreFrame);
      const restore = mark();
      root.classList.add('changing-view');
      root.dataset.view = pixel ? 'pixel' : 'professional';
      sync();
      // Keep explicit links and return trips, never write the view to localStorage.
      const url = new URL(location.href);
      url.searchParams.set('view', root.dataset.view);
      if (!pixel && url.hash === '#life') {url.hash = 'top';pending=null}
      try { history.replaceState(history.state, '', url); } catch {}
      document.dispatchEvent(new Event('viewchange'));
      restore();
      restoreFrame = requestAnimationFrame(() => {
        restore();
        root.classList.remove('changing-view');
      });
      if (!reduced.matches && document.querySelector('main').animate) {
        document.querySelector('main').animate([{opacity:.72},{opacity:1}],{duration:235,easing:'ease-out'});
        if (pixel) {
          const orb = control.getBoundingClientRect();
          for(let i=0;i<12;i++){
            const point=document.createElement('i');
            point.className='star-dust';
            point.style.cssText='top:'+orb.bottom+'px;left:'+(orb.left+orb.width*.74)+'px;color:'+['#ff494b','#ffbf34','#509cff'][i%3];
            document.body.append(point);
            const angle=Math.PI*(i+.5)/12,r=55+(i%3)*32;
            const anim=point.animate([{transform:'scale(.5)'},{opacity:1,offset:.22},
              {transform:'translate('+Math.round(Math.cos(angle)*r*1.4)+'px,'+Math.round(Math.sin(angle)*r)+'px) scale(.2)',opacity:0}],
              {duration:500+i*15,easing:'cubic-bezier(.18,.55,.45,.98)'});
            anim.onfinish=anim.oncancel=()=>point.remove();
          }
        }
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
