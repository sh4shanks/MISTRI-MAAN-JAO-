const $ = id => document.getElementById(id);
const levels = [
  {name:'CHHOTI DEEWAR',desc:'Aaram se shuru karo. Har joint ko grout se fill kar do.',rows:3,cols:4,reward:100},
  {name:'KITCHEN WALL',desc:'Kitchen ki deewar hai — finishing bilkul clean honi chahiye.',rows:4,cols:4,reward:150},
  {name:'BATHROOM PRO',desc:'Zyada joints, zyada mehnat. Mistri ki asli pariksha!',rows:4,cols:5,reward:200},
  {name:'THE BIG FLOOR',desc:'Bada contract mila hai. Ek bhi gap chhootna nahi chahiye.',rows:5,cols:5,reward:275},
  {name:'THEKEDAAR SPECIAL',desc:'Final job! Apni saari skills dikha do.',rows:5,cols:6,reward:400}
];
const tools = [
  {id:'basic',name:'BASIC TROWEL',icon:'🪚',desc:'Seedha-saadha, bharosemand tool.',cost:0},
  {id:'pro',name:'PRO FINISHER',icon:'🛠️',desc:'Smooth finish ke liye upgraded kit.',cost:180},
  {id:'gold',name:'GOLDEN MISTRI',icon:'✨',desc:'Thekedaari level ka premium tool.',cost:450}
];
const achievements = [
  {id:'first',icon:'🧱',name:'PEHLA KAAM',desc:'Complete your first contract.',test:s=>s.cleared>=1},
  {id:'five',icon:'🏅',name:'PAANCH KA PANCH',desc:'Clear all five contracts.',test:s=>s.cleared>=5},
  {id:'rich',icon:'💰',name:'COIN SETH',desc:'Collect 500 coins.',test:s=>s.coins>=500},
  {id:'tools',icon:'🧰',name:'TOOL COLLECTOR',desc:'Own all available tools.',test:s=>s.owned.length===tools.length}
];
const defaultState={name:'Mistri',coins:0,score:0,cleared:0,unlocked:1,best:null,owned:['basic'],equipped:'basic',times:[]};
let state={...defaultState,...JSON.parse(localStorage.getItem('mistri-maan-jao-save')||'{}')};
let levelIndex=0,filled=new Set(),startedAt=null,elapsed=0,timerInterval=null,soundOn=true,toastTimeout;
function save(){localStorage.setItem('mistri-maan-jao-save',JSON.stringify(state));renderStats()}
function formatTime(s){return String(Math.floor(s/60)).padStart(2,'0')+':'+String(s%60).padStart(2,'0')}
function showToast(msg){$('toast').textContent=msg;$('toast').classList.add('show');clearTimeout(toastTimeout);toastTimeout=setTimeout(()=>$('toast').classList.remove('show'),2200)}
function beep(freq=540,duration=.07){if(!soundOn)return;try{const ctx=new(window.AudioContext||window.webkitAudioContext)();const osc=ctx.createOscillator(),gain=ctx.createGain();osc.type='sine';osc.frequency.value=freq;gain.gain.setValueAtTime(.045,ctx.currentTime);gain.gain.exponentialRampToValueAtTime(.001,ctx.currentTime+duration);osc.connect(gain);gain.connect(ctx.destination);osc.start();osc.stop(ctx.currentTime+duration)}catch(e){}}
function renderStats(){
  $('coinCount').textContent=state.coins;$('playerName').textContent=state.name;$('avatarInitial').textContent=(state.name[0]||'M').toUpperCase();
  $('levelsCleared').textContent=state.cleared+' / 5';$('totalScore').textContent=state.score+' PTS';$('bestTime').textContent=state.best===null?'--:--':formatTime(state.best);
  $('rankValue').textContent=state.cleared===5?'MASTER MISTRI':state.cleared>=3?'SENIOR MISTRI':state.cleared>=1?'JUNIOR MISTRI':'NAYA MISTRI';
  $('toolName').textContent=tools.find(t=>t.id===state.equipped)?.name||'BASIC TROWEL';
  renderLevels();renderTools();renderAchievements();renderLeaderboard();
}
function renderLevels(){
  $('levelList').innerHTML=levels.map((l,i)=>`<button class="level-item ${i===levelIndex?'active':''}" data-level="${i}" ${i>=state.unlocked?'disabled':''}><span class="level-number">${String(i+1).padStart(2,'0')}</span><span class="level-meta"><b>${l.name}</b><small>${l.rows*l.cols} tiles</small></span><span class="level-check">${i<state.cleared?'✓':i>=state.unlocked?'⌑':''}</span></button>`).join('');
  document.querySelectorAll('[data-level]').forEach(b=>b.addEventListener('click',()=>{levelIndex=Number(b.dataset.level);buildBoard()}));
}
function renderTools(){
  $('toolGrid').innerHTML=tools.map(t=>{const owned=state.owned.includes(t.id),equipped=state.equipped===t.id;return `<article class="tool-card"><div class="tool-art">${t.icon}</div><h4>${t.name}</h4><p>${t.desc}</p><button data-tool="${t.id}" class="${equipped?'equipped':''}" ${!owned&&state.coins<t.cost?'disabled':''}>${equipped?'✓ EQUIPPED':owned?'EQUIP':`UNLOCK · ${t.cost} ◈`}</button></article>`}).join('');
  document.querySelectorAll('[data-tool]').forEach(b=>b.addEventListener('click',()=>{const t=tools.find(x=>x.id===b.dataset.tool);if(state.owned.includes(t.id)){state.equipped=t.id;showToast(t.name+' equipped!')}else if(state.coins>=t.cost){state.coins-=t.cost;state.owned.push(t.id);state.equipped=t.id;showToast('New tool unlocked!')}save();}));
}
function renderAchievements(){
  $('achievementList').innerHTML=achievements.map(a=>{const done=a.test(state);return `<div class="achievement ${done?'':'locked'}"><span class="achievement-icon">${a.icon}</span><span><b>${a.name}</b><small>${a.desc}</small></span><span class="unlock">${done?'UNLOCKED':'LOCKED'}</span></div>`}).join('');
}
function renderLeaderboard(){$('leaderboard').innerHTML=`<div class="leader-row"><span>01</span><b>${escapeHtml(state.name.toUpperCase())}</b><strong>${state.score.toLocaleString()} PTS</strong></div>`}
function escapeHtml(s){return String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]))}
function startClock(){if(startedAt!==null)return;startedAt=Date.now()-elapsed*1000;timerInterval=setInterval(()=>{elapsed=Math.floor((Date.now()-startedAt)/1000);$('timer').textContent=formatTime(elapsed)},500)}
function stopClock(){clearInterval(timerInterval);timerInterval=null}
function buildBoard(){
  stopClock();startedAt=null;elapsed=0;filled.clear();$('timer').textContent='00:00';$('completeOverlay').classList.add('hidden');
  const level=levels[levelIndex],board=$('board');board.innerHTML='';board.style.setProperty('--cols',level.cols);board.style.setProperty('--rows',level.rows);
  $('levelTitle').textContent=String(levelIndex+1).padStart(2,'0')+' — '+level.name;$('levelDescription').textContent=level.desc;
  const total=(level.rows-1)*level.cols+level.rows*(level.cols-1)+(level.rows-1)*(level.cols-1);
  board.style.aspectRatio=(level.cols/level.rows).toFixed(2);
  for(let r=0;r<level.rows*2-1;r++)for(let c=0;c<level.cols*2-1;c++){
    const el=document.createElement(r%2===0&&c%2===0?'div':'button');
    if(el.tagName==='BUTTON'){el.className='grout-cell';el.type='button';el.setAttribute('aria-label','Fill grout joint');el.dataset.joint=filled.size;el.addEventListener('click',()=>fillJoint(el,total))}
    else el.className='tile-cell';
    board.appendChild(el);
  }
  updateProgress(total);renderLevels();
}
function fillJoint(el,total){
  if(el.classList.contains('filled'))return;startClock();el.classList.add('filled');filled.add(el);beep(520+Math.min(filled.size*7,180),.055);updateProgress(total);
  if(filled.size===total)completeLevel();
}
function updateProgress(total){const pct=Math.round(filled.size/total*100);$('progressLabel').textContent=pct+'%';$('progressBar').style.width=pct+'%';$('jointCount').textContent=filled.size+' / '+total+' joints filled'}
function completeLevel(){
  stopClock();const l=levels[levelIndex],bonus=Math.max(0,Math.floor((180-elapsed)*.3)),reward=l.reward+bonus;
  if(levelIndex>=state.cleared)state.cleared=levelIndex+1;
  state.unlocked=Math.max(state.unlocked,Math.min(5,levelIndex+2));state.coins+=reward;state.score+=reward*10;
  state.times.push(elapsed);if(state.best===null||elapsed<state.best)state.best=elapsed;
  $('rewardValue').textContent='+'+reward+' ◈';$('completeOverlay').classList.remove('hidden');beep(780,.18);
  save();
}
$('resetButton').addEventListener('click',()=>{buildBoard();showToast('Contract reset. Fresh start!')});
$('continueButton').addEventListener('click',()=>{if(levelIndex<4&&levelIndex<state.unlocked-1)levelIndex++;else if(levelIndex<4)levelIndex++;buildBoard();$('play').scrollIntoView({behavior:'smooth',block:'start'})});
$('soundToggle').addEventListener('click',()=>{soundOn=!soundOn;$('soundToggle').textContent=soundOn?'♫':'♩';showToast(soundOn?'Sound on':'Sound muted')});
$('profileButton').addEventListener('click',()=>{$('nameInput').value=state.name;$('profileDialog').showModal()});
$('profileForm').addEventListener('submit',e=>{e.preventDefault();const n=$('nameInput').value.trim();if(n)state.name=n.slice(0,18);save();$('profileDialog').close();showToast('Profile updated!')});
if(!localStorage.getItem('mistri-maan-jao-save'))setTimeout(()=>$('profileDialog').showModal(),500);
buildBoard();renderStats();
