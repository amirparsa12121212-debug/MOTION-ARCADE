import * as THREE from 'three';
import { FilesetResolver, PoseLandmarker } from '@mediapipe/tasks-vision';
import './style.css';
import { mountCharacterSelect } from './character-select.js';
import { PlayerTracker, smoothLandmarks, handPoints } from './core/pose-utils.js';
import { ReactionGame } from './games/reaction-game.js';
import { PenaltyKingGame } from './games/penalty-king.js';
import { MotionArcadeGame } from './games/motion-arcade.js';
import { BoxingGame } from './games/boxing-game.js';
import { Arena3D } from './games/arena-3d.js';
import { CHARACTERS } from './core/character-roster.js';
import { characterPortrait } from './core/character-portrait.js';
import { mountPowerBattleScene } from './games/power-battle-scene.js';

const games = [
  ['⚽','فوتبال','Football','حرکت پا برای شوت به دروازه'],
  ['🧤','دروازه‌بانی','Goalkeeper','واکنش سریع برای مهار توپ'],
  ['🎾','تنیس','Tennis','ضربه با حرکت دست'],
  ['🥊','بوکس','Boxing','تمرین واکنش و جاخالی'],
  ['🏹','تیراندازی آرکید','Archery','نشانه‌گیری مجازی با حرکت بدن'],
  ['🎳','بولینگ','Bowling','پرتاب توپ با حرکت دست'],
  ['🏀','بسکتبال','Basketball','پرتاب به سمت حلقه'],
  ['🏐','والیبال','Volleyball','دریافت و ضربه به توپ'],
  ['🧗','مسیر موانع','Obstacle Run','عبور از مسیر با حرکت بدن'],
  ['🍉','برش میوه','Fruit Slice','واکنش سریع به هدف‌های نمایشی'],
  ['⚡','تمرین واکنش','Reaction','هدف‌ها را سریع پیدا کن'],
  ['🟠','شکار توپ','Ball Catch','توپ‌های مجازی را جمع کن'],
  ['🏓','پینگ‌پنگ','Ping Pong','ضربه‌های سریع چپ و راست'],
  ['🎯','هدف‌گیری مجازی','Target Rush','هدف‌های آرکیدی را پیدا کن'],
  ['👑','پنالتی کینگ','Penalty King','ضربه پنالتی و مهار توپ در رقابت حرکتی'],
  ['⚡','نبرد قدرت‌ها','POWER BATTLE','قدرت‌ها را انتخاب کن و در میدان رقابت کن']
];
const modes = [{id:'solo',label:'تک‌نفره',sub:'SOLO'},{id:'duo',label:'دو نفره واقعی',sub:'2 PLAYERS'},{id:'ai',label:'رقابت با ربات',sub:'VS AI'}];
let selectedGame = 10, selectedMode = 'solo', selectedProfiles = [], aiDifficulty = 'normal', landmarker, stream, running=false, raf=0, score=0, seconds=30, lives=3, timer=null, poseCount=0, aiScore=0, smoothPlayers=[], smoothById=new Map(), playerTracker=new PlayerTracker(), reactionPlayer1=null, reactionPlayer2=null, reactionAI=null, boxingGame=null, motionGame1=null, motionGame2=null, motionGameAI=null, penaltyGame=null, lastFootPositions=[], aiNextAt=0;
const app=document.querySelector('#app');
app.innerHTML=`
<canvas id="scene"></canvas><main class="shell">
<header class="topbar"><div class="brand"><div class="brand-mark">M</div><div><div class="brand-name">MOTION ARCADE</div><div class="brand-sub">MOVE • PLAY • COMPETE</div></div></div><div class="live-pill">● ARCADE SYSTEM ONLINE</div></header>
<section class="hero"><div><div class="eyebrow">THE NEXT LEVEL OF ACTIVE PLAY</div><h1>فقط بازی نکن؛<br><span>حرکت کن و برنده شو.</span></h1><p>با دوربین گوشی بازی کن، حرکت‌هایت را به کنترل تبدیل کن و تجربه‌ای پرتحرک را روی صفحه بزرگ‌تر دنبال کن. آماده‌ای وارد میدان شوی؟</p><div class="modes" id="heroModes"></div></div><div class="hero-visual"><div class="orb"></div></div></section>
<div class="section-head"><div><h2>مجموعه بازی‌ها</h2><p>۱۶ بازی اختصاصی • هر بازی با سه شیوه رقابت</p></div><span class="live-pill">16 EXPERIENCES</span></div>
<section class="game-grid" id="games"></section>
<section class="panel hidden" id="playPanel">
<div class="section-head"><div><div class="eyebrow">GAME SESSION</div><h2 id="gameTitle">میدان واکنش</h2><p id="gameDesc">با حرکت بدن، هدف درخشان را لمس کن.</p></div><button class="back-btn" id="backBtn">بازگشت به بازی‌ها ←</button></div>
<div class="modes" id="playModes"></div><div class="difficulty hidden" id="difficulty"><span>سطح ربات:</span><button class="mode-btn active" data-level="normal">متوسط</button><button class="mode-btn" data-level="easy">آسان</button><button class="mode-btn" data-level="hard">سخت</button></div>
<div class="arena-hud" id="arenaHud">
  <div class="hud-stat health-stat"><small>جان</small><b id="health">❤️❤️❤️</b></div>
  <div class="hud-stat"><small>امتیاز</small><b id="score">0</b></div>
  <div class="hud-stat"><small>زمان</small><b><span id="time">30</span><i>ثانیه</i></b></div>
  <div class="hud-stat"><small>مرحله</small><b id="level">01</b></div>
  <div class="hud-stat"><small id="playersLabel">بازیکن</small><b id="players">0</b></div>
  <div class="hud-stat hidden" id="player2Stat"><small>امتیاز نفر دوم</small><b id="score2">0</b></div>
  <div class="hud-stat hidden" id="robotStat"><small>امتیاز ربات</small><b id="robotScore">0</b></div>
</div>
<div class="match-lineup" id="matchLineup" aria-live="polite"></div>
<div class="game-stage">
  <div class="stage-main" id="stageMain">
    <canvas id="avatarLayer" aria-hidden="true"></canvas>
    <div class="frame-guide" id="frameGuide"><div class="frame-corners"></div><strong>داخل این کادر وایسا</strong><small>تمام بدن و دست‌هایت باید دیده شوند</small></div>
    <div class="game-content">
      <div class="target-wrap"><div class="target" id="target">✦</div><div class="target target-secondary hidden" id="target2">✦</div></div>
      <h2 id="stageTitle">آماده‌ای؟</h2>
      <p class="notice" id="stageText">برای شروع، دوربین را فعال کن و اجازه دسترسی بده.</p>
      <button class="action-btn primary" id="startBtn">فعال‌سازی دوربین و شروع</button>
    </div>
  </div>
  <aside class="camera-source" aria-hidden="true"><video id="camera" autoplay playsinline muted></video></aside>
</div>
<div class="arena-status" id="cameraStatus">وضعیت: دوربین خاموش است.</div>
</section>
<div class="footer">MOTION ARCADE • BUILT FOR MOVEMENT • 16 UNIQUE MOTION GAMES</div>
</main>`;
const $=s=>document.querySelector(s);

function openPowerBattle(){
  const powers=[
    ['🔥','شعله آذر','حمله آتشین',18],['❄️','یخ‌بند','کندکردن رقیب',12],['⚡','صاعقه','ضربه سریع',20],['🌪️','گردباد','دفاع رقیب را می‌شکند',16],
    ['🛡️','سپر انرژی','دفاع قوی',0],['💚','درمان','بازیابی انرژی',0],['🌊','موج آب','ضربه متعادل',14],['🪨','سنگ آذرین','ضربه سنگین',22],
    ['🌑','سایه','حرکت غافلگیرانه',17],['☀️','نور خورشید','قدرت روشنایی',15],['🌿','ریشه','دفاع طبیعی',0],['💨','باد تند','افزایش سرعت',10],
    ['✨','ستاره','ضربه دقیق',19],['🔮','موج ذهن','کاهش انرژی حریف',13],['🧲','مغناطیس','جذب انرژی',11],['💎','کریستال','سپر کریستالی',0],
    ['🐉','اژدهای نور','حمله ویژه',24],['🌈','رنگین‌کمان','ترکیب انرژی',16],['🌋','آتشفشان','ضربه انفجاری آرکیدی',25],['🌀','فضازمان','جابجایی تاکتیکی',12]
  ];
  const supers=[['👑','تاج نیرو','یک حمله ویژه قدرتمند'],['🌌','کهکشان','بازیابی و سپر هم‌زمان'],['🐲','اژدهای کیهانی','ضربه نهایی'],['🪽','بال‌های نور','دفاع و سرعت']];
  const playerCharacter=selectedProfiles[0]?.character||CHARACTERS[0];
  const opponentCharacter=selectedMode==='duo'?(selectedProfiles[1]?.character||CHARACTERS[1]):CHARACTERS[24];
  const abilityFor=actor=>actor===0?playerCharacter.ability:opponentCharacter.ability;
  let chosen=[],chosenSup=[],energy=[100,100],shields=[0,0],comboStacks=[0,0],weakened=[0,0],turn=0,ended=false,round=1;
  $('#playPanel').classList.add('hidden');
  let root=$('#powerBattle');if(!root){root=document.createElement('section');root.id='powerBattle';root.className='power-arena';$('#app').appendChild(root)}
  const draw=()=>{root.innerHTML=`
    <header class="power-top"><button class="back-btn" id="powerBack">بازگشت</button><div><div class="eyebrow">MOTION ARCADE ORIGINAL</div><h1>⚡ POWER BATTLE</h1><p>نبرد تاکتیکی قدرت‌ها</p></div><div class="live-pill">ROUND ${round}</div></header>
    <div class="power-fighter-picks"><article class="power-fighter-pick"><img src="${characterPortrait(playerCharacter)}" alt="${escapeHtmlText(playerCharacter.name)}"><div><b>${escapeHtmlText(playerCharacter.name)}</b><small>ویژگی ویژه: ${escapeHtmlText(playerCharacter.ability.name)}</small><p>${escapeHtmlText(playerCharacter.ability.description)}</p></div></article><article class="power-fighter-pick"><img src="${characterPortrait(opponentCharacter)}" alt="${escapeHtmlText(opponentCharacter.name)}"><div><b>${escapeHtmlText(opponentCharacter.name)}</b><small>ویژگی ویژه: ${escapeHtmlText(opponentCharacter.ability.name)}</small><p>${escapeHtmlText(opponentCharacter.ability.description)}</p></div></article></div><div class="power-intro"><strong>تیم قدرتت را بساز</strong><span>۵ کارت قدرت و ۲ ابرقدرت انتخاب کن.</span><b>${chosen.length}/5 کارت • ${chosenSup.length}/2 ابرقدرت</b></div><div class="power-mode-choices"><strong>حالت انتخاب‌شده:</strong><span class="mode-btn active">${selectedMode}</span></div>
    <h3>۲۰ قدرت اصلی</h3><div class="power-grid">${powers.map((p,i)=>`<button class="power-card ${chosen.includes(i)?'picked':''}" data-power="${i}" ${chosen.length>=5&&!chosen.includes(i)?'disabled':''}><span>${p[0]}</span><strong>${p[1]}</strong><small>${p[2]}</small><em>${p[3]?'قدرت '+p[3]: 'دفاع / پشتیبانی'}</em></button>`).join('')}</div>
    <h3>ابرقدرت‌ها</h3><div class="super-grid">${supers.map((p,i)=>`<button class="super-card ${chosenSup.includes(i)?'picked':''}" data-super="${i}" ${chosenSup.length>=2&&!chosenSup.includes(i)?'disabled':''}><span>${p[0]}</span><strong>${p[1]}</strong><small>${p[2]}</small></button>`).join('')}</div>
    <div class="power-action"><button class="action-btn primary" id="powerStart" ${chosen.length!==5||chosenSup.length!==2?'disabled':''}>ورود به نبرد</button></div>`;
    
    root.querySelectorAll('[data-power]').forEach(b=>b.onclick=()=>{const n=+b.dataset.power;chosen=chosen.includes(n)?chosen.filter(x=>x!==n):chosen.length<5?[...chosen,n]:chosen;draw()});
    root.querySelectorAll('[data-super]').forEach(b=>b.onclick=()=>{const n=+b.dataset.super;chosenSup=chosenSup.includes(n)?chosenSup.filter(x=>x!==n):chosenSup.length<2?[...chosenSup,n]:chosenSup;draw()});
    $('#powerBack').onclick=()=>{root._powerScene?.dispose();root.remove()};
    $('#powerStart').onclick=()=>battle();
  };
  const battle=()=>{energy=[100,100];shields=[0,0];comboStacks=[0,0];weakened=[0,0];turn=0;ended=false;const selected=chosen.map(i=>powers[i]);const supersPicked=chosenSup.map(i=>supers[i]);const renderBattle=()=>{root._powerScene?.dispose();root.innerHTML=`
    <header class="power-top"><button class="back-btn" id="powerExit">خروج</button><div><div class="eyebrow">POWER BATTLE ARENA</div><h1>نبرد شروع شد!</h1></div><div class="live-pill">TURN ${turn+1}</div></header>
    <div id="powerThreeStage" class="power-three-stage" aria-label="میدان سه‌بعدی نبرد"></div><div class="combatants"><div class="fighter"><img class="power-combatant-portrait" src="${characterPortrait(playerCharacter)}" alt="${escapeHtmlText(playerCharacter.name)}"><strong>${escapeHtmlText(playerCharacter.name)}</strong><small>${escapeHtmlText(playerCharacter.ability.name)}</small><div class="energy"><i style="width:${energy[0]}%"></i></div><b>${energy[0]} انرژی · سپر ${shields[0]}</b></div><div class="versus">VS</div><div class="fighter"><img class="power-combatant-portrait" src="${characterPortrait(opponentCharacter)}" alt="${escapeHtmlText(opponentCharacter.name)}"><strong>${escapeHtmlText(opponentCharacter.name)}</strong><small>${escapeHtmlText(opponentCharacter.ability.name)}</small><div class="energy enemy"><i style="width:${energy[1]}%"></i></div><b>${energy[1]} انرژی · سپر ${shields[1]}</b></div></div>
    <h3>${selectedMode==='duo'?(turn%2===0?'نوبت بازیکن اول':'نوبت بازیکن دوم'):'کارت‌های تو — یکی را انتخاب کن'}</h3><div class="battle-hand">${selected.map((p,i)=>`<button class="power-card" data-play="${i}" ${ended?'disabled':''}><span>${p[0]}</span><strong>${p[1]}</strong><small>${p[2]}</small></button>`).join('')}</div>
    <h3>ابرقدرت‌های ویژه</h3><div class="battle-hand">${supersPicked.map((p,i)=>`<button class="super-card" data-ultimate="${i}" ${ended?'disabled':''}><span>${p[0]}</span><strong>${p[1]}</strong><small>${p[2]}</small></button>`).join('')}</div>
    <p class="battle-log" id="battleLog">${ended?(energy[0]===energy[1]?'مساوی!':energy[0]>energy[1]?'بازیکن اول برنده شد!':'بازیکن دوم برنده شد!'):(selectedMode==='duo'?(turn%2===0?'بازیکن اول، کارت خود را انتخاب کن.':'بازیکن دوم، کارت خود را انتخاب کن.'):'نوبت توست؛ کارتت را انتخاب کن.')}</p>
    <button class="action-btn primary" id="battleAgain">${ended?'دوباره بازی کن':'شروع دوباره نبرد'}</button>`;
    try{root._powerScene=mountPowerBattleScene($('#powerThreeStage'),turn)}catch(sceneError){console.warn('POWER BATTLE 3D scene fallback:',sceneError)}
    $('#powerExit').onclick=()=>{root._powerScene?.dispose();draw()};$('#battleAgain').onclick=()=>{if(ended){round++;battle()}else{energy=[100,100];shields=[0,0];comboStacks=[0,0];weakened=[0,0];turn=0;renderBattle()}};
    root.querySelectorAll('[data-play]').forEach(b=>b.onclick=()=>playCard(+b.dataset.play,false));
    root.querySelectorAll('[data-ultimate]').forEach(b=>b.onclick=()=>playCard(+b.dataset.ultimate,true));
  };
  const applyPower=(actor,p,ultimate)=>{const opponent=1-actor;const ability=abilityFor(actor)||{effect:'attack',value:0};const enemyAbility=abilityFor(opponent)||{effect:'guard',value:0};let damage=0;if(ultimate){if(p[1]==='کهکشان'){energy[actor]=Math.min(100,energy[actor]+22);shields[actor]=Math.min(45,shields[actor]+18);return}if(p[1]==='بال‌های نور'){energy[actor]=Math.min(100,energy[actor]+12);shields[actor]=Math.min(45,shields[actor]+28);return}damage=p[1]==='اژدهای کیهانی'?43:34;if(ability.effect==='ultimate')damage+=ability.value;damage+=comboStacks[actor];comboStacks[actor]=0}else if(p[1]==='درمان'){energy[actor]=Math.min(100,energy[actor]+25)}else if(p[1]==='سپر انرژی'){shields[actor]=Math.min(45,shields[actor]+24)}else if(p[1]==='ریشه'){shields[actor]=Math.min(45,shields[actor]+18);weakened[opponent]=1}else if(p[1]==='کریستال'){shields[actor]=Math.min(45,shields[actor]+30)}else if(p[1]==='باد تند'){energy[actor]=Math.min(100,energy[actor]+8);comboStacks[actor]+=3}else{damage=p[3];if(ability.effect==='attack')damage+=ability.value;if(ability.effect==='combo'){damage+=ability.value+comboStacks[actor];comboStacks[actor]+=ability.value}if(ability.effect==='precision'&&energy[actor]>=70)damage+=ability.value;if(ability.effect==='pursuit'&&energy[opponent]<energy[actor])damage+=ability.value;if(ability.effect==='ultimate')damage+=Math.floor(ability.value/3);if(p[1]==='یخ‌بند')weakened[opponent]=1;if(p[1]==='موج ذهن')damage+=5;if(p[1]==='مغناطیس')energy[actor]=Math.min(100,energy[actor]+8);if(p[1]==='فضازمان')shields[actor]=Math.min(45,shields[actor]+8)}if(damage>0){if(weakened[actor]>0){damage=Math.max(1,damage-5);weakened[actor]--}if(enemyAbility.effect==='guard')damage=Math.max(1,damage-enemyAbility.value);if(enemyAbility.effect==='dodge'&&(turn+1)%3===0)damage=Math.max(1,damage-enemyAbility.value);if(enemyAbility.effect==='weaken')damage=Math.max(1,damage-enemyAbility.value);const absorbed=Math.min(shields[opponent],damage);shields[opponent]-=absorbed;damage-=absorbed;energy[opponent]=Math.max(0,energy[opponent]-damage);if(enemyAbility.effect==='counter'&&damage>0)energy[actor]=Math.max(0,energy[actor]-enemyAbility.value);if(ability.effect==='counter'&&damage>0)energy[opponent]=Math.max(0,energy[opponent]-ability.value)}if(ability.effect==='energy'&&turn%2===1)energy[actor]=Math.min(100,energy[actor]+ability.value)};
  const chooseAI=()=>{const attack=selected.filter(p=>p[3]>0).sort((a,b)=>b[3]-a[3]);const support=selected.filter(p=>p[3]===0);if(energy[1]<42&&support.length)return support[0];return attack[0]||selected[0]};
  const playCard=(i,ultimate)=>{if(ended)return;const actor=selectedMode==='duo'?(turn%2):0;const p=ultimate?supersPicked[i]:selected[i];applyPower(actor,p,ultimate);
    if(selectedMode!=='duo'&&energy[1]>0){const reply=chooseAI();applyPower(1,reply,false)}
    turn++;ended=energy[0]<=0||energy[1]<=0||turn>=(selectedMode==='duo'?12:10);renderBattle();};
  renderBattle();};
  draw();
}

function renderModes(target){$(target).innerHTML=modes.map(m=>`<button class="mode-btn ${selectedMode===m.id?'active':''}" data-mode="${m.id}">${m.label} <small> · ${m.sub}</small></button>`).join('');$(target).querySelectorAll('[data-mode]').forEach(b=>b.onclick=()=>{selectedMode=b.dataset.mode;renderModes('#heroModes');renderModes('#playModes');updateModeInfo()})}
function renderGames(){$('#games').innerHTML=games.map((g,i)=>`<button class="game-card" data-game="${i}" style="--glow:${['#50e5df','#7c8bff','#ff9d67'][i%3]}"><div class="game-icon">${g[0]}</div><strong>${g[1]}</strong><small>${g[2]} · سه حالت بازی</small><span class="arrow">↙</span></button>`).join('');$('#games').querySelectorAll('[data-game]').forEach(b=>b.onclick=()=>openGame(+b.dataset.game))}
function renderDifficulty(){$('#difficulty').classList.toggle('hidden',selectedMode!=='ai');$('#difficulty').querySelectorAll('[data-level]').forEach(b=>{b.classList.toggle('active',b.dataset.level===aiDifficulty);b.onclick=()=>{aiDifficulty=b.dataset.level;renderDifficulty()}})}
function updateModeInfo(){renderDifficulty();$('#stageText').textContent=selectedMode==='solo'?'هدف درخشان را با دست لمس کن؛ سرعت و دقتت امتیاز می‌سازد.':selectedMode==='duo'?'هر بازیکن هدف مستقل خودش را دارد؛ نفر اول در سمت چپ و نفر دوم در سمت راست بایستد.':'با ربات واکنش رقابت کن؛ ربات هم هدف مستقل و زمان واکنش متناسب با درجه سختی دارد.';$('#robotStat').classList.toggle('hidden',selectedMode!=='ai');$('#player2Stat').classList.toggle('hidden',selectedMode!=='duo');$('#target2').classList.toggle('hidden',selectedMode==='solo');$('#playersLabel').textContent=selectedMode==='duo'?'بازیکنان':'بازیکن شناسایی‌شده'}
function openGame(i){
  if(i===games.length-1){
    selectedGame=i;
    const previous=$('#modeDialog');if(previous)previous.remove();
    const dialog=document.createElement('div');dialog.id='modeDialog';dialog.className='mode-dialog';
    dialog.innerHTML='<section class="mode-dialog-card" role="dialog" aria-modal="true"><button class="dialog-close" id="closeModeDialog" aria-label="بستن">×</button><div class="eyebrow">POWER BATTLE</div><h2>نبرد قدرت‌ها</h2><p>حالت مسابقه و شخصیت مبارز را انتخاب کن.</p><div class="mode-dialog-options"><button class="mode-choice" data-pick-mode="solo"><span>🧍</span><strong>تک‌نفره</strong><small>SOLO</small></button><button class="mode-choice" data-pick-mode="duo"><span>👥</span><strong>دو نفره</strong><small>2 PLAYERS</small></button><button class="mode-choice" data-pick-mode="ai"><span>🤖</span><strong>با ربات</strong><small>VS AI</small></button></div></section>';
    $('#app').appendChild(dialog);$('#closeModeDialog').onclick=()=>dialog.remove();
    dialog.querySelectorAll('[data-pick-mode]').forEach(button=>button.onclick=()=>{const mode=button.dataset.pickMode;dialog.remove();characterHub.chooseMatchPlayers(mode,i,players=>{selectedMode=mode;selectedProfiles=players;characterHub.setGame(i);openPowerBattle()})});
    return;
  }
  const oldPower=$('#powerBattle');if(oldPower)oldPower.remove();
  const previous=$('#modeDialog');if(previous)previous.remove();
  const game=games[i];
  const dialog=document.createElement('div');dialog.id='modeDialog';dialog.className='mode-dialog';
  dialog.innerHTML=`<section class="mode-dialog-card" role="dialog" aria-modal="true" aria-labelledby="modeDialogTitle">
    <button class="dialog-close" id="closeModeDialog" aria-label="بستن">×</button>
    <div class="eyebrow">CHOOSE YOUR EXPERIENCE</div><h2 id="modeDialogTitle">${game[1]}</h2><p>${game[3]}</p>
    <div class="mode-dialog-options">
      <button class="mode-choice" data-pick-mode="solo"><span>🧍</span><strong>تک‌نفره</strong><small>SOLO</small></button>
      <button class="mode-choice" data-pick-mode="duo"><span>👥</span><strong>دو نفره واقعی</strong><small>2 PLAYERS</small></button>
      <button class="mode-choice" data-pick-mode="ai"><span>🤖</span><strong>رقابت با ربات</strong><small>VS AI</small></button>
    </div>
    <p class="dialog-note">بعد از انتخاب حالت، میدان بازی تمام‌صفحه باز می‌شود.</p>
  </section>`;
  $('#app').appendChild(dialog);
  $('#closeModeDialog').onclick=()=>dialog.remove();
  dialog.addEventListener('click',e=>{if(e.target===dialog)dialog.remove()});
  dialog.querySelectorAll('[data-pick-mode]').forEach(button=>button.onclick=()=>{
    const mode=button.dataset.pickMode;
    dialog.remove();
    characterHub.chooseMatchPlayers(mode,i,players=>launchGame(i,mode,players));
  });
}
function launchGame(i,mode,players=[]){
  selectedGame=i;selectedMode=mode;selectedProfiles=players;
  $('#stageMain').dataset.game=String(i);
  arena3d.setGame(i);
  $('#stageMain').classList.remove('boxing-pov','boxing-duo');
  $('#target').textContent=games[i][0];$('#target2').textContent=games[i][0];
  $('#stageTitle').textContent=games[i][1]+' • میدان اختصاصی';
  const lineup=$('#matchLineup');
  if(lineup)lineup.innerHTML=players.map((p,index)=>'<span class="lineup-player"><i style="--fighter-a:'+((p.character&&p.character.a)||'#4ce5e1')+';--fighter-b:'+((p.character&&p.character.b)||'#9275ff')+'">'+((p.character&&p.character.mark)||'P')+'</i><b>'+escapeHtmlText(p.name)+'</b><small>بازیکن '+(index+1)+'</small></span>').join('');
  characterHub.setGame(i);
  $('#gameTitle').textContent=games[i][1];$('#gameDesc').textContent=games[i][3];
  $('#playPanel').classList.remove('hidden');$('#playPanel').classList.add('arena-fullscreen');
  $('#playPanel').scrollIntoView({behavior:'instant',block:'start'});
  renderModes('#playModes');updateModeInfo();stopGame();
  $('#stageTitle').textContent='آماده‌سازی میدان';
  $('#stageText').textContent='دوربین را فعال کن و تمام بدنت را داخل کادر راهنما قرار بده.';
  $('#frameGuide')?.classList.remove('ready');
  $('#startBtn').textContent='فعال‌سازی دوربین و ورود به بازی';
}
$('#backBtn').onclick=()=>{stopGame();$('#playPanel').classList.add('hidden');$('#playPanel').classList.remove('arena-fullscreen')};
$('#startBtn').onclick=()=>startGame();
renderModes('#heroModes');renderGames();
const characterHub=mountCharacterSelect({games});
const arena3d=new Arena3D($('#stageMain'));

function escapeHtmlText(value){return String(value).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]))}
function describeFailure(error){
  if(error instanceof Error)return error.name+': '+(error.message||'بدون توضیح')+(error.cause?'; علت: '+describeFailure(error.cause):'');
  if(typeof Event!=='undefined'&&error instanceof Event){
    const target=error.target||error.currentTarget;
    const details=['رویداد مرورگر: '+(error.type||'نامشخص')];
    if(error.message)details.push('پیام: '+error.message);
    if(error.error)details.push('خطای داخلی: '+describeFailure(error.error));
    if(target){
      details.push('عنصر: '+(target.tagName||target.constructor?.name||'نامشخص'));
      if(target.src||target.currentSrc)details.push('نشانی: '+(target.currentSrc||target.src));
      if(target.href)details.push('پیوند: '+target.href);
      if(Number.isFinite(target.status))details.push('وضعیت HTTP: '+target.status);
    }
    if(Number.isFinite(error.lineno))details.push('خط: '+error.lineno);
    if(Number.isFinite(error.colno))details.push('ستون: '+error.colno);
    return details.join(' | ');
  }
  if(error&&typeof error==='object'){
    const parts=[];
    for(const key of ['name','message','type','code','status','statusText'])if(error[key]!==undefined&&error[key]!==null)parts.push(key+': '+String(error[key]));
    try{const json=JSON.stringify(error);if(json&&json!=='{}')parts.push(json)}catch{}
    return parts.join(' | ')||Object.prototype.toString.call(error);
  }
  return String(error);
}
async function setupPose(){
  if(landmarker)return landmarker;
  const appRoot=new URL('./',document.baseURI);
  // Normalize the directory once: MediaPipe's FilesetResolver appends its own slash.
  const wasmUrl=new URL('mediapipe/wasm',appRoot).href.replace(/\/+$/,'');
  const wasmDirectoryUrl=wasmUrl+'/';
  const modelUrl=new URL('models/pose_landmarker_lite.task',appRoot).href;
  try{
    const wasmJsUrl=new URL('vision_wasm_internal.js',wasmDirectoryUrl).href;
    const wasmBinaryUrl=new URL('vision_wasm_internal.wasm',wasmDirectoryUrl).href;
    const [modelResponse,wasmJsProbe,wasmBinaryProbe]=await Promise.all([
      fetch(modelUrl,{cache:'no-store'}),
      fetch(wasmJsUrl,{cache:'no-store'}),
      fetch(wasmBinaryUrl,{cache:'no-store'})
    ]);
    if(!modelResponse.ok)throw new Error('فایل مدل در برنامه پیدا نشد؛ HTTP '+modelResponse.status+'؛ '+modelUrl);
    if(!wasmJsProbe.ok)throw new Error('فایل JavaScript موتور تشخیص پیدا نشد؛ HTTP '+wasmJsProbe.status+'؛ '+wasmJsUrl);
    if(!wasmBinaryProbe.ok)throw new Error('فایل WASM موتور تشخیص پیدا نشد؛ HTTP '+wasmBinaryProbe.status+'؛ '+wasmBinaryUrl);
    const modelBytes=new Uint8Array(await modelResponse.arrayBuffer());
    if(modelBytes.length<1000000)throw new Error('فایل مدل ناقص است: '+modelBytes.length+' بایت');
    // FilesetResolver appends the runtime filename; pass a normalized base without a trailing slash.
    const vision=await FilesetResolver.forVisionTasks(wasmUrl);
    try{
      landmarker=await PoseLandmarker.createFromModelBuffer(vision,modelBytes);
      await landmarker.setOptions({runningMode:'VIDEO',numPoses:2,minPoseDetectionConfidence:.4,minPosePresenceConfidence:.4,minTrackingConfidence:.4});
    }catch(bufferError){
      landmarker=null;
      try{
        landmarker=await PoseLandmarker.createFromOptions(vision,{baseOptions:{modelAssetPath:modelUrl,delegate:'CPU'},runningMode:'VIDEO',numPoses:2,minPoseDetectionConfidence:.4,minPosePresenceConfidence:.4,minTrackingConfidence:.4});
      }catch(optionsError){
        throw new Error('بارگذاری مدل با هر دو روش ناموفق بود. روش فایل حافظه: '+describeFailure(bufferError)+'؛ روش نشانی مدل: '+describeFailure(optionsError));
      }
    }
    return landmarker;
  }catch(error){
    landmarker=null;
    throw new Error('موتور تشخیص بدن آماده نشد: '+describeFailure(error));
  }
}
async function startGame(){
  if(running)return;
  const startButton=$('#startBtn');startButton.disabled=true;
  $('#cameraStatus').textContent='در حال درخواست اجازه دوربین...';
  $('#stageText').textContent='اجازه دوربین را تأیید کن؛ سپس بدن تو شناسایی می‌شود.';
  try{
    if(!window.isSecureContext&&!location.protocol.startsWith('capacitor'))throw new Error('برای دوربین باید نسخه نصب‌شده برنامه یا نشانی HTTPS را باز کنی.');
    if(!navigator.mediaDevices?.getUserMedia)throw new Error('دسترسی دوربین در این نسخه از WebView فعال نیست. نسخه جدید برنامه را نصب کن.');
    if(!stream){
      try{stream=await navigator.mediaDevices.getUserMedia({audio:false,video:{facingMode:{ideal:'user'},width:{ideal:1280},height:{ideal:720}}})}
      catch(firstCameraError){stream=await navigator.mediaDevices.getUserMedia({audio:false,video:true})}
    }
    const video=$('#camera');video.srcObject=stream;
    await new Promise((resolve,reject)=>{
      if(video.readyState>=2&&video.videoWidth){resolve();return}
      const timeout=setTimeout(()=>reject(new Error('تصویر دوربین آماده نشد؛ برنامه را ببند و دوباره باز کن.')),10000);
      video.onloadedmetadata=()=>{clearTimeout(timeout);resolve()};
      video.onerror=()=>{clearTimeout(timeout);reject(new Error('خواندن تصویر دوربین ناموفق بود.'))};
    });
    await video.play();
    $('#cameraStatus').textContent='دوربین روشن شد؛ در حال بارگذاری تشخیص بدن...';
    await setupPose();
    running=true;score=0;aiScore=0;seconds=30;lives=3;poseCount=0;$('#health').textContent='❤️❤️❤️';$('#level').textContent='01';smoothPlayers=[];smoothById.clear();playerTracker.reset();reactionPlayer1=new ReactionGame();reactionPlayer2=new ReactionGame();reactionAI=new ReactionGame();boxingGame=selectedGame===3?new BoxingGame({mode:selectedMode,difficulty:aiDifficulty}):null;motionGame1=selectedGame!==10&&selectedGame!==14&&selectedGame!==3?new MotionArcadeGame({gameIndex:selectedGame,difficulty:aiDifficulty}):null;motionGame2=selectedMode==='duo'&&motionGame1?new MotionArcadeGame({gameIndex:selectedGame,difficulty:aiDifficulty}):null;motionGameAI=selectedMode==='ai'&&motionGame1?new MotionArcadeGame({gameIndex:selectedGame,difficulty:aiDifficulty}):null;penaltyGame=selectedGame===14?new PenaltyKingGame({mode:selectedMode,difficulty:aiDifficulty}):null;lastFootPositions=[];const now=performance.now();reactionPlayer1.start(now);reactionPlayer2.start(now);reactionAI.start(now);if(motionGame1)motionGame1.start(now);if(motionGame2)motionGame2.start(now);if(motionGameAI)motionGameAI.start(now);if(penaltyGame)penaltyGame.start(now);aiNextAt=now+(aiDifficulty==='easy'?1450:aiDifficulty==='hard'?520:900);$('#score').textContent='0';$('#score2').textContent='0';$('#robotScore').textContent='0';$('#time').textContent='30';$('#stageTitle').textContent='بازی شروع شد!';$('#stageText').textContent='هدف درخشان را با دست لمس کن. واکنش سریع‌تر امتیاز بیشتری می‌دهد؛ هدف‌ها جابه‌جا می‌شوند.';$('#startBtn').textContent='بازی در حال اجراست';$('#cameraStatus').textContent='دوربین فعال است؛ بازیکن را در کادر کامل نگه دار.';placeTarget('#target',motionGame1?.target||reactionPlayer1.target);placeTarget('#target2',selectedMode==='duo'?(motionGame2?.target||reactionPlayer2.target):(motionGameAI?.target||reactionAI.target));timer=setInterval(()=>{if(!running)return;const requiredPlayers=selectedMode==='duo'?2:1;if(poseCount<requiredPlayers)return;seconds--;$('#time').textContent=seconds;if(seconds<=0)finishGame()},1000);raf=requestAnimationFrame(trackFrame)}catch(e){const detail=describeFailure(e);$('#cameraStatus').textContent=(stream?'دوربین روشن است؛ ':'دسترسی دوربین ناموفق بود؛ ')+detail;$('#stageText').textContent=detail+' اگر خطا مربوط به مجوز است، اجازهٔ دوربین را برای برنامه فعال کن؛ اگر مربوط به مدل یا WASM است، همین متن خطا را بفرست.';$('#startBtn').disabled=false;$('#startBtn').textContent='تلاش دوباره'}}
function placeTarget(selector,target){const el=$(selector);if(!el||!target)return;el.style.left=(target.x*100)+'%';el.style.top=(target.y*100)+'%';el.style.transform='translate(-50%,-50%)'}
function trackFrame(){
  if(!running)return;
  try{
    const video=$('#camera');
    if(video.readyState>=2&&video.videoWidth>0){
      const now=performance.now();
      const result=landmarker.detectForVideo(video,now);
      const poses=result.landmarks||[];
      const ordered=playerTracker.update(poses,now);
      drawAvatar(ordered.map(player=>player.landmarks));
      poseCount=ordered.length;
      $('#players').textContent=poseCount;
      const currentSmooth=new Map();
      ordered.forEach(p=>currentSmooth.set(p.id,smoothLandmarks(smoothById.get(p.id),p.landmarks)));
      currentSmooth.forEach((landmarks,id)=>smoothById.set(id,landmarks));
      smoothPlayers=[currentSmooth.get(1)||null,currentSmooth.get(2)||null];
      if(selectedMode==='duo'&&poseCount<2){
        $('#cameraStatus').textContent='دوربین فعال است؛ نفر دوم را هم کامل داخل کادر بیاور.';
      }else if(poseCount===0){
        $('#cameraStatus').textContent='دوربین فعال است؛ هنوز بدنی پیدا نشده. کمی عقب‌تر بایست و تمام بدن را داخل کادر بیاور.';
      }else{
        $('#cameraStatus').textContent='ردیابی زنده فعال است • '+poseCount+' نفر شناسایی شدند.';
      }
      const requiredPlayers=selectedMode==='duo'?2:1;
      if(poseCount<requiredPlayers){
        $('#stageTitle').textContent='بازیکن را داخل کادر نگه دار';
        $('#stageText').textContent=selectedMode==='duo'?'برای ادامه، هر دو بازیکن باید تمام‌قد داخل کادر دوربین باشند. زمان بازی تا شناسایی هر دو نفر متوقف است.':'برای ادامه، تمام بدن خودت را داخل کادر دوربین نگه دار. زمان بازی هنگام گم‌شدن تصویر متوقف است.';
        raf=requestAnimationFrame(trackFrame);return;
      }
      if(selectedGame===3&&boxingGame){runBoxingFrame(now);raf=requestAnimationFrame(trackFrame);return}
      if(selectedGame===14&&penaltyGame){runPenaltyFrame(now);raf=requestAnimationFrame(trackFrame);return}
      if(selectedGame!==10&&motionGame1){runMotionFrame(now);raf=requestAnimationFrame(trackFrame);return}
      const hands1=handPoints(smoothPlayers[0]).map(hand=>({x:1-hand.x,y:hand.y}));
      if(reactionPlayer1){
        const reactionUpdate=reactionPlayer1.update(now);
        if(reactionUpdate?.expired)loseLife();
        let firstHit=false;
        for(const hand of hands1){if(reactionPlayer1.hit(hand,now)){firstHit=true;break}}
        if(firstHit){score=reactionPlayer1.score;$('#score').textContent=score;$('#target').classList.add('hit');setTimeout(()=>$('#target')?.classList.remove('hit'),120)}
        placeTarget('#target',reactionPlayer1.target);
      }
      if(selectedMode==='duo'&&smoothPlayers[1]){
        const hands2=handPoints(smoothPlayers[1]).map(hand=>({x:1-hand.x,y:hand.y}));
        reactionPlayer2.update(now);
        let secondHit=false;
        for(const hand of hands2){if(reactionPlayer2.hit(hand,now)){secondHit=true;break}}
        if(secondHit){$('#score2').textContent=reactionPlayer2.score;$('#target2').classList.add('hit');setTimeout(()=>$('#target2')?.classList.remove('hit'),120)}
        placeTarget('#target2',reactionPlayer2.target);
      }
      if(selectedMode==='ai'&&reactionAI){
        reactionAI.update(now);
        if(now>=aiNextAt&&reactionAI.target){
          const accuracy=aiDifficulty==='easy'?.42:aiDifficulty==='hard'?.88:.67;
          const hit=Math.random()<accuracy;
          const error=hit?reactionAI.target.radius*.55:.19;
          const angle=Math.random()*Math.PI*2;
          reactionAI.hit({x:Math.max(0,Math.min(1,reactionAI.target.x+Math.cos(angle)*error)),y:Math.max(0,Math.min(1,reactionAI.target.y+Math.sin(angle)*error))},now);
          aiScore=reactionAI.score;$('#robotScore').textContent=aiScore;
          const delay=aiDifficulty==='easy'?1450:aiDifficulty==='hard'?520:900;
          aiNextAt=now+delay;
        }
        placeTarget('#target2',reactionAI.target);
      }
    }else{
      $('#cameraStatus').textContent='در انتظار تصویر دوربین…';
    }
    raf=requestAnimationFrame(trackFrame);
  }catch(error){
    running=false;
    if(raf)cancelAnimationFrame(raf);
    if(timer)clearInterval(timer);
    timer=null;
    const detail=error?.message||String(error);
    $('#cameraStatus').textContent='خطای پردازش دوربین: '+detail;
    $('#stageText').textContent='تشخیص متوقف شد. این پیام خطا را برای پشتیبانی نگه دار و دوباره تلاش کن.';
    $('#startBtn').disabled=false;
    $('#startBtn').textContent='تلاش دوباره';
  }
}
function runMotionFrame(now){
  const first=smoothPlayers[0],second=smoothPlayers[1];
  if(first){
    const event=motionGame1.update(first,now);
    if(event?.type==='hit'){$('#target').classList.add('hit');setTimeout(()=>$('#target')?.classList.remove('hit'),120)}else if(event?.type==='miss')loseLife();
    const state=motionGame1.snapshot();score=state.score;$('#score').textContent=score;placeTarget('#target',state.target);
  }
  if(selectedMode==='duo'&&second&&motionGame2){
    const event=motionGame2.update(second,now);
    if(event?.type==='hit'){$('#target2').classList.add('hit');setTimeout(()=>$('#target2')?.classList.remove('hit'),120)}
    const state=motionGame2.snapshot();$('#score2').textContent=state.score;placeTarget('#target2',state.target);
  }
  if(selectedMode==='ai'&&motionGameAI){
    motionGameAI.updateAI(now,aiDifficulty);
    const bot=motionGameAI.snapshot();aiScore=bot.score;$('#robotScore').textContent=aiScore;
    placeTarget('#target2',bot.target);
  }
  const gamePrompts=['فوتبال: با یکی از پاها ضربه بزن و توپ را به محدوده دروازه هدایت کن.','دروازه‌بانی: توپ ورودی را با دست به‌موقع مهار کن.','تنیس: با دست فعال، توپ را به سمت خط چپ و راست برگردان.','بوکس: مشت‌های کنترل‌شده بزن و گاردت را حفظ کن.','تیراندازی با کمان: دو دست را نزدیک هم ثابت نگه دار و نشانه‌گیری کن.','بولینگ: دست را از بالا به پایین تاب بده و توپ را در مسیر خط حرکت بده.','بسکتبال: بپر و با هر دو دست بالای سر توپ را رها کن.','والیبال: دست را بالای شانه ببر و ضربه سریع به توپ بزن.','مسیر موانع: تنه را به چپ یا راست منتقل کن تا از دروازه امن عبور کنی.','برش میوه: دست را با سرعت از مسیر میوه عبور بده؛ لمس ثابت کافی نیست.','تمرین واکنش: هدف ظاهرشده را سریع با دست لمس کن.','شکار توپ: هر دو دست را دور توپ ببند و آن را بگیر.','پینگ‌پنگ: با دست فعال، توپ را سریع به سمت مخالف برگردان.','هدف‌گیری مجازی: با دست متناظر با سمت هدف، آن را لمس کن.'];
  $('#stageText').textContent=gamePrompts[selectedGame]||'حرکت کن و هدف را دنبال کن.';
}
function runBoxingFrame(now){
  if(!boxingGame)return;
  const state=boxingGame.update(smoothPlayers[0],smoothPlayers[1],now);
  $('#score').textContent=state.score[0];
  $('#score2').textContent=state.score[1];
  if(selectedMode==='solo'){
    $('#stageMain').classList.remove('boxing-duo');
    $('#arenaHud .health-stat small').textContent='ضربه‌ها';
    $('#health').textContent='🎯 '+state.hits[0];
    $('#stageTitle').textContent='کیسه بوکس';
    $('#stageText').textContent='با دست‌ها مشت‌های سریع و کنترل‌شده بزن؛ برای جلو و عقب رفتن، در جای خود قدم بردار.';
    drawBoxingPOV(smoothPlayers[0],state,now,false);
  }else if(selectedMode==='ai'){
    $('#health').textContent='❤ '+Math.ceil(state.health[0])+'٪';
    $('#robotScore').textContent=Math.ceil(state.health[1])+'٪';
    $('#stageTitle').textContent='مبارزه اول‌شخص';
    $('#stageText').textContent='با قدم‌زدن درجا فاصله را تنظیم کن و با دست‌ها ضربه بزن؛ گارد ربات تغییر می‌کند.';
    drawBoxingPOV(smoothPlayers[0],state,now,true);
  }else{
    $('#health').textContent='P1 '+Math.ceil(state.health[0])+'٪';
    $('#robotScore').textContent='P2 '+Math.ceil(state.health[1])+'٪';
    $('#stageTitle').textContent='مبارزه دونفره';
    $('#stageText').textContent='هر بازیکن در یک سمت کادر بایستد؛ حرکت دست‌ها امتیاز و کاهش انرژی حریف را ثبت می‌کند.';
    $('#stageMain').classList.remove('boxing-pov');
  }
  const last=state.events[state.events.length-1];
  if(last){
    if(last.type==='bag-hit')$('#cameraStatus').textContent='ضربه ثبت شد • قدرت '+last.power;
    else if(last.type==='blocked')$('#cameraStatus').textContent='ضربه دفاع شد؛ گارد را تغییر بده.';
    else if(last.type==='counter')$('#cameraStatus').textContent='ربات ضدحمله زد؛ فاصله را تنظیم کن.';
    else $('#cameraStatus').textContent='ضربه موفق • '+(selectedMode==='duo'?'بازیکن '+(last.player+1):'بازیکن');
  }
  if(state.finished)finishGame();
}
function drawBoxingPOV(pose,state,now,opponent){
  const canvas=$('#avatarLayer'),surface=$('#stageMain');
  if(!canvas||!surface)return;
  surface.classList.add('boxing-pov');
  const w=surface.clientWidth||640,h=surface.clientHeight||480,dpr=Math.min(devicePixelRatio||1,2);
  if(canvas.width!==Math.round(w*dpr)||canvas.height!==Math.round(h*dpr)){canvas.width=Math.round(w*dpr);canvas.height=Math.round(h*dpr);canvas.style.width='100%';canvas.style.height='100%'}
  const ctx=canvas.getContext('2d');ctx.setTransform(dpr,0,0,dpr,0,0);ctx.clearRect(0,0,w,h);
  const pulse=1+Math.sin(now/260)*.025;
  ctx.save();
  ctx.strokeStyle='#6beee455';ctx.lineWidth=2;
  for(let i=0;i<5;i++){ctx.beginPath();ctx.ellipse(w/2,h*.45,90+i*42,35+i*22,0,0,Math.PI*2);ctx.stroke()}
  if(opponent){
    const x=w*(state.aiGuard?.x||.5),y=h*(state.aiGuard?.y||.42);
    const scale=1.35-state.distance*.62;
    ctx.save();ctx.translate(x,y);ctx.scale(scale,scale);
    ctx.shadowColor='#ff668c';ctx.shadowBlur=24;ctx.fillStyle='#542b55';ctx.beginPath();ctx.ellipse(0,30,42,60,0,0,Math.PI*2);ctx.fill();
    ctx.fillStyle='#f0b5a2';ctx.beginPath();ctx.arc(0,-30,27,0,Math.PI*2);ctx.fill();
    ctx.fillStyle='#ff557c';ctx.fillRect(-48,4,30,22);ctx.fillRect(18,4,30,22);
    ctx.restore();
    ctx.fillStyle='#e7eaff';ctx.font='bold 13px sans-serif';ctx.textAlign='center';ctx.fillText('AI OPPONENT',x,y-68*scale);
    ctx.fillStyle='#ff9ab3';ctx.fillRect(w*.18,h*.12,w*.64,7);ctx.fillStyle='#69f2df';ctx.fillRect(w*.18,h*.12,w*.64*(state.health[1]/100),7);
    ctx.fillStyle='#f4f7ff';ctx.font='12px sans-serif';ctx.textAlign='center';ctx.fillText(state.distance<.36?'نزدیک':'فاصله متوسط',w/2,h*.2);
    ctx.fillStyle='#ffffff33';ctx.fillRect(w*.32,h*.23,w*.36,5);ctx.fillStyle='#6beee4';ctx.fillRect(w*.32,h*.23,w*.36*(1-state.distance),5);
  }else{
    const x=w*.5,y=h*.35;
    ctx.shadowColor='#f4a36a';ctx.shadowBlur=26;ctx.fillStyle='#9b5b39';
    ctx.beginPath();ctx.moveTo(x-38,y-65);ctx.quadraticCurveTo(x,y-90,x+38,y-65);ctx.lineTo(x+31,y+105);ctx.quadraticCurveTo(x,y+125,x-31,y+105);ctx.closePath();ctx.fill();
    ctx.fillStyle='#d89a68';ctx.fillRect(x-28,y-80,56,18);
    ctx.fillStyle='#fff0d6';ctx.font='bold 13px sans-serif';ctx.textAlign='center';ctx.fillText('PUNCHING BAG',x,y-104);
  }
  const left=pose?.[15],right=pose?.[16];
  const drawGlove=(x,y,color)=>{
    ctx.save();ctx.translate(x,y);ctx.scale(pulse,1);
    ctx.shadowColor=color;ctx.shadowBlur=22;ctx.fillStyle=color;
    ctx.beginPath();ctx.ellipse(0,0,Math.max(28,w*.055),Math.max(34,h*.075),-.18,0,Math.PI*2);ctx.fill();
    ctx.fillStyle='#f4f7ff';ctx.globalAlpha=.35;ctx.beginPath();ctx.ellipse(-7,-10,10,14,-.3,0,Math.PI*2);ctx.fill();
    ctx.globalAlpha=1;ctx.fillStyle='#17233d';ctx.fillRect(-18,24,36,19);ctx.restore();
  };
  const gloveY=h*.82;
  drawGlove(w*(left?clamp(1-left.x,.12,.88):.32),gloveY,'#24c9c1');
  drawGlove(w*(right?clamp(1-right.x,.12,.88):.68),gloveY,'#6f83ff');
  ctx.restore();
}
function runPenaltyFrame(now){
  const first=smoothPlayers[0],second=smoothPlayers[1];
  const wrists=handPoints(first);
  if(wrists.length){const aim=wrists[0];penaltyGame.setAim({x:1-aim.x,y:aim.y});placeTarget('#target',penaltyGame.aim)}
  if(selectedMode==='duo'&&second){
    const keeperHands=handPoints(second);
    if(keeperHands.length){const p=keeperHands[0];penaltyGame.setKeeperPosition({x:1-p.x,y:p.y});placeTarget('#target2',penaltyGame.keeper)}
  }else if(selectedMode==='ai'){
    // AI goalkeeper chooses a position when the shot is resolved by the rules engine.
    $('#robotScore').textContent=penaltyGame.saves;
  }
  const foot=first?.[27]&&first?.[28]?(first[27].y<first[28].y?first[27]:first[28]):(first?.[27]||first?.[28]);
  if(foot&&(foot.visibility??1)>.55){
    const previous=lastFootPositions[0];
    const dt=previous?Math.max(.016,(now-previous.at)/1000):1;
    const speed=previous?Math.hypot(foot.x-previous.x,foot.y-previous.y)/dt:0;
    lastFootPositions[0]={x:foot.x,y:foot.y,at:now};
    if(speed>1.15&&penaltyGame.phase==='aiming'){
      const shot=penaltyGame.registerKick({speed,now});
      if(shot){
        if(!shot.goal)loseLife();
        $('#score').textContent=penaltyGame.score;
        $('#stageTitle').textContent=shot.goal?'گل شد! ⚽':'مهار شد!';
        $('#stageText').textContent=shot.goal?'ضربه دقیق بود؛ برای شوت بعدی آماده شو.':'دروازه‌بان توپ را مهار کرد؛ هدف‌گیری را تغییر بده.';
        $('#cameraStatus').textContent='شوت '+shot.number+' از ۵';
        if(selectedMode==='ai')$('#robotScore').textContent=penaltyGame.saves;
        if(penaltyGame.phase==='finished'){setTimeout(()=>finishGame(),900)}
        else setTimeout(()=>{if(running&&penaltyGame.phase==='result'){penaltyGame.nextShot();$('#stageTitle').textContent='شوت بعدی';$('#stageText').textContent='با دست هدف را انتخاب کن و با حرکت پا شوت بزن.'}},950);
      }
    }
  }else lastFootPositions[0]=null;
}
function loseLife(){if(lives<=0)return;lives=Math.max(0,lives-1);$('#health').textContent='❤️'.repeat(lives)+'🖤'.repeat(3-lives);if(lives===0&&running)finishGame()}
function finishGame(){if(selectedGame===3&&boxingGame){const result=boxingGame.finish();stopGame();$('#stageTitle').textContent='پایان مسابقه بوکس';$('#stageText').textContent=selectedMode==='solo'?'ضربه‌های ثبت‌شده: '+result.hits[0]+' • امتیاز: '+result.score[0]:selectedMode==='duo'?'بازیکن اول: '+result.score[0]+' امتیاز • بازیکن دوم: '+result.score[1]+' امتیاز':'امتیاز شما: '+result.score[0]+' • انرژی ربات: '+result.health[1]+'٪';$('#startBtn').disabled=false;$('#startBtn').textContent='مسابقه دوباره';return}if(selectedGame!==14&&selectedGame!==10&&motionGame1){const result=motionGame1.finish();const second=motionGame2?.finish();const robot=(motionGameAI||reactionAI)?.finish();stopGame();$('#stageTitle').textContent='پایان '+games[selectedGame][1];$('#stageText').textContent='امتیاز شما: '+result.score+' • دقت: '+result.accuracy+'٪ • بهترین زنجیره: '+result.bestStreak+(selectedMode==='duo'?' | بازیکن دوم: '+(second?.score??0):'')+(selectedMode==='ai'?' | ربات: '+(robot?.score??aiScore):'');$('#startBtn').disabled=false;$('#startBtn').textContent='دوباره بازی کن';return}if(selectedGame===14&&penaltyGame){const result=penaltyGame.finish();stopGame();$('#stageTitle').textContent='پایان پنالتی کینگ';$('#stageText').textContent='گل‌ها: '+result.goals+' از '+result.shots+' • مهارها: '+result.saves+' • امتیاز: '+result.score;$('#startBtn').disabled=false;$('#startBtn').textContent='شروع دوباره';return}const result=reactionPlayer1?.finish();const second=reactionPlayer2?.finish();const robot=reactionAI?.finish();stopGame();$('#stageTitle').textContent='پایان بازی';$('#stageText').textContent='بازیکن اول: '+(result?.score??score)+' امتیاز • دقت '+(result?.accuracy??0)+'٪ • بهترین زنجیره '+(result?.bestStreak??0)+(selectedMode==='duo'?' | بازیکن دوم: '+(second?.score??0)+' امتیاز':'')+(selectedMode==='ai'?' | ربات: '+(robot?.score??aiScore)+' امتیاز':'');$('#startBtn').disabled=false;$('#startBtn').textContent='دوباره بازی کن'}
function stopGame(){running=false;if(raf)cancelAnimationFrame(raf);if(timer)clearInterval(timer);timer=null;if(stream){stream.getTracks().forEach(t=>t.stop());stream=null}const v=$('#camera');if(v)v.srcObject=null;const p=$('#cameraPlaceholder');if(p)p.classList.remove('hidden');const s=$('#startBtn');if(s){s.disabled=false;s.textContent='فعال‌سازی دوربین و شروع'}smoothPlayers=[];smoothById.clear();playerTracker.reset()}
function drawAvatar(poses){
  const canvas=$('#avatarLayer'),video=$('#camera'),surface=$('#stageMain');
  if(!canvas||!video||!surface)return;
  const w=surface.clientWidth||640,h=surface.clientHeight||480,dpr=Math.min(devicePixelRatio||1,2);
  if(canvas.width!==Math.round(w*dpr)||canvas.height!==Math.round(h*dpr)){
    canvas.width=Math.round(w*dpr);canvas.height=Math.round(h*dpr);
    canvas.style.width='100%';canvas.style.height='100%';
  }
  const ctx=canvas.getContext('2d');ctx.setTransform(dpr,0,0,dpr,0,0);ctx.clearRect(0,0,w,h);
  const point=(pose,i)=>{const p=pose[i];return p&&(p.visibility??1)>.38?{x:(1-p.x)*w,y:p.y*h}:null};
  const links=[[11,12],[11,13],[13,15],[12,14],[14,16],[11,23],[12,24],[23,24],[23,25],[25,27],[24,26],[26,28]];
  if(selectedGame===3&&selectedMode==='duo'){
    ctx.save();ctx.lineWidth=4;ctx.strokeStyle='#ffb08a88';
    [.28,.4,.52].forEach(y=>{ctx.beginPath();ctx.moveTo(0,h*y);ctx.lineTo(w,h*y);ctx.stroke()});
    ctx.fillStyle='#171c35';ctx.fillRect(0,h*.84,w,h*.16);
    ctx.strokeStyle='#f2a27b';ctx.lineWidth=3;ctx.strokeRect(w*.08,h*.2,w*.84,h*.64);
    ctx.strokeStyle='#ffffff33';ctx.setLineDash([8,10]);ctx.beginPath();ctx.moveTo(w*.5,h*.2);ctx.lineTo(w*.5,h*.84);ctx.stroke();ctx.setLineDash([]);
    ctx.restore();
  }
  poses.forEach((pose,index)=>{
    const p={};[0,11,12,13,14,15,16,23,24,25,26,27,28].forEach(i=>p[i]=point(pose,i));
    const shoulderL=p[11],shoulderR=p[12],hipL=p[23],hipR=p[24],nose=p[0];
    const profile=selectedProfiles[index]?.character;
    const wardrobeColors=[['#f5f7ff','#2675d8'],['#e9f4ff','#1b4e8a'],['#f5f7ff','#18a7a0'],['#ffb18b','#7c2539'],['#f2dfbd','#8c6336'],['#d9e8ff','#243d76'],['#f6f7ff','#d64a35'],['#e9f8ff','#286c9c'],['#e8eaff','#4c4a91'],['#f7e9c9','#b64b34'],['#dffcff','#237e9b'],['#eff7ff','#397fbb'],['#e7f2ff','#315f9d'],['#f8f2d9','#3f6b89']];
    const kit=wardrobeColors[selectedGame]||['#dffcff','#287f9b'];
    const glow=ctx.createLinearGradient(0,0,w,h);
    glow.addColorStop(0,profile?.a||kit[0]);glow.addColorStop(1,profile?.b||kit[1]);
    ctx.save();ctx.lineCap='round';ctx.lineJoin='round';ctx.strokeStyle=glow;ctx.shadowColor=profile?.a||kit[1];ctx.shadowBlur=22;
    if(shoulderL&&shoulderR&&hipL&&hipR){
      ctx.fillStyle=glow;
      ctx.globalAlpha=.72;
      ctx.beginPath();ctx.moveTo(shoulderL.x-9,shoulderL.y-5);ctx.lineTo(shoulderR.x+9,shoulderR.y-5);ctx.lineTo(hipR.x+14,hipR.y+8);ctx.lineTo(hipL.x-14,hipL.y+8);ctx.closePath();ctx.fill();
      ctx.globalAlpha=.24;
      ctx.fillStyle='#ffffff';
      ctx.beginPath();ctx.moveTo(shoulderL.x,shoulderL.y);ctx.lineTo(shoulderR.x,shoulderR.y);ctx.lineTo(hipR.x,hipR.y);ctx.lineTo(hipL.x,hipL.y);ctx.closePath();ctx.fill();
      ctx.globalAlpha=1;
      ctx.lineWidth=Math.max(8,w*.014);
      ctx.beginPath();ctx.moveTo((shoulderL.x+shoulderR.x)/2,(shoulderL.y+shoulderR.y)/2);ctx.lineTo((hipL.x+hipR.x)/2,(hipL.y+hipR.y)/2);ctx.stroke();
    }
    ctx.lineWidth=Math.max(7,w*.012);
    links.forEach(([a,b])=>{if(p[a]&&p[b]){ctx.beginPath();ctx.moveTo(p[a].x,p[a].y);ctx.lineTo(p[b].x,p[b].y);ctx.stroke()}});
    ctx.shadowBlur=12;ctx.fillStyle='#f4ffff';
    [11,12,13,14,15,16,23,24,25,26,27,28].forEach(i=>{if(p[i]){ctx.beginPath();ctx.arc(p[i].x,p[i].y,Math.max(4,w*.006),0,Math.PI*2);ctx.fill()}});
    if(nose){const headRadius=Math.max(13,Math.hypot((shoulderL?.x??nose.x+30)-(shoulderR?.x??nose.x-30),(shoulderL?.y??nose.y)-(shoulderR?.y??nose.y))*.19);
      const head=ctx.createRadialGradient(nose.x-headRadius*.3,nose.y-headRadius*.35,2,nose.x,nose.y,headRadius);
      head.addColorStop(0,'#ffffff');head.addColorStop(.35,index===0?'#6fffea':'#e0c8ff');head.addColorStop(1,index===0?'#247eae':'#6945a7');
      ctx.fillStyle=head;ctx.beginPath();ctx.arc(nose.x,nose.y,headRadius,0,Math.PI*2);ctx.fill();
      ctx.strokeStyle='#eaffff';ctx.lineWidth=2;ctx.stroke();
    }
    if(selectedGame===3){
      [15,16].forEach(i=>{if(p[i]){ctx.fillStyle=index===0?'#e95b4f':'#8b68e8';ctx.shadowColor=ctx.fillStyle;ctx.shadowBlur=15;ctx.beginPath();ctx.arc(p[i].x,p[i].y,Math.max(11,w*.018),0,Math.PI*2);ctx.fill();ctx.fillStyle='#f8f4ec';ctx.fillRect(p[i].x-7,p[i].y+7,14,7)}});
    }
    if(nose&&selectedProfiles[index]?.name){ctx.shadowBlur=12;ctx.fillStyle='#f4ffff';ctx.font='700 12px Vazirmatn, sans-serif';ctx.textAlign='center';ctx.fillText(selectedProfiles[index].name,nose.x,nose.y-28)}
    ctx.restore();
  });
  $('#frameGuide')?.classList.toggle('ready',poses.length>0);if(poses.length)$('#stageText').textContent='بدن شناسایی شد! حرکت کن و هدف‌ها را بگیر.';
}
window.addEventListener('beforeunload',stopGame);

// Decorative Three.js environment
const canvas=document.querySelector('#scene');const renderer=new THREE.WebGLRenderer({canvas,alpha:true,antialias:false});renderer.setPixelRatio(Math.min(devicePixelRatio,1.6));renderer.setSize(innerWidth,innerHeight);renderer.outputColorSpace=THREE.SRGBColorSpace;
const scene=new THREE.Scene();const camera=new THREE.PerspectiveCamera(55,innerWidth/innerHeight,.1,100);camera.position.z=8;
const group=new THREE.Group();scene.add(group);const geo=new THREE.IcosahedronGeometry(1.45,1);const mat=new THREE.MeshStandardMaterial({color:0x5b7dff,metalness:.65,roughness:.22,wireframe:true,transparent:true,opacity:.32});const mesh=new THREE.Mesh(geo,mat);group.add(mesh);const torus=new THREE.Mesh(new THREE.TorusGeometry(2.15,.012,8,140),new THREE.MeshBasicMaterial({color:0x4ce5e1,transparent:true,opacity:.5}));torus.rotation.x=1.1;group.add(torus);scene.add(new THREE.AmbientLight(0xffffff,1.5));const light=new THREE.PointLight(0x5deee5,20);light.position.set(3,3,5);scene.add(light);
function animate(){requestAnimationFrame(animate);group.rotation.y+=.0018;group.rotation.x+=.0007;renderer.render(scene,camera)}animate();addEventListener('resize',()=>{camera.aspect=innerWidth/innerHeight;camera.updateProjectionMatrix();renderer.setSize(innerWidth,innerHeight);renderer.setPixelRatio(Math.min(devicePixelRatio,1.6))});