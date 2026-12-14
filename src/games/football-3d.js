import * as THREE from 'three';

export class Football3DGame {
  constructor(host,{mode='solo',onGoal=()=>{}}={}){
    this.host=host;this.mode=mode;this.onGoal=onGoal;this.disposed=false;
    this.move={x:0,y:0};this.score=0;this.shots=0;this.lastShot=0;this.footTracker=null;this.lastFootKick=0;this.footTracking=false;
    this.mount();this.build();this.resize();this.bind();this.animate();
  }
  mount(){
    this.root=document.createElement('div');this.root.className='football3d-root';
    this.root.innerHTML=`
      <div class="football3d-score"><div><small>MOTION LEAGUE</small><b id="fbScore">0 - 0</b></div><div class="fb-clock" id="fbClock">00:45</div><div><small>SHOTS</small><b id="fbShots">0</b></div></div>
      <div class="football3d-hint">⚽ کنترل با پا: دوربین را روشن کن و با حرکت پا به توپ ضربه بزن؛ کنترل لمسی هم جایگزین است.</div><div class="fb-camera"><video id="fbFootVideo" playsinline muted></video><div><button id="fbCameraStart">فعال‌سازی تشخیص پا</button><small id="fbFootStatus">دوربین خاموش است</small></div></div>
      <div class="football3d-controls"><div class="fb-stick" id="fbStick"><i></i></div><div class="fb-actions"><button data-fb="sprint">سرعت</button><button class="fb-shoot" data-fb="shoot">شوت ⚽</button><button data-fb="pass">پاس</button></div></div>
      <div class="football3d-toast" id="fbToast">مسابقه شروع شد!</div>`;
    this.host.appendChild(this.root);
    this.canvas=document.createElement('canvas');this.canvas.className='football3d-canvas';this.root.prepend(this.canvas);
    this.renderer=new THREE.WebGLRenderer({canvas:this.canvas,antialias:true,alpha:false,powerPreference:'high-performance'});
    this.renderer.setPixelRatio(Math.min(devicePixelRatio||1,1));this.renderer.outputColorSpace=THREE.SRGBColorSpace;
    this.renderer.toneMapping=THREE.ACESFilmicToneMapping;this.renderer.toneMappingExposure=1.1;
    this.scene=new THREE.Scene();this.scene.background=new THREE.Color(0x9bc7e8);this.scene.fog=new THREE.Fog(0x9bc7e8,35,90);
    this.camera=new THREE.PerspectiveCamera(54,1,.1,120);
    this.clock=new THREE.Clock();
  }
  mat(color,roughness=.8,metalness=0){return new THREE.MeshStandardMaterial({color,roughness,metalness})}
  add(mesh,x=0,y=0,z=0){mesh.position.set(x,y,z);this.scene.add(mesh);return mesh}
  box(w,h,d,color,x,y,z){return this.add(new THREE.Mesh(new THREE.BoxGeometry(w,h,d),this.mat(color)),x,y,z)}
  sphere(r,color,x,y,z){return this.add(new THREE.Mesh(new THREE.SphereGeometry(r,20,16),this.mat(color,.45)),x,y,z)}
  line(points,color=0xffffff,r=.025){const curve=new THREE.CatmullRomCurve3(points.map(p=>new THREE.Vector3(...p)));return this.add(new THREE.Mesh(new THREE.TubeGeometry(curve,48,r,6,false),new THREE.MeshBasicMaterial({color})))}
  makePlayer(x,z,shirt,shorts,keeper=false){
    const g=new THREE.Group();this.scene.add(g);g.position.set(x,0,z);
    const skin=this.mat(keeper?0x9a6848:0xb77b59),top=this.mat(shirt),bottom=this.mat(shorts),dark=this.mat(0x17202b);
    const torso=new THREE.Mesh(new THREE.CapsuleGeometry(.29,.62,5,10),top);torso.position.y=1.18;g.add(torso);
    const head=new THREE.Mesh(new THREE.SphereGeometry(.19,16,12),skin);head.position.y=1.77;g.add(head);
    const hair=new THREE.Mesh(new THREE.SphereGeometry(.195,16,8,0,Math.PI*2,0,Math.PI*.48),dark);hair.position.y=1.84;g.add(hair);
    const limbs=[];
    for(const side of [-1,1]){
      const leg=new THREE.Mesh(new THREE.CapsuleGeometry(.105,.52,4,8),bottom);leg.position.set(side*.14,.48,0);g.add(leg);limbs.push(leg);
      const arm=new THREE.Mesh(new THREE.CapsuleGeometry(.075,.48,4,8),skin);arm.position.set(side*.34,1.18,0);arm.rotation.z=side*.16;g.add(arm);limbs.push(arm);
      const shoe=new THREE.Mesh(new THREE.BoxGeometry(.16,.09,.28),dark);shoe.position.set(side*.14,.1,-.08);g.add(shoe);
    }
    if(keeper){const glove=this.sphere(.12,0xf5df67,-.38,1.05,0);glove.parent=g;glove.position.set(-.38,1.05,0)}
    g.userData.limbs=limbs;g.userData.baseX=x;g.userData.baseZ=z;return g;
  }
  build(){
    this.scene.add(new THREE.HemisphereLight(0xdff4ff,0x34502b,2.1));
    const sun=new THREE.DirectionalLight(0xffffff,2.6);sun.position.set(-12,22,10);this.scene.add(sun);
    const fill=new THREE.DirectionalLight(0xb7d8ff,1.1);fill.position.set(12,10,-16);this.scene.add(fill);
    this.box(100,.4,100,0x344d35,0,-.45,0);
    this.box(46,.12,68,0x247b45,0,-.16,-5);
    for(let i=0;i<12;i++)this.box(46,.012,68/12,i%2?0x267d46:0x2b874b,0,-.09,-34+i*68/12);
    const white=0xf5f5e8;
    this.line([[-22,-.08,-39],[22,-.08,-39],[22,-.08,29],[-22,-.08,29],[-22,-.08,-39]],white,.045);
    this.line([[-22,-.07,-5],[22,-.07,-5]],white,.035);
    const circle=this.add(new THREE.Mesh(new THREE.TorusGeometry(6,.035,8,80),new THREE.MeshBasicMaterial({color:white})),0,-.07,-5);circle.rotation.x=Math.PI/2;
    this.box(12,.035,.04,white,0,-.06,22);this.box(12,.035,.04,white,0,-.06,-32);
    this.box(.04,.035,14,white,-6,-.06,15);this.box(.04,.035,14,white,6,-.06,15);
    this.box(.04,.035,14,white,-6,-.06,-25);this.box(.04,.035,14,white,6,-.06,-25);
    // Full-size goal, posts, crossbar and net
    this.box(.22,2.7,.22,white,-3.7,1.3,-37);this.box(.22,2.7,.22,white,3.7,1.3,-37);this.box(7.5,.2,.22,white,0,2.65,-37);
    for(let x=-3.5;x<=3.5;x+=.5)this.line([[x,0,-37],[x,2.55,-37]],0xc9d8e6,.012);
    for(let y=.35;y<2.6;y+=.35)this.line([[-3.65,y,-37],[3.65,y,-37]],0xc9d8e6,.012);
    // Stadium stands with crowd silhouettes and floodlights
    for(const side of [-1,1]){
      for(let row=0;row<5;row++){
        const z=-25+row*10;
        this.box(8,1.1,9,0x26374a,side*27,1.4+row*.65,z);
        const crowdGeo=new THREE.SphereGeometry(.14,6,5),crowdMat=new THREE.MeshLambertMaterial({color:0xffffff}),crowd=new THREE.InstancedMesh(crowdGeo,crowdMat,18),dummy=new THREE.Object3D(),colors=[0x315e9b,0xb63e42,0xe2d6bd,0x27323d,0x55a77c];
        for(let n=0;n<18;n++){dummy.position.set(side*(23+Math.random()*7),2+row*.65+Math.random()*.25,z-4+Math.random()*8);dummy.scale.set(.85,1.45,.85);dummy.updateMatrix();crowd.setMatrixAt(n,dummy.matrix);crowd.setColorAt(n,new THREE.Color(colors[(n+row)%colors.length]));}
        this.scene.add(crowd);
      }
      this.box(.25,13,.25,0x4d6074,side*31,7,-4);
      const lamp=this.add(new THREE.Mesh(new THREE.BoxGeometry(1.2,.3,5),new THREE.MeshBasicMaterial({color:0xffffff})),side*31,13,-4);
      const light=new THREE.PointLight(0xeaf6ff,35,38);light.position.set(side*29,12,-4);this.scene.add(light);
    }
    this.player=this.makePlayer(0,15,0x1767d1,0x14233b);
    this.keeper=this.makePlayer(0,-34,0x42c66a,0x163b2a,true);
    this.defenders=[this.makePlayer(-5,-7,0xe8e8e8,0x25354b),this.makePlayer(5,-13,0xe8e8e8,0x25354b)];
    this.ball=this.sphere(.34,0xf4f5ef,0,.38,12);this.ball.material= new THREE.MeshStandardMaterial({color:0xf3f4f1,roughness:.36});
    const patches=[];for(let i=0;i<5;i++){const p=new THREE.Mesh(new THREE.TorusGeometry(.11,.025,6,12),this.mat(0x202c38));p.rotation.x=Math.PI/2;p.position.set(Math.cos(i*1.25)*.24,.0,Math.sin(i*1.25)*.24);this.ball.add(p)}
    this.ballVelocity=new THREE.Vector3();this.camera.position.set(0,8,27);this.camera.lookAt(0,1,-2);
    this.player.rotation.y=Math.PI;
  }
  bind(){
    const stick=this.root.querySelector('#fbStick');const nub=stick.querySelector('i');
    const move=e=>{const r=stick.getBoundingClientRect();const dx=(e.clientX-(r.left+r.width/2))/(r.width*.34);const dy=(e.clientY-(r.top+r.height/2))/(r.height*.34);const len=Math.hypot(dx,dy)||1;this.move.x=Math.max(-1,Math.min(1,dx/Math.max(1,len)));this.move.y=Math.max(-1,Math.min(1,dy/Math.max(1,len)));nub.style.transform='translate('+this.move.x*30+'px,'+this.move.y*30+'px)'};
    stick.addEventListener('pointerdown',e=>{stick.setPointerCapture(e.pointerId);move(e)});
    stick.addEventListener('pointermove',e=>{if(e.buttons)move(e)});
    const release=()=>{this.move={x:0,y:0};nub.style.transform='translate(0,0)'};
    stick.addEventListener('pointerup',release);stick.addEventListener('pointercancel',release);
    this.root.querySelector('#fbCameraStart').addEventListener('click',()=>this.startFootTracking());\n    this.root.querySelectorAll('[data-fb]').forEach(b=>b.addEventListener('pointerdown',e=>{e.preventDefault();const a=b.dataset.fb;if(a==='shoot')this.shoot();if(a==='pass')this.pass();if(a==='sprint')this.sprinting=true}));
    this.root.querySelector('[data-fb="sprint"]').addEventListener('pointerup',()=>this.sprinting=false);
  }
  shoot(){
    const now=performance.now();if(now-this.lastShot<450)return;this.lastShot=now;this.shots++;
    const targetX=-this.player.position.x*.22+(Math.random()-.5)*1.25;
    this.ball.position.set(this.player.position.x*.65,.42,this.player.position.z-1.2);
    this.ballVelocity.set(targetX-this.ball.position.x,.18,-(this.sprinting?1.45:1.15));
    this.root.querySelector('#fbShots').textContent=this.shots;
    this.toast('شوت! توپ به سمت دروازه حرکت کرد');
  }
  pass(){this.ballVelocity.set((Math.random()-.5)*.45,.12,-.75);this.toast('پاس ارسال شد')}
  toast(s){const t=this.root.querySelector('#fbToast');t.textContent=s;t.classList.add('show');clearTimeout(this.toastTimer);this.toastTimer=setTimeout(()=>t.classList.remove('show'),1000)}
  resize(){const w=this.root.clientWidth||640,h=this.root.clientHeight||480;this.renderer.setSize(w,h,false);this.camera.aspect=w/h;this.camera.updateProjectionMatrix()}
  update(dt,t){
    const speed=this.sprinting?10:6.5;
    this.player.position.x=THREE.MathUtils.clamp(this.player.position.x+this.move.x*speed*dt,-18,18);
    this.player.position.z=THREE.MathUtils.clamp(this.player.position.z+this.move.y*speed*dt,-1,25);
    this.player.rotation.y=Math.PI+this.move.x*.28;
    this.player.userData.limbs.forEach((limb,i)=>limb.rotation.x=Math.sin(t*9+i*Math.PI)*Math.min(1,Math.hypot(this.move.x,this.move.y))*0.7);
    this.defenders.forEach((d,i)=>{d.position.x=d.userData.baseX+Math.sin(t*.7+i)*1.4;d.position.z=d.userData.baseZ+Math.cos(t*.55+i)*.8});
    this.keeper.position.x=Math.sin(t*1.2)*1.65;
    this.ball.position.addScaledVector(this.ballVelocity,dt*18);
    this.ballVelocity.multiplyScalar(Math.pow(.985,dt*60));this.ballVelocity.y-=.009*dt*60;
    if(this.ball.position.y<.34){this.ball.position.y=.34;this.ballVelocity.y=Math.abs(this.ballVelocity.y)*.45}
    this.ball.rotation.x+=dt*5;this.ball.rotation.z+=dt*4;
    if(this.ball.position.z<-35&&Math.abs(this.ball.position.x)<3.6&&this.ball.position.y<2.55){
      const saved=Math.abs(this.ball.position.x-this.keeper.position.x)<1.15&&this.ball.position.y<2.3;
      if(!saved){this.score++;this.root.querySelector('#fbScore').textContent=this.score+' - 0';this.onGoal(this.score);this.toast('گــــــــل! ⚽');}
      else this.toast('دروازه‌بان مهار کرد!');
      this.ball.position.set(this.player.position.x,.38,this.player.position.z-1.2);this.ballVelocity.set(0,0,0);
    }
    if(this.ball.position.z<-39||Math.abs(this.ball.position.x)>23){this.ball.position.set(this.player.position.x,.38,this.player.position.z-1.2);this.ballVelocity.set(0,0,0)}
    const desired=new THREE.Vector3(this.player.position.x*.42,7.5,this.player.position.z+12);
    this.camera.position.lerp(desired,1-Math.exp(-dt*2.2));this.camera.lookAt(this.player.position.x*.2,1.1,this.player.position.z-12);
  }
  animate(){
    if(this.disposed)return;this.frame=requestAnimationFrame(()=>this.animate());
    const dt=Math.min(.04,this.clock.getDelta()),t=this.clock.elapsedTime;this.update(dt,t);this.renderer.render(this.scene,this.camera);
  }
  dispose(){this.disposed=true;this.footTracking=false;cancelAnimationFrame(this.frame);cancelAnimationFrame(this.footScanFrame);this.footTracker?.close();const video=this.root.querySelector('#fbFootVideo');video?.srcObject?.getTracks().forEach(track=>track.stop());clearTimeout(this.toastTimer);this.renderer.dispose();this.scene.traverse(o=>{o.geometry?.dispose();if(Array.isArray(o.material))o.material.forEach(m=>m.dispose());else o.material?.dispose()});this.root.remove()}
}
