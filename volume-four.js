// 第四卷 · 斗法西行. All spells use world positions, including during camera movement.
var FourthVolume=(function(){
  "use strict";
  const tau=Math.PI*2;
  const pos=q=>({x:q.x,y:q.y});
  const dist=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y);
  const clamp=(v,lo,hi)=>Math.max(lo,Math.min(hi,v));
  const mix=(a,b,t)=>a+(b-a)*t;
  const sheets={};
  function prepare(id){
    for(const key of ["mob",id===13?"trio":"lords"]){
      if(sheets[key])continue;
      const img=sheets[key]=new Image();
      img.src="./assets/pixel/boss-animation/volume4-"+key+".webp";
    }
  }
  const names=["虎力大仙","鹿力大仙","羊力大仙"];
  const spells={
    skyBolt:["三叠雷","避雷印",1.07,17],
    blades:["鹿角风刃","离开扇面",1.55,23],
    pot:["油锅试法","站入青环",1.48,21],
    rain:["求雨阵","踩亮双符",3.1,25],
    fracture:["冰河十字","斜移",1.37,22],
    hammer:["莲花锤","躲回震",1.4,23],
    hoop:["金刚琢","走缺口",1.95,25],
    rush:["铁角冲阵","侧闪",1.35,24]
  };
  const colors=["#dbb5ff","#94ffb3","#ffc173","#a6f3ff","#ffde72"];
  function create(s,api){
    const {chapter:id,player:p,world,camera}=s;
    const {ctx,canvas,quiet,face,popup,hurt,burst,chime}=api;
    const {ring,disc,path,spark,flame,seal,sprite}=campaignArt(s,api);
    prepare(id);
    let boss,fx,phase=0,stun=0;
    const hue=()=>colors[id===13?phase:id-11];
    function spray(q,count){
      if(!quiet)for(let i=0;i<count;i++)burst(q.x,q.y-40,hue(),154);
    }
    function spawn(e){
      boss=e;
      if(id===13)e.type=names[0];
    }
    function clear(){
      fx=null;boss.cast=null;s.bossEffects=[];s.hudNext=0;
    }
    function defeat(){clear();stun=0;spray(boss,22);}
    // A handoff preserves HP, formation counter, projectiles and the one kill reward.
    function handoff(next){
      clear();phase=next;boss.type=names[next];boss.skillIndex=0;
      api.bossMusic?.(next + 1);
      boss.skillTimer=1;boss.attack=1.3;boss.actionRemaining=0;
      spray(boss,20);popup(names[next]+" 接阵",p.x,p.y-100,hue());
      chime([392,523,784],.33);
    }
    function cast(){
      const hard=boss.hp<=boss.maxHp/2;
      const first=boss.skillIndex%2===0;
      const kind=id===13?(first?["skyBolt","blades","pot"][phase]:"rain"):
        id===14?(first?"fracture":"hammer"):(first?"hoop":"rush");
      const [name,hint,delay,damage]=spells[kind];
      const dir=p.x<world.width/2?1:-1,side=p.y<world.height/2?1:-1;
      const f=fx={kind,name,hint,delay,damage,hard,age:0,owner:boss,origin:pos(boss),
        target:pos(p),warning:delay,end:delay+.48,marks:[]};
      boss.skillIndex++;boss.moving=false;face(boss,p.x-boss.x,p.y-boss.y);
      const aim=Math.atan2(p.y-boss.y,p.x-boss.x);
      if(kind==="rain"){
        // Either seal is reachable first on foot. Never put a seal behind the world edge.
        f.marks=[{x:p.x+dir*102,y:p.y},{x:p.x,y:p.y+side*102}];
        s.paths?.objective(f.marks[0],p);
        s.paths?.objective(f.marks[1],p,f.marks[0]);
        f.radius=42/s.bossScale;
      }else if(kind==="skyBolt"){
        f.radius=61*s.bossScale;f.end=delay+1.6+.38;
      }else if(kind==="blades"){
        f.angle=aim;f.spread=.48;f.reach=306*s.bossScale;
      }else if(kind==="pot"){
        f.radius=74*s.bossScale;f.outer=164/s.bossScale;
      }else if(kind==="hammer"){
        f.radius=(hard?94:79)*s.bossScale;
        f.outer=f.radius+103*s.bossScale;f.echo=delay+(hard?1.04:1.23);
        f.end=f.echo+.48;
      }else if(kind==="fracture"){
        f.width=(hard?43:34)*s.bossScale;
        f.angle=boss.skillIndex%4===3?tau/8:0;
        const len=Math.hypot(world.width,world.height);
        f.axes=[f.angle,f.angle+Math.PI/2].map(a=>s.wall?.span(f.target,a,len,f.width) || {back:len,front:len});
        if(f.angle)f.hint="直移";
      }else if(kind==="hoop"){
        // Escape through the marked sector before the ring snaps closed.
        f.angle=Math.atan2(side,dir);
        f.spread=hard?.42:.64;
        f.radius=(hard?112:96)*s.bossScale;
        f.outer=f.radius+75*s.bossScale;
      }else if(kind==="rush"){
        f.width=46*s.bossScale;
        const x=clamp(p.x+Math.cos(aim)*128,48,world.width-48);
        const y=clamp(p.y+Math.sin(aim)*128,86,world.height-48);
        const dx=x-f.origin.x,dy=y-f.origin.y;
        const k=s.wall?.reach(f.origin,dx,dy,f.width)??1;
        f.to={x:f.origin.x+k*dx,y:f.origin.y+k*dy};
        f.travel=clamp(dist(f.origin,f.to)/620,.25,.88);
        f.back=delay+f.travel+.88;
        f.end=(hard?f.back:delay)+f.travel+.23;
      }
      boss.cast={kind,name,duration:delay,remaining:delay};
      s.bossEffects=[f];s.hudNext=0;
      chime([[330,494,659],[587,880],[247,196]][id-13],.3);
    }
    function impact(mark,inside){
      if(mark.fired)return;
      mark.fired=true;
      if(inside)hurt(fx.damage,true,false,false,fx);
      chime([147,98],.2,.032);
    }
    function charge(f,t){
      if(t<0)return;
      const returning=f.hard&&f.age>=f.back;
      const a=returning?f.to:f.origin,b=returning?f.origin:f.to;
      const u=clamp((f.age-(returning?f.back:f.delay))/f.travel,0,1);
      const x=mix(a.x,b.x,u),y=mix(a.y,b.y,u);
      if(boss.x===x&&boss.y===y)return;
      face(boss,x-boss.x,y-boss.y);
      boss.walkDistance+=Math.hypot(x-boss.x,y-boss.y);boss.moving=true;
      boss.x=x;boss.y=y;
      if(dist(p,boss)<=f.width && !s.wall?.blocks(boss,p))impact(a,true);
    }
    function tick(dt){
      const f=fx;f.age+=dt;
      const t=f.age-f.delay;
      f.warning=boss.cast.remaining=Math.max(0,-t);
      const d=dist(f.target,p),x=p.x-f.target.x,y=p.y-f.target.y;
      if(f.kind==="rain"){
        if(!f.fired&&!f.broken){
          for(const m of f.marks)if(!m.lit&&dist(m,p)<=f.radius){
            m.lit=true;chime([659,988],.2);spray(m,6);
          }
          if(f.marks.every(m=>m.lit)){
            f.broken=true;stun=2.4;f.end=f.age+.46;
            s.hudNext=0;popup("求雨成功 · 破阵",p.x,p.y-95,"#91fff2");spray(boss,14);
          }else if(t>=0)impact(f,true);
        }
      }else if(f.kind==="skyBolt"){
        if(f.marks.length<3&&f.age>=f.marks.length*.8)f.marks.push({...pos(p),at:f.age+f.delay});
        for(const m of f.marks)if(f.age>=m.at)impact(m,dist(p,m)<=f.radius && !s.wall?.blocks(m,p));
      }else if(f.kind==="rush"){
        charge(f,t);
      }else if(t>=0){
        if(f.kind==="blades"){
          const r=dist(p,boss),dot=(p.x-boss.x)*Math.cos(f.angle)+(p.y-boss.y)*Math.sin(f.angle);
          impact(f,r<=f.reach&&dot>=r*Math.cos(f.spread)&&!s.wall?.blocks(boss,p));
        }else if(f.kind==="fracture"){
          const u=Math.cos(f.angle),v=Math.sin(f.angle);
          const within=(along,side,axis)=>Math.abs(side)<=f.width && along>=-axis.back && along<=axis.front;
          impact(f,!s.wall?.blocks(f.target,p) && (within(x*u+y*v,y*u-x*v,f.axes[0]) ||
            within(y*u-x*v,x*u+y*v,f.axes[1])));
        }else if(f.kind==="pot"){
          impact(f,d<f.radius||d>f.outer);
        }else if(f.kind==="hoop"){
          const through=x*Math.cos(f.angle)+y*Math.sin(f.angle)>=d*Math.cos(f.spread);
          impact(f,d<f.radius||(!through&&d<f.outer));
        }else{
          impact(f,d<=f.radius && !s.wall?.blocks(f.target,p));
          if(f.age>=f.echo)impact(f.target,d>f.radius&&d<=f.outer&&!s.wall?.blocks(f.target,p));
        }
      }
      if(f.age>=f.end){
        boss.skillTimer=api.recovery(boss, 3.65);boss.attack=Math.max(.6,boss.attack);
        clear();
      }
    }
    function nextPhase(){return boss.hp<=boss.maxHp/3?2:boss.hp<=boss.maxHp*2/3?1:0;}
    function changing(){return id===13 && nextPhase()>phase;}
    function update(dt){
      if(!boss||boss.dead||s.bossDefeated||s.fury?.active)return;
      if(changing()){handoff(nextPhase());return;}
      stun=Math.max(0,stun-dt);
      if(s.eliteCall && s.eliteCall.gate)return;
      if(fx)tick(dt);
      else if(stun<=0&&(boss.skillTimer-=dt)<=0 && !s.doomSeal && !s.wall?.blocks(boss,p)){cast();tick(0);}
    }
    function label(){
      if(stun>0)return "破阵 · 停手 "+stun.toFixed(1);
      if(!fx)return id!==13&&boss.hp<=boss.maxHp/2?"狂暴":"";
      let hint=fx.hint,time=fx.warning;
      if(fx.echo&&fx.fired){hint="回内圈";time=fx.echo-fx.age;}
      if(fx.kind==="rain")hint="踩符 "+fx.marks.filter(m=>m.lit).length+"/2";
      if(fx.kind==="rush"&&fx.hard&&fx.age>fx.delay+fx.travel){hint="回冲";time=fx.back-fx.age;}
      return fx.name+" · "+hint+(time>0?" "+time.toFixed(1):"");
    }
    // Warnings and impact geometry share each spell's locked world coordinates.
    function bolts(f){
      for(const m of f.marks){
        const t=f.age-m.at;
        if(t>.36)continue;
        cue.area(m,f.radius,t,f.delay);
        BossPixels.bolt(ctx,m.x,m.y,m.at,t,quiet);
        for(let j=0;j<5;j++){
          const a=tau*j/5+(quiet?0:t*2),d=f.radius*(t<0 ? .55:.76);
          spark(m.x+Math.cos(a)*d,m.y+Math.sin(a)*d,t<0?5:10,"#e4c6ff");
        }
      }
    }
    function rain(f,t){
      const a=quiet?0:f.age;
      if(!f.broken)cue.field(camera,canvas,t,f.delay);
      const [m,n]=f.marks;
      path([m.x,m.y,n.x,n.y],"#95fffbb0",3);
      for(const q of f.marks){
        const col=q.lit?"#65ffd5":"#ffda61";
        disc(q.x,q.y,f.radius,f.radius,"#181e3bca");
        seal(q,f.radius,q.lit?1:Math.min(1,f.age/f.delay),col);
        ctx.save();ctx.translate(q.x,q.y);
        if(q.lit)path([-17,0,-6,13,18,-14],"#bfffe5",6);
        else{
          ctx.rotate(.09*Math.sin(a*5));ctx.fillStyle="#ffdc77";ctx.fillRect(-14,-26,28,52);
          ctx.fillStyle="#a02a26";ctx.font="bold 21px serif";ctx.textAlign="center";ctx.fillText("雨",0,6);
          path([-9,13,9,13],"#b75524",3);spark(0,-27,6,"#fff9ac");
        }
        ctx.restore();
      }
      if(f.broken||stun>0){
        for(let j=0;j<6;j++){
          const angle=j*tau/6+a*3;
          spark(boss.x+Math.cos(angle)*43,boss.y-151+Math.sin(angle)*9,7,"#fff485");
        }
      }else if(t>=0)BossPixels.bolt(ctx,p.x,p.y,1,t,quiet);
    }
    function fan(f,t){
      cue.area(boss,f.reach,t,f.delay,0,f.angle,f.spread);
      if(t<0||t>=.4)return;
      // All gusts are already at their final radii when the sector hits.
      ctx.save();ctx.translate(boss.x,boss.y);ctx.rotate(f.angle);
      ctx.globalAlpha*=clamp((.4-t)*6,0,1);
      ctx.beginPath();ctx.moveTo(0,0);ctx.arc(0,0,f.reach,-f.spread,f.spread);ctx.clip();
      for(let i=0;i<5;i++){
        const r=f.reach*(.23+i*.17),side=i%2?1:-1;
        const flicker=quiet?0:Math.sin(i*4+t*12)*.045;
        const rim=[],core=[],trail=[],light=[];
        for(let j=0;j<=16;j++){
          const u=j/16,a=side*(u-.55)*f.spread*1.78+flicker;
          const arc=Math.sin(u*tau/2),width=arc*(10+2*i);
          const d=r+(arc-.64)*(.15*r+21)+13*(u-.5);
          const x=Math.cos(a),y=Math.sin(a);
          rim.push(x*d,y*d);core.push(x*(d-width*.18),y*(d-width*.18));
          trail.unshift(x*(d-width),y*(d-width));
          light.unshift(x*(d-width*.46),y*(d-width*.46));
          if(j%2===1){
            ctx.fillStyle=j%4===1?"#9cffc1":"#fff3aa";
            const dist=d-width-10-7*Math.sin(j+i);
            ctx.fillRect(x*dist,y*dist,5,4);
          }
        }
        const blade=rim.concat(trail);
        path(blade,"#16453e",5);path(blade,"#69dd89");path(core.concat(light),"#faffda");
      }
      ctx.restore();
    }
    function hammer(f,t){
      const q=f.target;
      const outer=f.outer,r=f.radius;
      const echo=t>=0,progress=clamp(f.age/f.delay,0,1);
      cue.area(q,r,t,f.delay);
      if(echo)cue.area(q,outer,f.age-f.echo,f.echo-f.delay,r);
      ctx.save();ctx.translate(q.x,q.y);
      if(!echo){
        ctx.save();ctx.translate(0,-(quiet?45:108*(1-progress)));ctx.rotate(-.58);
        path([0,4,0,-90],"#66242a",11);path([0,4,0,-90],"#ffe57b",5);
        BossPixels.draw(ctx,"hammer",0,0,72);
        ctx.restore();
      }else{
        if(f.age>=f.echo){
          const time=f.age-f.echo;
          ctx.save();ctx.globalAlpha*=clamp((.46-time)*5,0,1);
          for(let i=0;i<23;i++){
            const a=tau*i/23,mid=(r+outer)/2;
            const h=(outer-r)*(.48+.21*Math.sin(i*3.7)**2);
            BossPixels.draw(ctx,"ice",mid*Math.cos(a),mid*Math.sin(a),h,i%2);
          }
          ctx.restore();
        }
        ring(0,0,r,"#87ffcf",3);
        spark(0,0,12,"#93ffed");
      }
      const count=echo?18:10;
      for(let j=0;j<count;j++){
        const a=tau*j/count,d=echo?mix(r,outer,.55):r;
        spark(d*Math.cos(a),d*Math.sin(a),echo?9:5,"#b6faff");
      }
      ctx.restore();
    }
    function cauldron(f,t){
      const r=f.radius,outer=f.outer;
      cue.field(camera,canvas,t,f.delay,f.target,outer);
      cue.area(f.target,r,t,f.delay);
      ctx.save();ctx.translate(f.target.x,f.target.y);
      ring(0,0,(r+outer)/2,"#52ffcf40",outer-r);
      for(const d of [r,outer])ring(0,0,d,"#86ffda",4);
      disc(0,0,36,25,"#351732");disc(0,-8,34,17,"#fc661a");
      for(let j=-1;j<=1;j++)flame(j*18,2,42+j*9);
      // The narrow green band is safe even at maximum range.
      ctx.save();ctx.beginPath();ctx.rect(-outer-120,-outer-120,2*outer+240,2*outer+240);
      ctx.moveTo(outer,0);ctx.arc(0,0,outer,0,tau);ctx.clip("evenodd");
      for(let j=0;j<24;j++){
        const a=j*tau/24;
        flame((outer+34)*Math.cos(a),(outer+34)*Math.sin(a),t>=0?71:31+9*Math.cos(a*7+(quiet?0:t*7)),j%2===0);
      }
      ctx.restore();ctx.restore();
    }
    function fracture(f,t){
      ctx.save();ctx.translate(f.target.x,f.target.y);ctx.rotate(f.angle);
      for(const {back,front} of f.axes){
        const origin={x:-back,y:0};
        cue.lane(origin,0,back+front,f.width,t,f.delay,false);
        BossPixels.seam(ctx,origin,0,back+front,f.width,t,"ice",quiet);
        ctx.rotate(Math.PI/2);
      }
      ctx.restore();
    }
    function hoop(f,t){
      const r=f.radius,lo=f.spread,hi=tau-lo;
      ctx.save();ctx.translate(f.target.x,f.target.y);ctx.rotate(f.angle);
      cue.area({x:0,y:0},r,t,f.delay);
      cue.area({x:0,y:0},f.outer,t,f.delay,r,Math.PI,Math.PI-lo);
      ring(0,0,f.outer,"#ffd877",2,lo,hi);
      for(const [w,c] of [[16,"#632914"],[12,"#ffb624"],[4,"#fff6ac"]])ring(0,0,r,c,w,lo,hi);
      for(let j=0;j<17;j++){
        const a=mix(lo,hi,j/16);
        spark(r*Math.cos(a),r*Math.sin(a),j%4?4:9,"#fff2ab");
      }
      ring(0,0,r,"#85ffdc",3,-lo,lo);
      for(let j=0;j<3;j++){
        const x=r-19+25*j;
        path([x-10,-14,x+3,0,x-10,14],"#113d39",10);
        path([x-10,-14,x+3,0,x-10,14],"#9dffce",6);
      }

      ctx.restore();
    }
    function rush(f){
      const reverse=f.hard&&f.age>=f.delay+f.travel;
      const a=reverse?f.to:f.origin,b=reverse?f.origin:f.to,d=dist(a,b);
      const t=f.age-(reverse?f.back:f.delay);
      if(t<0)cue.flight(a,Math.atan2(b.y-a.y,b.x-a.x),d,f.width,1+t/(reverse?.88:f.delay));
      else if(t<f.travel){
        ring(boss.x,boss.y,f.width,"#ffefab",3);
        ctx.save();ctx.translate(boss.x,boss.y);ctx.rotate(Math.atan2(b.y-a.y,b.x-a.x));
        for(const side of [-1,1])for(let i=0;i<7;i++){
          const x=quiet?i*12:(t*390+i*12)%84,y=side*(f.width*.66+i*2);
          ctx.fillStyle=i%2?"#d27f36":"#ffe99d";
          ctx.fillRect(-x,y,5+i,4);
        }
        ctx.restore();
      }
    }
    let cue;
    function draw(){
      cue ??= SkillCues(ctx,quiet,.45);
      if(!fx&&!stun)return;
      ctx.save();ctx.translate(-camera.x,-camera.y);
      if(stun>0&&!fx){
        for(let i=0;i<5;i++){
          const angle=tau*i/5+(quiet?0:s.time*3);
          spark(boss.x+Math.cos(angle)*45,boss.y-160+Math.sin(angle)*8,7,"#ffec91");
        }
      }
      if(fx){
        ctx.globalAlpha=clamp((fx.end-fx.age)*4,0,1);
        const t=fx.age-fx.delay;
        switch(fx.kind){
          case "skyBolt":bolts(fx);break;
          case "rain":rain(fx,t);break;
          case "blades":fan(fx,t);break;
          case "hammer":hammer(fx,t);break;
          case "pot":cauldron(fx,t);break;
          case "fracture":fracture(fx,t);break;
          case "hoop":hoop(fx,t);break;
          case "rush":rush(fx);break;
        }
      }
      ctx.restore();
    }
    // Tight bounds and foot centres, in source pixels.
    const frames=[
      [[0,0,311,357,149],[314,0,320,357,468],[636,0,289,357,794],[955,0,299,357,1098]],
      [[15,379,284,408,137],[331,379,278,408,451],[635,379,277,408,788],[970,379,270,408,1096]],
      [[0,812,307,396,128],[314,812,297,396,442],[633,812,288,396,782],[954,812,300,396,1097]],
      [[0,0,447,412,212],[448,0,435,412,656],[893,0,396,412,1114],[1373,0,395,412,1545]],
      [[0,443,427,442,201],[447,443,403,442,640],[892,443,450,442,1116],[1344,443,430,442,1560]]
    ];
    const mobs=[
      [[0,14,302,383,156],[310,14,308,383,471],[625,14,305,383,775],[942,14,310,383,1092]],
      [[0,427,310,362,151],[311,427,300,362,455],[624,427,286,362,782],[961,427,293,362,1090]],
      [[0,813,309,399,154],[315,813,288,399,461],[618,813,309,399,778],[942,813,312,399,1087]]
    ];
    function bossHeight(){return [154,165,152,150,164][id===13?phase:id-11];}
    function actor(e){
      if(e.boss){
        const i=id===13?phase:id-11;
        sprite(e,id===13?sheets.trio:sheets.lords,frames[i],bossHeight(),hue());
      }else sprite(e,sheets.mob,mobs[id-13],61,hue());
    }
    function scenery(){
      if(quiet)return;
      if(id===13&&(s.stage>0||stun)){
        const n=stun?110:35;
        for(let i=0;i<n;i++){
          const x=(i*79+s.time*65)%canvas.width,y=(i*121+s.time*640)%canvas.height;
          path([x,y,x+3,y+22],"#c5f1ff66",2);
        }
      }
    }
    function shadow(){
      if(id!==14||quiet||s.sceneArt)return;
      ctx.save();ctx.translate(p.x-camera.x,p.y-camera.y);ctx.scale(1,.24);
      ring(0,0,35,"#efffffa1",3);ctx.restore();
    }
    return {changing,stunned:()=>stun>0,spawn,defeat,update,label,draw,scenery,shadow,bossHeight,actor,control:()=>!!fx||stun>0};
  }
  return {prepare,create};
})();
