const clamp=(n,min,max)=>Math.max(min,Math.min(max,n));
const pointInCircle=(point,target,radius)=>Boolean(point&&target&&(point.x-target.x)**2+(point.y-target.y)**2<=radius**2);

export class ReactionGame {
  constructor({random=Math.random,duration=30}={}) {
    this.random=random;
    this.duration=duration;
    this.reset();
  }
  reset() {
    this.score=0; this.hits=0; this.misses=0; this.streak=0; this.bestStreak=0;
    this.reactionTimes=[]; this.startedAt=0; this.target=null; this.active=false;
  }
  start(now=performance.now()) {
    this.reset(); this.startedAt=now; this.active=true; this.spawn(now);
  }
  spawn(now=performance.now()) {
    this.target={x:0.14+this.random()*0.72,y:0.18+this.random()*0.62,radius:0.105,createdAt:now,expiresAt:now+2200};
    return this.target;
  }
  update(now=performance.now()) {
    if (!this.active || !this.target) return {changed:false,expired:false};
    if (now>=this.target.expiresAt) {
      this.misses++; this.streak=0; this.spawn(now);
      return {changed:true,expired:true};
    }
    return {changed:false,expired:false};
  }
  hit(point,now=performance.now()) {
    if (!this.active || !this.target || !pointInCircle(point,this.target,this.target.radius)) return false;
    const reaction=clamp(now-this.target.createdAt,0,2200);
    this.hits++; this.streak++; this.bestStreak=Math.max(this.bestStreak,this.streak);
    this.score+=Math.max(10,Math.round(100-reaction/30))+Math.min(50,this.streak*2);
    this.reactionTimes.push(reaction);
    this.spawn(now);
    return true;
  }
  finish() { this.active=false; return this.results(); }
  results() {
    const avg=this.reactionTimes.length?Math.round(this.reactionTimes.reduce((a,b)=>a+b,0)/this.reactionTimes.length):null;
    const attempts=this.hits+this.misses;
    return {score:this.score,hits:this.hits,misses:this.misses,accuracy:attempts?Math.round(this.hits/attempts*100):0,bestStreak:this.bestStreak,averageReactionMs:avg};
  }
}
