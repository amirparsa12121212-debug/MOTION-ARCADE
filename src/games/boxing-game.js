const clamp=(v,min=0,max=1)=>Math.max(min,Math.min(max,v));
const point=(pose,index)=>{const p=pose?.[index];return p&&(p.visibility??1)>.45?{x:1-p.x,y:p.y}:null};
const dist=(a,b)=>a&&b?Math.hypot(a.x-b.x,a.y-b.y):0;

export class BoxingGame {
  constructor({mode='solo',difficulty='normal',random=Math.random}={}){
    this.mode=mode;this.difficulty=difficulty;this.random=random;this.reset();
  }
  reset(){
    this.score=[0,0];this.health=[100,100];this.hits=[0,0];this.misses=[0,0];
    this.last=[null,null];this.lastAt=[0,0];this.lastFeet=[null,null];
    this.distance=0.5;this.aiGuard={x:.5,y:.48};this.aiNext=0;
    this.active=true;this.finished=false;this.lastEvent=null;
  }
  updatePose(pose,index,now){
    if(!pose)return null;
    const left=point(pose,15),right=point(pose,16);
    const shoulderL=point(pose,11),shoulderR=point(pose,12);
    const wristPoints=[left,right];
    const dt=this.lastAt[index]?Math.max(.016,(now-this.lastAt[index])/1000):.016;
    const previous=this.last[index];
    let punch=null;
    for(let i=0;i<2;i++){
      const current=wristPoints[i],old=previous?.[i];
      const speed=current&&old?dist(current,old)/dt:0;
      const shoulder=i===0?shoulderL:shoulderR;
      const extension=current&&shoulder?dist(current,shoulder):0;
      if(speed>(this.difficulty==='hard'?1.0:.78)&&extension>.19){
        punch={hand:i===0?'left':'right',speed,point:current};
        break;
      }
    }
    const footL=point(pose,27),footR=point(pose,28);
    const oldFeet=this.lastFeet[index];
    const step=footL&&footR&&oldFeet?.left&&oldFeet?.right?dist(footL,oldFeet.left)+dist(footR,oldFeet.right):0;
    if(step>.025){const vertical=((footL.y-oldFeet.left.y)+(footR.y-oldFeet.right.y))/2;const stride=step>.08?.055:.025;this.distance=clamp(this.distance+(vertical<0?-stride:stride),.12,.88);}
    this.lastFeet[index]={left:footL,right:footR};
    this.last[index]=wristPoints;this.lastAt[index]=now;
    return punch;
  }
  update(first,second,now){
    if(!this.active)return this.snapshot();
    const p1=this.updatePose(first,0,now);
    let p2=null;
    if(this.mode==='duo')p2=this.updatePose(second,1,now);
    const events=[];
    if(p1){
      if(this.mode==='solo'){this.score[0]+=10;this.hits[0]++;events.push({player:0,type:'bag-hit',power:Math.min(3,Math.floor(p1.speed))});}
      else if(this.mode==='ai'){
        const accuracy=this.difficulty==='easy'?.38:this.difficulty==='hard'?.78:.58;
        const blocked=this.random()<accuracy&&Math.abs(p1.point.x-this.aiGuard.x)<.25;
        if(blocked){this.misses[0]++;events.push({player:0,type:'blocked'});}
        else{this.score[0]+=20;this.hits[0]++;this.health[1]=Math.max(0,this.health[1]-Math.min(18,7+p1.speed*3));events.push({player:0,type:'hit'});}
        this.aiGuard={x:clamp(.2+this.random()*.6),y:.3+this.random()*.35};
      }else if(this.mode==='duo'){
        this.score[0]+=20;this.hits[0]++;this.health[1]=Math.max(0,this.health[1]-Math.min(18,7+p1.speed*3));events.push({player:0,type:'hit'});
      }
    }
    if(p2&&this.mode==='duo'){
      const blocked=this.random()<.12;
      if(blocked){this.misses[1]++;events.push({player:1,type:'blocked'});}
      else{this.score[1]+=20;this.hits[1]++;this.health[0]=Math.max(0,this.health[0]-Math.min(18,7+p2.speed*3));events.push({player:1,type:'hit'});}
    }
    if(this.mode==='ai'&&now>=this.aiNext&&this.health[1]>0){
      this.aiNext=now+(this.difficulty==='easy'?2100:this.difficulty==='hard'?850:1350);
      if(this.random()>(this.difficulty==='easy'?.75:.35)){
        this.health[0]=Math.max(0,this.health[0]-8);events.push({player:1,type:'counter'});
      }
    }
    if(this.mode==='duo'&&(this.health[0]<=0||this.health[1]<=0))this.finished=true;
    if(this.mode==='ai'&&(this.health[0]<=0||this.health[1]<=0))this.finished=true;
    this.lastEvent=events;
    return this.snapshot();
  }
  snapshot(){return {mode:this.mode,score:[...this.score],health:[...this.health],hits:[...this.hits],misses:[...this.misses],distance:this.distance,aiGuard:{...this.aiGuard},events:this.lastEvent||[],finished:this.finished,active:this.active};}
  finish(){this.active=false;this.finished=true;return this.snapshot();}
}
