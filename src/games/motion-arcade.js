const clamp=(n,min=0,max=1)=>Math.max(min,Math.min(max,n));
const profiles={
  0:{name:'football-training',radius:.16,life:2500,points:20,pattern:'court'},
  1:{name:'goalkeeper-training',radius:.17,life:2100,points:24,pattern:'catch'},
  2:{name:'tennis',radius:.105,life:2200,points:18,pattern:'court'},
  3:{name:'boxing-training',radius:.12,life:1000,points:10,pattern:'precision'},
  4:{name:'archery',radius:.13,life:3400,points:24,pattern:'bullseye'},
  5:{name:'bowling',radius:.18,life:5000,points:12,pattern:'pins'},
  6:{name:'basketball',radius:.15,life:2600,points:30,pattern:'hoop'},
  7:{name:'volleyball',radius:.17,life:1800,points:22,pattern:'rally'},
  8:{name:'obstacle',radius:.2,life:1900,points:20,pattern:'lane'},
  9:{name:'fruit',radius:.14,life:1700,points:15,pattern:'fruit'},
  10:{name:'reaction-training',radius:.12,life:3200,points:25,pattern:'precision'},
  11:{name:'catch',radius:.16,life:2100,points:18,pattern:'catch'},
  12:{name:'pingpong',radius:.1,life:1350,points:16,pattern:'table'},
  13:{name:'targetrush',radius:.11,life:2300,points:20,pattern:'precision'}
};
export class MotionArcadeGame {
 constructor({gameIndex,random=Math.random,difficulty='normal'}={}) {
  if(!profiles[gameIndex])throw new Error('Unsupported motion game');
  this.gameIndex=gameIndex;this.random=random;this.difficulty=difficulty;this.profile=profiles[gameIndex];this.reset();
 }
 reset(){this.score=0;this.hits=0;this.misses=0;this.streak=0;this.bestStreak=0;this.active=false;this.target=null;this.lastAt=0;this.aiNextAt=0;this.combo=0;this.round=1;this.pinsLeft=10;this.rally=0;this.lastLane=1;this.wind={x:0,y:0};this.history=[]}
 start(now=0){this.reset();this.active=true;this.lastAt=now;this.spawn(now);return this.snapshot()}
 spawn(now=0){
  const p=this.profile,lanes=[.2,.5,.8];let x=.16+this.random()*.68,y=.2+this.random()*.58,r=p.radius,expires=now+p.life;
  switch(p.pattern){
   case 'court': x=lanes[this.hits%3];y=this.hits%2?.28:.68;break;
   case 'bullseye': x=.22+this.random()*.56;y=.2+this.random()*.58;this.wind={x:(this.random()-.5)*.12,y:(this.random()-.5)*.1};break;
   case 'pins': x=.5;y=.28;r=.23;expires=now+6500;break;
   case 'hoop': x=.5+(this.random()-.5)*.24;y=.25+this.random()*.2;r=.18;break;
   case 'rally': x=this.hits%2?.72:.28;y=.22+this.random()*.48;break;
   case 'lane': {const choices=[0,1,2].filter(v=>v!==this.lastLane);this.lastLane=choices[Math.floor(this.random()*choices.length)];x=lanes[this.lastLane];y=.35+this.random()*.25;r=.19;break}
   case 'fruit': x=.16+this.random()*.68;y=.18+this.random()*.56;r=.16;break;
   case 'catch': x=.12+this.random()*.76;y=.2+this.random()*.62;r=.17;break;
   case 'table': x=this.hits%2?.68:.32;y=.24+this.random()*.5;r=.105;break;
   case 'precision': r=.09+this.random()*.045;break;
  }
  this.target={x:clamp(x),y:clamp(y),radius:r,createdAt:now,expiresAt:expires,kind:p.pattern,wind:this.wind,round:this.round};
  return this.target;
 }
 hit(point,now=0){
  if(!this.active||!point||!this.target)return null;
  let dx=point.x-this.target.x,dy=point.y-this.target.y;
  if(this.profile.pattern==='bullseye'){dx-=this.wind.x;dy-=this.wind.y}
  const d=Math.hypot(dx,dy);if(d>this.target.radius)return null;
  const elapsed=Math.max(0,now-this.target.createdAt),p=this.profile;
  this.hits++;this.streak++;this.bestStreak=Math.max(this.bestStreak,this.streak);this.combo++;
  let points=p.points+Math.max(0,Math.round((p.life-elapsed)/p.life*18))+Math.round((1-d/this.target.radius)*24)+Math.min(40,this.combo*3);
  let event=p.pattern;
  switch(p.pattern){
   case 'court': this.rally++;points+=Math.min(35,this.rally*4);event='return';break;
   case 'bullseye': {const accuracy=Math.max(0,1-d/this.target.radius);points+=Math.round(accuracy*45);event=accuracy>.82?'bullseye':'arrow-hit';break}
   case 'pins': {const knocked=Math.max(1,Math.min(this.pinsLeft,Math.round(2+this.random()*5)));this.pinsLeft-=knocked;points+=knocked*8;event='pins';if(this.pinsLeft===0){this.round++;this.pinsLeft=10;points+=60;event='strike'}break}
   case 'hoop': points+=Math.round((1-Math.abs(point.x-.5))*25);event='basket';break;
   case 'rally': this.rally++;points+=Math.min(50,this.rally*5);event='volley';break;
   case 'lane': event='obstacle-clear';break;
   case 'fruit': {const combo=this.hits%4===0?3:1;points*=combo;event=combo===3?'fruit-combo':'slice';break}
   case 'catch': event='caught';break;
   case 'table': this.rally++;points+=Math.min(45,this.rally*4);event='pingpong-return';break;
   case 'precision': points+=Math.round((1-d/this.target.radius)*60);event='precision-hit';break;
  }
  this.score+=points;this.history.push({event,points,at:now});if(this.history.length>12)this.history.shift();
  const next=this.spawn(now);return {type:'hit',event,points,score:this.score,target:next,round:this.round,detail:this.snapshot().detail};
 }
 update(now=0){
  if(!this.active||!this.target)return null;
  if(now>=this.target.expiresAt){this.misses++;this.streak=0;this.combo=0;if(['court','rally','table'].includes(this.profile.pattern))this.rally=0;if(this.profile.pattern==='pins')this.pinsLeft=10;this.spawn(now);return {type:'miss',target:this.target}}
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
 snapshot(){const attempts=this.hits+this.misses;return {gameIndex:this.gameIndex,game:this.profile.name,score:this.score,hits:this.hits,misses:this.misses,streak:this.streak,bestStreak:this.bestStreak,accuracy:attempts?Math.round(this.hits/attempts*100):0,active:this.active,target:this.target,detail:{combo:this.combo,rally:this.rally,pinsLeft:this.pinsLeft,round:this.round,wind:this.wind},history:[...this.history]}}
}
