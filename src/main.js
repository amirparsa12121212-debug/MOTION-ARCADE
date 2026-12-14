import * as THREE from 'three';
import './style.css';
import { mountCharacterSelect } from './character-select.js';
import { ReactionGame } from './games/reaction-game.js';
import { PenaltyKingGame } from './games/penalty-king.js';
import { MotionArcadeGame } from './games/motion-arcade.js';
import { Arena3D } from './games/arena-3d.js';
import { Football3DGame } from './games/football-3d.js';
import { CHARACTERS } from './core/character-roster.js';
import { characterPortrait } from './core/character-portrait.js';
import { mountPowerBattleScene } from './games/power-battle-scene.js';

const games = [
  ['⚽','فوتبال','Football','با دوربین، حرکت پا و ضربه واقعی به توپ بازی کن'],
  ['🧤','دروازه‌بانی','Goalkeeper','با لمس مسیر توپ، ضربه را مهار کن'],
  ['🎾','تنیس','Tennis','توپ را با لمس به زمین حریف برگردان'],
  ['🥊','بوکس','Boxing','مشت و گارد با دکمه‌های لمسی'],
  ['🏹','تیراندازی آرکید','Archery','نشانه‌گیری و شلیک با کنترل لمسی'],
  ['🎳','بولینگ','Bowling','پرتاب توپ با لمس و هدف‌گیری'],
  ['🏀','بسکتبال','Basketball','توپ را لمس کن و به سمت حلقه پرتاب کن'],
  ['🏐','والیبال','Volleyball','با لمس به توپ ضربه بزن'],
  ['🧗','مسیر موانع','Obstacle Run','با دکمه‌های چپ و راست از موانع عبور کن'],
  ['🍉','برش میوه','Fruit Slice','واکنش سریع به هدف‌های نمایشی'],
  ['⚡','تمرین واکنش','Reaction','هدف‌ها را سریع پیدا کن'],
  ['🟠','شکار توپ','Ball Catch','توپ‌های مجازی را جمع کن'],
  ['🏓','پینگ‌پنگ','Ping Pong','ضربه‌های سریع چپ و راست'],
  ['🎯','هدف‌گیری مجازی','Target Rush','هدف‌های آرکیدی را پیدا کن'],
  ['👑','پنالتی کینگ','Penalty King','هدف‌گیری لمسی، شوت و مهار پنالتی'],
  ['⚡','نبرد قدرت‌ها','POWER BATTLE','قدرت‌ها را انتخاب کن و در میدان رقابت کن']
];
const modes = [{id:'solo',label:'تک‌نفره',sub:'SOLO'},{id:'duo',label:'دو نفره واقعی',sub:'2 PLAYERS'},{id:'ai',label:'رقابت با ربات',sub:'VS AI'}];
let selectedGame=10,selectedMode='solo',selectedProfiles=[],aiDifficulty='normal',running=false,score=0,seconds=30,lives=3,timer=null,aiScore=0,reactionPlayer1=null,reactionPlayer2=null,reactionAI=null,boxingGame=null,motionGame1=null,motionGame2=null,motionGameAI=null,penaltyGame=null,footballGame=null,aiNextAt=0,boxingState={health:[100,100],hits:[0,0],guard:[false,false]},penaltyAim={x:.5,y:.5},penaltyDuoRound=0,penaltyDuoScores=[0,0];
const app=document.querySelector('#app');
app.innerHTML=`
<canvas id="scene"></canvas><main class="shell">
<header class="topbar"><div class="brand"><div class="brand-mark">M</div><div><div class="brand-name">MOTION ARCADE</div><div class="brand-sub">MOVE • PLAY • COMPETE</div></div></div><div class="live-pill">● ARCADE SYSTEM ONLINE</div></header>
<section class="hero"><div><div class="eyebrow">THE NEXT LEVEL OF ACTIVE PLAY</div><h1>فقط بازی نکن؛<br><span>حرکت کن و برنده شو.</span></h1><p>در بازی فوتبال با تشخیص حرکت پا و در بازی‌های دیگر با کنترل‌های اختصاصی حرکت کن.</p><div class="modes" id="heroModes"></div></div><div class="hero-visual"><div class="orb"></div></div></section>
<div class="section-head"><div><h2>مجموعه بازی‌ها</h2><p>۱۶ بازی اختصاصی • هر بازی با سه شیوه رقابت</p></div><span class="live-pill">16 EXPERIENCES</span></div>
<section class="game-grid" id="games"></section>
<section class="panel hidden" id="playPanel">
<div class="section-head"><div><div class="eyebrow">GAME SESSION</div><h2 id="gameTitle">میدان واکنش</h2><p id="gameDesc">با لمس صفحه، هدف درخشان را بگیر.</p></div><button class="back-btn" id="backBtn">بازگشت به بازی‌ها ←</button></div>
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
    <div class="game-controls" id="gameControls" aria-live="polite"></div>
    <div class="game-content">
      <div class="target-wrap"><div class="target" id="target">✦</div><div class="target target-secondary hidden" id="target2">✦</div></div>
      <h2 id="stageTitle">آماده‌ای؟</h2>
      <p class="notice" id="stageText">برای شروع بازی آماده‌ای؟</p>
      <button class="action-btn primary" id="startBtn">شروع بازی</button>
    </div>
  </div>
</div>
<div class="arena-status" id="inputStatus">وضعیت: آمادهٔ بازی لمسی</div>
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
function updateModeInfo(){renderDifficulty();$('#stageText').textContent='کنترل حرکت و ابزارهای بازی را از روی صفحه انجام بده؛ فوتبال از تشخیص پا با دوربین پشتیبانی می‌کند.';$('#robotStat').classList.toggle('hidden',selectedMode!=='ai');$('#player2Stat').classList.toggle('hidden',selectedMode!=='duo');$('#target2').classList.toggle('hidden',selectedMode==='solo');$('#playersLabel').textContent=selectedMode==='duo'?'بازیکنان':'بازیکن'}
const gameBriefs=[
{goal:'در نقش مهاجم وارد زمین شو، مدافعان را جا بگذار و گل بزن.',rules:'توپ را با پاس جلو ببر؛ نزدیک دروازه شوت بزن. گل بیشتر در زمان محدود برنده است.',controls:'جوی‌استیک: حرکت بازیکن • پاس: ارسال توپ • شوت: ضربه به دروازه • سرعت: دویدن'},
{goal:'در نقش دروازه‌بان از دروازه خودت محافظت کن.',rules:'جهت ضربه حریف را پیش‌بینی کن و به سمت توپ شیرجه بزن. هر مهار امتیاز دارد.',controls:'جوی‌استیک: جابه‌جایی دروازه‌بان • لمس جهت توپ: شیرجه • دکمه مهار: گرفتن توپ'},
{goal:'بازیکن تنیس باش و توپ را از تور عبور بده.',rules:'توپ را در زمین حریف فرود بیاور؛ ضربه‌های دقیق و برگشت‌های موفق امتیاز می‌گیرند.',controls:'جوی‌استیک: حرکت در زمین • ضربه: فورهند/بک‌هند • سرویس: شروع رالی'},
{goal:'در رینگ بوکس مبارزه کن و با زمان‌بندی درست امتیاز بگیر.',rules:'ترکیب مشت و دفاع مهم است؛ مراقب انرژی و گارد حریف باش.',controls:'جوی‌استیک: جابه‌جایی • مشت چپ/راست: حمله • گارد: دفاع'},
{goal:'کماندار میدان باش و هدف‌ها را از فاصله‌های مختلف بزن.',rules:'هدف‌ها با فاصله و سرعت متفاوت ظاهر می‌شوند؛ دقت بالاتر امتیاز بیشتری دارد.',controls:'جوی‌استیک: جابه‌جایی نشانه‌گیر • کشیدن و رهاکردن: شلیک'},
{goal:'بولر شو و همه پین‌ها را با پرتاب‌های دقیق بینداز.',rules:'زاویه و قدرت پرتاب را تنظیم کن؛ افتادن همه پین‌ها امتیاز کامل دارد.',controls:'جوی‌استیک: تنظیم مسیر • کشیدن توپ به عقب و رهاکردن: پرتاب'},
{goal:'در زمین بسکتبال حرکت کن، از مدافع عبور کن و توپ را وارد حلقه کن.',rules:'پرتاب از فاصله مناسب و توپ‌گیری دقیق امتیاز بیشتری می‌دهد.',controls:'جوی‌استیک: حرکت بازیکن • دریبل: حفظ توپ • پرتاب: شوت به حلقه'},
{goal:'در زمین والیبال جای‌گیری کن و توپ را از تور عبور بده.',rules:'دریافت، پاس و اسپک را به ترتیب اجرا کن؛ توپ نباید در زمین تو بخوابد.',controls:'جوی‌استیک: حرکت • دریافت: کنترل توپ • اسپک: ضربه حمله'},
{goal:'با کاراکتر خودت از مسیر موانع عبور کن و به خط پایان برس.',rules:'مانع‌ها زمان‌بندی متفاوت دارند؛ برخورد باعث کم‌شدن سرعت می‌شود.',controls:'جوی‌استیک: حرکت • پرش: عبور از مانع • سر خوردن: عبور از موانع کوتاه'},
{goal:'در میدان میوه‌ها حرکت کن و میوه‌های درست را جمع‌آوری یا برش بزن.',rules:'هدف‌های ویژه امتیاز اضافه دارند؛ از هدف‌های اشتباه دوری کن.',controls:'جوی‌استیک: حرکت کاراکتر • لمس/کشیدن: برش هدف'},
{goal:'سرعت واکنش کاراکترت را در یک میدان رقابتی آزمایش کن.',rules:'به محض ظاهرشدن هدف به آن برس؛ زمان واکنش و دقت در امتیاز اثر دارند.',controls:'جوی‌استیک: حرکت به سمت هدف • لمس هدف: ثبت واکنش'},
{goal:'در میدان توپ‌ها حرکت کن و توپ‌های امتیازی را جمع کن.',rules:'توپ‌های ویژه امتیاز بیشتری دارند؛ در زمان محدود بیشترین تعداد را جمع کن.',controls:'جوی‌استیک: حرکت کاراکتر • لمس توپ نزدیک: جمع‌آوری'},
{goal:'در نقش بازیکن پینگ‌پنگ رالی را ادامه بده و حریف را شکست بده.',rules:'زاویه و زمان ضربه تعیین‌کننده‌اند؛ توپ را روی میز حریف فرود بیاور.',controls:'جوی‌استیک: حرکت • ضربه چپ/راست: برگشت توپ'},
{goal:'در میدان تمرین به سمت هدف‌های متحرک برو و آن‌ها را فعال کن.',rules:'هدف‌های سریع امتیاز بیشتری دارند؛ زنجیره برخوردهای موفق امتیاز ترکیبی می‌دهد.',controls:'جوی‌استیک: حرکت • لمس هدف: فعال‌سازی'},
{goal:'پنالتی‌زن یا دروازه‌بان باش و در پنج ضربه رقابت کن.',rules:'گوشه دروازه را دقیق انتخاب کن؛ در حالت دو نفره بازیکن دوم دروازه‌بانی می‌کند.',controls:'جوی‌استیک: جای‌گیری • نشانه‌گیری: انتخاب گوشه • شوت: ضربه'},
{goal:'تیم قدرتت را بساز و در نبرد تاکتیکی حریف را شکست بده.',rules:'۵ کارت قدرت و ۲ ابرقدرت انتخاب کن؛ انرژی، سپر و توانایی اختصاصی شخصیتت را مدیریت کن.',controls:'انتخاب کارت: اجرای حرکت • ابرقدرت: حمله ویژه • زمان‌بندی نوبت: تاکتیک'}];
function showModeDialog(i){
 const game=games[i],dialog=document.createElement('div');dialog.id='modeDialog';dialog.className='mode-dialog';
 dialog.innerHTML=`<section class="mode-dialog-card" role="dialog" aria-modal="true" aria-labelledby="modeDialogTitle"><button class="dialog-close" id="closeModeDialog" aria-label="بستن">×</button><div class="eyebrow">CHOOSE YOUR EXPERIENCE</div><h2 id="modeDialogTitle">${game[1]}</h2><p>حالت رقابت را انتخاب کن؛ سپس شخصیت خودت را برمی‌گزینی.</p><div class="mode-dialog-options"><button class="mode-choice" data-pick-mode="solo"><span>🧍</span><strong>تک‌نفره</strong><small>SOLO</small></button><button class="mode-choice" data-pick-mode="duo"><span>👥</span><strong>دو نفره واقعی</strong><small>2 PLAYERS</small></button><button class="mode-choice" data-pick-mode="ai"><span>🤖</span><strong>رقابت با ربات</strong><small>VS AI</small></button></div><p class="dialog-note">بازیکن داخل میدان با کنترل لمسی حرکت می‌کند؛ بدون دوربین.</p></section>`;
 $('#app').appendChild(dialog);$('#closeModeDialog').onclick=()=>dialog.remove();dialog.addEventListener('click',e=>{if(e.target===dialog)dialog.remove()});
 dialog.querySelectorAll('[data-pick-mode]').forEach(button=>button.onclick=()=>{const mode=button.dataset.pickMode;dialog.remove();characterHub.chooseMatchPlayers(mode,i,players=>{if(i===games.length-1){selectedGame=i;selectedMode=mode;selectedProfiles=players;characterHub.setGame(i);openPowerBattle()}else launchGame(i,mode,players)})});
}
function openGame(i){
 const oldPower=$('#powerBattle');if(oldPower)oldPower.remove();const old=$('#modeDialog');if(old)old.remove();
 const b=gameBriefs[i]||gameBriefs[10],game=games[i],dialog=document.createElement('div');dialog.id='gameBriefing';dialog.className='mode-dialog';
 dialog.innerHTML=`<section class="mode-dialog-card briefing-card" role="dialog" aria-modal="true" aria-labelledby="briefTitle"><button class="dialog-close" id="closeBrief" aria-label="بستن">×</button><div class="brief-icon">${game[0]}</div><div class="eyebrow">BEFORE YOU PLAY · GAME GUIDE</div><h2 id="briefTitle">${game[1]}</h2><div class="brief-block"><strong>🎯 هدف بازی</strong><p>${b.goal}</p></div><div class="brief-block"><strong>📜 قوانین و امتیازگیری</strong><p>${b.rules}</p></div><div class="brief-block"><strong>🎮 کنترل‌ها</strong><p>${b.controls}</p></div><div class="brief-footer"><span>کنترل‌های اختصاصی و نمای سه‌بعدی اول‌شخص</span><button class="action-btn primary" id="briefContinue">انتخاب حالت و شخصیت ←</button></div></section>`;
 $('#app').appendChild(dialog);$('#closeBrief').onclick=()=>dialog.remove();dialog.addEventListener('click',e=>{if(e.target===dialog)dialog.remove()});$('#briefContinue').onclick=()=>{dialog.remove();showModeDialog(i)};
}function launchGame(i,mode,players=[]){
  selectedGame=i;selectedMode=mode;selectedProfiles=players;
  $('#stageMain').dataset.game=String(i);
  arena3d.setGame(i);arena3d.setMode(mode);arena3d.setPlayerStyle(players[0]?.character?.a||'#1678df');
  $('#stageMain').classList.remove('boxing-pov','boxing-duo','duo-split');
  $('#stageMain').classList.toggle('duo-split',mode==='duo');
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
  $('#stageText').textContent='برای شروع، دکمه شروع بازی را بزن. کنترل‌ها لمسی هستند.';
  $('#startBtn').textContent='شروع بازی';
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
function placeTarget(selector,target){const el=$(selector);if(!el||!target)return;let x=target.x;if(selectedMode==='duo')x=selector==='#target'?x*.5:.5+x*.5;el.style.left=(x*100)+'%';el.style.top=(target.y*100)+'%';el.style.transform='translate(-50%,-50%)'}
function startGame(){
  if(running)return;
  running=true;score=0;aiScore=0;seconds=45;lives=3;
  $('#health').textContent='❤️❤️❤️';$('#level').textContent='01';
  reactionPlayer1=new ReactionGame({duration:45});reactionPlayer2=new ReactionGame({duration:45});reactionAI=new ReactionGame({duration:45});
  reactionPlayer1.start(performance.now());reactionPlayer2.start(performance.now());reactionAI.start(performance.now());
  motionGame1=selectedGame!==10&&![1,14].includes(selectedGame)&&selectedGame!==3?new MotionArcadeGame({gameIndex:selectedGame,difficulty:aiDifficulty}):null;
  motionGame2=selectedMode==='duo'&&motionGame1?new MotionArcadeGame({gameIndex:selectedGame,difficulty:aiDifficulty}):null;
  motionGameAI=selectedMode==='ai'&&motionGame1?new MotionArcadeGame({gameIndex:selectedGame,difficulty:aiDifficulty}):null;
  if(motionGame1)motionGame1.start(performance.now());if(motionGame2)motionGame2.start(performance.now());if(motionGameAI)motionGameAI.start(performance.now());
  boxingState={health:[100,100],hits:[0,0],guard:[false,false]};
  boxingGame=selectedGame===3?{active:true}:null;
  penaltyDuoRound=0;penaltyDuoScores=[0,0];
  penaltyGame=[1,14].includes(selectedGame)?new PenaltyKingGame({mode:selectedMode,difficulty:aiDifficulty,shotsPerRound:5}):null;
  if(penaltyGame)penaltyGame.start(performance.now());
  penaltyAim={x:.5,y:.5};aiNextAt=performance.now()+(aiDifficulty==='easy'?1700:aiDifficulty==='hard'?700:1100);
  $('#score').textContent='0';$('#score2').textContent='0';$('#robotScore').textContent='0';$('#time').textContent='45';
  $('#stageTitle').textContent='بازی شروع شد!';
  $('#inputStatus').textContent=selectedGame===0?'فوتبال: تشخیص پا با دوربین یا کنترل لمسی جایگزین':'کنترل اختصاصی بازی فعال است';
  $('#startBtn').classList.add('hidden');
  $('#stageMain').classList.add('game-running');
  $('#gameControls').innerHTML=selectedGame===3?boxingControls()+avatarControls():[1,14].includes(selectedGame)?penaltyControls()+avatarControls():selectedGame===0?'':avatarControls();
  $('#stageText').textContent=gameInstruction(selectedGame);
  if(selectedGame!==0)bindAvatarStick();
  placeTarget('#target',motionGame1?.target||reactionPlayer1.target);
  placeTarget('#target2',selectedMode==='duo'?(motionGame2?.target||reactionPlayer2.target):(motionGameAI?.target||reactionAI.target));
  timer=setInterval(()=>{if(!running)return;seconds--;$('#time').textContent=seconds;if(seconds<=0)finishGame()},1000);
  if(selectedGame===0){$('.game-content')?.classList.add('hidden');$('.target-wrap')?.classList.add('hidden');footballGame=new Football3DGame($('#stageMain'),{mode:selectedMode,onGoal:value=>{score=value;$('#score').textContent=value;}});return;}
}
function bindAvatarStick(){document.querySelectorAll('.avatar-stick').forEach(stick=>{const nub=stick.querySelector('i'),player=Number(stick.dataset.player||0);const move=e=>{const r=stick.getBoundingClientRect(),dx=(e.clientX-r.left-r.width/2)/(r.width*.34),dy=(e.clientY-r.top-r.height/2)/(r.height*.34),len=Math.hypot(dx,dy)||1,x=Math.max(-1,Math.min(1,dx/Math.max(1,len))),y=Math.max(-1,Math.min(1,dy/Math.max(1,len)));arena3d.setPlayerInput(x,y,player);nub.style.transform='translate('+x*28+'px,'+y*28+'px)'};stick.addEventListener('pointerdown',e=>{stick.setPointerCapture(e.pointerId);move(e)});stick.addEventListener('pointermove',e=>{if(e.buttons)move(e)});const stop=()=>{arena3d.setPlayerInput(0,0,player);nub.style.transform='translate(0,0)'};stick.addEventListener('pointerup',stop);stick.addEventListener('pointercancel',stop)})}
function gameInstruction(i){
 const prompts=['با حرکت پا به توپ ضربه بزن؛ دوربین فقط نقاط پا را برای کنترل بازی دنبال می‌کند.','توپ را در مسیر حرکتش لمس کن تا مهارش کنی.','با لمس توپ، آن را به سمت حریف برگردان.','با دکمه‌های مشت چپ و راست حمله کن و گارد را برای دفاع نگه دار.','روی هدف بزن تا نشانه‌گیری شود؛ سپس شلیک کن.','توپ بولینگ را لمس کن تا به سمت پین‌ها پرتاب شود.','توپ را لمس کن و به سمت حلقه پرتاب کن.','توپ را در هوا لمس کن تا ضربه والیبال ثبت شود.','با دکمه‌های چپ و راست از مانع عبور کن.','میوه‌ها را لمس کن تا برش بخورند.','هدف درخشان را سریع لمس کن.','توپ‌ها را لمس کن و امتیاز بگیر.','توپ را لمس کن تا به سمت زمین حریف برگردد.','هدف درست را لمس کن تا امتیاز بگیری.','نقطه‌ای از دروازه را انتخاب کن و دکمه شوت را بزن.'];
 return prompts[i]||'هدف را لمس کن و امتیاز بگیر.';
}
function avatarControls(){if(selectedMode==='duo')return '<div class="avatar-control duo-avatar-controls"><div class="avatar-player-control"><b>P1 · حرکت</b><div class="avatar-stick" data-player="0" aria-label="جوی‌استیک بازیکن اول"><i></i></div></div><div class="avatar-player-control"><b>P2 · حرکت</b><div class="avatar-stick" data-player="1" aria-label="جوی‌استیک بازیکن دوم"><i></i></div></div></div>';return '<div class="avatar-control"><div class="avatar-stick" data-player="0" aria-label="جوی‌استیک حرکت"><i></i></div><div class="avatar-control-label">جوی‌استیک حرکت اول‌شخص</div></div>'}
function boxingControls(){if(selectedMode==='duo')return '<div class="touch-pad boxing-pad"><button data-player="0" data-action="punch-left">P1 👊 چپ</button><button data-player="0" data-action="guard">P1 🛡️ گارد</button><button data-player="1" data-action="punch-left">P2 👊 چپ</button><button data-player="1" data-action="guard">P2 🛡️ گارد</button><button data-player="0" data-action="punch-right">P1 👊 راست</button><button data-player="1" data-action="punch-right">P2 👊 راست</button></div>';return '<div class="touch-pad boxing-pad"><button data-player="0" data-action="punch-left">👊 مشت چپ</button><button data-player="0" data-action="guard">🛡️ گارد</button><button data-player="0" data-action="punch-right">👊 مشت راست</button></div>'}
function penaltyRoles(){const firstShooter=selectedGame===1?1:0;const shooter=selectedMode==='duo'?(penaltyDuoRound===0?firstShooter:1-firstShooter):0;return {shooter,keeper:1-shooter}}
function penaltyControls(){const roles=penaltyRoles();const shooterLabel=roles.shooter===0?'P1':'P2',keeperLabel=roles.keeper===0?'P1':'P2';const keeper=selectedMode==='duo'?'<button data-action="keeper-left">'+keeperLabel+' ↙ چپ</button><button data-action="keeper-center">'+keeperLabel+' ⬆ وسط</button><button data-action="keeper-right">'+keeperLabel+' ↗ راست</button>':'';return '<div class="touch-pad penalty-pad"><button data-action="shoot">⚽ شوت '+shooterLabel+'</button>'+keeper+'</div><p class="role-hint">'+(selectedMode==='duo'?'شوت‌زن: '+shooterLabel+' · دروازه‌بان: '+keeperLabel:'حالت تمرینی پنالتی')+'</p>'}
function registerTap(event,player=0){
 if(!running)return;
 const surface=$('#target').closest('.target-wrap')||$('#stageMain');const rect=surface.getBoundingClientRect();let localX=(event.clientX-rect.left)/rect.width;const localY=(event.clientY-rect.top)/rect.height;if(selectedMode==='duo')localX=player===0?localX*2:(localX-.5)*2;const point={x:Math.max(0,Math.min(1,localX)),y:Math.max(0,Math.min(1,localY))};
 if(selectedGame===3){boxingAction(player,'punch');return}
 if([1,14].includes(selectedGame)){if(selectedMode==='duo'){const roles=penaltyRoles();if(player===roles.keeper){penaltyGame?.setKeeperPosition(point);placeTarget(player===0?'#target':'#target2',point);$('#stageText').textContent='دروازه‌بان موقعیت خود را انتخاب کرد.'}else{penaltyAim=point;penaltyGame?.setAim(point);placeTarget(player===0?'#target':'#target2',point);$('#stageText').textContent='نشانه انتخاب شد؛ حالا شوت را بزن.'}}else{penaltyAim=point;penaltyGame?.setAim(point);placeTarget('#target',point);$('#stageText').textContent='نشانه انتخاب شد؛ حالا شوت را بزن.'}return}
 const game=player===0?motionGame1:motionGame2;
 if(game){const result=game.hit(point,performance.now());if(result?.type==='hit'){if(player===0){score=game.score;$('#score').textContent=score}else $('#score2').textContent=game.score;flashTarget(player);updateStageTarget(player,game.target)}return}
 const reaction=player===0?reactionPlayer1:reactionPlayer2;
 if(reaction?.hit(point,performance.now())){if(player===0){score=reaction.score;$('#score').textContent=score}else $('#score2').textContent=reaction.score;flashTarget(player);placeTarget(player===0?'#target':'#target2',reaction.target)}
}
function updateStageTarget(player,target){placeTarget(player===0?'#target':'#target2',target)}
function flashTarget(player){const el=$(player===0?'#target':'#target2');el?.classList.add('hit');setTimeout(()=>el?.classList.remove('hit'),160)}
function boxingAction(player,action){
 if(!running||!boxingGame)return;
 if(action==='guard'){boxingState.guard[player]=!boxingState.guard[player];$('#stageText').textContent=boxingState.guard[player]?'گارد فعال شد.':'گارد برداشته شد.';return}
 boxingState.hits[player]++;const enemy=1-player;
 if(selectedMode==='solo'){score+=10;$('#score').textContent=score;$('#health').textContent='🎯 '+boxingState.hits[0];$('#stageText').textContent='ضربه به کیسه ثبت شد!';return}
 const damage=action==='punch-left'?9:12;
 if(selectedMode==='ai'){
  const blocked=Math.random()<(aiDifficulty==='hard'?.55:aiDifficulty==='easy'?.18:.34);
  if(!blocked){boxingState.health[1]=Math.max(0,boxingState.health[1]-damage);score+=20;$('#score').textContent=score}
  if(Math.random()>(aiDifficulty==='easy'?.7:.35)&&!boxingState.guard[0])boxingState.health[0]=Math.max(0,boxingState.health[0]-7);
  $('#health').textContent='❤ '+boxingState.health[0]+'٪';$('#robotScore').textContent=boxingState.health[1]+'٪';
 }else{
  if(!boxingState.guard[enemy])boxingState.health[enemy]=Math.max(0,boxingState.health[enemy]-damage);
  $('#health').textContent='P1 '+boxingState.health[0]+'٪';$('#robotScore').textContent='P2 '+boxingState.health[1]+'٪';
 }
 $('#score2').textContent=boxingState.hits[1]*10;$('#stageText').textContent='ضربه ثبت شد؛ گارد و زمان‌بندی را مدیریت کن.';
 if(boxingState.health.some(v=>v<=0))finishGame();
}
function penaltyShoot(){
 if(!running||!penaltyGame||penaltyGame.phase!=='aiming')return;
 const roles=penaltyRoles();const shot=penaltyGame.registerKick({speed:1,now:performance.now()});
 if(!shot)return;
 if(shot.goal){penaltyDuoScores[roles.shooter]+=1;$('#score').textContent=penaltyDuoScores[0];$('#score2').textContent=penaltyDuoScores[1];$('#stageTitle').textContent='گل شد! ⚽'}else{$('#stageTitle').textContent='مهار شد!';loseLife()}
 $('#stageText').textContent=shot.goal?'ضربه دقیق بود!':'دروازه‌بان توپ را مهار کرد.';
 $('#robotScore').textContent=penaltyGame.saves;
 if(penaltyGame.phase==='finished'){
   if(selectedMode==='duo'&&penaltyDuoRound===0){
     penaltyDuoRound=1;penaltyGame=new PenaltyKingGame({mode:'duo',difficulty:aiDifficulty,shotsPerRound:5});penaltyGame.start(performance.now());
     $('#gameControls').innerHTML=penaltyControls()+avatarControls();
     $('#stageTitle').textContent='تعویض نقش‌ها!';$('#stageText').textContent='۵ ضربه تمام شد؛ حالا جای شوت‌زن و دروازه‌بان عوض شد.';
     $('#level').textContent='02';return;
   }
   setTimeout(()=>finishGame(),500);
 }else setTimeout(()=>{if(running&&penaltyGame.phase==='result'){penaltyGame.nextShot();$('#stageTitle').textContent='شوت بعدی';}},650);
}
function aiTurn(now){
 if(selectedMode!=='ai'||now<aiNextAt)return;
 const delay=aiDifficulty==='easy'?1700:aiDifficulty==='hard'?650:1050;aiNextAt=now+delay;
 if(selectedGame===10){reactionAI?.hit({x:reactionAI.target.x,y:reactionAI.target.y},now);aiScore=reactionAI.score}
 else if(motionGameAI){motionGameAI.hit(motionGameAI.target,now);aiScore=motionGameAI.score}
 else if(selectedGame===3){boxingState.health[0]=Math.max(0,boxingState.health[0]-(aiDifficulty==='hard'?12:6))}
 $('#robotScore').textContent=selectedGame===3?boxingState.health[0]:aiScore;
}
function loseLife(){lives=Math.max(0,lives-1);$('#health').textContent='❤️'.repeat(lives);if(!lives)finishGame()}
function gameTick(){
 if(!running||selectedGame===0)return;const now=performance.now();
 if(selectedGame===10){reactionPlayer1.update(now);if(selectedMode==='duo')reactionPlayer2.update(now);if(selectedMode==='ai')aiTurn(now);placeTarget('#target',reactionPlayer1.target);if(selectedMode==='duo')placeTarget('#target2',reactionPlayer2.target);else if(selectedMode==='ai')placeTarget('#target2',reactionAI.target)}
 else if(motionGame1){const result=motionGame1.update(now);if(result?.type==='miss')loseLife();placeTarget('#target',motionGame1.target);if(selectedMode==='duo'&&motionGame2){const secondResult=motionGame2.update(now);if(secondResult?.type==='miss')$('#stageText').textContent='بازیکن دوم فرصت بعدی را از دست داد.';placeTarget('#target2',motionGame2.target)}if(selectedMode==='ai')placeTarget('#target2',motionGameAI?.target)}
 if(selectedMode==='ai'&&selectedGame!==10&&selectedGame!==3&&selectedGame!==14)aiTurn(now);
 if([1,14].includes(selectedGame)&&penaltyGame)$('#stageText').textContent='هدف: '+Math.round(penaltyAim.x*100)+'٪ عرض دروازه • شوت '+penaltyGame.shots+'/5'+(selectedMode==='duo'?' • دور '+(penaltyDuoRound+1)+'/2':'');
 if(selectedGame===3){$('#health').textContent=selectedMode==='solo'?'🎯 '+boxingState.hits[0]:'❤ '+boxingState.health[0]+'٪';if(selectedMode==='ai')$('#robotScore').textContent=boxingState.health[1]+'٪'}
}
$('#stageMain').addEventListener('pointerdown',event=>{
 if(!running||selectedGame===0||event.target.closest('button'))return;
 const surface=$('#target').closest('.target-wrap')||$('#stageMain');
 const rect=surface.getBoundingClientRect();
 const player=selectedMode==='duo'&&event.clientX>rect.left+rect.width*.5?1:0;
 registerTap(event,player);
});
$('#gameControls').addEventListener('click',event=>{const button=event.target.closest('[data-action]');if(!button)return;const action=button.dataset.action;const player=Number(button.dataset.player||0);if(action==='shoot')penaltyShoot();else if(action.startsWith('keeper-')){const x=action==='keeper-left' ? .18 : action==='keeper-right' ? .82 : .5;penaltyGame?.setKeeperPosition({x,y:.5});const keeper=penaltyRoles().keeper;placeTarget(keeper===0?'#target':'#target2',{x,y:.5});$('#stageText').textContent='دروازه‌بان در موقعیت '+action.replace('keeper-','')+' قرار گرفت.'}else boxingAction(player,action)});
setInterval(gameTick,80);
function finishGame(){
 if(selectedGame===0){const finalScore=score;stopGame();$('#stageTitle').textContent='پایان مسابقه فوتبال';$('#stageText').textContent='گل‌های شما: '+finalScore+' • شوت‌ها: '+(footballGame?.shots||0);$('#startBtn').textContent='مسابقه دوباره';return}
 if(selectedGame===3){const hits=boxingState.hits;stopGame();$('#stageTitle').textContent='پایان مسابقه بوکس';$('#stageText').textContent='ضربه‌های ثبت‌شده: '+hits[0]+' • امتیاز: '+score;$('#startBtn').textContent='مسابقه دوباره';return}
 if([1,14].includes(selectedGame)&&penaltyGame){const result=penaltyGame.finish();stopGame();$('#stageTitle').textContent='پایان '+games[selectedGame][1];$('#stageText').textContent='امتیاز P1: '+penaltyDuoScores[0]+' گل • امتیاز P2: '+penaltyDuoScores[1]+' گل • مهارها: '+result.saves;$('#startBtn').textContent='شروع دوباره';return}
 const result=selectedGame===10?reactionPlayer1?.finish():motionGame1?.finish();
 const second=selectedMode==='duo'?(selectedGame===10?reactionPlayer2?.finish():motionGame2?.finish()):null;
 const robot=selectedMode==='ai'?(selectedGame===10?reactionAI?.finish():motionGameAI?.finish()):null;
 stopGame();$('#stageTitle').textContent='پایان '+games[selectedGame][1];
 $('#stageText').textContent='امتیاز شما: '+(result?.score??score)+' • بهترین زنجیره: '+(result?.bestStreak??0)+(selectedMode==='duo'?' | بازیکن دوم: '+(second?.score??0):'')+(selectedMode==='ai'?' | ربات: '+(robot?.score??aiScore):'');
 $('#startBtn').textContent='دوباره بازی کن';
}
function stopGame(){running=false;arena3d?.setPlayerInput(0,0);if(timer)clearInterval(timer);timer=null;footballGame?.dispose();footballGame=null;$('#stageMain')?.querySelector('.football3d-root')?.remove();$('.game-content')?.classList.remove('hidden');$('.target-wrap')?.classList.remove('hidden');$('#gameControls')&&($('#gameControls').innerHTML='');$('#startBtn')?.classList.remove('hidden');$('#stageMain')?.classList.remove('game-running');}
// Decorative Three.js environment
const canvas=document.querySelector('#scene');const renderer=new THREE.WebGLRenderer({canvas,alpha:true,antialias:false});renderer.setPixelRatio(Math.min(devicePixelRatio,1.6));renderer.setSize(innerWidth,innerHeight);renderer.outputColorSpace=THREE.SRGBColorSpace;
const scene=new THREE.Scene();const camera=new THREE.PerspectiveCamera(55,innerWidth/innerHeight,.1,100);camera.position.z=8;
const group=new THREE.Group();scene.add(group);const geo=new THREE.IcosahedronGeometry(1.45,1);const mat=new THREE.MeshStandardMaterial({color:0x5b7dff,metalness:.65,roughness:.22,wireframe:true,transparent:true,opacity:.32});const mesh=new THREE.Mesh(geo,mat);group.add(mesh);const torus=new THREE.Mesh(new THREE.TorusGeometry(2.15,.012,8,140),new THREE.MeshBasicMaterial({color:0x4ce5e1,transparent:true,opacity:.5}));torus.rotation.x=1.1;group.add(torus);scene.add(new THREE.AmbientLight(0xffffff,1.5));const light=new THREE.PointLight(0x5deee5,20);light.position.set(3,3,5);scene.add(light);
let decorFrame=0,lastDecorFrame=0;function animate(now=0){decorFrame=requestAnimationFrame(animate);if(document.hidden||!$('#playPanel').classList.contains('hidden'))return;if(now-lastDecorFrame<42)return;lastDecorFrame=now;group.rotation.y+=.0018;group.rotation.x+=.0007;renderer.render(scene,camera)}animate();addEventListener('resize',()=>{camera.aspect=innerWidth/innerHeight;camera.updateProjectionMatrix();renderer.setSize(innerWidth,innerHeight);renderer.setPixelRatio(Math.min(devicePixelRatio,1.6))});