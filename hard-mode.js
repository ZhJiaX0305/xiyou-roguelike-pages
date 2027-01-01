// Rules, timelines and world-space telegraphs for cleared chapters.
window.HardMode = (function(){
  "use strict";
  const traits={
    vitality:["妖气冲天","普通、远程小怪气血再增 40%"],
    horde:["群魔乱舞","小怪刷新频率提高 30%"],
    haste:["妖王震怒","首领追击速度再提高 20%"],
    arrows:["乱箭穿心","远程小怪每次多发一箭"],
    guards:["精英集结","首领可同时维持两名精英"],
    fire:["业火缠身","每 12 秒在脚下点燃业火"],
    drought:["灵气枯竭","治疗和升级回血减少 40%"],
    ward:["妖障护体","首领每 25 秒刷新 5% 护盾，最多三次"],
    rain:["天降陨石","每 16 秒落下三颗陨石"],
    bind:["紧箍咒","踏云步冷却增加 1 秒"]
  };
  const conflicts=[["horde","arrows","vitality"],["fire","rain","bind"],["drought","ward","guards"],["haste","bind"]];
  const ordinary=Object.keys(traits);
  Object.assign(traits,{
    armor:["金身不破","首领每损失 20% 气血，获得 3% 护盾"],
    famine:["断绝生机","击杀回血减少 60%"],
    karma:["因果反噬","连击同一目标每击增加 3% 减伤，最多 30%，停手 2 秒或换目标重置"],
    silence:["法力封禁","追魂、横扫、护体和落印冷却增加 25%"],
    sever:["六根未净","升级无法回血"],
    rebirth:["妖气复苏","精英每秒恢复 2% 气血"],
    exile:["神通受限","护法助战时间缩短 30%"],
    mortal:["生死一线","本局无法复活"],
    growth:["魔高一丈","首领每存活一分钟，伤害提高 10%，最多 50%"],
    cage:["天罗地网","每 24 秒安全区向内收缩，离开青圈会受伤"]
  });
  conflicts.push(["famine","sever","drought","mortal"],["armor","ward","karma","rebirth"],
    ["fire","rain","cage","bind"],["silence","karma","exile"],["growth","mortal"]);
  const ranks=[
    ["困难",100000,2,80],["一重天劫",130000,2,110],["二重天劫",160000,3,140],
    ["三重天劫",200000,3,180],["四重天劫",250000,4,230],["五重天劫",300000,4,300]
  ].map(([name,hp,count,bonus],i)=>({name,hp,count,bonus,mob:20*i,damage:10*i,wound:[4,6,7,8,9,10][i],repeat:[10,15,18,20,22,23][i]}));
  function configFor(id,rank){
    const config=ranks[rank];
    // The shockwaves in these two encounters readily chain into a second wound.
    return rank===5 && (id===1 || id===6) ? {...config,wound:8,repeat:18} : config;
  }
  function roll(random=Math.random,rank=0){
    const pool=rank?Object.keys(traits):ordinary,chosen=[];
    while(chosen.length<ranks[rank].count){
      const options=pool.filter(k=>!chosen.includes(k)&&
        !conflicts.some(group=>group.includes(k)&&chosen.some(other=>group.includes(other))));
      chosen.push(options[Math.floor(random()*options.length)]);
    }
    return chosen;
  }
  const titles=[null,
    ["天崩地裂","闪过三重震波","#ffaf54"],["水漫金山","进入青色水眼","#59e4ff"],
    ["九齿乱舞","拉开后穿过飞耙","#ffb067"],["三昧神风","穿过风眼间隙","#f4ce72"],
    ["流沙葬","挣脱沙池","#ffad58"],["袖里乾坤","横移避开地刺","#ce8aff"],
    ["白骨幻身","避开三道骨刺","#80ffcb"],["奎星坠月","穿过星阵缺口","#ffd85b"],
    ["阴阳合击","离开交叉线","#ffb83e"],["井底回魂","躲开狮爪和井圈","#92ddc8"],
    ["火海焚心","向外绕过火莲","#ff7840"],["逆浪九曲","穿过浪隙","#75e9ff"],
    ["三仙雷坛","离开三重雷阵","#ffcd52"],["冰河碎镜","移向冰缝两侧","#98eeff"],
    ["金刚琢阵","闪过收缩金环","#ffcf50"],["落胎泉涌","沿泉眼间隙走位","#ff9fc6"],
    ["倒马毒桩","避开尾针与毒池","#d29aff"],["魔王真身","侧闪冲撞与火径","#ff6536"]
  ];
  const tau=Math.PI*2, clamp=(v,a,b)=>Math.max(a,Math.min(b,v)), dist=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y);
  const pt=(q,a=0,r=0)=>({x:q.x+r*Math.cos(a),y:q.y+r*Math.sin(a)});
  const angle=(a,b)=>Math.atan2(b.y-a.y,b.x-a.x);
  function create(s,keys,api){
    const id=s.chapter,p=s.player,[title,hint,color]=titles[id], has=k=>keys.includes(k);
    const names=keys.map(k=>traits[k][0]).join(" · ");
    const rank=s.rank||0, config=configFor(id,rank);
    const run={keys,names,has,config,phase:rank?1:0,shield:0,guard:0,special:null,casts:0,
      heal:(has("drought") ? .6 : 1)*(rank>=3 ? .7 : 1),
      upgradeHeal:has("sever") ? 0 : (has("drought") ? .6 : 1)*(rank>=3 ? .5 : 1),frequency:has("horde")?1.3:1, hazards:[],wave:0};
    const fifth=rank===5;
    const fastFollowUp=fifth && (id===7 || id===16);
    const pulse={6:fifth ? 17 : 12,7:fifth ? 14 : 0,9:10,11:15,12:15,16:fifth ? 11 : 15}[id];
    let nextPulse=fifth && id===6 ? 12 : 6, nextEcho=5, plate=1, cageAt=24, stormAt=0;
    let target=null, stacks=0, lastHit=-Infinity;
    function strike(e,amount){
      if(has("karma")){
        stacks=e===target && s.time-lastHit<2 ? Math.min(10,stacks+1) : 0;
        lastHit=s.time;target=e;amount*=1-stacks*.03;
      }
      return amount;
    }
    function shield(value){
      run.shield+=value;
      api.popup("护盾 +"+value,boss.x,boss.y-145,"#91efff");
      s.hudNext=0;
    }
    function mutate(e){
      if(rank<2)return;
      const type=Math.floor(Math.random()*3);
      e.mutation=["疾行","雷鸣","铁甲"][type];
      if(type===0)e.speed*=1.3;
      if(type===1)e.nextBolt=s.time+2.5;
    }
    function eliteTick(e,dt){
      if(has("rebirth"))e.hp=Math.min(e.maxHp,e.hp+dt*e.maxHp*.02);
      if(e.nextBolt<=s.time && dist(e,p)<420 && !run.special && !s.wall?.blocks(e,p)){
        circle(p,1.4,61,{ink:"#b691ff",weather:true,damage:22,bolt:true});
        e.nextBolt=s.time+6;
      }
    }
    let boss,nextWard=25,nextWeather=has("fire")?12:16,nextSpecial=Infinity;
    const beats={1:fifth ? [1.25,3.1,4.95] : [1.05,2.17,3.29],3:[1,3.1],7:[1.5,2.45,3.4],9:[1.4,2.9],17:[1,2.27,3.54],18:[1.08,2.8,4.52]};
    const waves=[[60,"精英来袭","elite"],[120,"乱箭齐发","ranged"],[180,"双将围攻","pair"],
      [240,"群妖夜行 · 20 秒","rush"],[270,"精英统领","chief"]];
    function bind(b){
      boss=b;run.boss=b;
      if(rank){
        b.hardPhase=1;
        if(b.twin)b.twin.hardPhase=1;
      }
      api.notice((rank?"妖王觉醒 · 已狂暴":"首领降临 · 七成气血狂暴")+"，三成半施展"+title);
    }
    // All hits, including formation damage, use the same shield and phase gates.
    function hit(e,amount){
      if(run.guard>0)return 0;
      const absorbed=Math.min(run.shield,amount);
      run.shield-=absorbed;
      const before=e.hp, boundary=[.70,.35,0][run.phase]*e.maxHp;
      e.hp=Math.max(Math.min(before,boundary),before-amount+absorbed);
      if(has("armor"))while(plate<=4 && e.hp<=e.maxHp*(5-plate)/5 && e.hp>0){
        shield(Math.round(e.maxHp*.03));plate++;
      }
      if(rank>=4 && !run.avatar && e.hp>0 && e.hp<=e.maxHp/2){
        run.avatar={...home(pt(boss,angle(boss,p)+Math.PI/2,138)),next:s.time+1};
        s.paths?.place(run.avatar,p);
        api.notice("妖王分身 · 注意紫色斩线");
      }
      if(run.phase<2 && e.hp<=boundary){
        run.phase++;
        boss.hardPhase=run.phase;
        if(boss.twin)boss.twin.hardPhase=run.phase;
        run.guard=1.2;
        if(run.phase===2) nextSpecial=s.time;
        s.hudNext=0;
        api.notice(run.phase===1?"狂暴 · 追击加速":"绝境 · "+title);
        api.chime([165,247,330],.3);
      }
      return before-e.hp;
    }
    function wave(kind){
      const count=kind==="ranged"?4:kind==="pair"?2:1;
      if(kind==="rush")return;
      for(let i=0;i<count;i++){
        const e=api.spawn(kind==="ranged"?"ranged":"elite");
        if(e.elite){e.skillCD+=i*.8;e.value=11;}
        if(kind==="chief"){
          e.chief=true;e.hp=e.maxHp=Math.round(e.hp*1.55);
          e.speed*=1.15;e.damage+=5;e.value=17;
          api.popup("统领",e.x,e.y-100,"#ffe297");
        }
      }
    }
    // Telegraph geometry is also used for collision. Time is always simulation time.
    function mark(kind,q,delay,r,damage,options={}){
      const f={kind,ultimate:!!run.special,...pt(q),age:-delay,delay,r,damage,life:.32,ink:color,...options};
      // Weather and elite lightning are independent of the boss. For travelling
      // rings expand the band itself, preserving the timing of each crossing.
      if(!f.weather){
        if(kind==="ring")f.halfWidth=20*s.bossScale;
        else if(kind==="haven")f.r/=s.bossScale;
        else f.r*=s.bossScale;
      }
      if(s.wall && f.wind){
        // Cut the curved gust at its first collision before drawing the
        // warning. Both the preview and the live gust use this lifetime.
        let prev=position(f,0);
        if(s.wall.contains(prev.x,prev.y,f.r) || s.wall.blocks(boss,prev))return;
        const dt=f.life/48;
        for(let i=1;i<=48;i++){
          const q=position(f,i*dt);
          const fraction=s.wall.reach(prev,q.x-prev.x,q.y-prev.y,f.r);
          if(fraction<1){f.life=(i-1+fraction)*dt;break;}
          prev=q;
        }
      }else if(s.wall && kind==="rake"){
        f.life=s.wall.length(f,f.a,265*f.life,f.r)/265;
        if(!f.life)return;
      }else if(s.wall && kind==="line"){
        f.start=f.to ? 0 : -s.wall.length(f,f.a+Math.PI,1300,f.r);
        f.end=s.wall.length(f,f.a,f.to?dist(f,f.to):1300,f.r);
        if(f.end<=f.start)return;
      }
      run.hazards.push(f);
      return f;
    }
    function circle(q,delay,r=72,opt={}){return mark("disc",q,delay,r,32,opt);}
    function line(q,a,delay,r=36,opt={}){return mark("line",q,delay,r,34,{a,...opt});}
    function ring(q,delay,reverse=false){
      return mark("ring",q,delay,0,34,{life:1.75,reverse});
    }
    function home(q){
      q.x=clamp(q.x,50,s.world.width-50);q.y=clamp(q.y,90,s.world.height-50);
      return q;
    }
    function special(){
      const at=pt(p),a=angle(boss,p),side=a+Math.PI/2;
      const u=run.special={age:0,end:4.5,at,a,step:0};
      run.casts++;s.hudNext=0;
      api.chime([294,220,147],.3);
      for(const e of [boss,boss.twin].filter(Boolean)){
        api.face(e,p.x-e.x,p.y-e.y);
        e.cast={kind:"ultimate",duration:1.25,remaining:1.25};
      }
      if(rank===5){
        // A second, separately telegraphed attack. Keep the water refuge reachable.
        if(id===2){
          // The water refuge is available after the first wave clears.
          ring(p,.8).life=.95;
        }
        else line(at,a+Math.PI/4,1.65,36,{ink:"#e08aff"});
      }
      switch(id){
        case 1:
          // Use the same impact times for the slam pose and the actual wave.
          for(const [index,delay] of beats[1].entries()){
            const wave=ring(boss,delay);
            // Aftershocks recede toward the boss. Retreat beyond the next outline.
            if(fifth)wave.reach=[380,210,150][index];
          }
          u.end=fifth ? 6.8 : 5.1;
          break;
        case 2: {
          const safe=home(pt(at,angle(p,{x:1100,y:900}),116));
          s.paths?.objective(safe,p);
          mark("haven",safe,fifth ? 2 : 1.8,fifth ? 88 : 70,30,{life:2.45,period:fifth ? 1.25 : .85});break;
        }
        case 3: circle(boss,1,108,{life:2.1,period:.75,spin:true});u.end=5.25;break;
        case 4: for(let i=-1;i<=1;i++)circle(pt(pt(at,side,i*172),a,-165),1.15+Math.abs(i)*.3,52,
          {life:2.7,wind:true,a,drift:i});break;
        case 5: case 6:
          for(let i=-1;i<=1;i++){
            if(id===5)circle(pt(at,side,i*172),2.55,79,{pull:210});
            else for(let j=-1;j<=1;j++)circle(pt(pt(at,side,i*136),a,j*135),1.45+(j+1)*.86,54,{spike:true});
          }
          if(id===6)circle(boss,3.65,112,{pull:500});
          break;
        case 7:
          for(let i=0;i<3;i++){
            const q=home(pt(at,a+tau*i/3,218));
            line(q,angle(q,at),1.5+i*.95,fifth ? 43 : 36,{ghost:true});
          }
          break;
        case 8:
          for(let i=0;i<8;i++)if(i!==3)circle(pt(at,i*tau/8,148),1.8,49,{star:true});
          circle(at,1.95,94,{star:true});ring(at,2.4);break;
        case 9:
          for(const e of [boss,boss.twin]){
            const dir=angle(e,p);
            line(e,dir,1.4,42,{ink:e===boss?color:"#a6ddff"});
            line(e,dir+(e===boss ? .52 : -.52),2.9,40,{ink:e===boss?color:"#a6ddff"});
          }
          break;
        case 10:
          ring(at,1,true);
          for(let i=-1;i<=1;i++)line(pt(at,side,i*126),a,2.85+i*.25,32);
          break;
        case 11:
          for(let i=0;i<12;i++)circle(pt(at,a+i*tau/6,60+i*16),1.15+i*.21,58,{period:.8,life:1.2,fire:true});
          u.end=4.8;break;
        case 12:
          for(let i=0;i<3;i++){
            const d=i%2?side:a;
            for(let j=-2;j<=2;j++)if(j!==(i%2?-1:1))line(pt(at,d+Math.PI/2,120*j),d,1.25+i*1.15,35);
          }
          break;
        case 13:
          for(let i=0;i<3;i++){
            const d=a+i*Math.PI/3;
            line(at,d,1.35+i*1.1,45,{ink:["#ffbc62","#85f6e6","#d2a0ff"][i]});
            circle(pt(at,d,145),1.35+i*1.1,68,{star:true});
          }
          break;
        case 14:
          for(let i=0;i<4;i++)line(at,a+i*Math.PI/4,1.2+i*.72,33,{spike:true});
          break;
        case 15: ring(at,1,true);ring(at,2.2);circle(at,3.65,86);break;
        case 16:
          for(let i=-2;i<=2;i++)for(let j=-1;j<=1;j++)
            circle(pt(pt(at,a,i*128),side,j*156),1.35+(i+2)*.53,fifth ? 67 : 59,{life:fifth ? 1.05 : .85});
          break;
        case 17: u.end=5;break; // Retarget independently for each sting.
        case 18: u.end=5.4;break;
      }
    }
    function advanceSpecial(dt){
      const u=run.special;
      u.age+=dt;
      const beat=(beats[id]||[1.25]).find(t=>t+.36>=u.age);
      for(const e of [boss,boss.twin].filter(Boolean)) {
        // A form handoff can clear the old sprite pose mid-ultimate.
        if(!e.cast)e.cast={kind:"ultimate",duration:1.25};
        e.cast.remaining=clamp((beat??0)-u.age,0,1.25);
        if(id===3 && u.age>1 && u.age<3.1)e.facing=Math.floor(u.age*7)%4;
      }
      if(id===1 && u.step<3 && u.age>=beats[1][u.step]){
        u.step++;api.slam(boss.x,boss.y,110);
      }
      if(id===3){
        if(u.age>1&&u.age<3.1){
          const step=Math.min(104*dt,dist(boss,p)),q=pt(boss,angle(boss,p),step);
          boss.x=q.x;boss.y=q.y;
        }else if(u.age>=3.1 && !u.step){
          u.step++;
          for(let i=0;i<10;i++)mark("rake",boss,.45,23,30,{life:1.7,a:u.a+tau*i/10});
        }
      }
      if(id===17 && u.step<3 && u.age>=u.step*1.27){
        line(boss,angle(boss,p),1,27);
        circle(p,1.15,64,{life:1.25,period:.8});u.step++;
      }
      if(id===18){
        if(u.step<3 && u.age>=u.step*1.72){
          const q=home(pt(boss,angle(boss,p),Math.min(440,dist(boss,p)+125)));
          const a=angle(boss,q),range=dist(boss,q);
          const to=s.wall ? pt(boss,a,s.wall.length(boss,a,range,48*s.bossScale)) : q;
          u.origin=pt(boss);u.to=to;u.start=u.age;u.step++;
          api.face(boss,to.x-boss.x,to.y-boss.y);
          line(boss,a,1.08,48,{to,life:1.33,fire:true,period:.7});
        }
        if(u.to){
          const t=clamp((u.age-u.start-1.08)/.42,0,1);
          boss.x=u.origin.x+(u.to.x-u.origin.x)*t;boss.y=u.origin.y+(u.to.y-u.origin.y)*t;
        }
      }
      if(u.age>=u.end){
        for(const e of [boss,boss.twin].filter(Boolean))e.cast=null;
        run.special=null;boss.skillTimer=1;nextSpecial=s.time+10;
        s.hudNext=0;
      }
    }
    function position(f,age=f.age){
      const t=Math.max(0,age);
      if(f.spin)return boss;
      if(f.wind)return pt(pt(f,f.a,t*145),f.a+Math.PI/2,42*Math.sin(t*3+f.drift));
      if(f.kind==="rake")return pt(f,f.a,t*265);
      return f;
    }
    function radius(f){
      if(f.cage)return Math.max(118,250-40*Math.max(0,f.age));
      return f.kind==="ring"?Math.max(0,(f.reach||380)*(f.reverse?1-f.age/f.life:f.age/f.life)):f.r;
    }
    function margin(f,q){
      const o=position(f),d=dist(o,q);
      if(f.kind==="haven")return radius(f)-d;
      if(f.kind==="annulus")return Math.max(f.inside-d,d-f.r);
      if(f.kind==="ring")return Math.abs(d-radius(f))-f.halfWidth;
      if(f.kind==="line"){
        const u=Math.cos(f.a),v=Math.sin(f.a);
        const t=clamp((q.x-o.x)*u+(q.y-o.y)*v,f.start??(f.to?0:-1300),f.end??(f.to?dist(o,f.to):1300));
        return Math.hypot(q.x-o.x-t*u,q.y-o.y-t*v)-f.r;
      }
      return d-f.r;
    }
    function advance(f,dt){
      f.age+=dt;
      if(f.pull&&f.age<0&&!s.dash){
        const d=dist(p,f);
        if(d<f.pull&&!s.wall?.blocks(f,p)){
          const q=pt(p,angle(p,f),Math.min(d,dt*(id===6?61:45)));
          s.paths?.slide(q,p.x,p.y);
          p.x=q.x;p.y=q.y;
        }
      }
      if(f.age>=0 && f.age<f.life && f.age>=(f.next||0) && margin(f,p)<=0 &&
          (!s.wall || f.weather || !s.wall.blocks(position(f),p))){
        const source=f.bolt?{name:"精英雷鸣",hint:"落雷锁定后走出紫圈"}:
          f.cage?{name:"牢笼",hint:"留在青色安全区内"}:
          f.weather?{name:f.meteor?"陨石":"地火",hint:"持续移动，避开脚下红圈"}:
          f.ultimate?{name:title,hint}:f.kind==="annulus"?{name:"双重劫印",hint:"先出圈，再回到青圈"}:
          {name:"劫难追击",hint:"避开追击预警，留一次踏云步应对下一轮"};
        api.hurt(f.damage,!f.weather,true,false,source);
        f.next=f.period?f.age+f.period:Infinity;
      }
      return f.age<f.life;
    }
    function skyTick(dt){
      // Never ask players to occupy two separate mandatory safe zones.
      const shelter=run.hazards.some(f=>f.kind==="haven"&&!f.cage) ||
        s.bossEffects.some(f=>f.safe || ["tide","shelter","hammer","pot","hoop","rain","quench","moon"].includes(f.kind));
      if(shelter && has("cage"))run.hazards=run.hazards.filter(f=>!f.cage);
      if(has("cage") && !shelter && s.time>=cageAt && !run.special && s.time<nextSpecial-7){
        mark("haven",p,1.8,250,18,{life:5,period:1,weather:true,cage:true,ink:"#86ffed"});
        cageAt=s.time+24;
      }
      if(pulse && boss && !s.wall?.blocks(boss,p) && s.time-s.formation.start>=nextPulse && !run.special &&
         !s.doomSeal && !s.eliteCall?.gate && !s.volume?.stunned?.() && s.time<nextSpecial-2){
        nextPulse=s.time-s.formation.start+pulse;
        if(id===7){
          // A single extra bone mark under the locked position.
          circle(p,1.45,80,{spike:true});
        }else if(id===9){
          api.notice("双王合击 · 先避交叉线，再穿金环");
          ring(p,2.15,true);
          for(const e of [boss,boss.twin])line(e,angle(e,p),1.6,39,{ink:e===boss?"#ffd462":"#a2ecff"});
        }else{
          if(id===6)ring(boss,fifth ? 2.15 : 1.5);
          circle(p,1.45,fifth && id===16 ? 100 : 86,{ink:color,spike:id===6,fire:id===11,star:id===12});
        }
      }
      const v=run.avatar;
      if(!v)return;
      const a=angle(v,p);
      if(v.next<=s.time && !(id===2 && run.special) && !s.wall?.blocks(v,p)){
        v.aim=a;v.start=s.time;v.next=s.time+(fastFollowUp ? 5 : 6);
        line(v,a,1.45,32,{ink:"#d995ff",damage:24});
      }else if(!v.start || s.time-v.start>1.85){
        const q=s.wall?.blocks(v,p) ? pt(v,angle(v,s.paths.toward(v,p)),75*dt) :
          home(pt(v,a,clamp(dist(v,p)-210,-75*dt,75*dt)));
        s.paths?.slide(q,v.x,v.y);
        v.x=q.x;v.y=q.y;v.aim=a;
      }
      if(rank===5 && run.phase===2 && s.time>=stormAt && !(id===2 && run.special)){
        stormAt=s.time+12;
        api.notice("万劫降临 · 躲开雷阵");
        for(let i=-2;i<=2;i++){
          const q=pt(p,a+Math.PI/2,155*i);
          circle(q,(id===2 ? 1.85 : 1.55)+Math.abs(i)*.21,id===2 ? 56 : 64,{bolt:true,ink:"#ffb657"});
        }
      }
    }
    function tick(dt){
      if(!boss){
        if(run.wave<waves.length && s.time>=waves[run.wave][0]){
          const [,label,kind]=waves[run.wave++];
          wave(kind);api.notice(label);
        }
      }else{
        run.guard=Math.max(0,run.guard-dt);
        const call=s.eliteCall;
        // Later chapters leave longer pauses between casts. Mark a second
        // position during the pursuit, away from mandatory shelter windows.
        if(id>=7 && run.phase && s.time<nextSpecial-2.8 && s.time-s.formation.start>=nextEcho && !run.special && !s.wall?.blocks(boss,p) &&
           !s.doomSeal && !call?.gate && !boss.cast && !boss.twin?.cast && !s.volume?.stunned?.()){
          circle(p,1.25,86,{ink:"#ff5873",damage:28,echo:true,life:.16});
          mark("annulus",p,2.43,220,32,{inside:86,ink:"#ff7845",life:.22});
          api.notice("双重劫印 · 先出圈，再回到青圈");
          nextEcho=s.time-s.formation.start+(fastFollowUp ? 7 : 9);
        }
        if(has("ward")&&nextWard<=75&&s.time-s.formation.start>=nextWard){
          nextWard+=25;run.shield=0;shield(boss.maxHp*.05);
        }
        if(!run.special && !run.hazards.some(f=>f.kind==="annulus") && s.time>=nextSpecial && (id!==18 || boss.type==="牛魔王") && !s.doomSeal && !call?.gate &&
          !boss.cast && !boss.twin?.cast && !s.volume?.stunned?.() && !s.wall?.blocks(boss,p) &&
          !s.bossEffects.some(f=>f.kind==="charge"||f.kind==="sleeve")) special();
        if(run.special)advanceSpecial(dt);
      }
      if(s.time>=nextWeather && (has("fire")||has("rain")) && !run.special){
        if(has("fire")){
          circle(p,1.4,63,{ink:"#ff682f",weather:true,life:2.2,period:.9,damage:16,fire:true});
          nextWeather=s.time+12;
        }else{
          for(let i=-1;i<=1;i++)circle(pt(p,.67,i*145),1.45+.26*i,66,{weather:true,damage:21,meteor:true,ink:"#ff9136"});
          nextWeather=s.time+16;
        }
      }
      if(rank)skyTick(dt);
      run.hazards=run.hazards.filter(f=>advance(f,dt));
    }
    function label(){
      if(run.special)return title+" · "+hint;
      if(run.guard>0)return (run.phase===1?"狂暴":"绝境")+" · 护身 "+(Math.ceil(run.guard*10)/10)+"s";
      return "";
    }
    return Object.assign(run,{bind,hit,strike,mutate,eliteTick,tick,label,margin,position,radius,title,hint,color});
  }
  function draw(s,c,quiet,rake){
    const run=s.challenge,t=quiet?0:s.time,b=run.boss;
    const outline="#32122c",light="#fff2b2";
    function arc(r,ink,width=3,from=0,to=tau){
      c.beginPath();c.arc(0,0,r,from,to);c.strokeStyle=ink;c.lineWidth=width;c.stroke();
    }
    function disc(r,fill){
      c.beginPath();c.arc(0,0,r,0,tau);c.fillStyle=fill;c.fill();
    }
    function shard(x,y,w,h,ink){
      c.beginPath();c.moveTo(x-w,y);c.lineTo(x,y-h);c.lineTo(x+w,y);c.lineTo(x,y+h*.4);c.closePath();
      c.fillStyle=ink;c.fill();c.strokeStyle=outline;c.lineWidth=1.6;c.stroke();
    }
    function rays(n,r,ink,h=10){
      for(let i=0;i<n;i++){c.rotate(tau/n);shard(0,-r,4,h,ink);}
    }
    c.save();c.translate(-Math.round(s.camera.x),-Math.round(s.camera.y));
    if(run.special && s.chapter===4){
      const p=s.player,mist=c.createRadialGradient(p.x,p.y,110,p.x,p.y,410);
      mist.addColorStop(0,"#b9732300");mist.addColorStop(.72,"#b8653166");mist.addColorStop(1,"#532831b8");
      c.fillStyle=mist;c.fillRect(s.camera.x,s.camera.y,c.canvas.width,c.canvas.height);
      for(let i=1;i<=60;i++){
        const x=(i*239+t*244)%c.canvas.width,y=(i*73+14*Math.sin(i+t*3))%c.canvas.height;
        c.fillStyle=i%2?"#ffde7385":"#ffc16c55";c.fillRect(s.camera.x+x,s.camera.y+y,5+i%21,3);
      }
    }
    if(run.avatar && b){
      const v=run.avatar,a=v.aim||0;
      const castTime=v.start ? s.time-v.start : -1;
      const facing=Math.abs(Math.cos(a))>.707?(Math.cos(a)>0?1:3):(Math.sin(a)>0?0:2);
      c.save();c.translate(Math.round(v.x),Math.round(v.y));
      c.save();c.scale(1,.38);disc(43,"#572267a0");arc(44,"#edb3ff",3);
      c.rotate(-t);rays(10,40,"#ba75ee",11);c.restore();
      c.translate(0,-6+Math.round(Math.sin(t*3)*3));c.globalAlpha=.69;
      const ghost={...b,facing,moving:false,cast:{kind:"shadow",duration:1.45,
        remaining:castTime>=1.45 && castTime<1.78 ? 0 : 1}};
      if(typeof BossDirections==="undefined" || !BossDirections.draw(ghost,c,114,quiet)){
        disc(22,"#6b3182");rays(8,29,"#edc8ff");
      }
      c.globalAlpha=1;c.font="bold 14px sans-serif";c.textAlign="center";
      c.lineWidth=4;c.strokeStyle=outline;c.strokeText("分身",0,-123);
      c.fillStyle="#edc8ff";c.fillText("分身",0,-123);c.restore();
    }
    const cue=SkillCues(c,quiet),center={x:0,y:0};
    for(const f of run.hazards){
      if(f.age< -1.8 || (s.chapter===12 && f.kind==="line" && f.age< -1.18))continue;
      const delay=Math.min(f.delay,s.chapter===12&&f.kind==="line"?1.18:1.8);
      const o=run.position(f),active=f.age>=0,u=clamp(1+f.age/delay,0,1);
      if(!active){
        if(f.wind)cue.track(v=>run.position(f,v*f.life),f.r,u,48);
        if(f.kind==="rake")cue.flight(f,f.a,265*f.life,f.r,u);
        if(f.kind==="haven")cue.field(s.camera,c.canvas,f.age,delay,o,f.r);
      }
      const ink=f.ink,r=run.radius(f);
      c.save();c.translate(Math.round(o.x),Math.round(o.y));
      if(f.kind==="line"){
        const len=f.end??(f.to?dist(f,f.to):1300), start=f.start??(f.to?0:-1300);
        c.rotate(f.a);
        cue.lane({x:start,y:0},0,len-start,r,f.age,delay);
        if(active){
          if(f.life>.32){
            c.lineCap="round";c.beginPath();c.moveTo(start,0);c.lineTo(len,0);
            c.strokeStyle=ink+"80";c.lineWidth=r*2;c.stroke();
          }
          if(f.fire){
            for(let x=0;x<len;x+=19)shard(x,0,13,24+16*Math.cos(x+t*13),"#ff9b39");
          }
          c.fillStyle=light;c.fillRect(start,-3,len-start,6);
          for(let x=start;x<len;x+=35)shard(x,Math.sin(x*3+t*10)*r*.55,9,16,ink);
        }
        if(f.ghost){
          c.rotate(-f.a);c.globalAlpha=.68;
          if(typeof BossDirections!=="undefined"){
            const ghost={...b,moving:false,cast:{kind:"ultimate",remaining:Math.max(0,-f.age),duration:f.delay}};
            ghost.facing=Math.abs(Math.cos(f.a))>.707?(Math.cos(f.a)>0?1:3):(Math.sin(f.a)>0?0:2);
            BossDirections.draw(ghost,c,110,quiet);
          }
          arc(29,ink,4);
        }
      }else if(f.kind==="annulus"){
        if(f.age>=-1.13){
          cue.area(center,r,f.age,1.13,f.inside);
          arc(f.inside,"#83ffdf",4);
          c.rotate(t*.6);rays(12,r-10,ink);
        }
      }else if(f.kind==="ring"){
        const reach=f.reach||380,radius=active?r:f.reverse?reach:0;
        if(!active){
          arc(reach,ink+"a0",3);
          for(let i=0;i<8;i++){
            const a=i*tau/8;
            cue.flight(f.reverse?pt(center,a,reach):center,a+(f.reverse?Math.PI:0),reach,4,u);
          }
        }
        arc(radius,outline,active?2*f.halfWidth+2:9);
        arc(radius,ink,active?2*f.halfWidth-5:5);
        arc(radius,light,4,-tau/4,tau*(u-.25));
        c.rotate(t*.55);rays(24,radius,light,active?18:9);
      }else if(f.kind==="haven"){
        const w=s.world.width,h=s.world.height;
        c.fillStyle=active?"#0b428fa8":"#05478d73";
        c.beginPath();c.rect(-o.x,-o.y,w,h);c.arc(0,0,r,0,tau);c.fill("evenodd");
        for(let y=-o.y+s.camera.y;y< -o.y+s.camera.y+c.canvas.height;y+=52){
          c.fillStyle="#8be6ff6b";
          for(let x=-o.x+s.camera.x+(t*90%80);x<-o.x+s.camera.x+c.canvas.width;x+=80)
            if(Math.hypot(x,y)>r+34)c.fillRect(x,y+6*Math.sin(y+x+t*4),32,4);
        }
        disc(r,"#3fe7cb55");arc(r,outline,10);arc(r,"#79ffdb",6);rays(8,r,"#d5ffee");
      }else if(f.kind==="rake"){
        c.rotate(f.a);c.globalAlpha=active?1:.7;
        c.fillStyle="#ffbe713d";c.fillRect(-55,-5,55,10);rake(0,62);
      }else{
        if(!f.wind)cue.area(center,r,f.age,delay);
        if(active||f.wind){
          disc(r,ink+"65");arc(r,outline,6);arc(r,ink,3);
        }
        if(!active){
          if(f.meteor){
            c.save();c.translate(45*(1-u),-270*(1-u));disc(21,"#6c2521");arc(20,ink,4);
            shard(0,-12,11,58,"#ffcb52");c.restore();
          }
        }
        if(f.bolt){
          if(active){
            c.beginPath();c.moveTo(0,0);
            for(let i=1;i<=12;i++)c.lineTo((i%2?14:-14)+Math.sin(i*3+t*35)*9,-i*23);
            c.strokeStyle=ink;c.lineWidth=13;c.stroke();
            c.strokeStyle="#fffbe4";c.lineWidth=5;c.stroke();rays(9,r*.8,light,17);
          }else{
            c.beginPath();c.moveTo(9,-25);c.lineTo(-12,3);c.lineTo(0,3);
            c.lineTo(-8,23);c.lineTo(14,-6);c.lineTo(2,-6);c.closePath();c.fillStyle=ink;c.fill();
          }
        }else if(f.spin){
          c.rotate(t*6);for(let j=0;j<3;j++){c.rotate(tau/3);rake(r-7,73);}
        }else if(f.wind||f.pull){
          for(let i=0;i<6;i++){
            c.save();c.translate(f.wind?10*Math.sin(t*6+i*.7):0,f.wind?-i*15:0);
            if(f.wind)c.scale(1,.48);
            const a=t*6+i*1.3;
            const radius=r*(f.wind ? .46+i*.15 : 1-i*.14);
            if(f.wind){
              disc(radius,"#ae58254d");
              arc(radius,"#6b3424ae",13,a,a+4.2);
              arc(radius-3,"#ffbd50",8,a,a+3.5);
              shard(Math.cos(a)*radius,Math.sin(a)*radius,5,11,light);
            }
            arc(radius,i%2?ink:light,4,a,a+3.8);c.restore();
          }
        }else if(f.star||active){
          c.rotate(t*.8);rays(f.star?5:9,r*.65,ink,f.spike?45:16);
        }
        if(active && (f.fire||f.spike||f.meteor)){
          for(let j=-2;j<=2;j++)shard(j*18,0,13,46+23*Math.cos(t*15+j*4),j%2?ink:light);
        }
      }
      c.restore();
    }
    if(b && (run.shield>0 || run.guard>0 || run.phase)){
      for(const e of [b,b.twin].filter(Boolean)){
        c.save();c.translate(e.x,e.y);
        if(run.guard>0||run.shield>0){
          const ink=run.guard>0?"#fff296":"#80faff";
          c.translate(0,-78);disc(104,ink+"29");arc(104,ink,4);c.rotate(t);
          rays(12,104,ink,19);
        }else{
          c.scale(1,.4);c.rotate(t);arc(73,run.phase===2?"#ff533b":"#ffbc58",5);rays(8,74,light);
        }
        c.restore();
      }
    }
    c.restore();
  }
  return {traits,titles,ranks,configFor,roll,create,draw};
})();
