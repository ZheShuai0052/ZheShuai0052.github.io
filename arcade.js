// The arcade is built only on first play. All artwork uses an integer pixel grid.
(() => {
  'use strict';
  const W = 360, H = 200, gold = '#ffdc46', ivory = '#fff4db', ink = '#17152c';
  const translate = (en, zh) => document.documentElement.lang === 'zh-CN' ? zh : en;
  const clamp = (x, a, b) => Math.max(a, Math.min(b, x));
  const quiet = matchMedia('(prefers-reduced-motion: reduce)');
  let dialog, canvas, ctx, scenery, raf, previous, state, drone, player, coins, remaining, best;
  let elapsed, frameTime, penalty, grace, jumpBuffer, motes, destination;
  const held = new Map();
  const active = key => [...held.values()].includes(key);
  const ui = selector => dialog.querySelector(selector);
  const fmt = seconds => seconds.toFixed(1) + 's';
  const highKey = () => 'zhe-gemini-' + dialog.dataset.game + '-best';
  const length = () => drone ? 30 : 45;
  const roofs = [[0,179,72], [91,144,57], [167,110,60], [249,77,51], [308,146,52], [19,72,50]];
  // The upper left ledge is reachable from the first step using a double jump.
  const routes = {
    drone: [[63,132],[60,48],[167,82],[185,163],[298,137],[324,36]],
    robot: [[50,161],[120,125],[43,53],[196,91],[275,58],[335,127]]
  };
  function rect(x,y,w,h,color) {
    ctx.fillStyle = color;
    ctx.fillRect(Math.round(x),Math.round(y),Math.round(w),Math.round(h));
  }
  function disc(x,y,r,color) {
    for (let d = -r; d <= r; d++) {
      const span = Math.round(Math.sqrt(r*r - d*d));
      rect(x-span,y+d,2*span+1,1,color);
    }
  }
  function shine(x,y,r,color) {
    rect(x-r,y,2*r+1,1,color);
    rect(x,y-r,1,2*r+1,color);
  }
  function backdrop() {
    scenery = document.createElement('canvas');
    scenery.width = W; scenery.height = H;
    ctx = scenery.getContext('2d');
    let seed = 606;
    const rnd = max => (seed = seed * 16807 % 2147483647) % max;
    const sky = drone ?
      ['#302253','#973762','#eb5763','#ff9267','#ffd787'] :
      ['#10173a','#24245b','#494686','#9768a2','#ffa283'];
    const glow = drone ? '#fff5b5' : '#cdfaff';
    const ramp = ctx.createLinearGradient(0,0,0,168);
    sky.forEach((v,i) => ramp.addColorStop(i/4,v));
    rect(0,0,W,H,ramp);
    for (let i = 0; i < 103; i++) {
      const x = rnd(W), y = rnd(106);
      rect(x,y,1,1,i%3 ? '#ffe7e66a' : ivory);
      if (i%14===1) shine(x,y,1,ivory);
    }
    const sx = drone ? 242 : 103, sy = drone ? 89 : 60, r = drone ? 31 : 21;
    disc(sx,sy,r+10, '#fff2c00e'); disc(sx,sy,r+5, '#fff3d916');
    disc(sx,sy,r,glow);
    if (drone) {
      for(let i=0;i<5;i++)rect(sx-32,sy+5+i*6,64,1+Math.floor(i/2),sky[3]);
    } else {
      for(let i=0;i<12;i++)disc(sx-12+rnd(24),sy-11+rnd(23),2+rnd(3),'#8ac5eb30');
    }
    // Cloud banks, far skyline and the three spheres of a riverside tower.
    for(let j=0;j<13;j++) {
      const x=rnd(W), y=67+rnd(73);
      const tint = drone ? '#ffe7a855' : '#d095df35';
      for(let i=-7;i<=7;i++)rect(x+i*4,y,4,-1-rnd(9-Math.abs(i)),tint);
      rect(x-33,y+2,50,1,tint); rect(x+28,y-3,8,1,tint);
    }
    const wall = drone ? ['#db625f','#a33757','#4f2649'] : ['#7f598d','#4f4078','#292755'];
    const edge = drone ? ['#ae4352','#812846','#321e40'] : ['#5d4b87','#39356e','#1a1c41'];
    const tx = drone ? 109 : 237;
    for (let row=0;row<3;row++) {
      if (row===1) {
        rect(tx-1,55,2,110,edge[1]); rect(tx-3,85,7,77,wall[1]);
        for(const [cy,sz] of [[74,3],[91,8],[136,13]]) {
          disc(tx,cy,sz,edge[1]);
          rect(tx-sz,cy,sz*2+1,2,'#ffc084');
          rect(tx-3,cy-sz+2,4,1,'#ffd49e');
        }
        for(let i=0;i<12;i++)for(const sign of [-1,1])rect(tx+sign*i,134+i*2,3,5,wall[1]);
        rect(tx-1,53,2,2,'#ffed9a');
      }
      for(let x=-3; x<W;) {
        const w=6+row*4+rnd(12), y=122+row*17+rnd(25)-rnd(row?30:24);
        rect(x,y,w,170-y,wall[row]); rect(x+w-4,y,4,170-y,edge[row]);
        if(rnd(2)) rect(x+2,y-4,w-5,4,wall[row]);
        if(!rnd(3)) rect(x+3,y-11,1,12,wall[row]);
        for(let a=x+2;a<x+w-4;a+=3) for(let b=y+2;b<167;b+=4) {
          if(!rnd(4))rect(a,b,1+rnd(2),2,rnd(4)?'#ffb77e':'#fff195');
        }
        x+=w+rnd(3);
      }
    }
    rect(0,168,W,32,edge[2]); rect(0,169,W,2,wall[1]);
    for(let i=0;i<560;i++) {
      const x=rnd(W), y=172+rnd(28);
      rect(x,y,rnd(10),1,Math.abs(x-sx)<16+rnd(15) ? '#ffd382aa' : rowColor());
    }
    function rowColor(){return rnd(7) ? wall[rnd(3)]+'8f' : '#ffb674aa'}
    if (!drone) for(const [x,y,width] of roofs) {
      const dock = y===72;
      const floor = dock ? y+12 : H;
      rect(x,y,width,floor-y,'#121329');
      rect(x+3,y+4,width-6,floor-4-y,'#242445');
      if(dock)for(const a of [x+4,x+width-16]){
        rect(a,y+10,12,5,ink); rect(a+1,y+13,10,2,'#7defff');
        rect(a+2,y+15,8,3,'#85eaff80'); rect(a+3,y+18,6,3,'#85eaff40');
      }
      for(let i=x+8;i<x+width-9;i+=10) for(let j=y+13;j<floor;j+=14) {
        rect(i,j,6,8,ink); rect(i,j,5,6,rnd(4)?'#3a436b':'#e78065');
        rect(i,j+3,6,1,'#242445');
      }
      rect(x-1,y,width+2,7,ink);
      rect(x,y+1,width,4,'#d33950'); rect(x,y,width,2,'#ffb576');
      for(let k=x+4;k<x+width-2;k+=8)rect(k,y+2,2,2,'#912e49');
      for(const a of [x+2,x+width-5]) rect(a,y+2,3,2,ivory);
    }
    ctx = canvas.getContext('2d');
  }

  function drawCoin(x,y,phase) {
    const w = 2 + Math.round(4*Math.abs(Math.cos(phase*3.6)));
    disc(x,y,10,'#ffc53333');
    rect(x-w+1,y-7,w*2-1,15,ink); rect(x-w-1,y-5,w*2+3,11,ink);
    rect(x-w,y-5,2*w+1,11,'#e66b16'); rect(x-w+1,y-6,2*w-1,13,gold);
    rect(x-w,y-3,1,6,'#fffcb9');
    if(w>=4) {
      rect(x-w+2,y-4,w*2-3,9,'#f89817');
      rect(x-1,y-3,2,6,ivory);
      rect(x-2,y+2,4,1,ivory);
      rect(x-2,y-5,4,1,ivory);
    }
    if(Math.sin(phase*4)>.5)shine(x+w-1,y-5,2,'white');
  }

  function drawDrone(x,y,t) {
    const red='#ff364a';
    for(const s of [-1,1]){
      const wing=x+s*10, span=4+Math.round(Math.sin(t*47)*3);
      rect(wing-2,y-5,5,6,ink); rect(wing-1,y-4,3,3,red);
      rect(wing-7,y-6,15,2,ink);rect(wing-span,y-6,span*2+1,1,'#b6faff');
      rect(wing-3,y,7,3,ink);rect(wing-1,y+1,3,1,ivory);
    }
    rect(x-6,y-5,13,13,ink); rect(x-8,y-3,17,9,ink);
    rect(x-5,y-4,11,11,ivory);rect(x-7,y-2,15,7,'#dfedff');
    rect(x-4,y-4,9,2,red); rect(x-6,y-1,13,6,ink);
    rect(x-4,y,2,3,'#61eefc');rect(x+2,y,2,3,'#61eefc');
    rect(x-2,y+6,5,2,red);
  }

  function drawBot(x,y) {
    const {grounded,vx,vy} = player;
    const stride = !grounded ? (vy < 0 ? 3 : -2) : vx ? Math.round(Math.sin(elapsed*22)*3) : 0;
    const white='#fff5d8', red='#ff3952';
    y+=9;
    for(const s of [-1,1]) {
      const foot=x+s*(3+stride), step=s*stride>1 ? 2 : 0;
      rect(x+s*3-2,y-7,5,6,ink);
      rect(foot-3,y-4-step,7,5,ink);rect(foot-2,y-3-step,5,3,red);
      rect(foot-2,y-3-step,3,1,white);
      const elbow = y-10-s*stride;
      rect(x+s*6-2,elbow-2,5,7,ink); rect(x+s*6-1,elbow-1,3,3,white);
      rect(x+s*6-1,elbow+2,3,2,'#9bc5ea');
    }
    const direction = player.facing;
    rect(x-5,y-14,11,10,ink);rect(x-4,y-13,9,7,white);rect(x-2,y-10,5,3,'#d42442');
    rect(x-6,y-21,13,11,ink);rect(x-8,y-19,17,8,ink);
    rect(x-5,y-20,11,9,white);rect(x-7,y-18,15,6,'#c7daf4');
    rect(x-5+direction,y-18,11,6,ink);
    for(const side of [-1,1])rect(x+direction*2+side*3-1,y-17,2,3,'#63fbff');
    rect(x-2,y-20,5,2,red);rect(x-8*direction-1,y-17,3,4,red);
    rect(x-5,y-11,11,2,red);
    rect(x-direction*10-2,y-11+Math.round(Math.sin(frameTime*8)),7,2,red);
  }

  function obstacles(){
    return [[113,105+Math.sin(elapsed*1.8)*65],[241,103+Math.cos(elapsed*1.5)*65]];
  }
  function drawMine(x,y) {
    disc(x,y,15,'#ff376742');
    for(let i=0;i<8;i++) {
      const a=i*Math.PI/4 + frameTime;
      rect(x+Math.cos(a)*10-1,y+Math.sin(a)*10-1,3,3,'#ffebf4');
    }
    disc(x,y,9,ink);disc(x,y,8,'#f72e5e');disc(x,y,6,ink);
    rect(x-3,y-2,2,5,'#ff7592');rect(x+2,y-2,2,5,'#ff7592');
    rect(x-4,y-3,2,2,'#ff7592');rect(x+3,y-3,2,2,'#ff7592');
  }
  function burst(x,y,bad=false) {
    if (quiet.matches) return;
    for(let i=0; i<17; i++) {
      const angle=Math.random()*Math.PI*2, speed=13+Math.random()*47;
      motes.push({x,y,vx:speed*Math.cos(angle),vy:speed*Math.sin(angle),age:0,
        color:bad ? '#ff5073' : [gold,ivory,'#ff892d'][i%3]});
    }
  }
  function draw(){
    ctx.drawImage(scenery,0,0);
    for(const [x,y] of [[134,30],[149,22]])shine(x,y,Math.cos(frameTime*3+x)>.1?2:1,ivory);
    if(drone)for(const [x,y] of obstacles()) drawMine(x,y);
    for(const [i,c] of coins.entries()){
      if(!c.collected)drawCoin(c.x,c.y+Math.sin(i*2+frameTime*3)*1.75,frameTime+i);
    }
    if(destination)shine(destination.x,destination.y,3,ivory);
    if(player.immune<=0 || quiet.matches || Math.floor(elapsed*8)%2===0) {
      if(drone)drawDrone(player.x,player.y+Math.sin(frameTime*6),frameTime);
      else drawBot(player.x,player.y);
    }
    for(const p of motes)rect(p.x,p.y,p.age<.24?2:1,p.age<.24?2:1,p.color);
    if(penalty>0) {
      ctx.fillStyle = '#ff124020'; ctx.fillRect(0,0,W,H);
      ctx.fillStyle = ink;ctx.font='bold 12px monospace';
      const x=clamp(player.x,16,W-16), y=Math.max(14,player.y-19);
      rect(x-12,y-11,25,15,ink);
      ctx.fillStyle = '#ff8a91';ctx.fillText('-3s',x-11,y);
    }
  }
  function controlsOff(){
    destination=null; held.clear();
    for(const b of dialog.querySelectorAll('[data-dir]')) b.classList.remove('pressed');
  }
  function jump(){
    jumpBuffer=.12;
  }
  function fly(dt) {
    const p=player;
    let x=Number(active('right'))-Number(active('left')), y=Number(active('down'))-Number(active('up'));
    if(x||y) destination=null;
    if(destination) {
      x=destination.x-p.x; y=destination.y-p.y;
      if(Math.hypot(x,y)<1.5){destination=null;x=y=0}
    }
    const speed=123/Math.max(1,Math.hypot(x,y));
    p.x=clamp(p.x+x*speed*dt,15,W-15);
    p.y=clamp(p.y+y*speed*dt,11,H-10);
    for(const [a,b] of obstacles()){
      if (p.immune<=0 && Math.hypot(p.x-a,p.y-b)<16) {
        hurt();
        p.x+=p.x<a?-18:18;
        destination=null;
      }
    }
  }
  function hurt(){
    burst(player.x,player.y,true);
    remaining-=3;
    penalty=.55;
    player.immune=1.1;
    announce(translate('Three second penalty','扣除三秒'));
  }
  function hop(dt){
    const p=player;
    p.vx=(Number(active('right'))-Number(active('left')))*108;
    if(p.vx)p.facing=Math.sign(p.vx);
    grace=p.grounded ? .085 : Math.max(0,grace-dt);
    if(jumpBuffer>0 && (grace>0 || p.airJump)) {
      if(grace<=0) { p.airJump=false;burst(p.x,p.y+8) }
      grace=0;
      jumpBuffer=0;
      p.vy=-205;
    }
    jumpBuffer=Math.max(0,jumpBuffer-dt);
    const oldFeet=p.y+10;
    p.x=clamp(p.x+p.vx*dt,8,W-8);
    p.vy=Math.min(290,p.vy+439*dt);
    p.y+=p.vy*dt;
    if(p.y<13){p.y=13;p.vy=Math.max(0,p.vy)}
    p.grounded=false;
    for (const [x,y,w] of roofs) {
      if (p.vy>=0 && p.x>x-4 && p.x<x+w+4 && oldFeet<=y && p.y+10>=y) {
        p.y=y-10;p.vy=0;p.grounded=p.airJump=true;
        p.home=[x+w/2,y-10];
      }
    }
    if (p.y>H+12){
      [p.x,p.y]=p.home;
      p.grounded=true;p.vy=0;hurt();
    }
  }
  function step(dt) {
    remaining-=dt; elapsed+=dt;
    player.immune-=dt; penalty-=dt;
    if (drone) fly(dt);
    else hop(dt);
    if (remaining<=0) {remaining=0;finish(false);return}
    for (const c of coins) {
      if (!c.collected && Math.hypot(c.x-player.x,c.y-player.y)<15) {
        c.collected=true;
        burst(c.x,c.y);
        const score=coins.filter(item=>item.collected).length;
        ui('.za-score').textContent=score+' / 6';
        announce(translate('Coins ','金币 ')+score+' / 6');
        if(score===6)finish(true);
      }
    }
    for(const p of motes) {
      p.age+=dt;
      p.vy+=90*dt;
      p.x+=p.vx*dt; p.y+=p.vy*dt;
    }
    motes=motes.filter(p=>p.age<.5);
  }
  function tick(now) {
    if(!dialog.open)return;
    const dt=Math.min(.10,(now-previous)/1000);
    previous=now;
    if(state==='playing'){
      // Bound the simulation step to prevent tunneling through a thin rooftop.
      const count=Math.ceil(dt*120);
      for(let i=0;i<count && state==='playing';i++) step(dt/count);
      updateTime();
    }
    if(!quiet.matches) frameTime+=dt;
    draw();
    if (state==='playing' || (state==='ready' && !quiet.matches))raf=requestAnimationFrame(tick);
  }
  function label(button,text) {
    button.title=text;
    button.setAttribute('aria-label',text);
  }
  function announce(text){ui('.za-status').textContent=text}
  function updateTime(){
    const t=ui('.za-clock'), s=Math.ceil(remaining)+'s';
    if (t.textContent!==s)t.textContent=s;
    t.classList.toggle('za-low',remaining<=6);
  }
  function setState(s){
    state=s;
    dialog.dataset.state=s;
    const pause=ui('.za-pause');
    pause.disabled=!['playing','paused'].includes(s);
    const action=ui('.za-action');
    pause.innerHTML=s==='paused' ? icon('play') : icon('pause');
    label(pause,s==='paused' ? translate('Resume','继续') : translate('Pause (P)','暂停 (P)'));
    const message={
      ready:translate('Start','开始游戏'), playing:'', paused:translate('Resume','继续游戏'),
      won:translate('Play again','再玩一次'), lost:translate('Try again','再试一次')
    }[s];
    action.innerHTML=icon('play')+message;
    ui('.za-result').hidden=!['won','lost','paused'].includes(s);
    if(s==='paused'){
      ui('.za-title').textContent=translate('Paused','游戏暂停');
      ui('.za-detail').textContent=translate('Time left ','剩余时间 ')+Math.ceil(remaining)+'s';
    }
    if(s!=='playing') {
      controlsOff();jumpBuffer=0;
      action.focus({preventScroll:true});
    } else {
      canvas.focus({preventScroll:true});
    }
    cancelAnimationFrame(raf);
    previous=performance.now();
    draw();
    if(s==='playing' || (s==='ready'&&!quiet.matches)) raf=requestAnimationFrame(tick);
  }
  function bestScore(){
    ui('.za-best').textContent=translate('Best ','最佳 ')+(best?fmt(best):'—');
  }
  function finish(win){
    const cost=length()-remaining;
    const newBest=win && (!best || cost<best);
    if(newBest) {
      best=cost;
      try{localStorage.setItem(highKey(),String(best))}catch{}
      bestScore();
    }
    const title=win?translate('All six collected!','六枚金币，全收齐！'):translate('Time’s up','时间到');
    const detail=win?(newBest?translate('New best ','新纪录 '):translate('Time ','用时 '))+fmt(cost):
      translate('Coins ','金币 ')+ui('.za-score').textContent;
    ui('.za-title').textContent=title;
    ui('.za-detail').textContent=detail;
    setState(win?'won':'lost');announce(title+' '+detail);
  }
  function reset(game,run=false){
    drone=game==='drone';
    dialog.dataset.game=game;
    for(const b of dialog.querySelectorAll('[data-mode]'))b.setAttribute('aria-pressed',String(game===b.dataset.mode));
    const name=ui('[data-mode="'+game+'"]').textContent;
    const hint=drone ? translate('Fly with arrows or tap the sky. Dodge the red sparks.',
      '按方向键或轻点天空飞行。躲开红色电球。') :
      translate('Move left or right. Tap jump or Space twice to double jump.',
        '左右移动。连按两次跳跃键或空格可以二段跳。');
    ui('.za-hint').textContent=hint;
    ui('.za-mission').textContent=translate('Collect all 6 coins','收集全部 6 枚金币');
    canvas.setAttribute('aria-label',name+' · '+ui('.za-mission').textContent+' · '+hint);
    label(ui('[data-dir="up"]'),drone?translate('Up','向上'):translate('Jump','跳跃'));
    ui('[data-dir="up"] span').textContent=drone?'':translate('Jump','跳跃');
    best=0;
    try{best=Number(localStorage.getItem(highKey()))||0}catch{}
    bestScore();
    frameTime=elapsed=penalty=grace=jumpBuffer=0;
    remaining=length();
    player={x:20,y:drone?102:169,vy:0,vx:0,grounded:true,airJump:true,home:[20,169],immune:0,facing:1};
    coins=routes[game].map(([x,y])=>({x,y,collected:false}));
    motes=[];
    ui('.za-score').textContent='0 / 6';updateTime();
    backdrop();setState('ready');
    announce(name+' · '+hint);
    if(run)setState('playing');
  }
  function play(){
    if(['won','lost'].includes(state))reset(dialog.dataset.game);
    if(state!=='playing')setState('playing');
  }
  function hold(key,dir){
    if(state==='ready')play();
    if(state!=='playing')return;
    if(!drone&&dir==='up')jump();
    held.set(key,dir);
    ui('[data-dir="'+dir+'"]').classList.add('pressed');
  }
  function release(key){
    const dir=held.get(key);
    held.delete(key);
    if(dir&&!active(dir))ui('[data-dir="'+dir+'"]').classList.remove('pressed');
  }

  function icon(key){
    const paths={
      close:'M4 4L16 16M16 4L4 16',reset:'M3 8V3M3 8H8M3 8A7 7 0 1 1 4 14',
      pause:'M7 4V16M13 4V16',play:'M5 3L16 10L5 17Z',
      left:'M10 4L4 10L10 16M4 10H17',right:'M10 4L16 10L10 16M16 10H3',
      up:'M4 10L10 4L16 10M10 4V17',down:'M4 10L10 16L16 10M10 16V3'
    };
    return '<svg aria-hidden="true" viewBox="0 0 20 20"><path d="'+paths[key]+'"/></svg>';
  }
  function build(){
    dialog=document.createElement('dialog');
    dialog.id='zhe-arcade';
    dialog.setAttribute('aria-label',translate('Gemini arcade','双子游戏厅'));
    const key=(dir,text)=>'<button type="button" data-dir="'+dir+'" aria-label="'+text+'">'+icon(dir)+'<span></span></button>';
    const tool=(action,text)=>'<button type="button" class="za-'+action+'" title="'+text+'" aria-label="'+text+'">'+icon(action)+'</button>';
    dialog.innerHTML=
      '<header class="za-top">'+
        '<button type="button" data-mode="drone">'+translate('Sky Circuit','云端巡航')+'</button>'+
        '<button type="button" data-mode="robot">'+translate('Rooftop Relay','屋顶接力')+'</button>'+
        '<i aria-hidden="true"></i>'+tool('close',translate('Close','关闭'))+
      '</header>'+
      '<section class="za-playfield">'+
        '<div class="za-hud">'+
          '<i class="za-coin" aria-hidden="true"></i><span class="za-score"></span>'+
          '<span class="za-best"></span><span class="za-clock"></span>'+
          tool('pause',translate('Pause','暂停'))+tool('reset',translate('Restart (R)','重新开始 (R)'))+
        '</div>'+
        '<div class="za-screen">'+
          '<canvas width="360" height="200" tabindex="0"></canvas>'+
          '<div class="za-result" hidden><strong class="za-title"></strong><span class="za-detail"></span></div>'+
          '<button type="button" class="za-action" autofocus></button>'+
        '</div>'+
        '<div class="za-pad">'+
          '<div class="za-side">'+key('left',translate('Left','向左'))+key('right',translate('Right','向右'))+'</div>'+
          '<div class="za-copy"><b class="za-mission"></b><span class="za-hint"></span></div>'+
          '<div class="za-side">'+key('down',translate('Down','向下'))+key('up','')+'</div>'+
        '</div>'+
      '</section><span class="sr-only za-status" role="status"></span>';
    document.body.append(dialog);
    canvas=ui('canvas');
    ui('.za-action').onclick=play;
    ui('.za-pause').onclick=()=>setState(state==='playing'?'paused':'playing');
    ui('.za-reset').onclick=()=>reset(dialog.dataset.game,true);
    ui('.za-close').onclick=()=>dialog.close();
    dialog.onclick=e=>{if(e.target===dialog)dialog.close()};
    for(const btn of dialog.querySelectorAll('[data-mode]')){
      btn.onclick=()=>{if(dialog.dataset.game!==btn.dataset.mode)reset(btn.dataset.mode)};
    }
    function point(ev){
      if(!drone)return;
      if(state==='ready')play();
      if(state!=='playing')return;
      const r=canvas.getBoundingClientRect();
      destination={x:clamp((ev.clientX-r.left)/r.width*W,15,W-15),y:clamp((ev.clientY-r.top)/r.height*H,11,H-10)};
    }
    canvas.onpointerdown=e=>{
      if(!drone || e.button!==0)return;
      canvas.setPointerCapture(e.pointerId);point(e);
    };
    canvas.onpointermove=e=>{if(canvas.hasPointerCapture(e.pointerId))point(e)};
    for(const btn of dialog.querySelectorAll('[data-dir]')) {
      btn.onpointerdown=e=>{
        if(e.button!==0)return;
        e.preventDefault();
        btn.setPointerCapture(e.pointerId);
        hold(e.pointerId,btn.dataset.dir);
      };
      btn.onlostpointercapture=btn.onpointerup=btn.onpointercancel=e=>release(e.pointerId);
      btn.oncontextmenu=e=>e.preventDefault();
      btn.addEventListener('click',e=>{
        if(!e.detail){
          const key=Symbol();
          hold(key,btn.dataset.dir);setTimeout(()=>release(key),150);
        }
      });
    }
    const dirs={ArrowLeft:'left',KeyA:'left',ArrowRight:'right',KeyD:'right',
      ArrowDown:'down',KeyS:'down',ArrowUp:'up',KeyW:'up'};
    dialog.onkeydown=e=>{
      if(e.ctrlKey||e.altKey||e.metaKey)return;
      if(e.code==='KeyP' || e.code==='KeyR'){
        e.preventDefault();
        if(e.repeat)return;
        if(e.code==='KeyR')reset(dialog.dataset.game,true);
        else if(state==='playing'||state==='paused')ui('.za-pause').click();
        return;
      }
      if(e.code==='Space' && e.target.tagName==='BUTTON' && e.target!==ui('.za-action'))return;
      const dir=dirs[e.code] || (e.code==='Space'&&!drone?'up':'');
      if(!dir&&e.code!=='Space')return;
      e.preventDefault();
      if(e.repeat)return;
      if(e.code==='Space'&&state!=='playing'){play();return}
      if(dir)hold(e.code,dir);
    };
    dialog.onkeyup=e=>release(e.code);
    const pause=()=>{if(dialog.open&&state==='playing')setState('paused')};
    const visibility=()=>{if(document.hidden)pause()};
    const closeOnSwitch=()=>dialog.close();
    window.addEventListener('blur',pause);
    document.addEventListener('visibilitychange',visibility);
    document.addEventListener('viewchange',closeOnSwitch);
    function dispose(){
      if (!dialog || dialog.open) return;
      cancelAnimationFrame(raf);
      controlsOff();
      window.removeEventListener('blur',pause);
      document.removeEventListener('visibilitychange',visibility);
      document.removeEventListener('viewchange',closeOnSwitch);
      dialog.remove();dialog=null;
    }
    dialog.onclose=dispose;
  }
  window.ZheArcade={
    open(game='drone'){
      if(dialog && !dialog.open)dialog.onclose();
      if(!dialog)build();
      if(!dialog.open)dialog.showModal();
      reset(game==='robot'?'robot':'drone');
    }
  };
})();
