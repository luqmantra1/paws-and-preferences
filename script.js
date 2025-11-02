// Paws & Preferences — mobile-optimized version

const COUNT = 14;
const stack = document.getElementById('stack');
const progressBar = document.getElementById('progressBar');
const intro = document.getElementById('intro');
const startBtn = document.getElementById('startBtn');
const skipBtn = document.getElementById('skipBtn');
const summary = document.getElementById('summary');
const summaryTitle = document.getElementById('summary-title');
const summaryMsg = document.getElementById('summary-msg');
const likedThumbs = document.getElementById('liked-thumbs');
const likeBtn = document.getElementById('like-btn');
const dislikeBtn = document.getElementById('dislike-btn');
const undoBtn = document.getElementById('undo-btn');
const restartBtn = document.getElementById('restart');
const themeToggle = document.getElementById('themeToggle');
const shareBtn = document.getElementById('shareBtn');

let cards = [], index = 0, liked = [], history = [];

// === UTILITIES ===
const makeCatUrl = seed => `https://cataas.com/cat?${encodeURIComponent(seed)}`;

function updateProgress(){
  const pct=Math.round((index/COUNT)*100);
  progressBar?.setAttribute('stroke-dasharray',`${pct},100`);
}

function createCard(url,i){
  const card=document.createElement('div');
  card.className='card'; card.dataset.index=i;
  card.style.willChange='transform'; card.style.transform='translateZ(0)';

  const likeBadge=document.createElement('div');
  likeBadge.className='like-badge'; likeBadge.textContent='LIKE';
  const nopeBadge=document.createElement('div');
  nopeBadge.className='nope-badge'; nopeBadge.textContent='NOPE';
  card.append(likeBadge,nopeBadge);

  const img=document.createElement('img');
  img.src=url; img.alt='Cute cat'; img.loading='lazy';
  card.appendChild(img);

  const meta=document.createElement('div');
  meta.className='meta';
  meta.innerHTML=`<div class="name">Cat #${i+1}</div><div class="tag">Swipe to show preference</div>`;
  card.appendChild(meta);

  attachPointerHandlers(card,likeBadge,nopeBadge);
  return card;
}

function renderStack(){
  stack.innerHTML='';
  cards.forEach((c,i)=>{ c.style.zIndex=i+1; stack.appendChild(c); });
  gsap.fromTo('.card',{y:40,scale:0.98,opacity:0},{
    y:0,scale:1,opacity:1,duration:0.7,ease:'power3.out',
    stagger:{from:'end',amount:0.45}
  });
  updateProgress();
}

function record(card,likedFlag){
  index++;
  const url=card.querySelector('img').src;
  history.push({url,liked:likedFlag});
  if(likedFlag) liked.push(url);
  updateProgress();
}

function flyAway(card,dir){
  const x=dir==='right'?window.innerWidth*1.1:-window.innerWidth*1.1;
  gsap.to(card,{
    duration:0.5,x,y:-80,rotation:dir==='right'?30:-30,opacity:0,
    ease:'power1.in',onComplete:()=>{card.remove();checkDone();}
  });
}

// smoother pointer handlers
function attachPointerHandlers(card,likeBadge,nopeBadge){
  let startX=0,startY=0,curX=0,curY=0,dragging=false;
  const threshold=120;
  const setTS=(x,y,rot,scale)=>{
    card.style.transform=`translate(${x}px,${y}px) rotate(${rot}deg) scale(${scale})`;
  };

  card.addEventListener('pointerdown',e=>{
    e.preventDefault(); card.setPointerCapture(e.pointerId);
    dragging=true; startX=e.clientX; startY=e.clientY;
    card.style.transition='none'; card.style.zIndex=9999;
  });

  window.addEventListener('pointermove',e=>{
    if(!dragging) return;
    requestAnimationFrame(()=>{
      curX=e.clientX-startX; curY=e.clientY-startY;
      const rot=curX/12;
      const scale=1-Math.min(0.06,Math.abs(curX)/800);
      setTS(curX,curY,rot,scale);
      likeBadge.classList.toggle('active',curX>20);
      nopeBadge.classList.toggle('active',curX<-20);
    });
  },{passive:true});

  window.addEventListener('pointerup',e=>{
    if(!dragging) return; dragging=false;
    try{card.releasePointerCapture(e.pointerId);}catch(_){}
    card.style.transition='';
    if(curX>threshold){record(card,true);flyAway(card,'right');}
    else if(curX<-threshold){record(card,false);flyAway(card,'left');}
    else{setTS(0,0,0,1);likeBadge.classList.remove('active');nopeBadge.classList.remove('active');}
    curX=curY=0;
  });
}

function checkDone(){
  if(!stack.querySelectorAll('.card').length) showSummary();
}

function summaryMessage(count){
  if(count===0) return "You didn't like any cats this round — brave and decisive!";
  if(count<=3) return 'You liked a few — selective taste. Quality over quantity!';
  if(count<=8) return "You're a soft-hearted cat whisperer!";
  return 'Cat enthusiast alert — you clearly love kitties!';
}

function showSummary(){
  summary.classList.add('active');
  summaryTitle.textContent=`You liked ${liked.length} cat${liked.length===1?'':'s'}`;
  summaryMsg.textContent=summaryMessage(liked.length);
  likedThumbs.innerHTML='';
  liked.forEach(u=>{
    const img=document.createElement('img');
    img.src=u;img.alt='liked cat';likedThumbs.appendChild(img);
  });
  if(window.confetti&&liked.length>0){
    confetti({particleCount:60,spread:60,origin:{y:0.4}});
    setTimeout(()=>confetti({particleCount:40,spread:90,origin:{y:0.6}}),300);
  }
}

function initialize(){
  cards=[];liked=[];history=[];index=0;
  summary.classList.remove('active');likedThumbs.innerHTML='';
  for(let i=0;i<COUNT;i++){
    const url=makeCatUrl(`paws-${Date.now()}-${i}`);
    const card=createCard(url,i);
    card.style.transform=`translateY(${i*6}px) scale(${1-i*0.005})`;
    card.style.opacity=1-i*0.02;cards.push(card);
  }
  cards.reverse();renderStack();
}

// === BUTTONS ===
likeBtn.onclick=()=>{const top=stack.querySelector('.card:last-child');if(!top)return;record(top,true);flyAway(top,'right');};
dislikeBtn.onclick=()=>{const top=stack.querySelector('.card:last-child');if(!top)return;record(top,false);flyAway(top,'left');};
undoBtn.onclick=()=>{
  const last=history.pop();if(!last)return;
  index=Math.max(0,index-1);if(last.liked)liked.pop();
  const card=createCard(last.url,index);card.style.zIndex=cards.length+1;
  stack.appendChild(card);updateProgress();
};
restartBtn.onclick=initialize;

// === INTRO & THEME ===
startBtn.onclick=()=>gsap.to(intro,{opacity:0,scale:0.98,duration:0.35,ease:'power2.in',onComplete:()=>intro.style.display='none'});
skipBtn.onclick=()=>intro.style.display='none';
themeToggle.onclick=()=>document.body.classList.toggle('light');

// === SHARE ===
shareBtn.onclick=async()=>{
  const text=`I liked ${liked.length} cats on Paws & Preferences!`;
  if(navigator.share){
    try{await navigator.share({title:'My favourite cats',text});}catch(e){}
  }else{
    try{await navigator.clipboard.writeText(text);alert('Summary copied to clipboard — paste to share!');}
    catch(e){alert('Copy failed — share manually.');}
  }
};

// === INIT ===
window.addEventListener('load',()=>{initialize();updateProgress();});
