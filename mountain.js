// 五行山 · 秋日封印石庭与战斗特效。
var MountainArt = (function(){
  "use strict";
  const TAU=Math.PI*2, sat=x=>Math.max(0,Math.min(1,x));
  function path(c,pts,fill,line,w=1){
    c.beginPath();
    for(let i=0;i<pts.length;i+=2) i?c.lineTo(pts[i],pts[i+1]):c.moveTo(pts[0],pts[1]);
    if(fill){c.closePath();c.fillStyle=fill;c.fill();}
    if(line){c.lineWidth=w;c.strokeStyle=line;c.stroke();}
  }
  function ring(c,r,color,w=1,from=0,to=TAU){
    c.beginPath();c.arc(0,0,r,from,to);c.strokeStyle=color;c.lineWidth=w;c.stroke();
  }
  function light(c,x,y,r,color){
    const g=c.createRadialGradient(x,y,0,x,y,r);g.addColorStop(0,color);g.addColorStop(1,color.slice(0,7)+"00");
    c.fillStyle=g;c.fillRect(x-r,y-r,r*2,r*2);
  }
  function monk(s,c,frame,quiet,sheet){
    const p=s.player,death=s.bossDeaths[0];
    c.save();
    if(p.moving && s.sceneArt.wet && s.sceneArt.wet(p)){
      c.save();c.translate(0,5);GorgeArt.ripple(c,s.time,quiet);c.restore();
    }
    if(death){
      const progress=sat(death.deathTime/.6);
      light(c,0,-30,79,"#ffd46180");
      c.save();c.translate(0,-32);ring(c,42,"#ffdc8f",2);ring(c,47,"#fff3aa88");c.restore();
      c.translate(0,quiet?0:4*Math.sin(progress*Math.PI));
    }else if(s.dash&&!quiet){
      // Only the cloud trail leans into the dash, never the monk.
      c.save();c.translate(0,4);c.rotate(s.dash.x*.20);
      for(let i=0;i<3;i++){
        c.save();c.translate(-s.dash.x*(15+i*12),-s.dash.y*18+6-i*3);
        c.scale(1,.38);ring(c,18-i*3,"#9ff9de",4,1,5);c.restore();
      }
      c.restore();
    }
    if(!StaffArt.draw(s,c,sheet,quiet,frame)){
      if(!death&&!s.dash&&s.hurtTimer>.29&&!quiet)c.rotate(-.13);
      frame(death?{facing:0,frame:0}:p);
    }
    c.restore();
  }
  function hit(c,s,e){
    const age=s.time-e.flash;
    if(!(age>=0&&age<.14))return;
    const life=1-age/.14;
    c.save();c.translate(e.x-s.camera.x,e.y-s.camera.y-(e.boss?68:29));
    c.globalAlpha=life;light(c,0,0,47,"#ffdc80dc");
    c.rotate(e.flash*37);
    for(let i=0;i<8;i++){
      c.rotate(TAU/8);const len=(i%2?31:17)*(1.55-life);
      path(c,[1,-1,7,-4,len,0,7,3,0,0],i%2?"#fffadc":"#ffc136");
    }
    c.restore();
  }
  function phase(e){return e.hardPhase!=null?e.hardPhase+1:e.hp>e.maxHp*2/3?1:e.hp>e.maxHp/3?2:3;}
  function vajra(c,s,e,quiet){
    const dead=e.bossDeath,level=dead?3:phase(e);
    const t=quiet?0:s.time,dt=dead?e.deathTime/e.deathDuration:0;
    const entering=!dead&&s.bossBannerRemaining>1.4;
    const col=dead?"#ffda82":level===3?"#ff3f3a":level===2?"#ff8941":"#ffcb65";
    c.save();
    const burst=dead?sat(dt*1.65):entering?1-(s.bossBannerRemaining-1.4)/.95:0;
    c.globalAlpha=dead?1-dt:.86;
    c.translate(0,-85);
    light(c,0,0,level===3?163:133,col+"94");
    c.rotate((dead&&!quiet?dt*2:t*.14));
    const r=82+(dead&&!quiet?burst*66:0);
    ring(c,r,"#4f163888",6);ring(c,r,col,2);ring(c,r+7,col+"a2",1.5);
    for(let i=0;i<12;i++){
      c.rotate(TAU/12);
      if(level>=2&&i%3===0)continue;
      path(c,[r-6,0,r+4,-6,r+15,0,r+4,6],col,"#792636",2);
      path(c,[r+1,0,r+4,-2,r+9,0,r+4,2],"#fff6bd");
    }
    c.restore();
    if((entering||dead)&&!quiet){
      c.save();c.globalAlpha=quiet?.35:1-burst;
      c.scale(1,.37);ring(c,40+burst*132,col,6);ring(c,51+burst*132,"#fff7c4",2);c.restore();
    }
    if(level>=2||entering){
      for(let i=0;i<level*5;i++){
        const a=TAU*i/(level*5)+t*.53,rad=98+Math.sin(i*41+t)*15;
        c.save();c.globalAlpha=1-dt;
        c.translate(Math.cos(a)*(rad+dt*116),-75+Math.sin(a)*78+12*Math.sin(t*2+i)-dt*94);
        c.rotate(a+t);const k=1+.47*Math.sin(i*3.2+t);c.scale(k,k);
        path(c,[-4,-7,4,-5,6,1,1,8,-5,4],"#512336",col,2);
        path(c,[-4,-7,4,-5,0,0,-5,4],dead?"#ffffcb":col);c.restore();
      }
    }
    if(dead){
      c.save();c.globalAlpha=1-dt;c.translate(0,-75);
      for(let i=0;i<9;i++){
        c.rotate(TAU/9);
        path(c,[-4,0,0,-210*burst,6,0],"#ffdf8d94");
      }
      light(c,0,0,96,"#fff4b8ee");c.restore();
    }
  }
  function gate(c,s,g,quiet){
    const u=sat(1-g.left/1.4);
    c.save();c.translate(g.x-s.camera.x,g.y-s.camera.y);
    light(c,0,-26,85,"#ad1fc6aa");
    for(let i=0;i<13;i++){
      const f=(i*.38+(quiet?0:u))%1;
      c.fillStyle=i%2?"#ff728d":"#ec8aff";
      c.fillRect(Math.floor(Math.cos(i*19)*40),-f*97,3,8);
    }
    c.scale(1,.62);c.beginPath();c.arc(0,0,56,0,TAU);c.fillStyle="#460f36ce";c.fill();
    ring(c,55,"#ff4b76",4);ring(c,47,"#ffabed",2);ring(c,6+36*(1-u),"#ffb5e9",4);
    if(!quiet)c.rotate(-u*1.6);
    for(let i=0;i<8;i++){
      c.rotate(TAU/8);path(c,[44,0,55,-8,69,-4,55,8],"#ff3962","#64143e",2);
    }
    c.restore();
  }
  return Object.assign({monk,hit,vajra,phase,gate},MountainMap);
})();
