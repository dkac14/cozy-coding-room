// Coordinates are in the native 360x240 grid. Keep the camera locked:
// copy only inside the contour shared by the three head keyframes.
const inside=(ranges,t)=>ranges.some(([a,b])=>t>=a && t<b);
function stamp(p,src,x,y,u,v) {
  const i=4*(360*y+x), j=4*(360*v+u);
  p.data[i]=src.data[j];
  p.data[i+1]=src.data[j+1];
  p.data[i+2]=src.data[j+2];
}
export function pose(p,art,t,{id,anim}) {
  const start=[33,37,41,46][id];
  const d=t-start;
  const hold=[14,10,7,4][id];
  const key=d<0||d>=hold+4?0:d<2||d>=hold+2?1:2;
  const src=art[key];
  const breath=Math.round(Math.sin(t*Math.PI/30));
  for(let y=23;y<153;y++) {
    const left=y<45?196:y<69?165+Math.floor((69-y)*1.25):y<105?164:y<125?174:179;
    for(let x=left;x<302;x++) {
      if(y>140 && x>226)continue;
      const lift=y>43&&y<141&&x>=(y<75?198:184)&&x<291?breath:0;
      const curl=y>110 && y<149 && x>182 && x<215?Math.round(Math.sin(t*Math.PI/15)):0;
      stamp(p,src,x,y,x+curl,y+lift);
    }
  }
  // Shoulder moves with the collar, tapering into the shirt.
  for(let y=141;y<168;y++)for(let x=223;x<290;x++){
    if(x>276 && y>151)continue;
    stamp(p,src,x,y,x,y+Math.round(breath*(168-y)/27));
  }
  if(!key && inside(anim.blink,t)){
    const y=98-breath;
    p.poly([[199,y+2],[208,y-1],[208,y+6],[205,y+11],[202,y+11]],'#ffc3a2');
    p.line(200,y+5,203,y+6,'#241528');
    p.line(203,y+6,208,y+4,'#241528');
    p.line(205,y+6,208,y+5,'#241528');
  }
}

const outline='#241527', skin='#ffb596', shade='#df846e';
function mouse(p){
  // Restore the table, back wall and empty mouse under the raised hand.
  p.poly([[166,165],[172,156],[189,155],[201,164],[211,166],[209,169],[190,170],[176,165]],'#524a70');
  p.poly([[166,166],[190,163],[210,167],[206,178],[182,179],[173,173]],'#5f3840');
  p.ellipse(178,173,12,4,'#321d30');
  p.ellipse(178,170,11,6,outline);
  p.ellipse(178,170,10,5,'#70427c');
  p.ellipse(177,169,9,4,'#ab73b2');
  p.line(169,170,174,166,'#f1b0da',2);
  p.line(173,166,178,169,'#55335f');
  p.rect(175,167,3,2,'#452847');
}

// Wrist travels in an arc. Each pose has its own fingertip height;
// the elbow stays behind the near sleeve throughout the reach.
const reach=[[180,164],[176,161],[169,159],[162,161],[155,165],[150,170],[149,173]];
function rightHand(p,step,press) {
  mouse(p);
  const [x,y]=reach[step];
  const finger=press?2:0;
  const draw=(points,c)=>p.poly(points.map(([a,b])=>[x+a,y+b]),c);
  p.poly([[x+10,y-6],[x+18,y-5],[211,166],[206,178],[x+17,y+7],[x+7,y+5]],outline);
  p.poly([[x+10,y-5],[x+17,y-4],[210,167],[205,176],[x+17,y+6],[x+7,y+4]],skin);
  draw([[-6,1+finger],[-5,-3],[1,-7],[10,-7],[18,-4],[20,5],[14,7],[7,6],[2,7],[1,4],[6,2],[0,0],[-3,3+finger],[-6,3+finger]],outline);
  draw([[-5,1+finger],[-4,-2],[2,-6],[10,-6],[18,-3],[19,4],[14,6],[7,5],[3,6],[2,4],[8,2],[1,-1],[-4,2+finger]],skin);
  p.line(x-2,y-3,x+4,y-4,'#ffd1b0');
  p.line(x+1,y-1,x+6,y,shade);
  p.line(x+7,y+5,x+13,y+5,shade);
}
export function hands(p,src,t,{id,anim}) {
  const typing=inside(anim.typing,t);
  if(typing){
    // Independent poses for the two fingers and the heel of the left hand.
    const offsets=[[0,0],[2,1],[0,1],[1,2],[0,0],[1,0]][t%6];
    for(let y=171;y<=194;y++)for(let x=109;x<147;x++){
      const lift=x<125?offsets[+(y>183)]:x<138?offsets[1]:0;
      if(y>171 && y<194)stamp(p,src,x,y,x,y+lift);
    }
  }
  if(id<2)return;
  const end=id===2?36:41;
  const step=Math.min(t-3,end-t,6);
  if(step>=0)rightHand(p,step,typing && step===6 && t%4<2);
  else if(t>=end+2 && t<59){
    // Small side-to-side mouse sweep. Keep the far end of the wrist fixed.
    const dx=Math.round(2*Math.sin(2*Math.PI*(t-end-2)/(59-end-2)));
    for(let y=155;y<178;y++)for(let x=166;x<=205;x++){
      if(y>169 && x<169)continue;
      const shift=Math.round(dx*Math.min(1,(205-x)/14));
      stamp(p,src,x,y,x-shift,y);
    }
  }
}
