// Pixel landscape. All coordinates below are in virtual pixels.
(() => {
  const byId = id => document.getElementById(id);
  const root = document.documentElement;
  const canvas = byId("vista");
  if (!canvas) return;
  const ctx = canvas.getContext("2d");
  const hero = byId("top");
  const stage = document.querySelector(".stage");
  const night = () => root.dataset.theme === "dark";
  const zh = () => root.lang === "zh-CN";
  const reduced = matchMedia("(prefers-reduced-motion: reduce)");

  function draw() {
    if (root.dataset.view === "professional") return;
    const width = hero.clientWidth, height = hero.clientHeight;
    const px = width > 1600 ? 4 : width > 760 ? 3 : 2;
    const w = canvas.width = Math.ceil(width/px);
    const h = canvas.height = Math.ceil(height/px);
    const small = width <= 850;
    const dark = night();
    let seed=6421;
    const rnd = n => ((seed = Math.imul(seed,1664525)+1013904223>>>0) / 4294967296 * n)|0;
    function box(x,y,a,b,color) {
      ctx.fillStyle=color;
      ctx.fillRect(Math.round(x),Math.round(y),Math.round(a),Math.round(b));
    }
    function disc(x,y,r,c,scale=1) {
      for(let i=-r;i<=r;i++){
        const m = Math.floor(Math.sqrt(r*r-i*i)*scale+.5);
        box(x-m,y+i,2*m+1,1,c);
      }
    }
    const scene=hero.getBoundingClientRect();
    const intro=hero.querySelector('.intro').getBoundingClientRect();
    const island=stage.getBoundingClientRect();
    const edge=Math.floor((intro.left-scene.left)/px);
    const freeRight=Math.ceil((intro.right-scene.left)/px)+5;
    const freeBelow=Math.ceil((intro.bottom-scene.top)/px)+6;
    const base=h-9;
    const grass=dark?["#ffc162","#c95947","#864034","#492b2a","#160f17"]:["#ebfc7a","#a7dc49","#61b448","#247c49","#20272b"];
    const puff=dark?["#692438","#511d30","#411727"]:["#fff6da","#ffd49f","#ff9263"];

    // A full-colour pixel sunset. The far sky fades to a quiet field behind the bio.
    function gradient(x1,y1,x2,y2,stops){
      const g=ctx.createLinearGradient(x1,y1,x2,y2);
      for(const [t,c] of stops)g.addColorStop(t,c);
      return g;
    }
    const sky=dark
      ? [[0,'#130f1a'],[.4,'#341329'],[.72,'#8e1a33'],[1,'#fb5334']]
      : [[0,'#ec2535'],[.34,'#ff6049'],[.65,'#ff9957'],[1,'#ffdb91']];
    // In the stacked layout, keep the red part of the sky behind the island.
    box(0,0,w,h,gradient(0,small?freeBelow:0,0,h,sky));
    const wash=dark?'#161119':'#fff6e8';
    // Fade out from the text like a pool of light, without a visible column edge.
    ctx.save();
    ctx.translate((edge+freeRight)/2,(intro.top-scene.top+intro.height*.62)/px);
    ctx.scale(intro.width/px*(small ? 1.22 : 1.03),intro.height/px*(small ? .91 : 1.24));
    const mask=ctx.createRadialGradient(0,0,0,0,0,1);
    for(const [t,alpha] of [[0,'f9'],[.4,'ed'],[.55,'dd'],[.72,'9e'],[.9,'27'],[1,'00']]){
      mask.addColorStop(t,wash+alpha);
    }
    box(-1,-1,2,2,mask);
    ctx.restore();

    // Pixel sun with horizontal breaks at the horizon.
    const sx=Math.round(small?w*.88:Math.min(w*.915,(island.right-scene.left)/px+11));
    const sy=Math.round(small?freeBelow+(h-freeBelow)*.49:h*.434);
    const sunR=Math.round(Math.min((small?44:72)/px,w*(small ? .08 : .066)));
    const glow=ctx.createRadialGradient(sx,sy,0,sx,sy,3*sunR);
    glow.addColorStop(0,dark?'#ff3c23aa':'#ffed8fc9');
    glow.addColorStop(1,dark?'#ff3c2300':'#ff9d4900');
    box(0,0,w,h,glow);
    for(let i=-sunR;i<=sunR;i++){
      if(i>sunR*.32 && i%4===0)continue;
      const half=Math.round(Math.sqrt(sunR*sunR-i*i));
      const ink=dark?(i<0?'#ff573f':'#ff3432'):(i<sunR*.25?'#fffad7':'#ffeb9b');
      box(sx-half,sy+i,2*half+1,1,ink);
    }

    function cloud(x,y,s) {
      const lobes=[[-23,0,3],[-18,-2,5],[-11,-3,4],[-4,-7,8],[6,-4,6],[12,-2,3],[19,0,5],[25,0,2]];
      x=Math.round(x); y=Math.round(y);
      for(const [j,ink] of [[2,puff[2]],[1,puff[1]],[0,puff[0]]]){
        const off=Math.round(s*j*1.9);
        for(const [a,b,r] of lobes) {
          const m=Math.max(1,Math.round(r*s));
          for(let t=-m;t<=m;t++){
            const length=Math.floor(Math.sqrt(m*m-t*t)*1.01);
            let yy=Math.round(y+b*s)+t;
            if(yy<=y-(j===0?1:0)) box(x+(a-j)*s-length,yy+off,2*length+1,1,ink);
          }
        }
      }
      box(x-28*s,y,59*s,1,puff[0]);
      box(x-22*s,y+2*s,25*s,1,puff[1]);
      box(x+15*s,y+4*s,13*s,1,puff[1]); box(x-31*s,y+3*s,9*s,1,puff[0]);
      box(x-13*s,y+6*s,18*s,1,puff[0]); box(x+32*s,y,3*s,1,puff[0]);
    }

    // The sky details stay out of the reading column on every screen size.
    for(let i=0;i<w*h/(dark?245:1130);i++){
      const x=rnd(w),y=rnd(h*.76);
      if(x>edge-5 && x<freeRight && y<freeBelow)continue;
      if(Math.hypot(x-sx,y-sy)<sunR+3)continue;
      const star=dark?['#fee6a0','#ffdfcb','#ff8275'][i%3]:'#ffefd5';
      box(x,y,1,1,star);
      if(i%7===0){box(x-1,y,3,1,star);box(x,y-1,1,3,star)}
    }
    if(!small){
      if(edge>13)cloud(edge-42,h*.20,1.04);
      if(edge>16)cloud(edge-36,h*.55,.84);
      cloud(freeRight+24,h*.145,.76);
      cloud(w-8,h*.16,1.08);
      cloud(freeRight+22,h*.65,.68);
      cloud(sx+sunR,h*.54,.81);
      if(w>580)cloud(w-26,h*.35,.6);
    }else{
      cloud(w*.04,freeBelow+(h-freeBelow)*.35,.65);
      cloud(w*.96,freeBelow+(h-freeBelow)*.28,.7);
      cloud(w*.84,sy+sunR*.84,.53);
    }
    for(let x=-7;x<w+30;x+=24+rnd(25)){
      const y=Math.max(freeBelow+15,base-12-rnd(4));
      cloud(x,y,.35+.03*rnd(13));
    }

    // Warm haze on distant buildings, deep red and ink in the foreground.
    const layers=dark ? [
      ['#8b3144','#632535','#ffc177','#ae484b'],
      ['#4d1c2c','#341625','#ffa84c','#9f3942'],
      ['#28131f','#1d0e1b','#ff6a38','#592030'],
    ] : [
      ['#f9a074','#f68762','#ffeb9d','#ffbe82'],
      ['#d85546','#bb383c','#ffe193','#f87d55'],
      ['#8b2930','#5f1b2a','#ffba58','#b74039'],
    ];
    const room=Math.floor((scene.bottom-intro.bottom-25)/px)-9;
    const floor=Math.min(room,Math.round((small?51:98)/px));
    const belowIsland=Math.floor((scene.bottom-island.bottom-7)/px)-12;
    const middle=(island.left+island.width*.5-scene.left)/px;
    const right=(island.right-island.width*.1-scene.left)/px;
    const ox=Math.min(w-19,Math.max(Math.round(.936*w),Math.ceil(right)+20));
    function building(x,ht,wide,depth) {
      const [wall,shade,light,trim]=layers[depth],y=base-ht;
      const edge=wide-(wide>8?3:2);
      box(x,y,wide,ht,wall);
      box(x+edge,y,wide-edge,ht,shade);
      box(x,y,edge,1,trim);
      if(wide>5 && rnd(3))box(x+1,y-2,wide-4,2,wall);
      if(wide>6 && rnd(4)===0)box(x+wide-3,y-4,1,4,shade);
      const style=rnd(4);
      if(style===0) {
        for(let j=y+2;j<base;j+=3)box(x+1,j,edge-1,1,trim);
      } else if(style===1 && ht>12) {
        for(let k=1;k<edge;k+=3)box(x+k,y+1,1,ht-1,trim);
      } else {
        for(let j=y+2;j<base;j+=3)for(let k=1;k<edge;k+=2){
          if(rnd(5)<2)box(x+k,j,1,1,light);
        }
      }
    }
    function blocks(depth) {
      for(let x=-4;x<w;){
        const span=6+rnd(7)+depth;
        const district=.65+.19*Math.cos(x*.048+depth)+.16*Math.sin(x*.092);
        const distance=Math.abs(x+span/2-middle)*px/island.width;
        const clearance=belowIsland+floor*Math.max(0,distance-.13)*1.65;
        const ht=Math.min(clearance,floor)*(.30+.44*district+rnd(30)/100)*[1,.68,.32][depth];
        building(x,Math.max(3,Math.round(ht)),span,depth);
        x+=span-1+rnd(2);
      }
    }
    blocks(0);
    // The Lujiazui towers rise only in the free margin beside the island.
    const tall=Math.max(46,Math.round((small?105:width<1200?166:198)/px));
    const oy=base-tall;
    const [wall,shade,light,trim]=layers[1];
    const tower=ox-15;
    const top=Math.max(oy+Math.round(tall*.24),tower<right+4?base-belowIsland-7:0);
    for(let j=0;j<base-top;j++){
      const shift=Math.floor(3*j/(base-top));
      const span=6+shift;
      box(tower-shift,top+j,span,1,wall);
      box(tower+4-shift,top+j,2+shift,1,shade);
      if(j%3===0)box(tower-shift,top+j,4,1,trim);
    }
    for(let i=0;i<6;i++)box(tower+i,top-Math.floor(i*.6),1,4,wall);
    const notch=oy+Math.round(.38*tall);
    box(ox+9,notch,8,base-notch,wall);
    box(ox+15,notch,2,base-notch,shade);
    box(ox+10,notch+1,5,2,light);
    box(ox+11,notch+3,3,2,light);
    for(let y=notch+6;y<base;y+=3)box(ox+10,y,4,1,trim);
    // Pearl Tower with a bright rim on the two observation decks.
    box(ox,oy,1,tall,shade);
    for(const dx of [-2,2])box(ox+dx,oy+15,1,tall-15,wall);
    const lower=Math.round(tall*.59);
    for(let j=0;j<tall-lower;j++)for(const dir of [-1,1]){
      box(ox+dir*(1+Math.floor(j*.43))-1,oy+lower+j,3,1,shade);
    }
    for(const [dy,r] of [[8,1],[16,4],[lower,6]]){
      disc(ox,oy+dy,r,shade);
      disc(ox-1,oy+dy-1,r-1,wall);
      box(ox-r-1,oy+dy,2*r+3,1,trim);
      if(r>1)box(ox-r+2,oy+dy-2,r-1,1,light);
    }
    blocks(1);
    blocks(2);
    const foliage=dark?['#632436','#401929','#321322','#200f19','#130c15']:['#ff673e','#d12c26','#981628','#5f1222','#301020'];
    for(let layer=0;layer<3;layer++){
      let line=[];
      for(let x=-9;x<w+10;x+=5+rnd(8)){
        const rad=4+rnd(5), slope=Math.max(0,1-Math.min(x,w-x)/64);
        const y=base-3+layer*3-6*slope-2*Math.cos(.042*x+layer);
        for(let a=-rad;a<=rad;a++){
          let tip=Math.round(y-Math.sqrt(rad*rad-a*a)*.86);
          line[x+a]=Math.min(line[x+a]||base,tip);
        }
      }
      for(let x=0;x<w;x++){
        let y=line[x]||base;
        box(x,y,1,base-y,foliage[layer+1]);
        box(x,y,1,2+rnd(2),foliage[layer]);
        if(rnd(4)===0)box(x,y+3+rnd(2),1,1,foliage[layer]);
        if(rnd(6)===0)box(x,y+5,2,1,foliage[layer+2]);
      }
    }
    const dirt=dark?['#130d17','#2d1421','#522333','#872834']:['#24151d','#501b24','#8d2b29','#c75432'];
    box(0,base,w,10,dirt[1]);
    for(let x=0;x<w;x++){
      if(x%2===0)box(x,base+5,2,3,dirt[1+rnd(3)]);
      box(x,base+5+rnd(3),1+rnd(2),1,dirt[rnd(4)]);
      let drop=3+rnd(2);
      box(x,base-1,1,drop+3,grass[4]);
      box(x,base,1,drop+1,grass[3]);box(x,base,1,2+rnd(2),grass[2]);
      box(x,base,1,1+rnd(2),grass[1]);box(x,base,1,1,grass[0]);
      if(rnd(8)==0){box(x,base-2,1,3,grass[1]);box(x-1,base-3,1,2,grass[0]);box(x+1,base-2,1,1,grass[1]);}
    }
    for(let x=7;x<w;x+=9+rnd(26)){
      const y=base-3-rnd(4);
      const flower=dark?'#ff5353':['#fff','#fff584','#ff3544','#ff2429'][rnd(4)];
      box(x,y,1,base-y,grass[3]);box(x+1,y+2,1,1,grass[0]);
      box(x-1,y,3,1,flower);box(x,y-1,1,3,flower);box(x,y,1,1,'#ffad28');
    }
    box(0,h-1,w,1,dirt[0]);
  }
  if (ctx) {
    new ResizeObserver(draw).observe(hero);
    draw();
  }
  const coins=[...stage.querySelectorAll(".coin")],fly=byId("flight"),score=byId("score"),bonus=byId("bonus");
  const email=byId("mail");
  const face=stage.querySelector(".island");
  function labels(){
    email.title=(zh()?"复制邮箱地址 ":"Copy email address ")+document.querySelector(".email-address").textContent;
    email.setAttribute("aria-label",email.title);
    face.title = zh()?"查看个人照片":"View portrait";
    face.setAttribute("aria-label",face.title);
    coins.forEach((coin,i)=>{
      coin.title=zh()?"派无人机收集金币":"Send the drone to collect a coin";
      coin.setAttribute("aria-label",coin.title+" "+(i+1));
    });
  }
  labels();
  new MutationObserver(()=>{ if(ctx)draw();labels() }).observe(root,{attributes:true,attributeFilter:["lang","data-theme","data-view"]});
  email.onclick=()=>byId("copy-email").click();
  const message=byId("email-status");
  new MutationObserver(()=>{
    if(message.textContent) message.dataset.email=document.querySelector(".email-address").textContent;
  }).observe(message,{childList:true});

  // Clicking a coin sends the quadcopter along a short curved flight path.
  let count=0,queue=[],busy=false;
  const wait=ms=>new Promise(done=>setTimeout(done,ms));
  async function collect(){
    if(busy)return;
    busy=true;
    while(queue.length){
      const coin=queue.shift();
      const dx=coin.offsetLeft-fly.offsetLeft+(coin.offsetWidth-fly.offsetWidth)/2;
      const dy=coin.offsetTop-fly.offsetTop+(coin.offsetHeight-fly.offsetHeight)/2;
      const middle='translate('+dx*.5+'px,'+(dy*.5-24)+'px)';
      const end='translate('+dx+'px,'+dy+'px)';
      const travel=async frames=>{if(!reduced.matches)await fly.animate(frames,{duration:460,easing:'ease-in-out',fill:'forwards'}).finished};
      await travel([{transform:'none'},{transform:middle+' rotate(-8deg)'},{transform:end}]);
      coin.classList.add('taken');
      count++;
      score.textContent=(zh()?'已收集金币 ':'Coins collected ')+count+'/3';
      if(count===3)bonus.hidden=false;
      await travel([{transform:end},{transform:middle+' rotate(8deg)'},{transform:'none'}]);
      fly.getAnimations().forEach(a=>a.cancel());
    }
    if(count===3){
      await wait(2100);
      bonus.hidden=true;
      count=0;
      coins.forEach(c=>{c.classList.remove("taken");c.disabled=false});
    }
    busy=false;
  }
  for(const coin of coins)coin.onclick=()=>{coin.disabled=true;queue.push(coin);collect()};
})();

