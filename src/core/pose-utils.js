export const LANDMARK = Object.freeze({ NOSE:0, LEFT_SHOULDER:11, RIGHT_SHOULDER:12, LEFT_WRIST:15, RIGHT_WRIST:16, LEFT_HIP:23, RIGHT_HIP:24, LEFT_ANKLE:27, RIGHT_ANKLE:28 });

export function visible(point, threshold = 0.55) {
  return Boolean(point && Number.isFinite(point.x) && Number.isFinite(point.y) && (point.visibility ?? point.presence ?? 1) >= threshold);
}

export function centerOfPose(landmarks) {
  const left = landmarks?.[LANDMARK.LEFT_SHOULDER];
  const right = landmarks?.[LANDMARK.RIGHT_SHOULDER];
  if (visible(left) && visible(right)) return { x:(left.x+right.x)/2, y:(left.y+right.y)/2 };
  const nose = landmarks?.[LANDMARK.NOSE];
  return visible(nose) ? {x:nose.x,y:nose.y} : null;
}

export function orderPlayers(poses) {
  return (poses ?? [])
    .map((landmarks, sourceIndex) => ({ landmarks, sourceIndex, center:centerOfPose(landmarks) }))
    .filter(player => player.center)
    .sort((a,b) => a.center.x-b.center.x);
}

export function smoothLandmarks(previous, current, alpha = 0.38) {
  if (!current) return previous ?? null;
  if (!previous || previous.length !== current.length) return current.map(p => p ? {...p} : p);
  return current.map((point,index) => {
    const old = previous[index];
    if (!point || !visible(point,0.2)) return old ? {...old} : point;
    if (!old || !visible(old,0.2)) return {...point};
    return {...point,x:old.x+(point.x-old.x)*alpha,y:old.y+(point.y-old.y)*alpha,z:(old.z??0)+((point.z??0)-(old.z??0))*alpha,visibility:point.visibility??old.visibility};
  });
}

export function handRaised(landmarks, threshold = 0.55) {
  const nose=landmarks?.[LANDMARK.NOSE];
  const left=landmarks?.[LANDMARK.LEFT_WRIST];
  const right=landmarks?.[LANDMARK.RIGHT_WRIST];
  return Boolean(nose && ((visible(left,threshold) && left.y < nose.y-0.08) || (visible(right,threshold) && right.y < nose.y-0.08)));
}

export function normalizedHandPosition(landmarks) {
  const points=[landmarks?.[LANDMARK.LEFT_WRIST],landmarks?.[LANDMARK.RIGHT_WRIST]].filter(p=>visible(p));
  if (!points.length) return null;
  return {x:points.reduce((s,p)=>s+p.x,0)/points.length,y:points.reduce((s,p)=>s+p.y,0)/points.length};
}

export function pointInCircle(point,target,radius) {
  if (!point || !target) return false;
  const dx=point.x-target.x,dy=point.y-target.y;
  return dx*dx+dy*dy <= radius*radius;
}

export function handPoints(landmarks, threshold = 0.55) {
  return [landmarks?.[LANDMARK.LEFT_WRIST],landmarks?.[LANDMARK.RIGHT_WRIST]].filter(point=>visible(point,threshold)).map(point=>({x:point.x,y:point.y}));
}


/**
 * Keeps stable player identities when two people cross paths.
 * A short grace period tolerates missed frames; velocity prediction helps
 * preserve IDs when players pass one another.
 */
export class PlayerTracker {
  constructor({maxDistance=0.34,graceMs=650,maxPlayers=2}={}) {
    this.maxDistance=maxDistance;
    this.graceMs=graceMs;
    this.maxPlayers=maxPlayers;
    this.tracks=[];
    this.nextId=1;
  }

  reset() {
    this.tracks=[];
    this.nextId=1;
  }

  update(poses,now=0) {
    const detections=orderPlayers(poses).slice(0,this.maxPlayers);
    const retained=this.tracks.filter(track=>now-track.lastSeen<=this.graceMs);
    const candidates=[];
    for(let ti=0;ti<retained.length;ti++) {
      for(let di=0;di<detections.length;di++) {
        const track=retained[ti],d=detections[di];
        const dt=Math.max(0,(now-track.lastSeen)/1000);
        const predicted={
          x:track.center.x+(track.velocity?.x??0)*dt,
          y:track.center.y+(track.velocity?.y??0)*dt
        };
        candidates.push({ti,di,distance:Math.hypot(predicted.x-d.center.x,predicted.y-d.center.y)});
      }
    }
    candidates.sort((a,b)=>a.distance-b.distance);
    const usedTracks=new Set(),usedDetections=new Set(),matched=new Map();
    for(const pair of candidates) {
      if(pair.distance>this.maxDistance||usedTracks.has(pair.ti)||usedDetections.has(pair.di)) continue;
      usedTracks.add(pair.ti);
      usedDetections.add(pair.di);
      matched.set(pair.di,retained[pair.ti].id);
    }

    const updatedTracks=retained.map(track=>({...track}));
    const current=[];
    detections.forEach((d,index)=>{
      const id=matched.has(index)?matched.get(index):this.nextId++;
      const existing=updatedTracks.find(track=>track.id===id);
      const dt=existing?Math.max(.001,(now-existing.lastSeen)/1000):0;
      const measured=existing?{
        x:(d.center.x-existing.center.x)/dt,
        y:(d.center.y-existing.center.y)/dt
      }:{x:0,y:0};
      const velocity=existing?{
        x:(existing.velocity?.x??measured.x)*.55+measured.x*.45,
        y:(existing.velocity?.y??measured.y)*.55+measured.y*.45
      }:measured;
      const next={id,landmarks:d.landmarks,center:d.center,lastSeen:now,velocity};
      if(existing) Object.assign(existing,next);
      else updatedTracks.push(next);
      current.push(next);
    });
    this.tracks=updatedTracks;
    return current.sort((a,b)=>a.id-b.id);
  }
}
