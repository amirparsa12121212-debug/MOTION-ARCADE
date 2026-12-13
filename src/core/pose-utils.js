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
