/* Bekki's Solutions Premium JS v1.0
   - Unified rAF bus
   - Custom cursor (desktop only, fine pointer)
   - Hero scroll-scrub video (currentTime driven by scrollY) + poster fallback (3s timeout)
   - Hero parallax + word reveal
   - Press-band reveal
   - Glyph Constellation scroll-draw (signature effect, unique to Bekki)
   - Pinned Ledger: 4 entries, scroll progress drives entry index + progress bar, no dead space
   - Count-up stats (IntersectionObserver, fires on enter)
   - Reveal IO
   - Magnetic buttons (desktop only)
   - Mobile drawer
*/
(function(){
'use strict';

/* ---------- rAF bus ---------- */
var sFns=[],mFns=[],fFns=[],sY=0,sD=true,mx=innerWidth/2,my=innerHeight/2,mD=true,ticking=false;
function tick(){
  ticking=false;
  if(sD){sY=window.scrollY||window.pageYOffset||0;for(var i=0;i<sFns.length;i++){try{sFns[i](sY)}catch(e){}}sD=false}
  if(mD){for(var j=0;j<mFns.length;j++){try{mFns[j](mx,my)}catch(e){}}mD=false}
  for(var k=0;k<fFns.length;k++){try{fFns[k]()}catch(e){}}
  if(fFns.length)schedule();
}
function schedule(){if(!ticking){ticking=true;requestAnimationFrame(tick)}}
addEventListener('scroll',function(){sD=true;schedule()},{passive:true});
addEventListener('resize',function(){sD=true;mD=true;schedule()},{passive:true});
document.addEventListener('mousemove',function(e){mx=e.clientX;my=e.clientY;mD=true;schedule()},{passive:true});

var desktop=matchMedia('(min-width:1100px)').matches;
var fine=matchMedia('(pointer:fine)').matches;
var rm=matchMedia('(prefers-reduced-motion:reduce)').matches;

/* ---------- INTRO ---------- */
(function(){
  var intro=document.getElementById('intro');
  if(!intro)return;
  var delay=rm?100:1500;
  setTimeout(function(){intro.classList.add('is-done')},delay);
})();

/* ---------- CURSOR ---------- */
if(desktop&&fine&&!rm){
  var halo=document.getElementById('cursor-halo'),dot=document.getElementById('cursor-dot');
  if(halo&&dot){
    var cx2=mx,cy2=my;
    mFns.push(function(x,y){dot.style.transform='translate3d('+x+'px,'+y+'px,0) translate(-50%,-50%)'});
    fFns.push(function(){cx2+=(mx-cx2)*0.18;cy2+=(my-cy2)*0.18;halo.style.transform='translate3d('+cx2+'px,'+cy2+'px,0) translate(-50%,-50%)'});
    schedule();
    document.querySelectorAll('a,button,.service-card-home,.testimonial-card,.svc-row,.value-card,.process-step').forEach(function(el){
      el.addEventListener('mouseenter',function(){dot.classList.add('is-hover')});
      el.addEventListener('mouseleave',function(){dot.classList.remove('is-hover')});
    });
  }
}

/* ---------- NAV SOLID + LIVE --nav-h ---------- */
/* The glass bar is fixed and intentionally taller in default state than in the scrolled is-solid
   state. Every "first section" of every page (hero, page-hero) clears the bar via
   padding-top:calc(var(--nav-h) + N). We measure offsetHeight after every relevant change
   (scroll into solid state, resize, font-load) so no headline ever slides under the bar. */
var shell=document.getElementById('nav-shell');
function setNavH(){
  if(!shell)return;
  var h=shell.offsetHeight||96;
  document.documentElement.style.setProperty('--nav-h',h+'px');
}
if(shell){
  setNavH();
  sFns.push(function(y){
    var solid=y>40;
    shell.classList.toggle('is-solid',solid);
    setNavH();
  });
  addEventListener('resize',setNavH,{passive:true});
  /* Re-measure once Lusitana/Lato finish loading (changes nav-mark line height). */
  if(document.fonts&&document.fonts.ready){document.fonts.ready.then(setNavH).catch(function(){})}
  /* Image-load triggered remeasure: logo PNG decode shifts nav height by 1-3px. */
  var logoImg=shell.querySelector('.nav-mark-icon');
  if(logoImg){
    if(logoImg.complete)setNavH();else logoImg.addEventListener('load',setNavH,{once:true});
  }
}
sD=true;schedule();

/* ---------- HERO SCROLL-SCRUB VIDEO ---------- */
/* Hero defaults to 100vh poster mode (no dead scrub track). Only if the mp4 actually
   loads do we add the .hero--scrub class which expands the section to 200vh and
   re-enables the scrub timing + the press-band negative margin handoff. If the file
   404s or stalls past 3s, we stay in poster mode and the next section sits flush. */
(function(){
  if(rm)return;
  var stage=document.getElementById('hero-stage');
  var hero=document.getElementById('hero');
  if(!stage||!hero)return;

  var src=hero.getAttribute('data-hero-video');
  if(!src)return;

  var v=document.createElement('video');
  v.className='hero-scrub-video';
  v.muted=true;v.defaultMuted=true;v.playsInline=true;v.preload='auto';v.loop=false;
  v.setAttribute('muted','');v.setAttribute('playsinline','');v.setAttribute('aria-hidden','true');
  v.src=src;
  stage.appendChild(v);

  var dur=5,ready=false,target=0,raf=0,COMPLETE=0.92;
  function scrollOut(){var h=(hero?hero.offsetHeight:0)-innerHeight;if(h<=0)h=stage.offsetHeight;return Math.max(1,h)}
  var range=scrollOut()*COMPLETE;
  function measure(){range=scrollOut()*COMPLETE}

  v.addEventListener('loadedmetadata',function(){dur=v.duration||5});
  v.addEventListener('canplay',function(){
    if(ready)return;
    ready=true;
    /* Promote hero to the tall scrub track so scroll-driven scrub has room to play. */
    hero.classList.add('hero--scrub');
    measure();
    v.classList.add('ready');
    try{v.pause()}catch(e){}
    apply();
  });
  /* 3-second poster auto-fallback: if the video has not become ready, hero stays 100vh, no dead band. */
  var stall=setTimeout(function(){if(!ready){/* poster mode persists; no class toggle. */}},3000);
  v.addEventListener('canplay',function(){clearTimeout(stall)},{once:true});
  v.addEventListener('error',function(){clearTimeout(stall)});

  function tickV(){raf=0;var cur=v.currentTime||0;var next=cur+(target-cur)*0.5;if(Math.abs(target-cur)<0.008)next=target;try{v.currentTime=next}catch(e){}if(Math.abs(target-next)>0.008)raf=requestAnimationFrame(tickV)}
  function apply(){if(!ready||!dur)return;var p=Math.min(1,Math.max(0,scrollY/range));target=p*(dur-0.05);if(!raf)raf=requestAnimationFrame(tickV)}
  sFns.push(apply);
  addEventListener('resize',function(){measure();apply()},{passive:true});
})();

/* ---------- HERO PARALLAX & SCROLL DRIFT ---------- */
(function(){
  var hero=document.getElementById('hero'),stage=document.getElementById('hero-stage'),content=document.getElementById('hero-content'),bg=document.querySelector('.hero-bg');
  if(!hero||!stage)return;
  var visible=true;
  new IntersectionObserver(function(es){visible=es[0].isIntersecting},{rootMargin:'100px 0px'}).observe(hero);
  var hmx=0,hmy=0,hsp=0;
  function apply(){
    if(rm)return;
    var ez=hsp*hsp*(3-2*hsp);
    if(stage)stage.style.transform='translate3d('+(hmx*-8)+'px,'+(hmy*-8)+'px,0) scale('+(1.0+ez*0.06)+')';
    if(content){content.style.transform='translate3d('+(hmx*6)+'px,'+(hmy*6+hsp*-110)+'px,0) scale('+(1+hsp*0.06)+')';content.style.opacity=Math.max(0,1-hsp*1.5)}
    if(bg)bg.style.transform='scale('+(1.06+hsp*0.06)+') translate3d(0,'+(hsp*24)+'px,0)';
  }
  mFns.push(function(x,y){if(!visible||rm)return;var r=hero.getBoundingClientRect();if(y>r.bottom)return;hmx=x/innerWidth-0.5;hmy=y/innerHeight-0.5;apply()});
  sFns.push(function(y){if(!visible&&y>innerHeight*1.2)return;hsp=Math.min(1,y/innerHeight);apply()});
})();

/* ---------- GLYPH CONSTELLATION SCROLL-DRAW (signature effect) ---------- */
/* The SVG paints 8 service nodes around a central BS monogram path.
   On scroll, lines draw between them in sequence using stroke-dashoffset.
   Falls back to fully-drawn end state under prefers-reduced-motion. */
(function(){
  var sec=document.querySelector('.constellation');
  if(!sec)return;
  var svg=sec.querySelector('.constellation-svg');
  if(!svg)return;
  var lines=Array.prototype.slice.call(svg.querySelectorAll('.c-line'));
  var nodes=Array.prototype.slice.call(svg.querySelectorAll('.c-node'));
  var labels=Array.prototype.slice.call(svg.querySelectorAll('.c-label'));
  /* compute path lengths so the dasharray exactly equals the line length, smooth draw.
     Fallback to euclidean length parsed from the d-attribute when getTotalLength returns 0
     or NaN (Chrome can do this for perfectly axis-aligned short paths before layout). */
  function euclidFromD(d){
    var m=/M\s*([-\d.]+)[\s,]+([-\d.]+)\s*L\s*([-\d.]+)[\s,]+([-\d.]+)/i.exec(d||'');
    if(!m)return 0;
    var dx=parseFloat(m[3])-parseFloat(m[1]);
    var dy=parseFloat(m[4])-parseFloat(m[2]);
    return Math.sqrt(dx*dx+dy*dy);
  }
  lines.forEach(function(l){
    var len=0;
    try{len=l.getTotalLength()||0}catch(e){len=0}
    if(!len||!isFinite(len)){len=euclidFromD(l.getAttribute('d'))}
    if(!len||!isFinite(len))len=1;
    l.style.strokeDasharray=len;
    l.style.strokeDashoffset=len;
    l.setAttribute('data-len',len);
  });
  if(rm){
    lines.forEach(function(l){l.style.strokeDashoffset=0});
    nodes.forEach(function(n){n.classList.add('on')});
    labels.forEach(function(lb){lb.classList.add('on')});
    return;
  }
  var visible=false;
  new IntersectionObserver(function(es){visible=es[0].isIntersecting;if(visible){sD=true;schedule()}},{rootMargin:'0px 0px -10%'}).observe(sec);

  sFns.push(function(){
    if(!visible)return;
    var r=sec.getBoundingClientRect();
    /* progress: how far the centre of the section has passed the viewport centre */
    var p=Math.min(1,Math.max(0,(innerHeight*0.6-r.top)/(r.height*0.7)));
    /* nodes pop in order with the first ~25% of progress */
    var nodeCount=nodes.length;
    var perNode=0.25/Math.max(1,nodeCount);
    nodes.forEach(function(n,i){var t=(p-i*perNode)/perNode;if(t>=0.2)n.classList.add('on');else n.classList.remove('on')});
    labels.forEach(function(lb,i){var t=(p-i*perNode-0.05)/perNode;if(t>=0.2)lb.classList.add('on');else lb.classList.remove('on')});
    /* lines draw in sequence between 0.18 and 0.92 of progress */
    var lineStart=0.18,lineEnd=0.92;
    var pl=Math.min(1,Math.max(0,(p-lineStart)/(lineEnd-lineStart)));
    var lineCount=lines.length;
    var perLine=1/lineCount;
    lines.forEach(function(l,i){
      var lt=Math.min(1,Math.max(0,(pl-i*perLine)/perLine));
      var len=parseFloat(l.getAttribute('data-len'));
      if(!len||!isFinite(len))len=1000;
      l.style.strokeDashoffset=String(len*(1-lt));
    });
  });
})();

/* ---------- PINNED LEDGER ---------- */
/* 4 entries pinned over a 200vh track (100vh pin + 100vh scroll distance for 4 crossfades).
   Trimmed from 380vh, which left a dead pinned band after the 4th entry kicked in.
   Active entry index = floor(progress * 4), crossfade via .active class. Each entry gets
   25% of the scroll distance (= 25vh), so entry 4 reaches at p=0.75 and remains active
   through p=1, handing off to the next section exactly at the end of the track. */
(function(){
  var track=document.querySelector('.ledger-track');
  if(!track)return;
  var entries=Array.prototype.slice.call(track.querySelectorAll('.ledger-entry'));
  var photos=Array.prototype.slice.call(track.querySelectorAll('.ledger-photo'));
  var bar=track.querySelector('.ledger-progress-bar');
  var stage=track.querySelector('.ledger-stage-number .num');
  if(!entries.length)return;
  if(rm){
    /* CSS handles the reduced-motion collapse */
    return;
  }
  var visible=false;
  new IntersectionObserver(function(es){visible=es[0].isIntersecting},{rootMargin:'200px 0px'}).observe(track);

  sFns.push(function(){
    if(!visible)return;
    var r=track.getBoundingClientRect();
    var total=track.offsetHeight-innerHeight;
    var scrolled=Math.max(0,Math.min(total,-r.top));
    var p=total>0?scrolled/total:0;
    /* clamp p so the LAST entry is reached at exactly p=1 (no dead trailing space) */
    var n=entries.length;
    var idx=Math.min(n-1,Math.floor(p*n));
    /* small bias so the final entry kicks in at ~95% */
    if(p>0.95)idx=n-1;
    for(var i=0;i<n;i++){
      if(i===idx){entries[i].classList.add('active');photos[i]&&photos[i].classList.add('active')}
      else{entries[i].classList.remove('active');photos[i]&&photos[i].classList.remove('active')}
    }
    if(bar)bar.style.width=(p*100).toFixed(1)+'%';
    if(stage)stage.textContent=String(idx+1).padStart(2,'0');
  });
})();

/* ---------- COUNT-UP ---------- */
(function(){
  var io=new IntersectionObserver(function(es){es.forEach(function(e){
    if(!e.isIntersecting||e.target.dataset.done)return;
    e.target.dataset.done='1';
    if(e.target.dataset.noanim){return}
    var target=parseInt(e.target.dataset.target,10);
    var suf=e.target.dataset.suf||'';
    var start=performance.now(),dur=1700;
    function step(t){var p=Math.min(1,(t-start)/dur);var eased=1-Math.pow(1-p,3);e.target.textContent=Math.floor(eased*target)+suf;if(p<1)requestAnimationFrame(step);else e.target.textContent=target+suf}
    requestAnimationFrame(step);
  })},{threshold:0.4});
  document.querySelectorAll('.count-num').forEach(function(c){io.observe(c)});
})();

/* ---------- REVEAL ---------- */
(function(){
  var io=new IntersectionObserver(function(es){es.forEach(function(e){if(e.isIntersecting){e.target.classList.add('in');io.unobserve(e.target)}})},{threshold:0.12,rootMargin:'0px 0px -8% 0px'});
  document.querySelectorAll('.reveal').forEach(function(el){io.observe(el)});
  setTimeout(function(){document.querySelectorAll('.reveal:not(.in)').forEach(function(el){el.classList.add('in','force-in')})},2600);
})();

/* ---------- MAGNETIC BUTTONS ---------- */
if(desktop&&fine&&!rm){
  document.querySelectorAll('.btn,.nav-cta').forEach(function(btn){
    var s=0.28;
    btn.addEventListener('mousemove',function(e){var r=btn.getBoundingClientRect();var dx=e.clientX-(r.left+r.width/2);var dy=e.clientY-(r.top+r.height/2);btn.style.transform='translate('+(dx*s).toFixed(1)+'px,'+(dy*s-2).toFixed(1)+'px)'});
    btn.addEventListener('mouseleave',function(){btn.style.transform=''});
  });
}

/* ---------- MOBILE DRAWER ---------- */
(function(){
  var hamb=document.querySelector('.nav-hamburger'),drawer=document.querySelector('.mobile-drawer');
  if(!hamb||!drawer)return;
  function setOpen(o){hamb.setAttribute('aria-expanded',String(o));drawer.classList.toggle('is-open',o);document.body.style.overflow=o?'hidden':''}
  hamb.addEventListener('click',function(){setOpen(hamb.getAttribute('aria-expanded')!=='true')});
  drawer.querySelectorAll('a').forEach(function(a){a.addEventListener('click',function(){setOpen(false)})});
  document.addEventListener('keydown',function(e){if(e.key==='Escape'&&drawer.classList.contains('is-open'))setOpen(false)});
})();

})();
