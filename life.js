// The illustrated chapters make room for a real photo story in the same year.
(() => {
  'use strict';
  const root = document.documentElement, life = document.getElementById('life');
  if (!life) return;
  for (const key of document.querySelectorAll('.game-key')) {
    key.addEventListener('click', () => window.ZheArcade.open(key.dataset.game));
  }
  const lucky=document.querySelector('.lucky-six');
  lucky.addEventListener('click',()=>{
    if(document.querySelector('.bonus-rain'))return;
    const burst=document.createElement('div');
    burst.className='bonus-rain';
    burst.setAttribute('aria-hidden','true');
    document.body.append(burst);
    const label=lucky.lastElementChild;
    label.textContent='+666!';
    if(!matchMedia('(prefers-reduced-motion:reduce)').matches){
      for(let n=0;n<36;n++){
        const coin=new Image(),x=Math.random()*98;
        coin.src='art/coin.svg';
        coin.style.left=x+'%';
        burst.append(coin);
        coin.animate([{transform:'scale(1)'},{transform:'translateY(110vh) rotateY(720deg)'}],
          {delay:Math.random()*680,duration:1020+Math.random()*570,easing:'ease-in'});
      }
    }
    setTimeout(()=>{
      burst.remove();
      const multiplier=document.createElement('span');
      multiplier.textContent='× ';
      label.replaceChildren(multiplier,'666');
    },2350);
  });
  const select = query => life.querySelector(query);
  const zh = () => root.lang === 'zh-CN';
  const tr = (en, cn) => zh() ? cn : en;
  const words = value => tr(value.en, value.zh) || value.zh || value.en || '';
  const chapters = [
    {
      date:'2022', place:{en:'Shanghai Jiao Tong University',zh:'上海交通大学'},
      title:{en:'Two ways to draw a line',zh:'一条线，两种画法'},
      story:{en:'On a plan, a line can be a wall. On a map, it can be the route from the studio to class. At SJTU I get to study both sides of that line, in architecture and computer science.',
        zh:'在建筑平面图里，一条线可以是一堵墙。换到校园地图上，它又可以是从设计教室到教学楼的一段路。在交大，建筑和计算机给了我两种画这条线的方式。'},
      photos:[{src:'art/campus.webp',caption:{en:'A cyclist under the plane trees',zh:'穿过树荫的自行车'}}]
    },
    {
      date:'2024', place:{en:'Shanghai · Architecture',zh:'上海 · 建筑设计'},
      title:{en:'A house on a desk',zh:'书桌上，放得下一栋房子'},
      story:{en:'For a student steel structure competition, our team designed a home. What I love about a scale model is that you can lean in, put your eyes at the height of a tiny window and imagine the view.',
        zh:'这一年，我们为钢结构竞赛设计了一栋住宅。建筑模型最吸引我的地方，是只要俯下身，把视线放到一扇小窗的高度，就能想象住在里面的人会看到什么。'},
      photos:[{src:'art/model.webp',caption:{en:'A steel frame in the lamplight',zh:'台灯下的钢结构模型'}}]
    },
    {
      date:'2026', place:{en:'Hong Kong · Embodied AI',zh:'香港 · 具身智能'},
      title:{en:'A window that flies',zh:'让这扇窗飞起来'},
      story:{en:'At HKU I’m working on a drone that can frame its own shots. I’m still thinking about the view from that little window. This time I get to move it through the sky.',
        zh:'在港大，我开始研究怎样让无人机自己取景。我还是在想那扇小窗外面的风景。只是这一次，我可以让这扇窗飞起来了。'},
      photos:[{src:'art/flight.webp',caption:{en:'A drone above the harbour at dusk',zh:'黄昏时飞过维港的无人机'}}]
    }
  ];
  const yearOf = item => item.date.slice(0,4);
  const heading = entry => words(entry.title) || tr('Photo journal','照片手记');
  let stories, years, position;
  function readEntries(entries, selected) {
    const yearsWithPhotos = new Set(entries.map(yearOf));
    stories = [...chapters.filter(c => !yearsWithPhotos.has(c.date)),...entries]
      .sort((a,b) => a.date.localeCompare(b.date));
    years = [...new Set(stories.map(yearOf))];
    const newest = entries.slice().sort((a,b)=>b.date.localeCompare(a.date))[0];
    position = Math.max(0, stories.indexOf(selected || newest));
  }
  readEntries(JSON.parse(document.getElementById('life-data').textContent));
  const frame = select('.print-picture'), cover = select('.memory-photo');
  const roll = select('.photo-roll'), picker = select('.scene-picker'), line = select('.year-line');
  const modal = select('#photo-viewer'), large = select('.large-photo');
  const back = select('.previous-photo'), forward = select('.next-photo'), exit = select('.close-photo');
  let photo = 0, opened = false;
  const two = n => String(n).padStart(2,'0');
  const count = (i,n) => two(i+1)+' / '+two(n);
  function setPhoto(image, pic) {
    if (image.dataset.photo === pic.src) return;
    image.dataset.photo = pic.src;
    if (pic.preview) pic.preview(image);
    else image.src = pic.src;
  }
  function choice(parent, label, handler, pic) {
    const button = document.createElement('button');
    button.type='button';
    if(pic){
      const image = new Image();
      image.loading = 'lazy';
      image.alt = '';
      if(pic.motion || pic.animated){
        button.classList.add('motion-thumb');
        label += pic.motion ? tr(' · Live photo',' · 实况照片') : tr(' · Animation',' · 动图');
      }
      setPhoto(image,pic);
      button.append(image);
      button.title = label;
    } else button.textContent = label;
    button.setAttribute('aria-label',label);
    button.onclick = handler;
    parent.append(button);
  }
  function press(parent,index) {
    Array.from(parent.children).forEach((el,i)=>el.setAttribute('aria-pressed',String(index===i)));
    const active = parent.children[index];
    if(active && parent.scrollWidth > parent.clientWidth) {
      parent.scrollLeft+=active.getBoundingClientRect().left-parent.getBoundingClientRect().left-(parent.clientWidth-active.offsetWidth)/2;
    }
  }
  function showPhoto(index) {
    const entry = stories[position], photos = entry.photos;
    photo = (index+photos.length)%photos.length;
    const selected = photos[photo], caption = words(selected.caption);
    const label = heading(entry), progress = count(photo,photos.length);
    cover.alt = caption || label;
    setPhoto(cover,selected);
    const note = entry.place ? tr('AI postcard','AI 像素插画') : progress;
    select('#image-note').textContent=note+'  ·  '+(caption || label);
    frame.setAttribute('aria-label',tr('Enlarge ','查看大图 · ')+cover.alt);
    press(roll,photo);
    if(modal.open){
      setPhoto(large,selected);
      large.alt = cover.alt;
      select('.lightbox-head span').textContent=entry.date+'  /  '+label;
      select('.lightbox-bottom p').textContent=(photos.length>1 ? progress+'  ·  ' : '')+(caption||label);
      modal.setAttribute('aria-label',label);
      back.hidden=forward.hidden=photos.length<2;
    }
    life.dispatchEvent(new CustomEvent('life:photo',{detail:selected}));
  }
  function showStory(index,reset=true) {
    position=(index+stories.length)%stories.length;
    const entry=stories[position];
    select('#story-page').textContent=count(position,stories.length);
    select('.chapter-location').textContent=entry.place ? words(entry.place) : entry.date.replaceAll('-',' / ');
    select('.chapter-copy h3').textContent=heading(entry);
    select('.chapter-copy p').textContent=words(entry.story);
    press(line,years.indexOf(yearOf(entry)));
    press(picker,position);
    roll.replaceChildren();
    roll.hidden=entry.photos.length<=1;
    if(!roll.hidden)entry.photos.forEach((pic,i)=>choice(roll,
      tr('Photo ','照片 ')+(i+1)+' '+words(pic.caption),()=>showPhoto(i),pic));
    showPhoto(reset ? 0 : photo);
    life.dispatchEvent(new CustomEvent('life:show',{detail:entry}));
    if(reset && !matchMedia('(prefers-reduced-motion:reduce)').matches){
      frame.animate([{transform:'translate(-5px,-5px) rotate(-3deg)'},{transform:'rotate(-1.2deg)'}],{duration:240});
      select('.chapter-copy').animate([{opacity:.2,transform:'translateX(8px)'},{opacity:1,transform:'none'}],{duration:230});
    }
  }
  function buildControls(){
    line.setAttribute('aria-label',tr('Select year','选择年份'));
    picker.setAttribute('aria-label',tr('Stories','切换故事'));
    exit.setAttribute('aria-label',tr('Close','关闭'));
    back.setAttribute('aria-label',tr('Previous photo','上一张'));
    forward.setAttribute('aria-label',tr('Next photo','下一张'));
    line.replaceChildren();
    picker.replaceChildren();
    for(const year of years)choice(line,year,()=>showStory(stories.findIndex(entry=>yearOf(entry)===year)));
    stories.forEach((entry,i)=>choice(picker,entry.date+' · '+heading(entry),()=>showStory(i),entry.photos[0]));
    showStory(position,false);
  }
  function start() {
    if(root.dataset.view!=='pixel')return;
    if(!opened){
      opened=true;
      buildControls();
    } else showStory(position,false);
  }
  life.addEventListener('life:refresh', ({detail})=>{
    readEntries(detail.entries, detail.selected);
    photo = 0;
    if (opened) buildControls();
  });
  start();
  document.addEventListener('viewchange',start);
  new MutationObserver(()=>{if(opened)buildControls()}).observe(root,{attributes:true,attributeFilter:['lang']});
  select('.previous-story').onclick=()=>showStory(position-1);
  select('.next-story').onclick=()=>showStory(position+1);
  frame.onclick=()=>{modal.showModal();showPhoto(photo)};
  back.onclick=()=>showPhoto(photo-1);
  forward.onclick=()=>showPhoto(photo+1);
  exit.onclick=()=>modal.close();
  modal.addEventListener('click',e=>{if(e.target===modal)modal.close()});
  life.addEventListener('keydown',e=>{
    const delta=e.key==='ArrowRight'?1:e.key==='ArrowLeft'?-1:0;
    if(!delta || e.metaKey || e.ctrlKey || e.altKey)return;
    e.preventDefault();
    if(modal.open || roll.contains(e.target)){
      showPhoto(photo+delta);
      if(!modal.open)roll.children[photo].focus({preventScroll:true});
    } else {
      showStory(position+delta);
      if(picker.contains(e.target)||line.contains(e.target))picker.children[position].focus({preventScroll:true});
    }
  });
  for(const element of [frame,large]){
    let touch;
    element.addEventListener('touchstart',e=>{touch=e.touches.length===1?e.touches[0]:null},{passive:true});
    element.addEventListener('touchend',e=>{
      if(!touch)return;
      const dx=e.changedTouches[0].clientX-touch.clientX,dy=e.changedTouches[0].clientY-touch.clientY;
      if(Math.abs(dx)>48 && Math.abs(dx)>Math.abs(dy)*1.5){
        if(e.cancelable)e.preventDefault();
        const dir=dx<0?1:-1;
        if(modal.open)showPhoto(photo+dir);else showStory(position+dir);
      }
      touch=null;
    },{passive:false});
  }
})();

// Public build. Loading the album never sends credentials or unpublished data.
(() => {
  const root=document.documentElement;
  const life=document.getElementById('life');
  if (!life) return;
  const host='https://zheshuai-life.vercel.app';
  const button=document.createElement('a');
  button.id='life-author';
  button.rel='noreferrer';
  button.innerHTML='<svg viewBox="0 0 20 20" aria-hidden="true"><rect x="3" y="8" width="14" height="10" rx="2"/><path d="M6 8 V6a4 4 0 1 1 8 0v2M10 12v2"/></svg><span class="en">Owner sign-in</span><span class="zh">站主登录</span>';
  function language(){
    button.href=host+'/?lang='+encodeURIComponent(root.lang);
  }
  language();
  life.querySelector('.section-head').append(button);
  new MutationObserver(language).observe(root,{attributes:true,attributeFilter:['lang']});
  const retry=document.createElement('button');
  retry.type='button';
  retry.id='life-retry';
  retry.innerHTML='<span class="zh">暂时无法读取新故事，点击重试</span><span class="en">Couldn’t load recent stories. Retry</span>';
  retry.hidden=true;
  life.querySelector('.section-head').after(retry);

  const mediaURL=file=>host+'/api/life?action=photo&file='+file;
  // A GIF arrives as one animated WebP. Freeze its first frame for the contact
  // sheet and both posters, so even looping images move only on request.
  const recent=new Map();
  async function freeze(src) {
    const response=await fetch(src,{credentials:'omit'});
    if(!response.ok)throw Error();
    const clip=await response.blob();
    recent.set(src,clip);
    if(recent.size>6)recent.delete(recent.keys().next().value);
    const img=new Image();
    img.src=URL.createObjectURL(clip);
    try {
      await img.decode();
      const canvas=document.createElement('canvas');
      canvas.width=img.naturalWidth;
      canvas.height=img.naturalHeight;
      canvas.getContext('2d').drawImage(img,0,0);
      return canvas.toDataURL('image/webp',.9);
    } finally { URL.revokeObjectURL(img.src); }
  }
  const waiting=new WeakMap();
  const visible=new IntersectionObserver(rows=>{
    for(const {target,isIntersecting} of rows)if(isIntersecting){
      visible.unobserve(target);
      waiting.get(target)?.();
      waiting.delete(target);
    }
  });
  function publicPhoto(p) {
    if(!/^[a-f0-9]{32}\.webp$/.test(p.file))throw Error();
    const pic={src:mediaURL(p.file),caption:p.caption};
    if(p.motion){
      if(!/^[a-f0-9]{32}\.mp4$/.test(p.motion))throw Error();
      pic.motion=mediaURL(p.motion);
    } else if(p.animated===true){
      pic.animated=true;
      let frozen;
      pic.preview=image=>{
        image.src='art/camera.svg';
        const load=async()=>{
          if(image.dataset.photo!==pic.src)return;
          frozen ??= freeze(pic.src);
          try {
            const src=await frozen;
            if(image.dataset.photo===pic.src)image.src=src;
          }catch{frozen=null;}
        };
        if(image.loading==='lazy'){
          waiting.set(image,load);
        }else load();
      };
    }
    return pic;
  }

  // One player shared by the print and its lightbox. A press previews the
  // moment until release. The button gives a one-tap and keyboard alternative.
  const tr=(en,zh)=>root.lang==='zh-CN'?zh:en;
  const find=selector=>life.querySelector(selector);
  const viewer=find('#photo-viewer');
  let selected,player,hold;
  function panel(image,large){
    const stage=document.createElement('span');
    stage.className='motion-stage';
    image.before(stage);
    stage.append(image);
    const toggle=document.createElement('button');
    toggle.type='button';
    toggle.className='motion-toggle';
    toggle.hidden=true;
    (large ? stage : find('.memory-frame')).append(toggle);
    const item={stage,toggle};
    toggle.onclick=()=>player ? stop() : play(item);
    let ignoreClick=false;
    stage.addEventListener('pointerdown',event=>{
      ignoreClick=false;
      if(!selected || event.button!==0 || !event.isPrimary || event.target.closest('.motion-toggle,.motion-sound'))return;
      clearHold();
      const {pointerId,clientX,clientY}=event;
      hold={pointerId,clientX,clientY,timer:setTimeout(()=>{
        ignoreClick=true;
        hold.playing=true;
        if(!player)play(item);
      },300)};
    });
    stage.addEventListener('pointermove',event=>{
      if(hold?.pointerId===event.pointerId &&
          Math.hypot(event.clientX-hold.clientX,event.clientY-hold.clientY)>12)clearHold();
    });
    stage.addEventListener('pointerleave',event=>{
      if(event.pointerType==='mouse' && hold?.pointerId===event.pointerId)clearHold();
    });
    stage.addEventListener('contextmenu',event=>{if(selected)event.preventDefault()});
    stage.addEventListener('click',event=>{
      if(!selected || event.target.closest('button.motion-toggle,button.motion-sound'))return;
      if(ignoreClick){event.preventDefault();event.stopPropagation();ignoreClick=false;}
      else if(large)toggle.click();
    });
    return item;
  }
  const print=panel(find('.memory-photo'),false);
  const zoom=panel(find('.large-photo'),true);
  const sound=document.createElement('button');
  sound.type='button';
  sound.className='motion-sound';
  sound.hidden=true;
  sound.innerHTML='<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3 9h4l5-4v14l-5-4H3z"/><path class="silent" d="m16 10 5 5m-5 0 5-5"/><path class="audible" d="M16 8q4 4 0 8m3-11q7 7 0 14"/></svg>';
  zoom.stage.append(sound);
  sound.onclick=()=>{
    if(!player)return play(zoom,true);
    player.muted=!player.muted;
    showSound(!player.muted);
  };
  function showSound(on){
    sound.setAttribute('aria-pressed',String(on));
    sound.title=tr('Sound','声音');
    sound.setAttribute('aria-label',sound.title);
  }
  function mark(item,state=''){
    const {toggle,stage}=item;
    const active=state==='playing'||state==='loading';
    stage.classList.toggle('is-playing',state==='playing');
    toggle.dataset.state=state;
    const kind=selected?.motion ? tr('LIVE','实况') : tr('GIF','动图');
    toggle.textContent=state==='error' ? tr('Retry','重试') : kind;
    toggle.title=state==='error' ? tr('Playback failed. Tap to retry.','播放失败，点按重试。') :
      active ? tr('Stop','停止播放') : tr('Tap to play or hold the photo','点按播放，或长按照片');
    toggle.setAttribute('aria-label',kind+' · '+toggle.title);
  }
  function clearHold(){
    if(!hold)return;
    clearTimeout(hold.timer);
    if(hold.playing)stop();
    hold=null;
  }
  function stop(failed=false){
    if(!player)return;
    const media=player;
    player=null;
    const item=media.parentNode===zoom.stage ? zoom : print;
    media.remove();
    if(media instanceof HTMLVideoElement){
      media.pause();
      media.removeAttribute('src');
      media.load();
    }else if(media.src.startsWith('blob:'))URL.revokeObjectURL(media.src);
    mark(item,failed?'error':'');
    showSound(false);
  }
  function play(item,audible=false){
    if(!selected || player)return;
    const media=player=selected.motion ? document.createElement('video') : new Image();
    const ready=()=>{if(player===media)mark(item,'playing')};
    const fail=()=>{if(player===media)stop(true)};
    media.className='motion-clip';
    media.setAttribute('aria-hidden','true');
    media.onerror=fail;
    mark(item,'loading');
    item.stage.append(media);
    if(selected.motion){
      media.playsInline=true;
      media.muted=!audible;
      media.disablePictureInPicture=true;
      media.onplaying=ready;
      media.onended=()=>{if(player===media)stop()};
      media.src=selected.motion;
      showSound(audible);
      media.play().catch(fail);
    }else{
      const clip=recent.get(selected.src);
      media.alt='';
      media.onload=ready;
      media.src=clip ? URL.createObjectURL(clip) : selected.src;
    }
  }
  function reset(){clearHold();stop();}
  // Changing stories replaces thumbnail elements. Release the previous set.
  life.addEventListener('life:show',()=>{
    visible.disconnect();
    for(const image of life.querySelectorAll('.motion-thumb img')){
      if(waiting.has(image))visible.observe(image);
    }
  });
  life.addEventListener('life:photo',({detail})=>{
    reset();
    selected=(detail.motion||detail.animated) ? detail : null;
    for(const item of [print,zoom]){
      item.toggle.hidden=!selected;
      item.stage.classList.toggle('has-motion',!!selected);
      mark(item);
    }
    sound.hidden=!selected?.motion;
    showSound(false);
  });
  for(const type of ['pointercancel','pointerup']){
    document.addEventListener(type,event=>{if(hold?.pointerId===event.pointerId)clearHold()},true);
  }
  viewer.addEventListener('close',reset);
  document.addEventListener('viewchange',reset);
  document.addEventListener('visibilitychange',()=>{if(document.hidden)reset()});
  window.addEventListener('pagehide',reset);

  let fetching=false,revision='empty',last=0;
  async function refresh(force=false){
    if (root.dataset.view!=='pixel' || fetching || (!force && Date.now()-last<30000)) return;
    const controller=new AbortController(), timeout=setTimeout(()=>controller.abort(),12000);
    fetching=true;
    retry.disabled=true;
    try{
      const res=await fetch(host+'/api/life?action=entries',{credentials:'omit',signal:controller.signal,cache:'no-store'});
      if(!res.ok)throw Error();
      const state=await res.json();
      if(!Array.isArray(state.entries)||typeof state.revision!=='string')throw Error();
      if (revision!==state.revision) {
        const entries=state.entries.map(e=>({date:e.date,title:e.title,story:e.story,
          photos:e.photos.map(publicPhoto)}));
        life.dispatchEvent(new CustomEvent('life:refresh',{detail:{entries}}));
        revision=state.revision;
      }
      last=Date.now();
      retry.hidden=true;
    }catch{retry.hidden=false;}
    finally{clearTimeout(timeout);retry.disabled=false;fetching=false;}
  }
  retry.onclick=()=>refresh(true);
  document.addEventListener('viewchange',()=>refresh());
  document.addEventListener('visibilitychange',()=>{if(!document.hidden)refresh()});
  window.addEventListener('pageshow',e=>{if(e.persisted)refresh(true)});
  refresh();
})();
