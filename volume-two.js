// Second volume. All timers and collision geometry live in world space and advance
// on the campaign clock. Drawing never moves actors or inflicts damage.
var SecondVolume = (function () {
  "use strict";
  const tau = Math.PI * 2;
  const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));
  const point = ({x,y}) => ({x,y});
  const distance = (a,b) => Math.hypot(a.x-b.x,a.y-b.y);
  const sheets = {};
  function prepare() {
    for (const key of ["boss","mob","walk"]) {
      if (sheets[key]) continue;
      const img = sheets[key] = new Image();
      img.src = "./assets/pixel/boss-animation/volume2-" + key + ".webp";
    }
  }
  const names = ["三相照骨","步步生骨","缺月横刀","奎星交斩","葫芦点名","七星引雷"];
  const kinds = ["masks","bones","moon","stars","gourd","thunder"];
  const delays = [1.55,.9,1.35,1.05,2.8,2.85];
  function create(s, api) {
    prepare();
    const {canvas,ctx,quiet,hurt,face,chime,popup,burst} = api;
    const p = s.player, world = s.world, camera = s.camera;
    let boss, silver, fx, formation, stun = 0, masks = 3;
    function spawn(e) {
      boss = e;
      if (s.chapter!==9) return;
      // The original boss owns the only HP pool. Both bodies remain targets.
      boss.role = "gold";
      boss.radius = 54;
      silver = {...boss, role:"silver",type:"银角",x:2*p.x-boss.x};
      silver.x = clamp(silver.x,camera.x+78,camera.x+canvas.width-78);
      silver.y = clamp(p.y+146,camera.y+128,camera.y+canvas.height-40);
      s.paths?.place(silver,p);
      Object.defineProperty(silver,"hp",{get:()=>boss.hp,set:v=>{boss.hp=v;}});
      Object.defineProperty(boss,"twin",{value:silver});
      Object.defineProperty(silver,"twin",{value:boss});
      s.enemies.push(silver);
    }
    function fragments(q,ink) {
      if (quiet) return;
      for(let i=0;i<12;i++) burst(q.x,q.y,ink,142);
    }
    function breakMask() {
      const at={x:boss.x+(masks-2)*35,y:boss.y-155};
      masks--; fragments(at,"#b4fff5");
      if (masks) popup("破相 · "+masks+" 面",at.x,at.y,"#adfff2");
    }
    function defeat() {
      if(s.chapter===7)while(masks>0)breakMask();
      if (silver) fragments(silver,"#d5f1ff");
      fragments(boss,"#ffe499");
      fx=null; formation=null;
    }
    // Reposition both brothers visibly before locking their weapons. Keep the
    // nearer brother reachable on foot even when the player hugs a world edge.
    function takePositions() {
      const flip = boss.hp<=boss.maxHp/2 && boss.skillIndex%2;
      const dx = (p.x<world.width/2?1:-1), dy = p.y<world.height/2?1:-1;
      const side = flip && p.x>242 && p.x<world.width-242 ? -dx:dx;
      function place(x,y) {
        return {x:clamp(p.x+side*x,camera.x+76,camera.x+canvas.width-76),
          y:clamp(p.y+dy*y,camera.y+120,camera.y+canvas.height-48)};
      }
      const near=place(103,46), far=place(162,193);
      formation = boss.skillIndex%2 ? {gold:near,silver:far} : {gold:far,silver:near};
      // Interpolate over the available time even for very short rage combos.
      formation.duration = Math.max(.001,boss.skillTimer);
      // In a shallow viewport favor horizontal separation.
      if (distance(near,far)<110) far.x=clamp(near.x+side*140,camera.x+60,camera.x+canvas.width-60);
      s.paths?.objective(near,p);
      s.paths?.objective(far,p,near);
      for (const e of [boss,silver]) {
        const q = formation[e.role];
        if(s.wall?.blocks(e,q,9) || s.wall?.blocks(q,p)){formation=null;return;}
        q.from=point(e);
        fragments(e,e===boss?"#ffd173":"#a4c8ff");
      }
    }
    function control(e,dt) {
      if (stun>0 || fx) return true;
      if (!formation) return false;
      const q=formation[e.role], u=clamp(1-boss.skillTimer/formation.duration,0,1);
      const t=u*u*(3-2*u);
      const x=q.from.x+(q.x-q.from.x)*t, y=q.from.y+(q.y-q.from.y)*t;
      const step=Math.hypot(x-e.x,y-e.y);
      face(e,x-e.x,y-e.y);
      e.moving=step>.05; e.walkDistance+=Math.min(dt*190,step);
      e.x=x; e.y=y;
      return true;
    }
    function cast() {
      const index=(s.chapter-7)*2+boss.skillIndex%2;
      const owner = index===5?silver:boss;
      boss.skillIndex++;
      if(formation) {
        for (const e of [boss,silver]) {
          const q=formation[e.role];
          e.x=q.x; e.y=q.y;
          face(e,p.x-e.x,p.y-e.y);
        }
        formation=null;
      }
      face(owner,p.x-owner.x,p.y-owner.y);
      const warning=delays[index];
      fx={index,kind:kinds[index],owner,age:0,warning,warningTotal:warning,
        end:[1.55,2.4,0,2.05,2.8,2.85][index],marks:[],target:point(p)};
      // Moon measures its safe passage. All other spells measure the damaging area.
      fx.radius=index===2 ? 66/s.bossScale : [68,56,0,39,36,68][index]*s.bossScale;
      s.bossEffects=[fx]; s.hudNext=0;
      owner.cast={kind:fx.kind,name:names[index],duration:warning,remaining:warning};
      if(index===0){
        fx.x=p.x;
        fx.y=clamp(p.y-205,camera.y+66,camera.y+canvas.height-64);
        const span=s.wall?.span(fx.target,Math.PI/2,world.height,fx.radius);
        fx.top=span?p.y-span.back:0;
        fx.bottom=span?p.y+span.front:world.height;
        fx.lanes=[p.x];
        for(const d of [-1,1,-2,2]){
          const x=p.x+150*d;
          if(x>=camera.x+25 && x<=camera.x+canvas.width-25 && fx.lanes.length<3)fx.lanes.push(x);
        }
      }
      if(index===2){
        fx.dir=boss.hp<=boss.maxHp/2 && boss.skillIndex%4===3 ? -1 : 1;
        const side=p.x<210 ? 1 : p.x>world.width-210 ? -1 : (boss.x>p.x?1:-1);
        fx.x=p.x+side*151;
        if(s.paths)fx.x=s.paths.opening(fx.x,p);
        fx.start=fx.dir>0 ? Math.max(camera.y+28,p.y-254) :
          Math.min(camera.y+canvas.height-26,p.y+254);
        fx.y=fx.start;
        fx.end=warning+(fx.dir>0?world.height-fx.start:fx.start)/190;
        fx.front=s.wall?.front(fx.start,fx.dir,(fx.end-warning)*190,world.width);
      }
      chime(index<2?[392,294]:index<4?[587,880]:[220,330],.32);
      tickSkill(0);
    }
    function interrupt() {
      stun=2;
      fx.broken=true;
      for(const e of [boss,silver]){
        e.attack=1;
        fragments(e,"#92fff4");
      }
      popup("双王破招 · 2 秒",p.x,p.y-95,"#a2fff5");
      chime([659,988,1318],.44);
    }
    function strike(m,inside,damage) {
      if(m.fired)return;
      m.fired=true;
      if(inside) {
        const hints=["横移离开白骨夫人的竖向攻击带","连续移动，别走回骨刺上","移入缺月的安全带","等第二道交叉线落下再回身","引葫芦对准银角，锁定后侧闪","把雷引向金角，锁定后跑开"];
        hurt(damage,true,false,false,{name:names[fx.index],hint:hints[fx.index]});
      }
      chime([147,98],.18,.035);
    }
    function tickSkill(dt) {
      const f=fx;
      f.age+=dt;
      const t=f.age;
      f.warning=Math.max(0,f.warningTotal-t);
      if(f.owner.cast)f.owner.cast.remaining=f.warning;
      if(f.kind==="masks"){
        if(t>=1.55)strike(f,Math.abs(p.x-f.x)<=f.radius && p.y>=f.top && p.y<=f.bottom,22);
      }else if(f.kind==="bones"){
        for(let j=0;j<3;j++){
          const age=t-j*.75;
          if(age<0)continue;
          const m=f.marks[j] ??= point(p);
          if(age>=.9)strike(m,distance(m,p)<=f.radius && !s.wall?.blocks(m,p),14);
        }
      }else if(f.kind==="moon"){
        f.y=f.start+f.dir*190*Math.max(0,t-1.35);
        if(t>=1.35 && (f.y-p.y)*f.dir>=0){
          strike(f,Math.abs(p.x-f.x)>f.radius && (!f.front || f.front.covers(p)),24);
          f.end=Math.min(f.end,t+.9);
        }
      }else if(f.kind==="stars"){
        for(let j=0;j<2;j++){
          if(t<j*1.05)continue;
          const m=f.marks[j] ??= {...point(p),a:j?-.78:.78};
          const lateral=(p.x-m.x)*Math.sin(m.a)-(p.y-m.y)*Math.cos(m.a);
          const along=(p.x-m.x)*Math.cos(m.a)+(p.y-m.y)*Math.sin(m.a);
          const len=Math.hypot(world.width,world.height);
          m.span??=s.wall?.span(m,m.a,len,f.radius) || {back:len,front:len};
          if(t>=(j?2.05:1.05))strike(m,Math.abs(lateral)<=f.radius &&
            along>=-m.span.back && along<=m.span.front && !s.wall?.blocks(m,p),18);
        }
      }else if(f.kind==="gourd"){
        if(!f.locked){
          f.angle=Math.atan2(p.y-boss.y,p.x-boss.x);
          f.locked=t>=2;
        }
        const c=Math.cos(f.angle), sn=Math.sin(f.angle);
        const along=q=>(q.x-boss.x)*c+(q.y-boss.y)*sn;
        const across=q=>Math.abs((q.x-boss.x)*sn-(q.y-boss.y)*c);
        const reach=s.wall ? s.wall.length(boss,f.angle,3000,f.radius) : 3000;
        f.block=along(silver)>0&&along(silver)<=reach&&across(silver)<=28;
        f.length=t>=2.8&&f.block?along(silver):reach;
        if(t>=2.8&&!f.fired){
          strike(f,along(p)>=0 && along(p)<f.length && across(p)<=f.radius && !s.wall?.blocks(boss,p),24);
          if(f.block)interrupt();
        }
      }else if(f.kind==="thunder"){
        if(!f.locked){
          f.target=point(p);
          f.locked=t>=1.8;
        }
        f.block=distance(f.target,boss)<=f.radius && !s.wall?.blocks(f.target,boss);
        if(t>=2.85&&!f.fired){
          strike(f,distance(f.target,p)<=f.radius && !s.wall?.blocks(f.target,p),26);
          if(f.block)interrupt();
        }
      }
    }
    // A melee chase can bring both kings onto the same spot. Keep their
    // silhouettes apart without shifting either locked spell's origin.
    function separateKings(){
      const d=distance(boss,silver);
      if (d>=100) return;
      const dx=d?(boss.x-silver.x)/d:1, dy=d?(boss.y-silver.y)/d:0;
      for(const e of [boss,silver]){
        const amount=(100-d)*(e===boss ? .5 : -.5);
        e.x=clamp(e.x+amount*dx,40,world.width-40);
        e.y=clamp(e.y+amount*dy,80,world.height-40);
      }
    }
    function update(dt) {
      if (!boss || boss.dead || s.bossDefeated) return;
      if(s.chapter===7)while(masks>Math.ceil(Math.max(0,boss.hp)/boss.maxHp*3))breakMask();
      stun=Math.max(0,stun-dt);
      // Restart a partially completed swap from the current feet after the spell.
      if(s.fury?.active){formation=null;return;}
      if(s.eliteCall && s.eliteCall.gate)return;
      if (fx) {
        tickSkill(dt);
        if(fx.age>=fx.end+.44) {
          const chain=fx.index===1&&boss.hp<=boss.maxHp/2;
          fx.owner.cast=null; fx=null; s.bossEffects=[];
          boss.skillTimer=api.recovery(boss, chain ? .12 : 4.2);
        }
      } else if(stun<=0) {
        if(silver&&!formation) separateKings();
        boss.skillTimer-=dt;
        const caster=silver && boss.skillIndex%2 ? silver : boss;
        if(s.wall?.blocks(caster,p)){formation=null;return;}
        if(silver && boss.skillTimer<=.85 && !formation)takePositions();
        if(formation && s.wall?.blocks(formation[caster.role],p)){formation=null;return;}
        if(boss.skillTimer<=0 && !s.doomSeal)cast();
      }
    }
    function label(){
      if(stun>0)return "破招 "+stun.toFixed(1)+"s";
      if(formation)return "双王换位";
      if(!fx)return boss.hp<=boss.maxHp/2?"狂暴":"";
      if(fx.index>=4 && !fx.fired)return names[fx.index]+(fx.locked?" · 快走":fx.block?" · 已对准":" · 引招");
      return names[fx.index]+(fx.warning>0?" "+fx.warning.toFixed(1):"");
    }
    function line(x,y,u,v,ink,width){
      ctx.strokeStyle=ink;ctx.lineWidth=width;
      ctx.beginPath();ctx.moveTo(x,y);ctx.lineTo(u,v);ctx.stroke();
    }
    function oval(x,y,w,h,ink,edge,width=2) {
      ctx.beginPath();ctx.ellipse(x,y,w,h,0,0,tau);ctx.fillStyle=ink;ctx.fill();
      if(edge){ctx.strokeStyle=edge;ctx.lineWidth=width;ctx.stroke();}
    }
    function star(x,y,r,ink){
      ctx.fillStyle=ink;ctx.beginPath();
      for(let i=0;i<8;i++){
        const a=i*tau/8, length=i%2?r*.28:r;
        ctx.lineTo(x+Math.cos(a)*length,y+Math.sin(a)*length);
      }
      ctx.closePath();ctx.fill();
      ctx.fillStyle="#fffbe3";ctx.fillRect(x-2,y-2,4,4);
    }
    function mask(x,y,live,r) {
      ctx.save();
      if(!live)ctx.globalAlpha*=.58;
      BossPixels.draw(ctx,"mask",x,y,51*r);
      if(live)star(x,y-13*r,5*r,"#f65238");
      ctx.restore();
    }
    function spikes(x,y,r,t){
      if(t<0||t>=.44)return;
      const rise=quiet?1:Math.min(1,.25+t*8,(.44-t)*5);
      ctx.save();ctx.globalAlpha*=Math.min(1,(.44-t)*6);
      for(let j=0;j<7;j++){
        const a=j*tau/7+.31*Math.sin(y),u=x+r*.63*Math.cos(a),v=y+r*.65*Math.sin(a);
        const h=(33+22*Math.sin(j*3.7+y)**2)*rise;
        oval(u,v,13,6,"#19162f");oval(u,v-2,11,3,"#63d9b8");
        ctx.save();ctx.translate(u,v);ctx.rotate(.46*Math.cos(a));
        BossPixels.draw(ctx,"bone",0,-h*.45,h,u<x);ctx.restore();
      }
      ctx.restore();
    }
    function drawBone(f,t){
      if(f.index===1){
        f.marks.forEach((q,j)=>{
          const age=t-j*.75;
          cue.area(q,f.radius,age-.9,.9);
          if(age<.9){
            mask(q.x,q.y,true,.65);
          }else{
            ctx.save();ctx.beginPath();ctx.arc(q.x,q.y,f.radius,0,tau);ctx.clip();
            spikes(q.x,q.y,f.radius,age-.9);ctx.restore();
          }
          if(!quiet && j===2 && boss.hp<=boss.maxHp/2 && age>.9){
            const u=clamp((age-.9)/.5,0,1);
            star(q.x+(p.x-q.x)*u,q.y-195*u,15,"#6afffc");
          }
        });
        return;
      }
      const top=Math.max(f.top,camera.y-2),bottom=Math.min(f.bottom,camera.y+canvas.height+2);
      if(top>=bottom)return;
      cue.lane({x:f.x,y:top},Math.PI/2,bottom-top,f.radius,t-f.warningTotal,f.warningTotal,false);
      const y=clamp(f.y,Math.min(top+58,bottom),Math.max(bottom-54,top));
      for(const x of f.lanes){
        const real=x===f.x;
        if(real){
          oval(x,y+38,41,9,"#120e26");
          for(let j=0;j<8;j++){
            const a=tau*j/8+(quiet?0:t*3);
            star(x+Math.cos(a)*32,y+Math.sin(a)*38,10,"#69ffea");
          }
        }
        mask(x,y,real,1.12);
      }
      if(f.fired){
        ctx.save();ctx.beginPath();ctx.rect(f.x-f.radius,top,2*f.radius,bottom-top);ctx.clip();
        for(let v=Math.floor(top/96)*96;v<bottom+96;v+=96)
          spikes(f.x,v,f.radius,t-f.warningTotal);
        ctx.restore();
      }
    }
    function lantern(x,y){
      oval(x,y,14,17,"#ac202d","#60213c");
      oval(x,y,9,15,"#ffa43f");
      oval(x,y,4,13,"#ffe087");
      for(const h of [-17,17])line(x-8,y+h,x+8,y+h,"#ffca6e",4);
      line(x,y+18,x,y+29,"#d84641",4);
    }
    function drawStar(f,t){
      if(f.index===3){
        f.marks.forEach((m,j)=>{
          const age=t-(j?2.05:1.05);
          if(age>.44)return;
          const {back,front}=m.span;
          const start={x:m.x-back*Math.cos(m.a),y:m.y-back*Math.sin(m.a)};
          cue.lane(start,m.a,back+front,f.radius,age,j?1:1.05,false);
          BossPixels.seam(ctx,start,m.a,back+front,f.radius,age,"gold",quiet);
          if(age>=0)star(m.x,m.y,26,"#fff8a6");
        });
        return;
      }
      const front=f.y;
      ctx.save();f.front?.clip(ctx);
      if(f.warning>0){
        cue.wave(front,f.dir,190*(f.end-f.warningTotal),f.x,f.radius,t/f.warningTotal,world);
        for(let x=40;x<world.width;x+=96) {
          if(Math.abs(x-f.x)>84)lantern(x,front-30*f.dir);
        }
      }
      ctx.fillStyle="#6dffcc26";ctx.fillRect(f.x-f.radius,camera.y,2*f.radius,canvas.height);
      for(const [start,end] of [[0,f.x-f.radius],[f.x+f.radius,world.width]]){
        ctx.save();ctx.translate(0,front);ctx.scale(1,f.dir);
        ["#fffde1","#ffd66a","#fc813c","#f24d4977","#ff614030"].forEach((color,i)=>{
          line(start,-i*5,end,-i*5,color,5);
        });
        for(let u=start+26;u<end;u+=75){
          if(f.warning>0){
            line(u-8,5,u,14,"#fffbc5",3);line(u,14,u+8,5,"#fffbc5",3);
          }
          if(!quiet)star(u,-14-6*Math.cos(u+t*7),6,"#ffbc4d");
          if(f.warning<=0){
            for(let j=0;j<4;j++){
              const v=quiet ? .38:(j*.25+t*1.8)%1;
              ctx.fillStyle=j%2?"#fcb942":"#fff1b0";
              ctx.fillRect(u+j*13-18,-8-32*v,4,4+9*(1-v));
            }
          }
        }
        ctx.restore();
      }
      for(const x of [f.x-f.radius,f.x+f.radius]){
        line(x,camera.y,x,camera.y+canvas.height,"#613932",5);
        line(x,camera.y,x,camera.y+canvas.height,"#fff4a1",2);
        star(x,front,24,"#ffcf4c");
      }
      ctx.restore();
    }
    function weapon(e,gold) {
      const x=e.x,y=e.y;
      oval(x,y,26,26,"#281a32e6",gold?"#ffc64f":"#b1eaff");
      ctx.save();ctx.translate(x,y);ctx.rotate(.48);
      if(gold){
        BossPixels.draw(ctx,"flask",0,0,44);
      }else{
        line(0,-22,0,19,"#617eca",9);line(0,-23,0,10,"#efffff",5);
        line(-12,10,12,10,"#ffbc61",5);star(0,10,7,"#fff");
      }
      ctx.restore();
    }
    function drawTwins(f,t){
      const q=f.target, other=f.index===4?silver:boss;
      if(f.index===4){
        const len=f.block?(silver.x-boss.x)*Math.cos(f.angle)+(silver.y-boss.y)*Math.sin(f.angle):f.length;
        cue.lane(boss,f.angle,len,f.radius,t-f.warningTotal,f.warningTotal,false);
        BossPixels.seam(ctx,boss,f.angle,len,f.radius,t-f.warningTotal,"gold",quiet);
      }else{
        cue.area(q,f.radius,t-f.warningTotal,f.warningTotal);
        for(let j=0;j<7;j++){
          const u=q.x+Math.cos(j*tau/7)*48,v=q.y+Math.sin(j*tau/7)*48;
          if(f.fired)BossPixels.bolt(ctx,u,v,j,t-f.warningTotal,quiet,true);
          star(u,v,f.fired?18:7,"#c6fdff");
        }
      }
      weapon(boss,true);weapon(silver,false);
      if(f.block)oval(other.x,other.y,34,34,"#88fff728","#91fff5",4);
      if(f.broken)star(other.x,other.y,47,"#fff9c1");
    }
    let cue;
    function draw(){
      cue ??= SkillCues(ctx,quiet,.42);
      if(s.bossDefeated || (!fx && !formation && !stun))return;
      ctx.save();ctx.translate(-camera.x,-camera.y);
      if(fx){
        if(fx.index<2)drawBone(fx,fx.age);
        else if(fx.index<4)drawStar(fx,fx.age);
        else drawTwins(fx,fx.age);
      }
      if(formation)for(const e of [boss,silver]){
        const q=formation[e.role];
        oval(q.x,q.y,41,12,"#15102e66",e===boss?"#ffce77":"#a7eeff");
      }
      if(stun>0)for(const e of [boss,silver]){
        for(let i=0;i<3;i++){
          const a=i*tau/3+(quiet?0:s.time*4);
          star(e.x+Math.cos(a)*34,e.y-135+Math.sin(a)*9,11,"#fff379");
        }
      }
      ctx.restore();
    }
    // Each entry records the source bounds and foot pivot. Weapons and capes
    // extend beyond the body, so the center of the texture is not the pivot.
    const mobBounds=[
      [[10,40,302,340,130],[327,40,300,340,452],[650,30,296,350,770],[973,33,281,347,1091]],
      [[4,438,304,356,141],[318,438,303,356,450],[644,440,286,354,778],[969,440,282,354,1096]],
      [[0,855,305,359,165],[314,855,296,359,477],[633,855,285,359,782],[956,855,298,359,1095]]
    ];
    const bossBounds=[
      [[45,1,249,306,147],[366,1,235,306,458],[675,1,239,307,782],[921,1,323,307,1117]],
      [[0,314,313,292,131],[315,314,306,292,446],[624,314,315,292,782],[948,314,306,292,1095]],
      [[22,621,277,307,139],[340,621,266,307,453],[649,621,260,307,782],[942,621,309,307,1092]],
      [[0,937,307,312,144],[318,937,291,312,457],[623,937,304,312,782],[943,937,311,312,1114]]
    ];
    const walkBounds=[
      [[38,0,235,306,156],[358,0,225,306,467],[677,0,222,306,777],[1000,0,218,306,1099]],
      [[18,316,288,293,155],[332,316,264,293,467],[662,316,267,293,773],[965,316,272,293,1100]],
      [[39,619,253,305,156],[356,619,244,305,467],[670,619,229,305,770],[981,619,242,305,1099]],
      [[46,935,250,308,156],[365,935,229,308,467],[657,935,245,308,772],[978,935,239,308,1099]]
    ];
    function bossHeight(){return silver?132:153;}
    function actor(e) {
      const x=Math.round(e.x-camera.x), y=Math.round(e.y-camera.y);
      const margin=e.boss?250:190;
      if(x< -margin || x>canvas.width+margin || y< -30 || y>canvas.height+(e.boss?306:235))return;
      const isBoss=e.boss, row=e.role==="silver"?3:e.chapter-7;
      const dead=e.mobDeath||e.bossDeath, fall=dead?e.deathTime/e.deathDuration:0;
      const moving=e.moving&&!dead&&!quiet, step=(e.walkDistance||0)/(isBoss?17:14);
      const stride=Math.floor(step)%4;
      const attack=e.action==="attack"&&e.actionRemaining>0;
      const dir=isBoss && typeof BossDirections!=="undefined" ? BossDirections.facing(e,fx) : e.facing||0;
      const side=dir%2;
      let sheet=isBoss?sheets.boss:sheets.mob;
      let bounds;
      if(!isBoss){
        bounds=mobBounds[row][side?0:dir===2?3:2];
      }else if(dir===2 && sheets.walk.naturalWidth){
        sheet=sheets.walk;
        bounds=walkBounds[row][0];
      }else if(side && moving && stride%2 && sheets.walk.naturalWidth){
        sheet=sheets.walk;
        bounds=walkBounds[row][2];
      }else{
        bounds=bossBounds[row][side?(stride<2?0:1):2];
      }
      const [u,v,w,h,pivot]=bounds;
      const scale=api.scale(e.y), height=isBoss?bossHeight():62;
      const size=height/h;
      ctx.save();ctx.translate(x,y);ctx.scale(scale,scale);
      if(dead)ctx.globalAlpha=Math.max(0,1-fall*fall);
      oval(0,1,isBoss?44:18,isBoss?10:5,"#160e26a1");
      if(isBoss && !dead && e.chapter===7)
        for(let i=0;i<masks;i++)mask(24*(i-(masks-1)/2),-height-23,true,.46);
      if(e.cast) {
        const ink=["#88fff2","#ffe488","#ff945a","#8cdcff"][row];
        const charge=1-e.cast.remaining/e.cast.duration;
        oval(0,0,55,13,ink+"33",ink,2);
        if(!quiet)for(let j=0;j<8;j++){
          const a=tau*j/8+s.time*3;
          star(57*Math.cos(a),-15-95*charge+11*Math.sin(a),6,ink);
        }
      }
      ctx.save();
      if(!e.boss && !dead && typeof MobDirections!=="undefined" &&
          MobDirections.draw(e,ctx,height,quiet)){
        ctx.restore();ctx.restore();
        api.health(x,y-(height+5)*scale,34*scale,e.hp/e.maxHp,"#75d3a5",e);
        return;
      }
      if(isBoss && !dead && typeof BossDirections!=="undefined" &&
          BossDirections.draw(e,ctx,height,quiet,fx,
            dir===0?sheets.boss:sheets.walk,dir===0?bossBounds[row][2]:walkBounds[row][side?2:0])){
        ctx.restore();
        if(e.hit>.09&&!quiet)star(-11,-height*.53,11,"#fff5ae");
        ctx.restore();return;
      }
      if(dir===1)ctx.scale(-1,1);
      if(!quiet){
        if(moving)ctx.translate(0,-Math.abs(Math.sin(step*Math.PI/2))*(isBoss?2:1));
        if(!isBoss&&attack)ctx.translate(-Math.sin(e.actionRemaining/e.actionDuration*Math.PI)*7,0);
        if(!isBoss && e.hit>.09)ctx.translate(2,0);
      }
      if(dead){
        ctx.translate(0,Math.floor(height*fall*.14));
        ctx.rotate(-.28*fall);
      }
      if(sheet.naturalWidth){
        const dx=Math.round((u-pivot)*size),dw=Math.round(w*size);
        if(!isBoss && !side && moving && !quiet){
          // Alternating foot lift on the forward and rear rows.
          const cut=Math.round(h*.79),top=Math.round(cut*size),mid=pivot-u;
          ctx.drawImage(sheet,u,v,w,cut,dx,-height,dw,top);
          const rise=Math.round(Math.sin(step*Math.PI/2)*4);
          for(const sign of [-1,1]){
            const left=sign===-1, lift=Math.max(0,sign*rise);
            ctx.drawImage(sheet,left?u:pivot,v+cut,left?mid:w-mid,h-cut,
              left?dx:0,-height+top,left?-dx:dw+dx,height-top-lift);
          }
        }else ctx.drawImage(sheet,u,v,w,h,dx,-height,dw,height);
      }
      ctx.restore();
      if(e.hit>.09&&!quiet)star(-11,-height*.53,11,"#fff5ae");
      ctx.restore();
      if(!dead&&!isBoss)api.health(x,y-(height+5)*scale,34*scale,e.hp/e.maxHp,"#75d3a5",e);
    }
    function scenery(rect){
      ctx.save();
      if(rect && s.chapter===7 && s.stage<3){
        // A single trail continues across all three encounters.
        const at=rect.x+rect.width*.5;
        for(let i=0;i<14;i++){
          const x=at+Math.sin(i*.36)*60+(i%2?14:-14);
          const y=rect.y+rect.height*.48+i*37;
          ctx.globalAlpha=.58;
          oval(x,y,7,11,"#192542");oval(x,y+14,6,4,"#192542");
          ctx.globalAlpha=.8;
          for(let j=0;j<4;j++){
            const a=tau*j/5;
            oval(x+4*Math.sin(a),y+4*Math.cos(a),1.3,1.3,"#bcdcec");
          }
        }
      }
      if(rect && s.chapter===8){
        // Anchor the plaque to the painted arch, including during slow camera pans.
        ctx.translate(rect.x+rect.width*.5,rect.y+rect.height*92/509);
        ctx.scale(rect.width/1024,rect.height/509);
        ctx.fillStyle="#8a4831";ctx.fillRect(-40,-11,80,22);
        ctx.fillStyle="#f4ba59";ctx.fillRect(-39,-10,78,20);
        ctx.fillStyle="#57202a";ctx.fillRect(-38,-9,76,18);
        ctx.textAlign="center";ctx.textBaseline="middle";
        ctx.font='bold 14px "Songti SC",serif';ctx.fillStyle="#ffe082";
        ctx.fillText("宝 象 国",0,1);
      }
      ctx.restore();
      if(s.stage===1||s.stage===2){
        const tints = [["#89d5fb0d","#17406b29"],["#ff9e5120","#21165533"],["#ff941d17","#8131442b"]];
        ctx.fillStyle=tints[s.chapter-7][s.stage-1];
        ctx.fillRect(0,0,canvas.width,canvas.height);
      }
    }
    function shadow(){
      if(s.chapter!==8 || s.stage<1 || fx || s.bossDefeated)return;
      ctx.save();ctx.translate(p.x-camera.x,p.y-camera.y);
      ctx.globalAlpha=.38;
      ctx.scale(p.facing===3?-1:1,1);
      const ink="#180f29";
      oval(5,12,22,13,ink);oval(19,26,15,12,ink);
      for(const x of [10,28])oval(x,19,5,5,ink);
      for(const x of [-15,34])oval(x,23,6,9,ink);
      ctx.beginPath();ctx.moveTo(-14,11);
      ctx.bezierCurveTo(-64,0,-30,42,-61,23);
      ctx.lineWidth=5;ctx.strokeStyle=ink;ctx.stroke();
      if(s.stage>=2)line(35,26,62,4,ink,5);
      ctx.restore();
    }
    return {stunned:()=>stun>0,spawn,control,update,defeat,label,draw,bossHeight,actor,scenery,shadow};
  }
  return {create,prepare};
})();
