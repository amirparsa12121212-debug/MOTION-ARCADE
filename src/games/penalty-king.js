const clamp=(value,min=0,max=1)=>Math.max(min,Math.min(max,value));
const distance=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y);
const DIFFICULTY=Object.freeze({
  easy:{readChance:0.22,saveRadius:0.105},
  normal:{readChance:0.46,saveRadius:0.135},
  hard:{readChance:0.70,saveRadius:0.17}
});

/**
 * Penalty King rules engine.
 * Coordinates are normalized to the goal view: x=0..1 (left to right),
 * y=0..1 (top to bottom). The camera adapter supplies aim and keeper points.
 */
export class PenaltyKingGame {
  constructor({mode='solo',difficulty='normal',random=Math.random,shotsPerRound=5,minKickSpeed=0.65}={}) {
    if(!['solo','duo','ai'].includes(mode)) throw new Error('Unsupported Penalty King mode');
    if(!DIFFICULTY[difficulty]) throw new Error('Unsupported AI difficulty');
    this.mode=mode;
    this.difficulty=difficulty;
    this.random=random;
    this.shotsPerRound=shotsPerRound;
    this.minKickSpeed=minKickSpeed;
    this.reset();
  }

  reset() {
    this.phase='ready';
    this.shots=0; this.goals=0; this.saves=0; this.score=0;
    this.streak=0; this.bestStreak=0;
    this.aim={x:0.5,y:0.5}; this.keeper={x:0.5,y:0.5};
    this.lastShot=null; this.startedAt=0;
  }

  start(now=0) {
    this.reset(); this.startedAt=now; this.phase='aiming';
    return this.snapshot();
  }

  setAim(point) {
    if(this.phase!=='aiming'||!point||!Number.isFinite(point.x)||!Number.isFinite(point.y)) return false;
    this.aim={x:clamp(point.x),y:clamp(point.y)};
    return true;
  }

  setKeeperPosition(point) {
    if(this.mode!=='duo'||this.phase!=='aiming'||!point||!Number.isFinite(point.x)||!Number.isFinite(point.y)) return false;
    this.keeper={x:clamp(point.x),y:clamp(point.y)};
    return true;
  }

  getGoalZone(point=this.aim) {
    return {column:Math.min(4,Math.floor(clamp(point.x)*5)),row:Math.min(2,Math.floor(clamp(point.y)*3))};
  }

  chooseAIKeeperPosition() {
    const profile=DIFFICULTY[this.difficulty];
    if(this.random()<profile.readChance) {
      const offset=()=>((this.random()-.5)*profile.saveRadius*1.25);
      return {x:clamp(this.aim.x+offset()),y:clamp(this.aim.y+offset())};
    }
    return {x:this.random(),y:this.random()};
  }

  registerKick({speed=0,now=0}={}) {
    if(this.phase!=='aiming'||!Number.isFinite(speed)||speed<this.minKickSpeed) return null;
    const aim={...this.aim}, zone=this.getGoalZone(aim);
    let keeper=null, saved=false;
    if(this.mode==='duo') {
      keeper={...this.keeper}; saved=distance(aim,keeper)<=0.14;
    } else if(this.mode==='ai') {
      keeper=this.chooseAIKeeperPosition(); saved=distance(aim,keeper)<=DIFFICULTY[this.difficulty].saveRadius;
    }
    const precision=Math.max(0,1-distance(aim,{x:(zone.column+.5)/5,y:(zone.row+.5)/3})/.3);
    const points=saved?0:100+Math.round(precision*50);
    this.shots++;
    if(saved) { this.saves++; this.streak=0; }
    else { this.goals++; this.streak++; this.bestStreak=Math.max(this.bestStreak,this.streak); this.score+=points; }
    this.lastShot={number:this.shots,aim,zone,keeper,saved,goal:!saved,points,at:now};
    this.phase=this.shots>=this.shotsPerRound?'finished':'result';
    return {...this.lastShot};
  }

  nextShot() {
    if(this.phase!=='result') return false;
    this.aim={x:0.5,y:0.5}; this.keeper={x:0.5,y:0.5}; this.phase='aiming';
    return true;
  }

  finish() { this.phase='finished'; return this.snapshot(); }

  snapshot() {
    return {mode:this.mode,difficulty:this.difficulty,phase:this.phase,shots:this.shots,
      shotsRemaining:Math.max(0,this.shotsPerRound-this.shots),goals:this.goals,saves:this.saves,
      score:this.score,streak:this.streak,bestStreak:this.bestStreak,lastShot:this.lastShot};
  }
}
