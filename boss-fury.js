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
    function across(q,angle,len,r,wait){lane(step(q,angle,-len),angle,2*len,r,wait);}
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
          if(!f.hit && inside(m,s.player)){f.hit=true;hurt(f.spec.damage,true);}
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
      // If the next regular spell is already ready after a seal, give the
      // rage spell the same opportunity to replace the last swing pose.
      if(owner.actionRemaining>0 && !(s.hard && boss.skillTimer<=0))return;
      turn++;
      const spell=run.active=build(owner,s.player,s.bossScale);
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

  // Small silhouettes, with a dark keyline and a second, lit facet.
  const shapes={
    rock:[[-22,18,-15,-10,-3,-34,9,-21,21,18],[0,13,-3,-28,6,-18,14,14]],
    wave:[[-26,16,-19,2,-9,-16,1,-22,17,-21,24,-11,12,-14,5,-6,10,7,24,10,22,16],[-16,7,-7,-12,4,-19,16,-17,3,-12,-5,1]],
    rake:[[-16,-16,-9,-21,14,-21,14,-10,8,-10,8,13,1,24,-4,14,-6,-7,-15,-7],[-2,-14,5,-14,4,11,1,17]],
    wind:[[-23,13,-4,4,13,-11,16,-23,23,-13,18,4,5,15,-14,20],[-13,13,6,5,18,-9,12,5,2,12]],
    sand:[[-21,12,-9,0,-12,-9,3,-24,20,-12,10,-8,11,2,23,12,8,19,-6,19],[-14,10,0,1,-6,-9,4,-17,3,-7,10,9]],
    leaf:[[-17,17,-19,-3,-9,-17,17,-25,19,-8,11,12,-2,19],[-15,14,13,-20,1,3,9,0]],
    skull:[[-20,-8,-13,-20,11,-20,20,-10,19,7,10,10,9,20,-9,20,-10,10,-19,7],[-13,-12,0,-17,12,-11,1,-8]],
    star:[[-21,-7,-6,-8,0,-24,7,-8,22,-7,11,4,15,20,0,11,-15,20,-11,4],[0,-17,4,-3,15,-5,3,2,0,10,-3,0]],
    gourd:[[-6,-27,6,-27,4,-20,12,-13,11,-6,7,-2,18,6,18,16,10,23,-10,23,-18,16,-18,6,-7,-2,-12,-10,-5,-19],[-13,13,-12,6,-6,3,-3,5,-8,16]],
    sword:[[-4,25,-4,15,-14,13,-12,8,-6,9,-6,-17,0,-30,6,-17,6,9,12,8,14,13,4,15,4,25],[0,-23,4,-16,4,8,0,9]],
    fang:[[-17,-17,17,-20,13,1,6,12,-12,25,-5,7,-6,-4],[-6,-12,12,-16,7,1,-4,14,0,0]],
    flame:[[-19,13,-22,-4,-11,1,-13,-15,0,-30,4,-13,12,-4,17,-15,21,6,11,20,-9,21],[-9,14,0,-10,5,5,10,1,6,16,-2,21]],
    fin:[[-25,14,-12,1,-6,-19,4,-13,16,-2,21,14],[-15,10,-6,2,-3,-10,8,6]],
    claw:[[-16,17,-12,-3,-5,-15,18,-24,4,-12,-2,5,-4,21],[-12,12,-8,-3,0,-15,-5,-2,-7,10]],
    bolt:[[-17,2,4,-25,18,-25,6,-6,17,-6,-10,26,-3,3],[-9,-1,8,-21,0,-3,9,-3,-4,14,2,-1]],
    urn:[[-14,-20,-7,-21,-4,-27,4,-27,7,-21,14,-20,13,-15,-13,-15,-16,-11,-24,-14,-24,0,-17,4,-13,15,-15,22,-8,21,-4,16,4,16,10,22,15,22,13,14,18,4,24,0,24,-14,16,-11,13,-15,-13,-15],[0,-10,9,4,2,11,-8,5]],
    ice:[[-14,4,0,-30,15,3,8,16,0,23,-8,16],[0,-22,1,14,-10,4]],
    horn:[[-19,14,-8,21,7,13,16,-5,20,-26,6,-10,-8,-4],[-11,8,3,0,14,-15,7,3,-5,13]],
    drop:[[-15,13,-14,-2,0,-26,16,0,15,13,6,21,-6,21],[-10,11,-8,-2,0,-15,-3,3,2,15,-5,16]],
    sting:[[-20,13,-16,-6,-4,-19,10,-21,19,-13,20,2,11,17,9,0,1,-4,-6,4,-8,18],[-14,7,-11,-6,1,-16,13,-14,-1,-10]],
    fan:[[-3,21,-24,-8,-19,-18,-8,-23,8,-23,19,-18,24,-8,3,21],[0,17,-13,-16,-7,-18,0,7,6,-18,11,-16]],
    magma:[[-22,5,-13,-19,3,-25,19,-13,24,7,9,21,-12,20],[-13,-15,1,-4,12,-13,5,0,13,13,0,5,-7,17,-4,0]]
  };
  function glyph(c,spec,x,y,size,angle){
    c.save();c.translate(Math.round(x),Math.round(y));c.rotate(angle);c.scale(size,size);
    const [base,light]=shapes[spec.symbol];
    function facet(points,color,edge){
      c.beginPath();
      for(let i=0;i<points.length;i+=2)c.lineTo(points[i],points[i+1]);
      c.closePath();
      if(edge){c.strokeStyle="#321631";c.lineWidth=6;c.stroke();}
      c.fillStyle=color;c.fill();
    }
    facet(base,spec.ink,true);facet(light,"#fffaca");
    if(spec.symbol==="skull"){
      c.fillStyle="#1d263c";c.fillRect(-14,-4,10,9);c.fillRect(4,-4,10,9);
      c.fillRect(-2,6,4,4);c.fillRect(-5,14,3,6);c.fillRect(2,14,3,6);
    }
    c.restore();
  }
  // Motion on the ground follows the element. These strokes have no
  // collision of their own and never extend the actual danger window.
  function impact(c,m,spec,u){
    const k=spec.symbol, rise=Math.sin(pi*u), travel=1-(1-u)**3;
    c.save();c.translate(m.q.x,m.q.y);
    c.lineCap="round";
    function trace(col,width){c.strokeStyle=col;c.lineWidth=width;c.stroke();}
    if(m.len){
      c.rotate(m.angle);
      const crack=k==="bolt" || k==="magma" || k==="leaf";
      const cut=["sword","ice","claw","horn","rake"].includes(k);
      if(crack || cut){
        c.beginPath();c.moveTo(0,0);
        for(let i=1;i<=16;i++){
          const x=i*m.len/16,y=crack?Math.sin(i*4.3)*m.r*.45:0;
          c.lineTo(x,y);
          if(crack && i%3===1){
            c.lineTo(x+17,(i%2?1:-1)*m.r*.92);c.moveTo(x,y);
          }
        }
        trace("#29172f",m.r*.74);trace(spec.ink,m.r*.51);trace("#fffad5",3);
      }
      if(k==="rake"){
        const x=m.len*travel;
        for(let i=0;i<10;i++){
          const d=Math.min(x,9*i),y=(i%2?1:-1)*(4+rise*i*2);
          c.fillStyle=i%3?"#ae582c":"#ffba5e";
          c.fillRect(x-d,y,6,5);
        }
        glyph(c,spec,x,0,1.05,pi/2);
      }
      if(k==="wave" || k==="fin"){
        for(let j=-1;j<=1;j++){
          c.beginPath();
          for(let x=0;x<=m.len;x+=6)c.lineTo(x,j*13+8*Math.sin(x*.069+u*9));
          trace("#095679",10);trace(spec.ink,7);trace("#dbffff",2);
        }
      }
    }else if(k==="rock" || k==="magma" || k==="sand"){
      // Jagged cracks branch outward before the stone spires break through.
      for(let i=0;i<7;i++){
        c.rotate(tau/7);
        const end=m.r*(.6+.4*travel);
        c.beginPath();c.moveTo(0,0);c.lineTo(.44*end,7);c.lineTo(.66*end,-4);c.lineTo(end,0);
        trace("#341832",8);trace(spec.ink,3);
      }
      if(k==="rock")for(const side of [-1,1]){
        glyph(c,spec,side*m.r*.54,-rise*m.r*.44,m.r/59,side*.36);
      }
    }else if(k==="flame" || k==="urn"){
      for(let i=0;i<8;i++){
        c.rotate(pi/4);
        const r=m.r*(.35+.66*rise);
        c.beginPath();c.moveTo(0,0);c.quadraticCurveTo(-r*.5,-r*.4,0,-r);
        c.quadraticCurveTo(r*.55,-r*.5,0,0);c.fillStyle="#ed4321";c.fill();trace("#ffdc62",3);
      }
    }else if(k==="wind" || k==="drop" || k==="fang" || k==="fan"){
      const n=k==="wind"?5:3;
      for(let j=0;j<n;j++){
        const radius=m.inner+(m.r-m.inner)*((u+j/n)%1);
        const start=m.half===pi?j*tau/n+u*3:m.angle-m.half;
        c.beginPath();c.arc(0,0,radius,start,start+(m.half===pi?2.7:2*m.half));
        trace(spec.ink,8);trace("#fff8db",3);
      }
    }else{
      // Inward spokes and a flare on the star, poison and soul marks.
      c.rotate(m.angle);
      for(let j=0;j<8;j++){
        const angle=-m.half+2*m.half*(j+.5)/8;
        const r=m.inner+(m.r-m.inner)*(.5+.46*rise);
        c.beginPath();c.arc(0,0,r,angle-.09,angle+.09);
        trace(spec.ink,7);trace("#ffffcf",2);
      }
    }
    c.restore();
  }
  function paint(c,f,quiet){
    const {marks,spec,age}=f, cue=SkillCues(c,quiet);
    c.lineJoin="round";
    for(const m of marks){
      const t=age-m.at;
      if(t < -spec.delay)continue;
      if(m.len)cue.lane(m.q,m.angle,m.len,m.r,t,spec.delay);
      else cue.area(m.q,m.r,t,spec.delay,m.inner,m.angle,m.half);
    }
    for(const m of marks){
      const t=age-m.at;
      if(t < -spec.delay || t>.52)continue;
      const u=clamp(t/.52,0,1),charge=clamp(1+t/spec.delay,0,1);
      const r=m.len?m.r:(m.r-m.inner)/2;
      const size=clamp(r/32,.52,m.inner ? .89 : 1.25);
      const arc=m.half<pi,ring=m.inner && !arc;
      const count=m.len?Math.max(1,Math.floor(m.len/92)):ring?10:arc && m.half>.5?5:1;
      c.save();
      c.globalAlpha=t<0 ? .55+.45*charge:Math.min(1,3*(1-u));
      if(t>=0 && !quiet){
        impact(c,m,spec,u);
        if(spec.symbol==="rake"){c.restore();continue;}
      }
      for(let j=0;j<count;j++){
        const angle=ring?tau*j/count+(quiet?0:age*.56):arc?m.angle+m.half*(2*(j+.5)/count-1):m.angle;
        const q=m.len?step(m.q,angle,(j+.5)*m.len/count):
          ring||arc?step(m.q,angle,(m.r+m.inner)/2):m.q;
        const dir=m.len?m.angle+pi/2:ring||arc?angle+pi/2:0;
        if(t<0){
          glyph(c,spec,q.x,q.y,size*(quiet ? .6 : .4+.27*charge),dir);
          continue;
        }
        const lift=quiet?0:Math.sin(pi*u), travel=quiet?0:1-(1-u)**3;
        const pos=m.len?step(q,angle,(travel-.5)*52):q;
        // Fracture the painted lane or erupt upwards from the marked ground.
        if(!quiet){
          const rays=count>1?5:12;
          for(let i=0;i<rays;i++){
            const a=tau*i/rays+j*.7, d=(13+travel*(i%2?34:51))*size;
            const p=step(q,a,d),tip=step(p,a,13*(1-u));
            c.beginPath();c.moveTo(p.x,p.y);c.lineTo(tip.x,tip.y);
            c.strokeStyle=i%2?spec.ink:"#fff4c0";c.lineWidth=4;c.stroke();
          }
        }
        glyph(c,spec,pos.x,pos.y-(m.len?0:lift*size*27),size*(1+.42*lift),dir);
      }
      c.restore();
    }
  }
  return {create};
})();
