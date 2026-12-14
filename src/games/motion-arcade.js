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
    const previousLeft=this.lastPose?.[15],previousRight=this.lastPose?.[16];
    const previousFootLeft=this.lastPose?.[27],previousFootRight=this.lastPose?.[28];
    const handDelta=(current,previous)=>current&&previous?{x:current.x-previous.x,y:current.y-previous.y}:{x:0,y:0};
    const leftDelta=handDelta(leftWrist,previousLeft),rightDelta=handDelta(rightWrist,previousRight);
    const previousCenter=this.lastPose?.center;
    const bothHandsAbove=Boolean(nose&&leftWrist&&rightWrist&&leftWrist.y<nose.y-.04&&rightWrist.y<nose.y-.04);
    const oneHandAbove=Boolean((leftShoulder&&leftWrist&&leftWrist.y<leftShoulder.y-.04)||(rightShoulder&&rightWrist&&rightWrist.y<rightShoulder.y-.04));
    const targetLane=Math.abs((center?.x??.5)-target.x)<.22;
    switch(this.gameIndex) {
      case 0: { // FOOTBALL: kick with a foot, in the goal's vertical strike zone.
        const feet=[{current:leftFoot,previous:previousFootLeft},{current:rightFoot,previous:previousFootRight}];
        attempt=feet.some(f=>f.current&&f.previous&&distance(f.current,f.previous)/dt>.72);
        success=attempt&&feet.some(f=>f.current&&Math.abs(f.current.x-target.x)<.22&&Math.abs(f.current.y-target.y)<.28);
        break;
      }
      case 1: // GOALKEEPER: save the incoming ball with either hand.
        attempt=handsNear;
        success=attempt&&wrists.some(p=>near(p,.15));
        break;
      case 2: { // TENNIS: alternating forehand/backhand return.
        const activeHand=this.expectedSide>0?rightWrist:leftWrist;
        const activeSpeed=this.expectedSide>0?speed(rightWrist,16):speed(leftWrist,15);
        attempt=activeSpeed>.72;
        success=attempt&&activeHand&&Math.abs(activeHand.x-target.x)<.3&&Math.abs(activeHand.y-target.y)<.34;
        break;
      }
      case 4: // ARCHERY: keep both hands together and hold a steady aim.
        if(leftWrist&&rightWrist&&distance(leftWrist,rightWrist)<.24&&wrists.some(p=>near(p,.17))) {
          if(!this.holdAt)this.holdAt=now;
          success=now-this.holdAt>=650;
        } else this.holdAt=0;
        break;
      case 5: { // BOWLING: perform a forward/downward release through the lane marker.
        const deltas=[leftDelta,rightDelta];
        attempt=deltas.some(d=>d.y>.055&&Math.hypot(d.x,d.y)/dt>.62);
        success=attempt&&wrists.some(p=>Math.abs(p.x-target.x)<.2&&p.y>target.y-.2);
        break;
      }
      case 6: // BASKETBALL: jump and release with both hands above the head.
        attempt=Boolean(bothHandsAbove&&center&&previousCenter&&previousCenter.y-center.y>.025);
        success=attempt&&targetLane;
        break;
      case 7: // VOLLEYBALL: overhead spike with one raised hand.
        attempt=wristSpeed>.72&&oneHandAbove;
        success=attempt&&handsNear;
        break;
      case 8: // OBSTACLE RUN: shift the torso into the safe gate lane.
        attempt=Boolean(center&&previousCenter&&Math.abs(center.x-previousCenter.x)>.025);
        success=attempt&&near(center,.2);
        break;
      case 9: { // FRUIT SLICE: a hand path must cross the fruit, not merely touch it.
        const crosses=(current,previous)=>current&&previous&&
          distance(current,previous)>.08&&
          Math.hypot(target.x-(current.x+previous.x)/2,target.y-(current.y+previous.y)/2)<.18;
        attempt=wristSpeed>1.05;
        success=attempt&&(crosses(leftWrist,previousLeft)||crosses(rightWrist,previousRight));
        break;
      }
      case 11: // BALL CATCH: close both hands around the ball.
        attempt=Boolean(leftWrist&&rightWrist&&distance(leftWrist,rightWrist)<.28);
        success=attempt&&near(leftWrist,.18)&&near(rightWrist,.18);
        break;
      case 12: { // PING-PONG: alternate fast returns between left and right table lanes.
        const activeHand=this.expectedSide>0?rightWrist:leftWrist;
        const activeSpeed=this.expectedSide>0?speed(rightWrist,16):speed(leftWrist,15);
        attempt=activeSpeed>.68;
        success=attempt&&activeHand&&Math.abs(activeHand.x-target.x)<.27;
        break;
      }
      case 13: { // TARGET RUSH: tag the target with the hand matching its active side.
        const activeHand=target.x>=.5?rightWrist:leftWrist;
        success=Boolean(activeHand&&near(activeHand));
        attempt=success;
        break;
      }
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
    // Each sport has its own opponent tempo and precision curve.
    const sport=[
      {delay:930,accuracy:.66,bonus:12}, // football
      {delay:620,accuracy:.78,bonus:18}, // goalkeeper
      {delay:760,accuracy:.72,bonus:14}, // tennis
      {delay:820,accuracy:.70,bonus:12}, // boxing handled by BoxingGame
      {delay:1350,accuracy:.58,bonus:24}, // archery
      {delay:1180,accuracy:.64,bonus:18}, // bowling
      {delay:1080,accuracy:.62,bonus:20}, // basketball
      {delay:690,accuracy:.74,bonus:16}, // volleyball
      {delay:980,accuracy:.68,bonus:14}, // obstacle run
      {delay:570,accuracy:.76,bonus:10}, // fruit slice
      {delay:640,accuracy:.73,bonus:12}, // reaction
      {delay:890,accuracy:.67,bonus:16}, // ball catch
      {delay:610,accuracy:.75,bonus:13}, // ping pong
      {delay:720,accuracy:.71,bonus:15}  // target rush
    ][this.gameIndex]||{delay:850,accuracy:.70,bonus:12};
    const level={easy:{delay:1.28,accuracy:-.18},normal:{delay:1,accuracy:0},hard:{delay:.76,accuracy:.15}}[difficulty]||{delay:1,accuracy:0};
    const delay=Math.round(sport.delay*level.delay);
    const accuracy=clamp(sport.accuracy+level.accuracy,.2,.96);
    if(!this.aiNextAt)this.aiNextAt=this.target.createdAt+delay;
    if(now<this.aiNextAt)return null;
    const elapsed=Math.max(0,now-this.target.createdAt);
    // Precision sports reward patient timing; reflex sports reward early reactions.
    const earlyFactor=this.gameIndex===4||this.gameIndex===5?Math.min(1,elapsed/Math.max(1,delay)):Math.max(.55,1-elapsed/Math.max(1,this.target.expiresAt-this.target.createdAt));
    const success=this.random()<accuracy*earlyFactor;
    let event;
    if(success){
      this.hits++;this.streak++;this.bestStreak=Math.max(this.bestStreak,this.streak);
      const base=Math.max(25,100-Math.round(elapsed/(this.gameIndex===4?55:38)));
      this.score+=base+sport.bonus+Math.min(40,this.streak*2);
      event={type:'hit',score:this.score,streak:this.streak,opponent:this.gameIndex};
    }else{
      this.misses++;this.streak=0;
      event={type:'miss',score:this.score,opponent:this.gameIndex};
    }
    if(this.gameIndex===2||this.gameIndex===12)this.expectedSide*=-1;
    this.spawn(now);
    // Each opponent has a distinct recovery interval after its play.
    this.aiNextAt=now+Math.round(delay*(success?.72:1.12));
    return event;
  }

  finish() { this.active=false;return this.snapshot(); }
  snapshot() {
    const attempts=this.hits+this.misses;
    return {gameIndex:this.gameIndex,score:this.score,hits:this.hits,misses:this.misses,
      accuracy:attempts?Math.round(this.hits/attempts*100):0,streak:this.streak,bestStreak:this.bestStreak,target:this.target,active:this.active};
  }
}
