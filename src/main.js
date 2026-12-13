import * as THREE from 'three';
import { FilesetResolver, PoseLandmarker } from '@mediapipe/tasks-vision';
import './style.css';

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
  ['🎯','هدف‌گیری مجازی','Target Rush','هدف‌های آرکیدی را پیدا کن']
];
const modes = [{id:'solo',label:'تک‌نفره',sub:'SOLO'},{id:'duo',label:'دو نفره واقعی',sub:'2 PLAYERS'},{id:'ai',label:'رقابت با ربات',sub:'VS AI'}];
let selectedGame = 10, selectedMode = 'solo', aiDifficulty = 'normal', landmarker, stream, running=false, raf=0, score=0, seconds=30, timer=null, lastHit=0, poseCount=0, aiScore=0, lastX=.5;
const app=document.querySelector('#app');
app.innerHTML=`
<canvas id="scene"></canvas><main class="shell">
<header class="topbar"><div class="brand"><div class="brand-mark">M</div><div><div class="brand-name">MOTION ARCADE</div><div class="brand-sub">MOVE • PLAY • COMPETE</div></div></div><div class="live-pill">● ARCADE SYSTEM ONLINE</div></header>
<section class="hero"><div><div class="eyebrow">THE NEXT LEVEL OF ACTIVE PLAY</div><h1>فقط بازی نکن؛<br><span>حرکت کن و برنده شو.</span></h1><p>با دوربین گوشی بازی کن، حرکت‌هایت را به کنترل تبدیل کن و تجربه‌ای پرتحرک را روی صفحه بزرگ‌تر دنبال کن. آماده‌ای وارد میدان شوی؟</p><div class="modes" id="heroModes"></div></div><div class="hero-visual"><div class="orb"></div></div></section>
<div class="section-head"><div><h2>مجموعه بازی‌ها</h2><p>۱۴ تجربه حرکتی • هر بازی با سه شیوه رقابت</p></div><span class="live-pill">14 GAMES</span></div>
<section class="game-grid" id="games"></section>
<section class="panel hidden" id="playPanel">
<div class="section-head"><div><div class="eyebrow">GAME SESSION</div><h2 id="gameTitle">میدان واکنش</h2><p id="gameDesc">با حرکت بدن، هدف درخشان را لمس کن.</p></div><button class="back-btn" id="backBtn">بازگشت به بازی‌ها ←</button></div>
<div class="modes" id="playModes"></div><div class="difficulty hidden" id="difficulty"><span>سطح ربات:</span><button class="mode-btn active" data-level="normal">متوسط</button><button class="mode-btn" data-level="easy">آسان</button><button class="mode-btn" data-level="hard">سخت</button></div>
<div class="game-stage"><div class="stage-main"><div><div class="target" id="target">✦</div><h2 id="stageTitle">آماده‌ای؟</h2><p class="notice" id="stageText">برای شروع، دوربین را فعال کن و اجازه دسترسی بده.</p><button class="action-btn primary" id="startBtn">فعال‌سازی دوربین و شروع</button></div></div>
<aside class="stage-side"><div class="camera-box"><video id="camera" autoplay playsinline muted></video><div class="camera-placeholder" id="cameraPlaceholder">تصویر دوربین پس از فعال‌سازی اینجا نمایش داده می‌شود.</div></div><div class="stats"><div class="stat"><small>امتیاز شما</small><b id="score">0</b></div><div class="stat"><small>زمان</small><b id="time">30</b></div><div class="stat"><small>بازیکن شناسایی‌شده</small><b id="players">0</b></div><div class="stat"><small>امتیاز ربات</small><b id="robotScore">0</b></div></div><div class="notice" id="cameraStatus">وضعیت: دوربین خاموش است.</div></aside></div>
</section>
<div class="footer">MOTION ARCADE • BUILT FOR MOVEMENT • POWER BATTLE IS A SEPARATE GAME</div>
</main>`;
const $=s=>document.querySelector(s);
function renderModes(target){$(target).innerHTML=modes.map(m=>`<button class="mode-btn ${selectedMode===m.id?'active':''}" data-mode="${m.id}">${m.label} <small> · ${m.sub}</small></button>`).join('');$(target).querySelectorAll('[data-mode]').forEach(b=>b.onclick=()=>{selectedMode=b.dataset.mode;renderModes('#heroModes');renderModes('#playModes');updateModeInfo()})}
function renderGames(){$('#games').innerHTML=games.map((g,i)=>`<button class="game-card" data-game="${i}" style="--glow:${['#50e5df','#7c8bff','#ff9d67'][i%3]}"><div class="game-icon">${g[0]}</div><strong>${g[1]}</strong><small>${g[2]} · سه حالت بازی</small><span class="arrow">↙</span></button>`).join('');$('#games').querySelectorAll('[data-game]').forEach(b=>b.onclick=()=>openGame(+b.dataset.game))}
function renderDifficulty(){$('#difficulty').classList.toggle('hidden',selectedMode!=='ai');$('#difficulty').querySelectorAll('[data-level]').forEach(b=>{b.classList.toggle('active',b.dataset.level===aiDifficulty);b.onclick=()=>{aiDifficulty=b.dataset.level;renderDifficulty()}})}
function updateModeInfo(){const m=modes.find(x=>x.id===selectedMode);renderDifficulty();$('#stageText').textContent=selectedMode==='solo'?'تنهایی رکورد خودت را بشکن.':selectedMode==='duo'?'دو نفر جلوی دوربین قرار بگیرید؛ دوربین باید تمام بدن هر دو نفر را ببیند.':'با امتیاز ربات رقابت کن؛ سطح دشواری در مرحله بعد اضافه می‌شود.';$('#robotScore').parentElement.style.opacity=selectedMode==='ai'?'1':'.45';$('#players').parentElement.querySelector('small').textContent=selectedMode==='duo'?'تعداد بازیکنان':'بازیکن شناسایی‌شده'}
function openGame(i){selectedGame=i;$('#gameTitle').textContent=games[i][1];$('#gameDesc').textContent=games[i][3];$('#playPanel').classList.remove('hidden');$('#playPanel').scrollIntoView({behavior:'smooth'});renderModes('#playModes');updateModeInfo();stopGame();$('#stageTitle').textContent='آماده‌ای؟';$('#startBtn').textContent='فعال‌سازی دوربین و شروع'}
$('#backBtn').onclick=()=>{stopGame();$('#playPanel').classList.add('hidden')};
$('#startBtn').onclick=()=>startGame();
renderModes('#heroModes');renderGames();

async function setupPose(){if(landmarker)return landmarker;const vision=await FilesetResolver.forVisionTasks('https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@0.10.22/wasm');landmarker=await PoseLandmarker.createFromOptions(vision,{baseOptions:{modelAssetPath:'https://storage.googleapis.com/mediapipe-models/pose_landmarker/pose_landmarker_lite/float16/1/pose_landmarker_lite.task',delegate:'GPU'},runningMode:'VIDEO',numPoses:2,minPoseDetectionConfidence:.5,minTrackingConfidence:.5});return landmarker}
async function startGame(){if(running)return;$('#startBtn').disabled=true;$('#cameraStatus').textContent='در حال آماده‌سازی دوربین و مدل تشخیص حرکت...';try{await setupPose();stream=await navigator.mediaDevices.getUserMedia({video:{facingMode:'user',width:{ideal:1280},height:{ideal:720}},audio:false});const video=$('#camera');video.srcObject=stream;await video.play();$('#cameraPlaceholder').classList.add('hidden');running=true;score=0;aiScore=0;seconds=30;lastHit=0;$('#score').textContent='0';$('#robotScore').textContent='0';$('#time').textContent='30';$('#stageTitle').textContent='بازی شروع شد!';$('#stageText').textContent='نمونه اولیه کنترل حرکتی: دست‌ها را بالا ببر یا بدن را به چپ و راست حرکت بده تا امتیاز بگیری.';$('#startBtn').textContent='بازی در حال اجراست';$('#cameraStatus').textContent='وضعیت: دوربین فعال است؛ در حال تشخیص حرکت.';timer=setInterval(()=>{if(!running)return;seconds--;$('#time').textContent=seconds;if(selectedMode==='ai'&&seconds%4===0) {const range=aiDifficulty==='easy'?1:aiDifficulty==='hard'?5:3;aiScore+=1+Math.floor(Math.random()*range);$('#robotScore').textContent=aiScore}if(seconds<=0)finishGame()},1000);raf=requestAnimationFrame(trackFrame)}catch(e){$('#cameraStatus').textContent='خطا: '+(e.message||'دسترسی به دوربین ممکن نشد. صفحه را با HTTPS باز کن و اجازه دوربین بده.');$('#stageText').textContent='برای دوربین باید سایت روی HTTPS اجرا شود و دسترسی Camera در مرورگر مجاز باشد.';$('#startBtn').disabled=false}}
function trackFrame(){if(!running)return;const video=$('#camera');if(video.readyState>=2){const result=landmarker.detectForVideo(video,performance.now());poseCount=result.landmarks?.length||0;$('#players').textContent=poseCount;const pose=result.landmarks?.[0];if(pose){const left=pose[15],right=pose[16],nose=pose[0],hip=pose[24];const raised=(left?.y<.38&&left?.visibility>.45)||(right?.y<.38&&right?.visibility>.45);const moved=Math.abs((nose?.x??.5)-lastX)>.025;lastX=nose?.x??.5;if((raised||moved)&&Date.now()-lastHit>650){score++;lastHit=Date.now();$('#score').textContent=score;$('#target').classList.add('hit');setTimeout(()=>$('#target')?.classList.remove('hit'),180)}}if(selectedMode==='duo'&&poseCount<2)$('#cameraStatus').textContent='بازیکن دوم هنوز شناسایی نشده؛ هر دو نفر کامل در کادر بایستید.';else $('#cameraStatus').textContent='تشخیص حرکت فعال • '+poseCount+' نفر در تصویر'}raf=requestAnimationFrame(trackFrame)}
function finishGame(){stopGame();$('#stageTitle').textContent='پایان بازی';$('#stageText').textContent='امتیاز نهایی شما: '+score+(selectedMode==='ai'?' | امتیاز ربات: '+aiScore:'');$('#startBtn').disabled=false;$('#startBtn').textContent='دوباره بازی کن'}
function stopGame(){running=false;if(raf)cancelAnimationFrame(raf);if(timer)clearInterval(timer);timer=null;if(stream){stream.getTracks().forEach(t=>t.stop());stream=null}const v=$('#camera');if(v)v.srcObject=null;const p=$('#cameraPlaceholder');if(p)p.classList.remove('hidden');const s=$('#startBtn');if(s){s.disabled=false;s.textContent='فعال‌سازی دوربین و شروع'}}
window.addEventListener('beforeunload',stopGame);

// Decorative Three.js environment
const canvas=document.querySelector('#scene');const renderer=new THREE.WebGLRenderer({canvas,alpha:true,antialias:false});renderer.setPixelRatio(Math.min(devicePixelRatio,1.6));renderer.setSize(innerWidth,innerHeight);renderer.outputColorSpace=THREE.SRGBColorSpace;
const scene=new THREE.Scene();const camera=new THREE.PerspectiveCamera(55,innerWidth/innerHeight,.1,100);camera.position.z=8;
const group=new THREE.Group();scene.add(group);const geo=new THREE.IcosahedronGeometry(1.45,1);const mat=new THREE.MeshStandardMaterial({color:0x5b7dff,metalness:.65,roughness:.22,wireframe:true,transparent:true,opacity:.32});const mesh=new THREE.Mesh(geo,mat);group.add(mesh);const torus=new THREE.Mesh(new THREE.TorusGeometry(2.15,.012,8,140),new THREE.MeshBasicMaterial({color:0x4ce5e1,transparent:true,opacity:.5}));torus.rotation.x=1.1;group.add(torus);scene.add(new THREE.AmbientLight(0xffffff,1.5));const light=new THREE.PointLight(0x5deee5,20);light.position.set(3,3,5);scene.add(light);
function animate(){requestAnimationFrame(animate);group.rotation.y+=.0018;group.rotation.x+=.0007;renderer.render(scene,camera)}animate();addEventListener('resize',()=>{camera.aspect=innerWidth/innerHeight;camera.updateProjectionMatrix();renderer.setSize(innerWidth,innerHeight);renderer.setPixelRatio(Math.min(devicePixelRatio,1.6))});