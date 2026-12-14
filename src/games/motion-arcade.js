import { handPoints, pointInCircle, visible } from '../core/pose-utils.js';

const clamp=(n,min=0,max=1)=>Math.max(min,Math.min(max,n));
const point=(pose,index)=>visible(pose?.[index],.35)?{x:1-pose[index].x,y:pose[index].y}:null;
const distance=(a,b)=>a&&b?Math.hypot(a.x-b.x,a.y-b.y):Infinity;

export class MotionArcadeGame {
  constructor({gameIndex,random=Math.random,difficulty='normal'}={}) {
    if(!Number.isInteger(gameIndex)||gameIndex<0||gameIndex>13) throw new Error('Unsupported motion game');
    this.gameIndex=gameIndex;this.random=random;this.difficulty=difficulty;this.reset();
  }
  reset() {
    this.score=0;this.hits=0;this.misses=0;this.streak=0;this.bestStreak=0;
    this.active=false;this.target=null;this.lastPose=null;this.lastAt=0;this.holdAt=0;this.expectedSide=1;this.aiNextAt=0;
  }
  start(now=0) { this.reset();this.active=true;this.lastAt=now;this.spawn(now);return this.snapshot(); }
  spawn(now) {
    const side=this.expectedSide;
    const x=this.gameIndex===2||this.gameIndex===12?(side>0?.72:.28):.18+this.random()*.64;
    const y=this.gameIndex===8?.35+this.random()*.3:.2+this.random()*.58;
    this.target={x,y,radius:this.gameIndex===9?.13:.115,createdAt:now,expiresAt:now+(this.gameIndex===8?2400:1900)};
    this.holdAt=0;
    return this.target;
  }
  update(pose,now=0) {
    if(!this.active)return null;
    const wrists=handPoints(pose).map(p=>({x:1-p.x,y:p.y}));
    const leftWrist=point(pose,15),rightWrist=point(pose,16);
    const leftFoot=point(pose,27),rightFoot=point(pose,28);
    const nose=point(pose,0),leftShoulder=point(pose,11),rightShoulder=point(pose,12);
    const leftHip=point(pose,23),rightHip=point(pose,24);
    const center=leftHip&&rightHip?{x:(leftHip.x+rightHip.x)/2,y:(leftHip.y+rightHip.y)/2}:nose;
    const dt=this.lastAt?Math.max(.016,(now-this.lastAt)/1000):.016;
    const speed=(current,index)=>{const previous=this.lastPose?.[index];return current&&previous?distance(current,previous)/dt:0};
    const wristSpeed=Math.max(speed(leftWrist,15),speed(rightWrist,16));
    const footSpeed=Math.max(speed(leftFoot,27),speed(rightFoot,28));
    const target=this.target;
    let success=false,attempt=false;
    const near=(p,r=target.radius)=>pointInCircle(p,target,r);
    const handsNear=wrists.some(p=>near(p));
    const wristsAbove=Boolean(nose&&wrists.length&&wrists.every(p=>p.y<nose.y-.06));
    const oneHandAbove=Boolean((leftShoulder&&leftWrist&&leftWrist.y<leftShoulder.y-.04)||(rightShoulder&&rightWrist&&rightWrist.y<rightShoulder.y-.04));
    switch(this.gameIndex) {
      case 0: // Football: a directional foot strike into the displayed goal lane.
        attempt=footSpeed>0.72;
        success=attempt&&[leftFoot,rightFoot].filter(Boolean).some(p=>Math.abs(p.x-target.x)<.22);
        break;
      case 1: // Goalkeeper: move a hand into the incoming ball.
        success=handsNear;
        break;
      case 2: // Tennis: return the alternating left/right ball with a fast swing.
        attempt=wristSpeed>0.72;
        success=attempt&&wrists.some(p=>Math.abs(p.x-target.x)<.3);
        break;
      case 3: // Boxing: punch forward/up into a lit pad.
        attempt=wristSpeed>1.0&&oneHandAbove;
        success=attempt&&handsNear;
        break;
      case 4: // Archery: hold a steady two-hand aim on the target.
        if(wrists.length>=2&&distance(wrists[0],wrists[1])<.24&&wrists.some(p=>near(p,.17))) {
          if(!this.holdAt)this.holdAt=now;
          success=now-this.holdAt>=650;
        } else this.holdAt=0;
        break;
      case 5: // Bowling: swing a hand and align the release with the lane marker.
        attempt=wristSpeed>.62;
        success=attempt&&wrists.some(p=>Math.abs(p.x-target.x)<.2);
        break;
      case 6: // Basketball: jump with both hands raised to release a shot.
        attempt=wristsAbove&&center&&this.lastPose?.center&&center.y<this.lastPose.center.y-.025;
        success=Boolean(attempt&&Math.abs(center.x-target.x)<.32);
        break;
      case 7: // Volleyball: overhead spike toward the active ball.
        attempt=wristSpeed>.72&&oneHandAbove;
        success=attempt&&handsNear;
        break;
      case 8: // Obstacle run: move the torso into the safe lane before the gate arrives.
        success=Boolean(center&&near(center,.2));
        break;
      case 9: // Fruit slice: fast hand swipe through a fruit target.
        attempt=wristSpeed>1.05;
        success=attempt&&handsNear;
        break;
      case 10: // Reaction: touch the target with either wrist.
        success=handsNear;
        break;
      case 11: // Ball catch: bring both hands around the falling ball.
        success=wrists.length===2&&distance(wrists[0],wrists[1])<.28&&handsNear;
        break;
      case 12: // Ping-pong: alternate fast returns between both sides.
        attempt=wristSpeed>.68;
        success=attempt&&wrists.some(p=>Math.abs(p.x-target.x)<.27);
        break;
      case 13: // Target Rush: tag the moving target with a hand.
        success=handsNear;
        break;
    }
    let event=null;
    if(success) {
      const elapsed=Math.max(0,now-target.createdAt);
      this.hits++;this.streak++;this.bestStreak=Math.max(this.bestStreak,this.streak);
      this.score+=Math.max(30,100-Math.round(elapsed/35))+Math.min(40,this.streak*2);
      event={type:'hit',score:this.score,streak:this.streak};
      if(this.gameIndex===2||this.gameIndex===12)this.expectedSide*=-1;
      this.spawn(now);
    } else if(now>=target.expiresAt) {
      this.misses++;this.streak=0;event={type:'miss',score:this.score};
      if(this.gameIndex===2||this.gameIndex===12)this.expectedSide*=-1;
      this.spawn(now);
    }
    this.lastPose={15:leftWrist,16:rightWrist,27:leftFoot,28:rightFoot,center};
    this.lastAt=now;
    return event;
  }
  updateAI(now=0,difficulty='normal') {
    if(!this.active)return null;
    const profile={easy:{delay:1250,accuracy:.48},normal:{delay:850,accuracy:.70},hard:{delay:560,accuracy:.88}}[difficulty]||{delay:850,accuracy:.70};
    if(!this.aiNextAt)this.aiNextAt=this.target.createdAt+profile.delay;
    if(now<this.aiNextAt)return null;
    const elapsed=Math.max(0,now-this.target.createdAt);
    const success=this.random()<profile.accuracy;
    let event;
    if(success){
      this.hits++;this.streak++;this.bestStreak=Math.max(this.bestStreak,this.streak);
      this.score+=Math.max(30,100-Math.round(elapsed/35))+Math.min(40,this.streak*2);
      event={type:'hit',score:this.score,streak:this.streak};
    }else{
      this.misses++;this.streak=0;event={type:'miss',score:this.score};
    }
    this.spawn(now);
    this.aiNextAt=now+profile.delay;
    return event;
  }

  finish() { this.active=false;return this.snapshot(); }
  snapshot() {
    const attempts=this.hits+this.misses;
    return {gameIndex:this.gameIndex,score:this.score,hits:this.hits,misses:this.misses,
      accuracy:attempts?Math.round(this.hits/attempts*100):0,streak:this.streak,bestStreak:this.bestStreak,target:this.target,active:this.active};
  }
}
