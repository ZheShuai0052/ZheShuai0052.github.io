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
  function choice(parent, label, handler, src) {
    const button = document.createElement('button');
    button.type='button';
    button.setAttribute('aria-label',label);
    if(src){
      const image = new Image();
      image.loading = 'lazy';
      image.alt = '';
      image.src = src;
      button.append(image);
      button.title = label;
    } else button.textContent = label;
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
    if(cover.getAttribute('src')!==selected.src)cover.src = selected.src;
    const note = entry.place ? tr('AI postcard','AI 像素插画') : progress;
    select('#image-note').textContent=note+'  ·  '+(caption || label);
    frame.setAttribute('aria-label',tr('Enlarge ','查看大图 · ')+cover.alt);
    press(roll,photo);
    if(modal.open){
      large.src = selected.src;
      large.alt = cover.alt;
      select('.lightbox-head span').textContent=entry.date+'  /  '+label;
      select('.lightbox-bottom p').textContent=(photos.length>1 ? progress+'  ·  ' : '')+(caption||label);
      modal.setAttribute('aria-label',label);
      back.hidden=forward.hidden=photos.length<2;
    }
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
      tr('Photo ','照片 ')+(i+1)+' '+words(pic.caption),()=>showPhoto(i),pic.src));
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
    stories.forEach((entry,i)=>choice(picker,entry.date+' · '+heading(entry),()=>showStory(i),entry.photos[0].src));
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
          photos:e.photos.map(p=>{
            if(!/^[a-f0-9]{32}\.webp$/.test(p.file))throw Error();
            return {src:host+'/api/life?action=photo&file='+p.file,caption:p.caption};
          })}));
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
