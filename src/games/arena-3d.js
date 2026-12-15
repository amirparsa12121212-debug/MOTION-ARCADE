import * as THREE from 'three';

/**
 * Lightweight per-game 3D arena layer. It is decorative/game-space geometry,
 * Touch-controlled 3D game-space scenes; never accesses device camera hardware.
 */
export class Arena3D {
  constructor(host) {
    this.host=host;
    this.canvas=document.createElement('canvas');
    this.canvas.className='arena-3d-canvas';
    this.canvas.setAttribute('aria-hidden','true');
    host.prepend(this.canvas);
    this.renderer=new THREE.WebGLRenderer({canvas:this.canvas,alpha:true,antialias:true,powerPreference:'high-performance'});
    // Cap device resolution to keep modern phone rendering crisp without
    // multiplying GPU work excessively on very dense displays.
    this.pixelRatio=Math.min(window.devicePixelRatio||1,1.35);
    this.renderer.setPixelRatio(this.pixelRatio);
    this.renderer.setSize(host.clientWidth||640,host.clientHeight||480,false);
    this.renderer.outputColorSpace=THREE.SRGBColorSpace;
    this.scene=new THREE.Scene();
    this.camera=new THREE.PerspectiveCamera(68,1,.08,100);
    this.camera.position.set(-.65,1.62,4.35);
    this.camera.lookAt(-.65,1.62,-5);
    this.camera2=new THREE.PerspectiveCamera(68,1,.08,100);
    this.camera2.position.set(.65,1.62,4.35);
    this.camera2.lookAt(.65,1.62,-5);
    this.scene.add(this.camera,this.camera2);
    this.mode='solo';this.playerInputs=[{x:0,y:0},{x:0,y:0}];
    this.scene.add(new THREE.HemisphereLight(0xc8f7ff,0x10152e,2.1));
    const key=new THREE.DirectionalLight(0xffffff,2.2);key.position.set(-4,8,6);this.scene.add(key);
    const rim=new THREE.PointLight(0x4ce5e1,22,18);rim.position.set(4,3,-3);this.scene.add(rim);
    this.world=new THREE.Group();this.scene.add(this.world);
    this.clock=new THREE.Clock();
    this.playerInput={x:0,y:0};this.setGame(10);
    this.resizeObserver=new ResizeObserver(()=>this.resize());
    this.resizeObserver.observe(host);
    this.visible=true;this.lastFrame=0;this.visibilityObserver=new IntersectionObserver(entries=>{this.visible=entries[0]?.isIntersecting??true;if(this.visible&&!this.frame&&!document.hidden)this.frame=requestAnimationFrame(t=>this.render(t));else if(!this.visible&&this.frame){cancelAnimationFrame(this.frame);this.frame=0}});this.visibilityObserver.observe(host);this.visibilityHandler=()=>{if(!document.hidden&&this.visible&&!this.frame)this.frame=requestAnimationFrame(t=>this.render(t));else if(document.hidden&&this.frame){cancelAnimationFrame(this.frame);this.frame=0}};document.addEventListener('visibilitychange',this.visibilityHandler);this.frame=requestAnimationFrame(t=>this.render(t));
  }
  material(color,metalness=.15,roughness=.55,emissive=0x000000){
    return new THREE.MeshStandardMaterial({color,metalness,roughness,emissive,emissiveIntensity:.35});
  }
  add(mesh,x=0,y=0,z=0){mesh.position.set(x,y,z);this.world.add(mesh);return mesh;}
  box(w,h,d,color,x,y,z,edge=false){
    const m=new THREE.Mesh(new THREE.BoxGeometry(w,h,d),this.material(color,.25,.48,edge?color:0));
    return this.add(m,x,y,z);
  }
  sphere(r,color,x,y,z){return this.add(new THREE.Mesh(new THREE.SphereGeometry(r,20,14),this.material(color,.25,.28,color)),x,y,z);}
  cylinder(r1,r2,h,color,x,y,z,segments=24){
    return this.add(new THREE.Mesh(new THREE.CylinderGeometry(r1,r2,h,segments),this.material(color,.35,.4)),x,y,z);
  }
  line(points,color=0x72f4e8,r=.025){
    const curve=new THREE.CatmullRomCurve3(points.map(p=>new THREE.Vector3(...p)));
    return this.add(new THREE.Mesh(new THREE.TubeGeometry(curve,48,r,6,false),new THREE.MeshBasicMaterial({color,transparent:true,opacity:.8})));
  }
  clear(){while(this.world.children.length){const o=this.world.children.pop();o.geometry?.dispose();if(Array.isArray(o.material))o.material.forEach(m=>m.dispose());else o.material?.dispose();}}
  setGame(index){
    this.clear();this.hands?.parent?.remove(this.hands);this.hands2?.parent?.remove(this.hands2);this.playerAvatar=null;this.avatarLimbs=[];this.gameIndex=index;
    this.camera.position.set(-.65,1.62,4.35);this.camera.rotation.set(0,0,0);this.camera.lookAt(-.65,1.62,-5);
    this.camera2.position.set(.65,1.62,4.35);this.camera2.rotation.set(0,0,0);this.camera2.lookAt(.65,1.62,-5);
    const cyan=0x4ce5e1,violet=0x9275ff,orange=0xff9a62,white=0xdcecff;
    switch(index){
      case 0: // football pitch + goal
        this.box(7,.05,4,0x155b50,0,.02,0);this.line([[-3,.08,-1.7],[3,.08,-1.7],[3,.08,1.7],[-3,.08,1.7],[-3,.08,-1.7]],white,.025);
        this.box(2.8,1.7,.12,white,0,.9,-2);this.box(.08,1.8,.12,white,-1.4,.9,-2);this.box(.08,1.8,.12,white,1.4,.9,-2);
        this.sphere(.22,white,0,.38,1);break;
      case 1: // goalkeeper goal mouth
        this.box(5,.06,3,0x173b4c,0,.03,0);this.box(3.8,2.5,.12,white,0,1.25,-2.1);this.box(.08,2.5,.12,white,-1.9,1.25,-2.1);this.box(.08,2.5,.12,white,1.9,1.25,-2.1);
        for(let x=-1.7;x<=1.71;x+=.35)this.box(.012,2.3,.012,cyan,x,1.2,-2.04);
        this.sphere(.24,orange,0,1.15,-.3);break;
      case 2: case 12: // tennis / ping pong court table
        this.box(6,.08,3.8,0x176c72,0,.03,0);this.box(.06,.015,3.7,white,0,.09,0);this.box(5.8,.02,.035,white,0,.1,0);
        if(index===12){this.box(2.8,.22,1.55,0x2479a0,0,.25,0);this.box(.06,.5,.08,white,0,.58,0);this.sphere(.13,orange,1,.7,.5)}
        else {this.box(.05,.9,.08,white,0,.48,0);this.sphere(.16,orange,-1,.45,0)}break;
      case 3: // boxing ring with ropes and punching bag
        this.box(6,.08,5,0x263344,0,.03,0);
        for(const y of [.55,1.05,1.55]){this.box(6,.055,.055,0xe34c62,0,y,-2.1);this.box(6,.055,.055,0xe34c62,0,y,2.1);this.box(.055,.055,4.2,0xe34c62,-3,y,0);this.box(.055,.055,4.2,0xe34c62,3,y,0)}
        this.cylinder(.34,.28,1.25,0x202c42,1.8,1.05,-1.45);this.cylinder(.12,.12,.25,0xf4c95d,1.8,1.72,-1.45);
        this.box(1.1,.08,.08,white,0,.08,0);break;
      case 4: // archery range
        this.box(5,.05,3,0x202c48,0,.02,0);for(let r=1.1;r>.12;r-=.22){const ring=this.add(new THREE.Mesh(new THREE.TorusGeometry(r,.045,8,64),this.material(r<.3?orange:cyan)),0,1.35,-2.2);ring.rotation.x=0}
        this.cylinder(.035,.035,1.4,white,0,.8,1.4);break;
      case 5: // bowling lane + pins
        this.box(3,.08,6,0x805a37,0,.03,-.2);this.box(.12,.12,6,white,-1.55,.12,-.2);this.box(.12,.12,6,white,1.55,.12,-.2);
        for(let row=0;row<4;row++)for(let col=0;col<=row;col++){const x=(col-row/2)*.38,z=-2.2-row*.42;this.cylinder(.13,.08,.42,white,x,.34,z);this.sphere(.085,orange,x,.59,z)}
        this.sphere(.28,cyan,0,.36,1.6);break;
      case 6: // basketball court + hoop
        this.box(6,.05,4,0x8b542f,0,.02,0);this.line([[-2.8,.07,-1.8],[2.8,.07,-1.8],[2.8,.07,1.8],[-2.8,.07,1.8],[-2.8,.07,-1.8]],white);
        this.box(.12,2,.12,white,0,1,-2);this.box(1.3,.8,.08,white,0,2,-1.9);const hoop=this.add(new THREE.Mesh(new THREE.TorusGeometry(.42,.055,10,36),this.material(orange)),0,1.65,-1.55);hoop.rotation.x=Math.PI/2;
        this.sphere(.22,orange,0,.4,1);break;
      case 7: // volleyball court + net
        this.box(6,.05,4,0xc58b50,0,.02,0);this.line([[-3,.08,-2],[3,.08,-2],[3,.08,2],[-3,.08,2],[-3,.08,-2]],white);
        this.box(.07,1.7,.07,white,-2,.85,0);this.box(.07,1.7,.07,white,2,.85,0);this.box(4,.06,.08,cyan,0,1.2,0);this.sphere(.23,orange,0,1.9,-.6);break;
      case 8: // obstacle lanes and gates
        this.box(6,.05,5,0x243b52,0,.02,0);
        for(let x of [-1.8,0,1.8]){this.box(.12,1.6,.12,cyan,x, .8,-1.8);this.box(.12,1.6,.12,cyan,x,.8,1.8);this.box(1.8,.1,.12,violet,x,.35,0)}
        break;
      case 9: // fruit slice garden
        this.box(6,.05,5,0x164b42,0,.02,0);for(let i=0;i<8;i++){const x=-2.3+(i%4)*1.5,z=-1.2+Math.floor(i/4)*2;this.cylinder(.045,.045,.8,0x397d55,x,.45,z);this.sphere(.32,[0xff536c,0xffb83f,0x62d98a,0xff6e3b][i%4],x,.95,z)}
        break;
      case 10: // reaction training light pods
        this.box(6,.05,4,0x101d36,0,.02,0);
        for(let i=0;i<9;i++){const x=-2.2+(i%3)*2.2,z=-1.25+Math.floor(i/3)*1.25;const pod=this.add(new THREE.Mesh(new THREE.CylinderGeometry(.34,.34,.12,24),this.material(i%2?violet:cyan,.25,.25,i%2?violet:cyan)),x,.55,z);pod.rotation.x=Math.PI/2;this.sphere(.12,white,x,.62,z)}break;
      case 11: // catch zone
        this.box(5,.05,4,0x193b58,0,.02,0);for(let i=0;i<5;i++){this.sphere(.16,cyan,-2+i,1.1,-.8+(i%2)*1.4)}
        break;
      case 13: // target rush
        this.box(6,.05,4,0x202d4d,0,.02,0);for(let i=0;i<5;i++){const x=-2+i;const ring=this.add(new THREE.Mesh(new THREE.TorusGeometry(.35+i%2*.12,.055,8,32),this.material(i%2?violet:cyan)),x,.95,-1.5+(i%2));ring.rotation.y=.18}
        break;
      case 14: // penalty king: first-person penalty spot facing a full goal
        this.box(7,.06,8,0x17603b,0,.02,0);
        for(let z=-3.5;z<=3.51;z+=.7)this.box(6.8,.008,.012,0x2a8651,0,.06,z);
        this.box(4.2,2.7,.16,white,0,1.38,-3.1);
        this.box(.12,2.85,.16,white,-2.1,1.4,-3.1);
        this.box(.12,2.85,.16,white,2.1,1.4,-3.1);
        this.box(4.3,.12,.16,white,0,2.78,-3.1);
        for(let x=-1.95;x<=1.96;x+=.3)this.line([[x,.08,-3.02],[x,2.7,-3.02]],0xb7d2e8,.009);
        for(let y=.35;y<2.7;y+=.35)this.line([[-2.05,y,-3.02],[2.05,y,-3.02]],0xb7d2e8,.009);
        this.line([[-2.2,.08,1.6],[2.2,.08,1.6]],white,.025);
        this.sphere(.22,orange,0,.28,1.1);
        for(const side of [-1,1]){
          const lamp=this.box(.12,4,.12,0x52667c,side*3.35,2,-2.7);
          const glow=this.add(new THREE.PointLight(0xdff5ff,18,8),side*3.2,3.8,-2.5);
        }
        break;
      case 15: // power battle energy arena
        this.box(7,.08,7,0x171b3c,0,.03,0);
        for(let i=0;i<3;i++){const ring=this.add(new THREE.Mesh(new THREE.TorusGeometry(1.2+i*.65,.035,8,72),this.material(i%2?violet:cyan,.4,.25,i%2?violet:cyan)),0,.12+i*.015,0);ring.rotation.x=Math.PI/2}
        for(let i=0;i<8;i++){const a=i*Math.PI/4;this.cylinder(.16,.24,2.4,i%2?violet:cyan,Math.cos(a)*3,1.2,Math.sin(a)*3)}
        this.sphere(.5,0x8b6cff,0,1.4,0);break;
      default: // fallback arcade arena
        this.box(5,.05,4,0x1b2b4a,0,.02,0);for(let i=0;i<7;i++)this.sphere(.12+(i%3)*.06,i%2?cyan:violet,-2.5+(i%4)*1.65,.55+(i%3)*.55,-1+(i%2)*1.8);
    }
    this.createFirstPersonHands(this.camera,0);
    this.createFirstPersonHands(this.camera2,1);
  }
  createFirstPersonHands(camera=this.camera,player=0){
    // Camera-space forearms keep each player visible from their own viewpoint.
    const group=new THREE.Group();camera.add(group);if(player===0)this.hands=group;else this.hands2=group;
    const skin=this.material(0xb97856,.05,.72),sleeve=this.material(0x126b9e,.08,.62),dark=this.material(0x101b2c,.2,.55);
    const makeArm=(side)=>{
      const arm=new THREE.Mesh(new THREE.CapsuleGeometry(.105,.48,5,10),sleeve);
      arm.position.set(side*.43,-.49,-.82);arm.rotation.z=side*-.42;group.add(arm);
      const wrist=new THREE.Mesh(new THREE.CylinderGeometry(.085,.105,.18,16),skin);
      wrist.position.set(side*.34,-.39,-.91);wrist.rotation.z=side*-.42;group.add(wrist);
      const palm=new THREE.Mesh(new THREE.BoxGeometry(.2,.15,.13),skin);
      palm.position.set(side*.31,-.34,-1.02);group.add(palm);
      for(let finger=0;finger<4;finger++){
        const f=new THREE.Mesh(new THREE.CapsuleGeometry(.025,.105,3,6),skin);
        f.position.set(side*.31+(finger-1.5)*.045,-.405,-1.07);f.rotation.x=-.25;group.add(f);
      }
    };
    makeArm(-1);makeArm(1);
    this.handAccent=new THREE.MeshStandardMaterial({color:0x42d8dc,metalness:.25,roughness:.4,emissive:0x073b42});
    // A compact game-specific prop silhouette makes the first-person view readable.
    if([2,12].includes(this.gameIndex)){
      const handle=new THREE.Mesh(new THREE.CylinderGeometry(.035,.045,.48,12),dark);handle.position.set(.47,-.28,-1.02);handle.rotation.z=-.22;group.add(handle);
      const head=new THREE.Mesh(new THREE.CircleGeometry(.25,24),this.handAccent);head.position.set(.52,-.12,-1.1);head.rotation.z=-.2;group.add(head);
      const rim=new THREE.Mesh(new THREE.TorusGeometry(.25,.025,8,24),dark);rim.position.copy(head.position);rim.rotation.z=-.2;group.add(rim);
    }else if(this.gameIndex===3){
      for(const side of [-1,1]){
        const glove=new THREE.Mesh(new THREE.SphereGeometry(.19,16,12),new THREE.MeshStandardMaterial({color:side<0?0xd94359:0x2466d8,roughness:.42}));
        glove.position.set(side*.34,-.27,-.92);group.add(glove);
      }
    }else if(this.gameIndex===4){
      const bow=new THREE.Mesh(new THREE.TorusGeometry(.31,.035,8,32,Math.PI),new THREE.MeshStandardMaterial({color:0xc58b50,roughness:.55}));
      bow.position.set(.5,-.05,-1.05);bow.rotation.z=-Math.PI/2;group.add(bow);
      const string=new THREE.Mesh(new THREE.CylinderGeometry(.008,.008,.58,6),dark);string.position.set(.5,-.05,-1.05);group.add(string);
    }else if(this.gameIndex===5||this.gameIndex===6){
      const ball=new THREE.Mesh(new THREE.SphereGeometry(this.gameIndex===5?.22:.19,20,16),new THREE.MeshStandardMaterial({color:this.gameIndex===5?0x28c5d5:0xd97828,roughness:.35}));
      ball.position.set(.48,-.25,-1.05);group.add(ball);
    }else if(this.gameIndex===0){
      const boot=new THREE.Mesh(new THREE.BoxGeometry(.19,.12,.34),dark);boot.position.set(.38,-.72,-.95);boot.rotation.x=-.25;group.add(boot);
    }
    group.traverse(object=>object.layers.set(player===0?1:2));
    camera.layers.enable(player===0?1:2);
    this.handSway={group,baseY:group.position.y};
  }
  setMode(mode='solo'){this.mode=mode==='duo'?'duo':'solo';this.playerInputs=[{x:0,y:0},{x:0,y:0}];this.resize()}
  setPlayerInput(x=0,y=0,player=0){const index=player===1?1:0;this.playerInputs[index]={x:Math.max(-1,Math.min(1,x)),y:Math.max(-1,Math.min(1,y))};if(Math.abs(x)+Math.abs(y)>.015){if(!this.frame&&!document.hidden)this.frame=requestAnimationFrame(t=>this.render(t))}else if(this.frame){cancelAnimationFrame(this.frame);this.frame=0;this.render(performance.now())}}
  setPlayerStyle(color){if(color){for(const hands of [this.hands,this.hands2])hands?.traverse(o=>{if(o.isMesh&&o.material?.color&&o.geometry?.type==='CapsuleGeometry')o.material.color.set(color)})}}

  resize(){
    if(!this.renderer||!this.host)return;
    const w=Math.max(1,this.host.clientWidth),h=Math.max(1,this.host.clientHeight);
    this.renderer.setSize(w,h,false);
    const viewWidth=this.mode==='duo'?w/2:w;
    this.camera.aspect=viewWidth/h;this.camera.updateProjectionMatrix();
    this.camera2.aspect=viewWidth/h;this.camera2.updateProjectionMatrix();
  }
  render(now=0){
    this.frame=0;if(!this.renderer||!this.visible||document.hidden)return;
    if(now-this.lastFrame<15.5){this.frame=requestAnimationFrame(t=>this.render(t));return;}this.lastFrame=now;
    const dt=Math.min(.05,this.clock.getDelta()),t=this.clock.elapsedTime;
    for(let player=0;player<(this.mode==='duo'?2:1);player++){
      const input=this.playerInputs[player]||{x:0,y:0},camera=player===0?this.camera:this.camera2,hands=player===0?this.hands:this.hands2;
      const center=player===0?-.65:.65;
      camera.position.x=THREE.MathUtils.clamp(camera.position.x+input.x*dt*2.35,center-1.25,center+1.25);
      camera.position.z=THREE.MathUtils.clamp(camera.position.z-input.y*dt*2.1,2.1,5.1);
      const moving=Math.abs(input.x)+Math.abs(input.y)>.015;
      camera.position.y=1.62+(moving?Math.sin(t*9+player)*.025:Math.sin(t*1.1)*.008);
      camera.lookAt(camera.position.x+input.x*.16,1.62,camera.position.z-5);
      if(hands){hands.position.y=moving?Math.sin(t*9+player)*.018:0;hands.rotation.z=-input.x*.055;hands.rotation.x=input.y*.025;}
    }
    if(this.mode==='duo'){
      const w=this.renderer.domElement.width,h=this.renderer.domElement.height,half=Math.floor(w/2);
      this.renderer.setScissorTest(true);
      this.renderer.setViewport(0,0,half,h);this.renderer.setScissor(0,0,half,h);this.renderer.render(this.scene,this.camera);
      this.renderer.setViewport(half,0,w-half,h);this.renderer.setScissor(half,0,w-half,h);this.renderer.render(this.scene,this.camera2);
      this.renderer.setScissorTest(false);
    }else{
      this.renderer.setViewport(0,0,this.renderer.domElement.width,this.renderer.domElement.height);
      this.renderer.render(this.scene,this.camera);
    }
    this.frame=requestAnimationFrame(t=>this.render(t));
  }
  dispose(){
    cancelAnimationFrame(this.frame);document.removeEventListener('visibilitychange',this.visibilityHandler);this.visibilityObserver?.disconnect();this.resizeObserver?.disconnect();this.clear();this.renderer?.dispose();this.canvas.remove();this.renderer=null;
  }
}
