// 水火照心 — collision tests and telegraphs use the same world coordinates.
var ThirdVolume = (function () {
  "use strict";
  const tau = 2*Math.PI;
  const clamp = (x,a,b)=>Math.max(a,Math.min(b,x));
  const distance = (a,b)=>Math.hypot(a.x-b.x,a.y-b.y);
  const point = p=>({x:p.x,y:p.y});
  const sheets = {};
  function prepare(){
    for(const key of ["actors","minions"]){
      if(sheets[key]) continue;
      const image=sheets[key]=new Image();
      image.src="./assets/pixel/boss-animation/volume3-"+key+".webp";
    }
  }
  const skills = [
    ["mirror","照影狮吼","入青镜",1.85,24],
    ["claw","碎玉连爪","离开爪印",.96,16],
    ["lotusFire","三昧真火","踩青莲",1.85,26],
    ["lance","火尖枪","横移",1.28,21],
    ["tide","黑水翻江","穿双灯",1.22,23],
    ["eddy","沉舟暗涡","向外跑",1.72,22]
  ];
  function create(s,api){
    prepare();
    const {ctx,canvas,quiet,burst,hurt,chime,face}=api;
    const {player:p,camera,world}=s;
    const row=s.chapter-10;
    const {ring,disc,path,spark,flame,seal,sprite}=campaignArt(s,api);
    const color=["#ffdf83","#ff8c34","#78eeff"][row];
    let boss,fx;
    function spawn(e){boss=e;}
    function defeat(){
      fx=null;
      if(!quiet)for(let i=0;i<25;i++)burst(boss.x,boss.y-55,color,180);
    }
    function cast(){
      const index=row*2+boss.skillIndex%2;
      const [kind,name,hint,delay,damage]=skills[index];
      const hard=boss.hp<=boss.maxHp/2;
      const alternate=boss.skillIndex%4>=2;
      boss.skillIndex++;
      face(boss,p.x-boss.x,p.y-boss.y);
      boss.moving=false;
      const f=fx={kind,name,hint,delay,damage,hard,owner:boss,age:0,warning:delay,
        target:point(p),marks:[],end:delay+.48};
      boss.cast={kind,name,duration:delay,remaining:delay};
      s.bossEffects=[f];s.hudNext=0;
      // A safe tile is always within walking distance, even in a corner.
      const dx=p.x<world.width/2?1:-1,dy=p.y<world.height/2?1:-1;
      if(kind==="mirror"||kind==="lotusFire"){
        f.radius=(hard?49:58)/s.bossScale;
        f.safe={x:p.x+dx*104,y:p.y+dy*(alternate?65:-15)};
        f.safe.y=clamp(f.safe.y,86,world.height-45);
        if(kind==="mirror"){
          if(alternate)f.safe={x:p.x+dx*9,y:p.y+dy*118};
          f.decoy=alternate?{x:p.x+dx*104,y:p.y}:{x:p.x,y:p.y+dy*118};
          s.paths?.objective(f.safe,p);
          s.paths?.objective(f.decoy,p,f.safe);
        }else s.paths?.objective(f.safe,p);
      }else if(kind==="claw"){
        f.radius=57*s.bossScale;f.count=hard?4:3;
        f.end=delay+(f.count-1)*.72+.42;
      }else if(kind==="lance"){
        f.angle=Math.atan2(p.y-boss.y,p.x-boss.x);
        f.width=31*s.bossScale;
        f.angles=[f.angle];
        if(hard)f.angles.push(f.angle-.84,f.angle+.84);
        const len=Math.hypot(world.width,world.height);
        f.rays=f.angles.map(a=>({a,reach:s.wall ? s.wall.length(boss,a,len,f.width) : len}));
      }else if(kind==="tide"){
        f.gap=p.x+dx*(hard?112:94);f.radius=(hard?53:66)/s.bossScale;
        if(s.paths)f.gap=s.paths.opening(f.gap,p);
        f.dir=p.y<world.height/2?-1:1;
        f.start=p.y-f.dir*174;f.y=f.start;
        f.end=delay+1.94;
        f.front=s.wall?.front(f.start,f.dir,304*(f.end-delay),world.width);
      }else{
        f.radius=(hard?105:90)*s.bossScale;
      }
      chime([[262,392,523],[392,494,659],[196,147,110]][row],.36);
    }
    function strike(mark,inside){
      if(mark.fired)return;
      mark.fired=true;
      if(inside)hurt(fx.damage,true,false,false,fx);
      chime([147,98],.16,.035);
    }
    function tick(dt){
      const f=fx;
      f.age+=dt;
      const t=f.age-f.delay;
      boss.cast.remaining=f.warning=Math.max(0,-t);
      if(f.kind==="lotusFire"&&!f.fired&&!f.shield&&distance(p,f.safe)<=f.radius){
        f.shield=true;
        api.popup("青莲护身",p.x,p.y-85,"#95ffec");
        chime([784,988,1318],.32);
      }
      if(f.kind==="claw"){
        if(f.marks.length<f.count && f.age>=.72*f.marks.length){
          f.marks.push({...point(p),time:f.age+f.delay});
        }
        for(const mark of f.marks)if(f.age>=mark.time)strike(mark,distance(p,mark)<=f.radius && !s.wall?.blocks(mark,p));
      }else if(f.kind==="tide"){
        f.y=f.start+Math.max(0,t)*f.dir*304;
        if(t>=0&&Math.abs(p.y-f.y)<=26&&Math.abs(p.x-f.gap)>f.radius && (!f.front||f.front.covers(p)))strike(f,true);
      }else if(f.kind==="eddy"){
        const d=distance(f.target,p);
        if(t<0&&!s.dash&&d>0&&d<226&&!s.wall?.blocks(f.target,p)){
          const pull=Math.min(1,dt*38/d);
          const x=p.x,y=p.y;
          p.x+=(f.target.x-p.x)*pull;p.y+=(f.target.y-p.y)*pull;
          s.paths?.slide(p,x,y);
        }
        if(t>=0)strike(f,d<=f.radius && !s.wall?.blocks(f.target,p));
      }else if(t>=0){
        if(f.kind==="lance"){
          const dx=p.x-boss.x,dy=p.y-boss.y;
          strike(f,!s.wall?.blocks(boss,p) && f.rays.some(({a,reach})=>{
            const along=dx*Math.cos(a)+dy*Math.sin(a);
            return along>=0 && along<=reach && Math.abs(dy*Math.cos(a)-dx*Math.sin(a))<=f.width;
          }));
        }else strike(f,!f.shield&&distance(p,f.safe)>f.radius);
      }
      if(f.age>=f.end){
        boss.skillTimer=api.recovery(boss, 3.85);
        boss.attack=Math.max(.5,boss.attack);
        boss.cast=null;fx=null;s.bossEffects=[];s.hudNext=0;
      }
    }
    function update(dt){
      if(!boss||boss.dead||s.bossDefeated)return;
      if(s.fury?.active || s.eliteCall?.gate)return;
      if(fx)tick(dt);
      else if((boss.skillTimer-=dt)<=0 && !s.doomSeal && !s.wall?.blocks(boss,p)){cast();tick(0);}
    }
    function label(){
      if(!fx)return boss&&boss.hp<=boss.maxHp/2?"狂暴":"";
      return fx.name+" · "+(fx.shield?"青莲护身":fx.hint)+(fx.warning>0?" "+fx.warning.toFixed(1):"");
    }
    function sanctuary(f,t,progress){
      const fire=f.kind==="lotusFire",a=quiet?0:f.age;
      const q=f.shield?p:f.safe,r=f.radius;
      if(!f.shield)cue.field(camera,canvas,t,f.delay,q,r);
      if(fire){
        for(let j=0;j<24;j++){
          const angle=j*tau/24+a*.34;
          const d=r+30+Math.max(0,-t)*95;
          const h=(t>=0?75:28)+14*Math.sin(a*8+j*2);
          flame(q.x+Math.cos(angle)*d,q.y+Math.sin(angle)*d,h,j%2===0);
        }
      }else{
        const bad=f.decoy;
        disc(bad.x,bad.y,r,r,"#632637c9");ring(bad.x,bad.y,r,"#ff955b",4);
        const img=sheets.actors;
        if(img.naturalWidth)ctx.drawImage(img,669,0,229,178,bad.x-46,bad.y-36,92,72);
        for(let i=0;i<3;i++){
          const d=((a*.8+i/3)%1)*210;
          ring(boss.x,boss.y-42,10+d,"#ffe88b88",4);
        }
      }
      if(f.shield){
        disc(q.x,q.y-32,47,55,"#52fada42");
        ring(q.x,q.y-32,53,"#aaffef",3);
      }else{
        disc(q.x,q.y,r,r,"#093c4dda");seal(q,r,progress,"#63fff3");
      }
      if(fire){
        for(let i=0;i<9;i++){
          ctx.save();ctx.translate(q.x,q.y);ctx.rotate(tau*i/9+a*.55);
          path([0,0,-9,-18,0,-40,9,-18],"#59dfc1");
          path([0,0,-4,-17,0,-36,4,-17],"#d9fff1");ctx.restore();
        }
        disc(q.x,q.y,9,9,"#ffe17d");
      }else{
        disc(q.x,q.y,30,30,"#e9ffef");disc(q.x+10,q.y-7,26,26,"#195464");
        spark(q.x+12,q.y-4,8,"#80fffd");
      }
      for(let i=0;i<10;i++){
        const angle=i*tau/10+a;
        spark(q.x+r*Math.cos(angle),q.y+r*Math.sin(angle),4,"#fff4ae");
      }
    }
    function claws(f){
      for(const m of f.marks){
        const t=f.age-m.time;
        if(t>.4)continue;
        ctx.save();ctx.translate(m.x,m.y);ctx.rotate(.57);
        ctx.globalAlpha=t<0?1:1-t/.4;
        cue.area({x:0,y:0},f.radius,t,f.delay);
        ctx.beginPath();ctx.arc(0,0,f.radius,0,tau);ctx.clip();
        for(let i=-1;i<2;i++){
          const x=i*22,h=t<0?31:f.radius*.82;
          if(t>=0)path([x,-h,x+6,-16,x+2,23,x-9,h],"#773130",10);
          path([x-2,-h,x+7,-16,x+4,23,x-9,h,x-4,15],t<0?"#ffce76":"#fff9ca");
          if(t>=0)spark(x,h,10,"#ff934a");
        }
        ctx.restore();
      }
    }
    function spears(f,t){
      for(const {a,reach} of f.rays){
        cue.lane(boss,a,reach,f.width,t,f.delay,false);
        BossPixels.seam(ctx,boss,a,reach,f.width,t,"fire",quiet);
      }
    }
    function wave(f,t){
      if(t<0)cue.wave(f.start,f.dir,304*(f.end-f.delay),f.gap,f.radius,1+t/f.delay,world);
      for(const sign of [-1,1]){
        const x=f.gap+sign*f.radius;
        ctx.save();ctx.translate(x,f.y);ctx.scale(sign,f.dir);
        const w=sign>0?camera.x+canvas.width-x:x-camera.x;
        ctx.fillStyle=t<0?"#45aff657":"#1162bfc4";ctx.fillRect(0,-26,w,52);
        const phase=quiet?0:f.age*7;
        for(let i=0;i<w;i+=12){
          const y=12+7*Math.sin(phase+i*.057);
          disc(i,y,10,7,"#cbffff");disc(i,y-6,10,8,"#36c6ed");
          if(i%48===0)spark(i,y+10,4,"#f6ffff");
        }
        ctx.restore();
        const y=f.y;
        path([x,y-47,x,y+30],"#633924",5);
        disc(x,y-27,13,17,"#ee521c");disc(x,y-27,9,15,"#ffcc57");
        for(const d of [-16,16])path([x-10,y-27+d,x+10,y-27+d],"#5d3032",5);
        spark(x,y-27,6,"#fff6bc");
      }
      if(t<0){
        ctx.fillStyle="#66ffe81c";ctx.fillRect(f.gap-f.radius,camera.y,f.radius*2,canvas.height);
        for(const sign of [-1,1]){
          const x=f.gap+sign*f.radius;
          path([x,camera.y,x,camera.y+canvas.height],"#aaffefa8",2);
        }
      }
    }
    function whirlpool(f,t){
      const q=f.target;
      cue.area(q,f.radius,t,f.delay);
      ctx.save();ctx.beginPath();ctx.arc(q.x,q.y,f.radius,0,tau);ctx.clip();
      const a=quiet?0:f.age*4;
      if(t>=0)disc(q.x,q.y,f.radius,f.radius,"#123261aa");
      for(let j=0;j<4;j++){
        const points=[];
        for(let i=0;i<=25;i++){
          const r=8+i*(f.radius-8)/25;
          const angle=a+tau*j/4+i*.112;
          points.push(q.x+r*Math.cos(angle),q.y+r*Math.sin(angle));
        }
        if(t>=0)path(points,"#188eae",19);
        path(points,t>=0?"#ecfcff":"#72cbf2",t>=0?6:4);
        for(let i=16;i<=46;i+=6){
          ctx.fillStyle=i%4?"#bfffff":"#52dbe7";
          ctx.fillRect(points[i]-3,points[i+1]-3,5,6);
        }
        spark(points[50],points[51],6,"#e2ffff");
      }
      if(t>0)ring(q.x,q.y,quiet?42:12+150*t,"#8beeff",7);
      ctx.restore();
    }
    let cue;
    function draw(){
      cue ??= SkillCues(ctx,quiet,.48);
      if(!fx)return;
      const t=fx.age-fx.delay, progress=1-fx.warning/fx.delay;
      ctx.save();ctx.translate(-camera.x,-camera.y);
      ctx.globalAlpha=clamp((fx.end-fx.age)*4,0,1);
      switch(fx.kind){
        case "mirror":case "lotusFire":sanctuary(fx,t,progress);break;
        case "claw":claws(fx);break;
        case "lance":spears(fx,t);break;
        case "tide":fx.front?.clip(ctx);wave(fx,t);break;
        case "eddy":whirlpool(fx,t);break;
      }
      ctx.restore();
    }
    // Source rectangles with a separate foot pivot so capes and weapons never shift the actor.
    const rulers=[
      [[0,0,314,389,140],[317,0,305,389,454],[627,0,320,389,787],[951,0,303,389,1101]],
      [[0,416,308,373,144],[309,416,321,373,449],[632,416,312,373,786],[948,416,304,373,1099]],
      [[0,804,309,432,132],[311,804,314,432,448],[630,804,311,432,789],[950,804,291,432,1101]]
    ];
    const minions=[
      [[40,28,255,375,147],[355,28,255,375,466],[679,28,238,375,789],[975,28,247,375,1094]],
      [[22,440,256,370,149],[331,440,264,370,462],[658,440,232,370,791],[1008,440,216,370,1103]],
      [[8,870,282,361,157],[317,870,289,361,465],[639,870,286,361,793],[971,870,278,361,1100]]
    ];
    function bossHeight(){return [155,129,161][row];}
    function actor(e){
      sprite(e,e.boss?sheets.actors:sheets.minions,(e.boss?rulers:minions)[row],
        e.boss?bossHeight():[64,58,60][row],color);
    }
    function scenery(){
      if(s.stage===1||s.stage===2){
        ctx.fillStyle=color+(s.stage===1?"0e":"18");
        ctx.fillRect(0,0,canvas.width,canvas.height);
      }
    }
    function shadow(){
      if(row!==2||quiet||s.sceneArt)return;
      const x=p.x-camera.x,y=p.y-camera.y;
      for(let i=0;i<2;i++){
        const k=(s.time+i*.7)%1.4/1.4;
        ctx.save();ctx.translate(x,y);ctx.scale(1,.32);ctx.globalAlpha=(1-k)*.6;
        ring(0,0,17+40*k,"#adffff",2);ctx.restore();
      }
    }
    return {spawn,defeat,update,control:()=>!!fx,label,bossHeight,actor,draw,scenery,shadow};
  }
  return {create,prepare};
})();
