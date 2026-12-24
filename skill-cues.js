// World-space skill telegraphs. t is seconds relative to impact, never wall time.
function SkillCues(c,quiet) {
  "use strict";
  const tau=2*Math.PI, unit=x=>Math.max(0,Math.min(1,x));
  function stroke(color,width){
    c.strokeStyle=color;c.lineWidth=width;c.stroke();
  }
  function arrow(x,y,a,hot){
    c.save();c.translate(x,y);c.rotate(a);
    c.beginPath();c.moveTo(9,0);c.lineTo(-7,-8);c.lineTo(-4,0);c.lineTo(-7,8);c.closePath();
    stroke("#651a26",3);c.fillStyle=hot?"#fffcd5":"#ff806b";c.fill();c.restore();
  }
  // The dotted part is the locked path. A single bright tip tracks cast progress.
  // Parameterize by travel time, including curved paths and wall-clamped dashes.
  function track(point,r,progress,steps=1){
    const u=unit(progress);
    function trace(until){
      const start=point(0);
      c.beginPath();c.moveTo(start.x,start.y);
      for(let i=1;i<steps*until;i++){
        const p=point(i/steps);c.lineTo(p.x,p.y);
      }
      const p=point(until);c.lineTo(p.x,p.y);
      return p;
    }
    function tip(v,hot){
      const p=point(v),q=point(Math.max(0,v-.02));
      arrow(p.x,p.y,Math.atan2(p.y-q.y,p.x-q.x),hot);
    }
    c.save();c.lineJoin="round";c.lineCap="round";
    trace(1);stroke("#9a203037",2*r);
    stroke("#48192a",6);stroke("#b93236",4);
    c.setLineDash([8,7]);stroke("#ff9581",2);c.setLineDash([]);
    if(u<.95)tip(1,false);
    if(u>0){
      trace(u);stroke("#ff7629",6);stroke("#fff195",3);tip(u,true);
    }
    c.restore();
  }
  function flight(q,a,len,r,u){
    const x=len*Math.cos(a),y=len*Math.sin(a);
    track(v=>({x:q.x+x*v,y:q.y+y*v}),r,u);
  }
  // Use the same closed outline for warning, hatching, countdown and impact.
  function paint(t,delay,x,y,w,h,clock){
    if(t>=0){
      c.globalAlpha*=unit(1-t/.31);
      c.fillStyle=quiet?"#ffb63a":t<.065?"#fff2a0":"#ff962a";
      c.fill();stroke("#ffe677",3);c.clip();
      return;
    }
    const u=unit(1+t/delay),hot=unit(1+t/.23);
    stroke("#581727",5);
    c.fillStyle="rgba(180,24,21,"+(.49+.25*u)+")";c.fill();
    stroke(hot?"#fff5bc":"#ff9853",2.5);c.clip();
    c.beginPath();
    for(let k=x-h;k<x+w;k+=18){c.moveTo(k,y);c.lineTo(k+h,y+h);}
    stroke("#ffb45d54",4);
    c.strokeStyle=c.fillStyle=hot?"#fffbce":"#ffcf82";c.lineWidth=2;
    clock(quiet?.54:u,hot);
  }
  function lane(q,a,len,r,t,delay,round=true){
    if(t>=.31)return;
    c.save();c.translate(q.x,q.y);c.rotate(a);c.lineJoin="round";
    c.beginPath();
    if(round){
      c.arc(len,0,r,-Math.PI/2,Math.PI/2);c.arc(0,0,r,Math.PI/2,Math.PI*1.5);
    }else c.rect(0,-r,len,r*2);
    c.closePath();
    paint(t,delay,-r,-r,len+2*r,r*2,(u,hot)=>{
      const gap=(r-3)*(1-u);
      c.save();c.fillStyle="rgba(255,107,38,"+(.17+.32*hot)+")";
      c.fillRect(-r,-r,len+2*r,r-gap);c.fillRect(-r,gap,len+2*r,r-gap);
      c.restore();
      for(const sign of [-1,1])c.fillRect(-r,sign*gap-1,len+2*r,2);
    });
    if(t>=0){
      const width=quiet?5:2+unit(1-t/.115)*12;
      c.fillStyle="#fffde0";c.fillRect(-r,-width/2,len+2*r,width);
      if(!quiet)for(let x=5,i=0;x<len;x+=42,i++){
        const y=(i%2?1:-1)*r*(.18+.65*t/.31);
        c.beginPath();c.moveTo(x-16,y);c.lineTo(x-4,y-3);c.lineTo(x+15,y);c.lineTo(x+4,y+2);c.fill();
        c.fillRect(x-6,-y+(i%3-1)*3,4,4);
      }
    }
    c.restore();
  }
  function area(q,r,t,delay,inner=0,angle=0,half=Math.PI){
    if(t>=.31)return;
    c.save();c.translate(q.x,q.y);c.rotate(angle);c.lineJoin="round";
    c.beginPath();
    if(half<Math.PI)c.moveTo(inner*Math.cos(half),-inner*Math.sin(half));
    c.arc(0,0,r,-half,half);
    if(inner){
      if(half===Math.PI)c.moveTo(-inner,0);
      c.arc(0,0,inner,half,-half,true);
    }
    c.closePath();
    paint(t,delay,-r,-r,r*2,r*2,u=>{
      c.beginPath();c.arc(0,0,inner+(r-inner)*(1-u),-half,half);c.stroke();
    });
    if(t>=0){
      c.beginPath();c.arc(0,0,r-3,-half,half);stroke("#fffde0",4);
    }
    c.restore();
  }
  // Full-field attacks retain their puzzle symbols and leave the sanctuary clear.
  function field(camera,canvas,t,delay,safe,r){
    if(t>=.31)return;
    const {x,y}=camera,{width:w,height:h}=canvas;
    c.save();c.beginPath();c.rect(x,y,w,h);
    if(safe){
      if(r){c.moveTo(safe.x+r,safe.y);c.arc(safe.x,safe.y,r,0,tau);}
      else c.rect(safe.x-safe.halfWidth,safe.y-safe.halfHeight,2*safe.halfWidth,2*safe.halfHeight);
    }
    c.clip("evenodd");
    c.globalAlpha*=t<0?.17+.13*unit(1+t/delay):.48*unit(1-t/.31);
    c.fillStyle=t<0?"#bd222a":"#fff397";c.fillRect(x,y,w,h);
    c.beginPath();
    for(let k=Math.floor((x-y-h)/36)*36;k<x+w-y;k+=36){
      c.moveTo(k+y,y);c.lineTo(k+y+h,y+h);
    }
    stroke("#ffad55",3);c.restore();
  }
  // A travelling front with an open passage, e.g. a tidal wave.
  function wave(start,dir,len,gap,r,u,world){
    for(const [lo,hi] of [[0,gap-r],[gap+r,world.width]]){
      const count=Math.ceil((hi-lo)/112);
      for(let i=0;i<count;i++)flight({x:lo+(i+.5)*(hi-lo)/count,y:start},dir*Math.PI/2,len,9,u);
    }
  }
  return {track,flight,lane,area,field,wave};
}
