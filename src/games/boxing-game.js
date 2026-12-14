export class BoxingGame {
 constructor({mode='solo',difficulty='normal',random=Math.random}={}){if(!['solo','duo','ai'].includes(mode))throw new Error('Unsupported boxing mode');this.mode=mode;this.difficulty=difficulty;this.random=random;this.reset()}
 reset(){this.score=[0,0];this.health=[100,100];this.hits=[0,0];this.misses=[0,0];this.guards=[false,false];this.active=true;this.finished=false;this.events=[];this.aiNext=0}
 act(player=0,action='punch',now=0){
  if(!this.active||![0,1].includes(player))return this.snapshot();
  if(action==='guard'){this.guards[player]=!this.guards[player];this.events=[{player,type:this.guards[player]?'guard':'unguard'}];return this.snapshot()}
  if(action!=='punch-left'&&action!=='punch-right'&&action!=='punch')return this.snapshot();
  this.hits[player]++;const enemy=1-player;
  if(this.mode==='solo'){this.score[0]+=10;this.events=[{player:0,type:'bag-hit',power:1}]}
  else if(this.mode==='ai'&&player===0){
   const blocked=this.random()<({easy:.2,normal:.35,hard:.55}[this.difficulty]??.35);
   if(blocked){this.misses[0]++;this.events=[{player:0,type:'blocked'}]}
   else{this.score[0]+=20;this.health[1]=Math.max(0,this.health[1]-(action==='punch-right'?12:9));this.events=[{player:0,type:'hit'}]}
   if(now>=this.aiNext){this.aiNext=now+({easy:1900,normal:1200,hard:700}[this.difficulty]??1200);if(this.random()>({easy:.72,normal:.42,hard:.2}[this.difficulty]??.42)&&!this.guards[0]){this.health[0]=Math.max(0,this.health[0]-7);this.events.push({player:1,type:'counter'})}}
  }else if(this.mode==='duo'){
   if(!this.guards[enemy])this.health[enemy]=Math.max(0,this.health[enemy]-(action==='punch-right'?12:9));
   this.score[player]+=20;this.events=[{player,type:'hit'}]
  }
  if(this.mode!=='solo'&&(this.health[0]<=0||this.health[1]<=0))this.finished=true;
  return this.snapshot()
 }
 update(now=0){if(this.mode==='ai'&&this.active&&now>=this.aiNext)this.act(0,'idle',now);return this.snapshot()}
 snapshot(){return {mode:this.mode,score:[...this.score],health:[...this.health],hits:[...this.hits],misses:[...this.misses],guards:[...this.guards],events:[...this.events],finished:this.finished,active:this.active}}
 finish(){this.active=false;this.finished=true;return this.snapshot()}
}
