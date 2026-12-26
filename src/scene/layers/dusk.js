const sin = t => Math.sin(t*Math.PI/30);
export function room(source,s) {
  const p=source.clone();
  if(s<2) {
    // Unlit shade and diffuser. Preserve the silhouette of the adjustable arm.
    p.poly([[17,130],[19,122],[24,118],[34,113],[51,113],[54,120],[49,124],[33,130],[19,132]],'#573947');
    p.poly([[19,129],[25,123],[38,117],[50,115],[52,119],[43,124],[30,129]],'#ac7771');
  }
  return p;
}

export function screen(p,t,{id:s,anim}) {
  // Project the editor onto the four corners of the tilted display.
  function dot(u,v,color) {
    const x = 51+u+Math.round(v*0.14);
    const y = 86+v-Math.round(u*(0.01+0.0016*v));
    p.px(x,y,color);
    if (u>0 && (x-51-u)!==Math.round((v-1)*0.14)) p.px(x-1,y,color);
  }
  const ink=['#11101a','#201d37','#1b2448','#12255a'][s];
  p.poly([[50,85],[112,84],[119,133],[58,141]],ink);
  const colors=['#76daef','#ff90bb','#c1a1ff','#ffc27a','#88aaff'];
  for(let v=0;v<53;v++) for(let u=0;u<61;u++) {
    let c=ink;
    if(s) {
      const row=(v+Math.floor(t*anim.scroll))%30;
      const k=Math.floor(row/5);
      const start=16+[0,3,6,6,3,0][k];
      if(v<4) c=s===1?'#38304b':'#414f92';
      else if(u<12) c=u===11?'#484677':v%4===0 && u>1 && u<9?'#8679c3':'#24244a';
      else if(s===3 && v>38) {
        const r=(v+Math.floor(t/2))%5;
        c=v===39?'#6265ad':r===1 && u<46 && (u%9)!==0?'#61dfc2':'#0d1430';
      } else if(s===3 && u>54) c=v%2 && u<57+k%4?'#8abdee':'#243660';
      else if(row%5<2 && u>=start && u<start+[22,14,29,19,13,6][k] && (u-start)%10!==9)
        c=colors[(k+Math.floor((u-start)/10))%5];
      if(t%10<5 && u===36 && v>=30 && v<34)c='#fcffff';
    }
    dot(u,v,c);
  }
  if(s===1)p.poly([[51,86],[111,85],[118,133],[58,139]],'#221831',0.42);
}

export function effects(p,t,s) {
  for(let i=0;i<3;i++) for(let j=0;j<10;j++){
    const a=(t+i*20+j)%60;
    p.px(47+Math.round(2*sin(a*2)+i*1.5),169-Math.floor(a/2),'#fff3df',0.26*sin(a/2));
  }
  for(const [x,y] of [[68,7],[87,12],[125,10],[139,4],[173,14],[196,10],[253,18],[266,9]])
    p.glow(x,y,8,8,'#ffb451',0.18+0.16*sin(t+x));
  for(let i=0;i<14;i++)p.rect(311+i*3,65+(i*7)%14,1,2,'#ffd793',0.45+0.45*sin(t+7*i));
  if(s===2)return;
  // Grade the composited layers equally so moving shadows stay consistent.
  const d=p.data;
  for(let y=0,i=0;y<240;y++)for(let x=0;x<360;x++,i+=4){
    const r=d[i],g=d[i+1],b=d[i+2];
    const sky=x>=303 && y<67 && r>78 || x>=303 && y<40;
    if(s===3){
      const lamp=Math.max(0,1-Math.hypot(x-34,y-122)/88);
      const blue=Math.max(0,1-Math.hypot(x-109,y-112)/130);
      d[i]=r*(sky?0.11:0.62+0.38*lamp);
      d[i+1]=g*(sky?0.22:0.73+0.27*lamp)+blue*14;
      d[i+2]=b*(sky?0.41:0.94)+blue*36;
    }else{
      const warm=s?0.11:0.21;
      const lamp=Math.max(0,1-Math.hypot(x-35,y-124)/85);
      d[i]=sky?Math.min(255,130+y*2.2+(r-96)*0.6+(s?0:35)):r*(1+warm-0.46*lamp)+7;
      d[i+1]=sky?g+10+y*0.85:g*(0.94-0.43*lamp);
      d[i+2]=sky?b*(0.9-y*0.007):b*(1-warm)+6;
    }
  }
  if(s===3)for(let k=0;k<19;k++)p.px(305+k*17%54,2+k*23%38,'#e6eaff',0.6+0.4*sin(t+k*5));
}
