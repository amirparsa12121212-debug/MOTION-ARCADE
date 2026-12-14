const clamp=(n,min=0,max=1)=>Math.max(min,Math.min(max,n));
export class MotionArcadeGame {
 constructor({gameIndex,random=Math.random,difficulty='normal'}={}) {
  if(!Number.isInteger(gameIndex)||gameIndex<0||gameIndex>13)throw new Error('Unsupported motion game');
  this.gameIndex=gameIndex;this.random=random;this.difficulty=difficulty;this.reset();
 }
 reset(){this.score=0;this.hits=0;this.misses=0;this.streak=0;this.bestStreak=0;this.active=false;this.target=null;this.lastAt=0;this.aiNextAt=0}
 start(now=0){this.reset();this.active=true;this.lastAt=now;this.spawn(now);return this.snapshot()}
 spawn(now=0){
  const lanes=[.25,.5,.75];const x=[2,12].includes(this.gameIndex)?lanes[this.hits%2===0?2:0]:.16+this.random()*.68;
  const y=this.gameIndex===8?.28+this.random()*.42:.18+this.random()*.64;
  this.target={x:clamp(x),y:clamp(y),radius:this.gameIndex===9?.14:.12,createdAt:now,expiresAt:now+(this.gameIndex===8?2600:3200)};
  return this.target;
 }
 hit(point,now=0){
  if(!this.active||!point||!this.target)return null;
  const d=Math.hypot(point.x-this.target.x,point.y-this.target.y);
  if(d>this.target.radius)return null;
  const elapsed=Math.max(0,now-this.target.createdAt);
  this.hits++;this.streak++;this.bestStreak=Math.max(this.bestStreak,this.streak);
  const bonus=Math.max(0,Math.round((this.target.radius-d)*120));
  const gameBonus=[0,1,2,3,4,5,6,7,8,9,10,11,12,13][this.gameIndex]||0;
  const points=50+Math.max(0,Math.round(45-elapsed/100))+bonus+Math.min(30,this.streak*2)+gameBonus;
  this.score+=points;this.spawn(now);return {type:'hit',points,score:this.score,target:this.target};
 }
 update(now=0){
  if(!this.active||!this.target)return null;
  if(now>=this.target.expiresAt){this.misses++;this.streak=0;this.spawn(now);return {type:'miss',target:this.target}}
  return null;
 }
 updateAI(now=0,difficulty=this.difficulty){
  if(!this.active||!this.target||now<this.aiNextAt)return null;
  const delays={easy:1900,normal:1250,hard:760};this.aiNextAt=now+(delays[difficulty]||1250);
  const accuracy={easy:.48,normal:.7,hard:.9}[difficulty]??.7;
  if(this.random()<accuracy)return this.hit({...this.target},now);
  this.spawn(now);return {type:'miss',target:this.target};
 }
 finish(){this.active=false;return this.snapshot()}
 snapshot(){const attempts=this.hits+this.misses;return {gameIndex:this.gameIndex,score:this.score,hits:this.hits,misses:this.misses,streak:this.streak,bestStreak:this.bestStreak,accuracy:attempts?Math.round(this.hits/attempts*100):0,active:this.active,target:this.target}}
}
