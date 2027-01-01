// One rage spell per body. The normal two-move cycle, seal counter and
// chapter ultimate keep their own clocks. All positions below are world space.
var BossFury = (function(){
  "use strict";
  const pi=Math.PI, tau=2*pi, clamp=(n,a,b)=>Math.max(a,Math.min(b,n));
  const step=(q,a,d)=>({x:q.x+Math.cos(a)*d,y:q.y+Math.sin(a)*d});
  const spells={};
  function spell(owner,name,hint,ink,symbol,delay,damage,layout){
    spells[owner]={name,hint,ink,symbol,delay,damage,layout};
  }
  // Layouts are locked when the weapon is raised. The same marks drive the
  // warning, collision and impact, even if the camera moves during a dodge.
  spell("镇山金刚","破岳石牢","从斜角出阵","#ffac45","rock",1.45,25,({p,area})=>{
    area(p,62);
    for(let i=0;i<4;i++)area(step(p,i*pi/2,118),43,.28);
  });
  spell("水府妖将","逆潮三叠","穿过浪隙","#53e1ff","wave",1.35,20,({p,a,across})=>{
    for(let i=-1;i<=1;i++)across(step(p,a,94*i),a+pi/2,176,29,(1+i)*.29);
  });
  spell("猪刚鬣","九齿犁地","移入耙齿空隙","#ccdaec","rake",1.6,24,({p,a,lane})=>{
    for(let i=-4;i<=4;i++)lane(step(step(p,a,-160),a+pi/2,62*i),a,355,10,.07*Math.abs(i));
  });
  spell("黄风怪","风眼绞杀","钻入风眼","#ffe881","wind",1.5,22,({p,a,area})=>{
    area(step(p,a,-95),139,0,62);
  });
  spell("沙悟净","沉沙渡","离开沙涌线","#55cec1","sand",1.4,21,({p,a,area})=>{
    for(let i=-2;i<=2;i++)area(step(step(p,a,i*89),a+pi/2,Math.sin(i*1.7)*48),44,(i+2)*.16);
  });
  spell("镇元子","参天木狱","躲开分叉树根","#92e878","leaf",1.5,23,({p,a,lane})=>{
    lane(step(p,a,-201),a,201,34);
    for(let i=-1;i<=1;i++)lane(p,a+i*1.14,166,22,.35);
  });
  spell("白骨夫人","白骨合葬","穿过骨爪缺口","#90fada","skull",1.5,23,({p,a,area})=>{
    for(const side of [-1,1])area(step(p,a,side*108),129,0,73,a+(side>0?pi:0),1.1);
  });
  spell("黄袍怪","五星坠地","避开五颗星","#ffc554","star",1.55,23,({p,a,area})=>{
    const q=step(p,a,98);
    for(let i=0;i<5;i++)area(step(q,a+pi+i*tau/5,98),44,i*.13);
  });
  spell("金角","金葫锁魂","从两侧退开","#ffbe4c","gourd",1.4,22,({p,a,area})=>{
    area(p,66);area(step(p,a,-144),83,.32);
  });
  spell("银角","银剑分光","避开剑阵交点","#a0caff","sword",1.45,22,({p,a,across})=>{
    for(const sign of [-1,1])across(p,a+sign*.68,210,21,sign>0?.38:0);
  });
  spell("青毛狮子","狮王震吼","侧出声浪","#91ffad","fang",1.55,24,({p,a,area})=>{
    const q=step(p,a,-135);
    area(q,170,0,48,a,.98);area(q,255,.47,179,a,.98);
  });
  spell("红孩儿","业火红莲","避开莲瓣","#ff6949","flame",1.55,24,({p,a,area})=>{
    area(p,58);
    for(let i=0;i<6;i++)area(step(p,a+i*pi/3,129),34,.46);
  });
  spell("鼍龙","双蛟截江","避开两道浪墙","#52c4ff","fin",1.45,22,({p,a,lane})=>{
    for(const sign of [-1,1]){
      const q=step(p,a,sign*142);
      lane(step(q,a+pi/2,-sign*148),a+sign*pi/2,296,22);
      lane(q,a+(sign>0?pi:0),142,30,.38);
    }
  });
  spell("虎力大仙","白虎裂天","穿过爪隙","#ff9852","claw",1.45,23,({p,a,across})=>{
    for(let i=-1;i<=1;i++)across(step(p,a+pi/2,92*i),a-i*.1,154,19,.15*(i+1));
  });
  spell("鹿力大仙","灵角惊雷","避开雷枝","#76ffeb","bolt",1.48,22,({p,a,lane})=>{
    for(const sign of [-1,1]){
      const b=a+sign*.86, q=step(p,b,106);
      lane(p,b,187,24);lane(q,b-sign*1.41,95,17,.32);
    }
  });
  spell("羊力大仙","丹炉迸火","离开三角火阵","#ff884d","urn",1.6,24,({p,a,area})=>{
    for(let i=0;i<3;i++)area(step(p,a+i*tau/3,64),68,i*.22);
  });
  spell("灵感大王","六出冰封","斜穿冰棱","#94eaff","ice",1.55,23,({p,a,across})=>{
    for(let i=0;i<3;i++)across(p,a+i*pi/3,173,17,i*.17);
  });
  spell("青牛精","双角擎天","从牛角两侧走","#86e7d6","horn",1.48,24,({p,a,lane})=>{
    for(const sign of [-1,1]){
      const q=step(step(p,a,-80),a+pi/2,sign*64);
      lane(step(q,a,-162),a,162,29);lane(q,a-sign*.68,163,24,.32);
    }
  });
  spell("如意真仙","子母泉涌","先出圈再折返","#ff98c8","drop",1.36,21,({p,area})=>{
    area(p,57);area(p,142,.86,75);
  });
  spell("蝎子精","毒蝎摆尾","避开弧形毒刺","#dc96ff","sting",1.4,21,({p,a,area})=>{
    const q=step(p,a,119);
    for(let i=-3;i<=3;i++)area(step(q,a+pi+i*.59,119),33,(i+3)*.12);
  });
  spell("铁扇公主","翠羽回岚","退到扇后","#93f794","fan",1.55,22,({p,a,area})=>{
    const q=step(p,a,-71);
    for(let i=-1;i<=1;i++)area(q,231,(1-i)*.25,27,a+i*.89,.34);
  });
  spell("牛魔王","熔岩断岳","避开熔岩裂隙","#ff633b","magma",1.6,26,({p,a,across,area})=>{
    across(p,a,242,33);area(p,87,.52);
    for(const sign of [-1,1])area(step(p,a+pi/2,sign*146),49,.52);
  });

  function build(owner,player,scale){
    const spec=spells[owner.role==="gold"?"金角":owner.type], marks=[], p={x:player.x,y:player.y};
    const a=Math.atan2(p.y-owner.y,p.x-owner.x);
    function area(q,r,wait=0,inner=0,angle=0,half=pi){
      marks.push({q,r:r*scale,inner:inner/scale,angle,half,at:spec.delay+wait});
    }
    function lane(q,angle,len,r,wait=0){
      marks.push({q,angle,len,r:r*scale,at:spec.delay+wait});
    }
    function across(q,angle,len,r,wait){
      lane(step(q,angle,-len),angle,2*len,r,wait);
      marks[marks.length-1].center=q;
    }
    spec.layout({p,a,area,lane,across});
    return {owner,spec,marks,age:0,end:Math.max(...marks.map(m=>m.at))+.52};
  }
  function inside(m,p){
    const x=p.x-m.q.x,y=p.y-m.q.y,cos=Math.cos(m.angle),sin=Math.sin(m.angle);
    const along=x*cos+y*sin,side=y*cos-x*sin;
    if(m.len)return Math.hypot(along-clamp(along,0,m.len),side)<=m.r;
    const r=Math.hypot(x,y);
    return r>=m.inner && r<=m.r && Math.abs(Math.atan2(side,along))<=m.half;
  }
  function create(s,boss,face,hurt){
    let next=s.time+3, turn=0, lastForm=boss.type;
    const run={active:null,tick,draw,enraged};
    function enraged(){
      if(s.challenge)return s.challenge.phase>0;
      // Early opponents leave before the shared bar reaches half.
      const threshold=boss.type==="虎力大仙" ? 5/6 : boss.type==="铁扇公主" ? .75 : .5;
      return boss.hp<=boss.maxHp*threshold;
    }
    function tick(dt){
      if(boss.dead || s.bossDefeated)return;
      const f=run.active;
      if(f){
        f.age+=dt;
        f.owner.cast.remaining=Math.max(0,f.spec.delay-f.age);
        for(const m of f.marks){
          if(m.fired || f.age<m.at)continue;
          m.fired=true;
          if(!f.released){globalThis.TangAudio?.play("sweep");f.released=true;}
          // A staggered pattern can only hurt (or be countered) once.
          if(!f.hit && inside(m,s.player) && !s.wall?.blocks(m.q,s.player)){f.hit=true;hurt(f.spec.damage,true,false,false,f.spec);}
        }
        if(f.age>=f.end){
          f.owner.cast=null;run.active=null;s.hudNext=0;
          boss.skillTimer=Math.max(1,boss.skillTimer-f.age);
          next=s.time+(boss.twin?6:13);
        }
        return;
      }
      if(lastForm!==boss.type){
        // The handoff happened in the previous frame, after tick(). Both
        // cooldowns must count this frame so the queued rage cast goes first.
        lastForm=boss.type;next=s.time-dt+1;
      }
      if(!enraged() || s.volume?.changing?.())return;
      if(s.time+1e-8<next || boss.cast || boss.twin?.cast || s.eliteCall.gate || s.doomSeal ||
        s.challenge?.special || s.challenge?.guard>0 || s.volume?.stunned?.() ||
        s.challenge?.hazards.some(m=>m.kind==="annulus") ||
        s.bossEffects.some(m=>m.warning>0 || m.kind==="charge" || m.kind==="sleeve"))return;
      const owner=boss.twin && turn%2 ? boss.twin : boss;
      if(s.wall?.blocks(owner,s.player))return;
      // If the next regular spell is already ready after a seal, give the
      // rage spell the same opportunity to replace the last swing pose.
      if(owner.actionRemaining>0 && !(s.hard && boss.skillTimer<=0))return;
      turn++;
      const spell=run.active=build(owner,s.player,s.bossScale);
      // Keep the entire wind eye (including its safe centre) on open ground.
      if(s.wall)spell.marks=spell.marks.filter(m=>{
        if(s.chapter===4)s.wall.pushOut(m.q,m.r);
        if(m.center){
          // Two-sided seams spread from their centre, not from the screen edge.
          const back=s.wall.length(m.center,m.angle+pi,m.len/2,m.r);
          m.q=step(m.center,m.angle,-back);
          m.len=back+s.wall.length(m.center,m.angle,m.len/2,m.r);
          return m.len>0;
        }
        if(m.len){
          m.len=s.wall.length(m.q,m.angle,m.len,m.r);
          return m.len>0;
        }
        return !s.wall.contains(m.q.x,m.q.y);
      });
      const {name,delay}=spell.spec;
      face(owner,s.player.x-owner.x,s.player.y-owner.y);
      owner.cast={kind:"fury",name,duration:delay,remaining:delay};
      s.hudNext=0;
      globalThis.TangAudio?.play("warning");
    }
    function draw(c,quiet){
      if(!run.active)return;
      c.save();c.translate(-s.camera.x,-s.camera.y);
      paint(c,run.active,quiet);
      c.restore();
    }
    return run;
  }

  // The shared countdown stays at screen resolution. Paint the material
  // underneath the actors on a two-world-pixel grid, anchored to the map.
  let layer,basalt;
  function sheet(w,h){
    const canvas=document.createElement("canvas");
    canvas.width=w;canvas.height=h;
    return canvas;
  }
  function path(c,points){
    c.beginPath();c.moveTo(points[0],points[1]);
    for(let i=2;i<points.length;i+=2)c.lineTo(points[i],points[i+1]);
  }
  function stroke(c,color,width){
    c.strokeStyle=color;c.lineWidth=width;c.stroke();
  }
  function facet(c,color,...points){
    path(c,points);c.closePath();c.fillStyle=color;c.fill();
  }
  function chip(c,x,y,size,shade,light){
    c.fillStyle=shade;c.fillRect(x-size,y-size,2*size,2*size);
    c.fillStyle=light;c.fillRect(x-size,y-size,size*1.4,size);
  }

  // The guardian's broken basalt, with a chipped cap and a hot seam.
  function stoneSprite(){
    const colors={k:"#281324",d:"#462339",p:"#663448",m:"#905057",s:"#ba7162",
      g:"#f0a658",r:"#cd3a22",o:"#ff761d",y:"#ffe678"};
    const rows=[
      "      kkkk     ",
      "    kkggsgk    ",
      "   kggssmmsk   ",
      "  kgsmmppmsgk  ",
      "  ksmppdpppmk  ",
      " kgsmpdkddpmk  ",
      " ksmppdkkddpk  ",
      " kmpmpddrkddpk ",
      "  krppdrooddpk ",
      "  kormrokyorkk ",
      " ksmoyokdpmyrk ",
      " kmppordddppok ",
      " kmppkrddpdprk ",
      " kmpkrddppddpk ",
      "kmporoopkkdddk ",
      "kppkddrompddpk ",
      "kmpddpkoyopdpkk",
      "kdmppdkkdrokpdk",
      " kddpppdddrrdpk",
      " kdkkdddpddpddk",
      "kkdpppkddkkddkk",
      "kddkddddkpdddk ",
      " kkkkkkkkkkkk  "
    ];
    const sprite=sheet(15,rows.length),g=sprite.getContext("2d");
    rows.forEach((row,y)=>[...row].forEach((v,x)=>{
      if(v!==" "){g.fillStyle=colors[v];g.fillRect(x,y,1,1);}
    }));
    return sprite;
  }
  function fracture(c,r,progress,seed,hot){
    for(let i=0;i<8;i++){
      c.save();c.rotate(seed+tau*i/8+.16*Math.sin(i*5));
      const d=r*progress*(.78+.18*Math.sin(i*8)),k=d*(i%2?-.12:.13);
      path(c,[0,0,d*.34,k,d*.54,-k*.3,d*.74,k*.5,d,0]);
      stroke(c,"#371527",hot?6:4);stroke(c,hot?"#ff7620":"#ffb43d",hot?3:2);
      if(hot){
        path(c,[d*.34,k,d*.43,k*2,d*.65,k*2.3]);stroke(c,"#541e29",3);
        path(c,[0,0,d*.34,k,d*.54,-k*.3]);stroke(c,"#fff39b",2);
      }
      c.restore();
    }
  }
  function rock(c,r,u,seed,quiet){
    fracture(c,r,1,seed,true);
    c.fillStyle="#300f20bf";
    c.beginPath();c.ellipse(0,r*.16,r*.7,r*.22,0,0,tau);c.fill();
    path(c,[-r*.59,r*.14,-r*.24,r*.24,0,r*.15,r*.31,r*.22,r*.58,r*.1]);
    stroke(c,"#ff5815",7);stroke(c,"#fff28a",3);
    if(!basalt)basalt=stoneSprite();
    const rise=quiet?1:1-(1-clamp(u*4,0,1))**3;
    const height=rise*(1-clamp((u-.46)/.54,0,1)**1.5);
    for(const side of [-1,1,0]){
      const size=r*(side ? .034+.005*Math.sin(seed+side) : .051);
      const rows=Math.round(height*basalt.height);
      if(!rows)break;
      c.save();c.translate(side*r*.36,r*(side ? .14:.28));c.rotate(side*.31+.1*Math.sin(seed+side));
      c.scale(side||1,1);
      // Reveal rows from the top, keeping the base planted as the stone rises.
      c.drawImage(basalt,0,0,15,rows,-7.5*size,-rows*size,15*size,rows*size);
      c.restore();
    }
    if(quiet)return;
    for(let i=0;i<18;i++){
      const a=seed+i*2.4,d=r*(.31+.61*Math.sqrt(u)),x=Math.cos(a)*d;
      const y=r*.2+Math.sin(a)*d*.5-r*(.23+(i%5)*.16)*4*u*(1-u);
      chip(c,x,y,2+i%4,i%3?"#492338":"#e4501c",i%3?"#ce7961":"#fff78a");
    }
  }
  // A lane hits its entire length on one tick. Keep all ridges and branches
  // fixed along its axis and animate only their height or spread.
  function ridge(c,len,r,u,spec,seed){
    const {symbol,ink}=spec,spread=Math.sin(pi*u),wave=symbol==="wave"||symbol==="fin";
    const root=symbol==="leaf",bolt=symbol==="bolt",lava=symbol==="magma";
    const cut=symbol==="sword"||symbol==="claw",rake=symbol==="rake";
    const base=wave?"#124c80":root?"#46212a":bolt?"#343175":lava?"#51152a":
      rake?"#52222a":symbol==="ice"?"#355ca0":cut?"#492136":"#124b51";
    const edge=rake?"#e59851":root?"#bb7940":ink;
    const n=Math.ceil(len/(wave?14:18)),dx=len/n;
    const offset=i=>r*(wave ? .28:cut||rake ? .08:.36)*Math.sin(seed+i*(wave ? .87:2.35));
    c.beginPath();c.moveTo(-r*.76,0);
    for(let i=0;i<=n;i++)c.lineTo(i*dx,offset(i));
    c.lineTo(len+r*.76,0);
    stroke(c,base,r*(wave?1.12:root ? .88:.65));
    stroke(c,edge,r*(wave ? .72:root ? .52:.36));
    stroke(c,rake?"#793533":root?"#69402c":"#fffad6",r*(rake ? .23:.13));
    for(let i=0;i<n;i++){
      const x=i*dx,y=offset(i),side=i%2?1:-1;
      const tip=r*side*(.46+.36*spread+.12*Math.sin(i*5));
      if(wave){
        path(c,[x,y-r*.19,x+dx*.55,y-r*.48,x+dx,y-r*.29,x+dx,y-r*.12]);
        stroke(c,"#d1ffff",4);
      }else if(root||bolt||lava){
        path(c,[x,y,x+dx*.5,tip*.68,x+dx*.38,tip*.86,x+dx*1.16,tip]);
        stroke(c,base,root?8:5);stroke(c,root?"#cf934b":ink,root?4:3);
        if(root){
          facet(c,"#225238",x+5,tip,x+12,tip-side*9,x+25,tip-side*7,x+13,tip+side*3);
          facet(c,ink,x+6,tip,x+12,tip-side*8,x+22,tip-side*7);
        }else stroke(c,lava?"#ffdf54":"#eeffff",1.8);
      }else if(!rake&&!cut){
        const h=symbol==="horn"?dx*1.65:dx*.79;
        facet(c,base,x-6,y,x+5,y,x+h,tip);
        facet(c,ink,x-3,y,x+3,y,x+h,tip*.87);
        facet(c,"#ebffff",x+3,y,x+9,y,x+h,tip*.87);
      }else if(cut){
        facet(c,ink,x-7,y,x+dx*.85,tip*.7,x+6,y);
      }
      chip(c,x+5,tip,1.5+i%3,rake?"#723127":edge,rake?"#f6b965":"#fffdd5");
    }
  }

  // Broken concentric bands for wind, sound and springs. Arcs have a
  // constant radius during impact; only the foam moves around the rim.
  function surge(c,m,u,spec,seed){
    const {r,inner,half}=m,{symbol,ink}=spec;
    const span=r-inner,bone=symbol==="skull",wind=symbol==="wind";
    const shade=wind?"#ac522a":symbol==="drop"?"#9d396d":"#22515b";
    const bands=symbol==="fang"?4:3;
    for(let k=0;k<bands;k++){
      const radius=inner+span*(k+.5)/bands,w=Math.min(span/bands*.62,21);
      const count=Math.max(1,Math.ceil(half*2*radius/(wind?178:96)));
      const turn=half===pi?seed+u*(k+1)*.66:0;
      for(let j=0;j<count;j++){
        const a=turn-half+2*half*j/count,b=a+2*half/count;
        if(wind||symbol==="fan"){
          // A tapered gust follows the curvature of the safe eye.
          for(let l=0;l<8;l++){
            const angle=a+(b-a)*l/8,rad=radius+w*(l/8-.5);
            c.beginPath();c.arc(0,0,rad,angle,angle+(b-a)*.14);
            stroke(c,shade,w*(l+2)/10);stroke(c,ink,w*(l+1)/13);
            if(l>3)stroke(c,"#fffee0",3);
          }
          continue;
        }
        c.beginPath();c.arc(0,0,radius,a,b-.05);
        stroke(c,shade,w);stroke(c,ink,w*.62);
        c.beginPath();c.arc(0,0,radius+w*.23,a+.05,b-.14);stroke(c,"#fffbd9",3);
      }
    }
    const n=Math.ceil(half*(r+inner)/(bone?25:16));
    for(let i=0;i<n;i++){
      const a=half*(2*(i+.5)/n-1)+(half===pi?u*2:0);
      c.save();c.rotate(a);
      const d=inner+span*(.5+.4*Math.sin(i*7.9+u*3));
      if(bone){
        const x=r-5,y=inner+span*(.1+.25*Math.sin(i*2)**2);
        facet(c,"#263443",x,-11,x,10,y+6,5,y,-3,y+13,-7);
        facet(c,"#fff2c9",x-2,-8,x-3,6,y+7,2,y+3,-3);
      }else if(symbol==="fan"){
        facet(c,"#fffad0",d-20,-3,d+14,-2,d+32,6,d,1);
      }else chip(c,d,0,2+i%4,ink,"#fffde0");
      c.restore();
    }
  }

  function eruption(c,r,u,spec,seed){
    const {symbol,ink}=spec;
    if(symbol==="gourd"||symbol==="sand"){
      c.scale(1,.79);
      for(let i=0;i<6;i++){
        const a=seed+i*2.3+u*4;
        c.beginPath();c.arc(0,0,r*(.17+i*.14),a,a+pi*1.32);
        stroke(c,i%2?"#6c3526":"#324459",r*.16);
        stroke(c,i%2&&symbol==="sand"?"#f6bf75":ink,r*.1);
        stroke(c,"#fff5cc",2);
      }
      return;
    }
    const fire=symbol==="flame"||symbol==="urn"||symbol==="magma";
    const poison=symbol==="sting",lotus=symbol==="flame";
    const count=lotus?8:poison?5:10;
    if(symbol==="magma")fracture(c,r,1,seed,true);
    if(fire&&!lotus){
      // Furnace and lava vents spit upward from a molten pool.
      for(let i=0;i<10;i++){
        const x=Math.sin(i*2.4+seed)*r*.64,y=r*(.1+.06*i);
        const w=r*.21,h=r*(.55+.5*Math.sin(i*3.7+u*5)**2);
        facet(c,"#a92719",x-w,y,x-w*.74,y-h*.63,x+w*.23,y-h,x+w*.35,y-h*.58,x+w,y-h*.73,x+w,y);
        facet(c,ink,x-w*.89,y,x,y-h*.86,x+w*.8,y);
        facet(c,"#ffda44",x-w*.6,y,x+w*.12,y-h*.52,x+w*.53,y);
        chip(c,x,y-h-u*r*.23,2+i%3,ink,"#fff391");
      }
      return;
    }
    c.rotate(seed);
    for(let i=0;i<count;i++){
      c.rotate(tau/count);
      const h=r*(.78+.17*Math.sin(pi*u))*(lotus||poison?1:i%2 ? .49:1);
      const w=r*(lotus ? .23:poison ? .18:.13),bend=poison?w*1.7:lotus?w*Math.sin(i*5+u*5):0;
      facet(c,fire?"#9c1a23":"#52244b",0,0,h*.54,-w*1.3,h,bend,h*.6,w*1.3);
      facet(c,ink,0,0,h*.56,-w,h*.93,bend,h*.61,w);
      facet(c,fire?"#ffcb37":"#fffbd1",0,0,h*.48,-w*.54,h*.79,bend,h*.59,w*.31);
      chip(c,r*.83,w*1.34,2+i%3,ink,"#ffffbd");
    }
    c.fillStyle=fire?"#ffeb62":"#fff8ca";c.beginPath();c.arc(0,0,r*.21,0,tau);c.fill();
  }
  function material(c,m,t,spec,index,quiet){
    const {r,len,inner,half}=m;
    const seed=index*2.41;
    c.save();c.translate(m.q.x,m.q.y);c.rotate(m.angle);
    c.beginPath();
    if(len){
      c.arc(len,0,r,-pi/2,pi/2);c.arc(0,0,r,pi/2,1.5*pi);
    }else{
      c.arc(0,0,r,-half,half);
      if(inner){
        if(half===pi)c.moveTo(-inner,0);
        c.arc(0,0,inner,half,-half,true);
      }
    }
    c.closePath();c.clip();
    if(t<0){
      const charge=quiet ? .54:1+t/spec.delay;
      c.globalAlpha=.2+.45*charge;
      fracture(c,r,.16+.7*charge,seed,false);
    }else{
      const u=quiet ? .28:t/.52;
      c.globalAlpha=clamp((.52-t)/.23,0,1);
      if(spec.symbol==="rock")rock(c,r,u,seed,quiet);
      else if(len)ridge(c,len,r,u,spec,seed);
      else if(inner||spec.symbol==="drop")surge(c,m,u,spec,seed);
      else eruption(c,r,u,spec,seed);
    }
    c.restore();
  }

  function paint(c,f,quiet){
    const {marks,spec,age}=f,cue=SkillCues(c,quiet);
    // Size a shared scratch canvas to this cast's world bounds. No new
    // canvas per particle or frame, even during the nine parallel strikes.
    if(!f.bounds){
      let x=Infinity,y=Infinity,right=-Infinity,bottom=-Infinity;
      for(const m of marks){
        const end=m.len?step(m.q,m.angle,m.len):m.q;
        x=Math.min(x,m.q.x-m.r,end.x-m.r);y=Math.min(y,m.q.y-m.r,end.y-m.r);
        right=Math.max(right,m.q.x+m.r,end.x+m.r);bottom=Math.max(bottom,m.q.y+m.r,end.y+m.r);
      }
      x=Math.floor(x/2)*2;y=Math.floor(y/2)*2;
      f.bounds={x,y,w:Math.ceil((right-x)/2),h:Math.ceil((bottom-y)/2)};
    }
    const {x,y,w,h}=f.bounds;
    if(!layer||layer.width<w||layer.height<h)layer=sheet(Math.max(w,layer?.width||0),Math.max(h,layer?.height||0));
    const g=layer.getContext("2d");
    c.lineJoin="round";c.imageSmoothingEnabled=false;
    // Pending marks go last so a spent burst cannot hide the next countdown.
    for(const warning of [false,true]){
      let painted=false;
      for(let i=0;i<marks.length;i++){
        const m=marks[i],t=age-m.at;
        if(t < -spec.delay || t>=.52 || (t<0)!==warning)continue;
        c.save();
        if(!warning)c.globalAlpha*=quiet ? .24:.48;
        if(m.len)cue.lane(m.q,m.angle,m.len,m.r,t,spec.delay);
        else cue.area(m.q,m.r,t,spec.delay,m.inner,m.angle,m.half);
        c.restore();
        if(warning&&spec.symbol!=="rock")continue;
        if(!painted){
          g.clearRect(0,0,w,h);g.save();g.scale(.5,.5);g.translate(-x,-y);
          g.imageSmoothingEnabled=false;g.lineJoin="bevel";painted=true;
        }
        material(g,m,t,spec,i,quiet);
      }
      if(painted){
        g.restore();
        c.drawImage(layer,0,0,w,h,x,y,w*2,h*2);
      }
    }
  }
  return {create};
})();
