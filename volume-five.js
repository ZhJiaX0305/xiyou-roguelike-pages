// 一扇清凉. Positions and telegraphs are measured in the same world coordinates.
var FifthVolume=(function(){
  "use strict";
  const tau=Math.PI*2;
  const point=({x,y})=>({x,y});
  const dist=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y);
  const clamp=(n,a,b)=>Math.max(a,Math.min(n,b));
  const polar=(q,a,d)=>({x:q.x+d*Math.cos(a),y:q.y+d*Math.sin(a)});
  const sheets={};
  function prepare(id){
    const keys=["mob"];
    if(id!==17)keys.push("lords");
    if(id!==16)keys.push("ladies");
    for(const k of keys){
      if(sheets[k])continue;
      const img=sheets[k]=new Image();
      img.src="./assets/pixel/boss-animation/volume5-"+k+".webp";
    }
  }
  const titles=["如意真仙","蝎子精","铁扇公主","牛魔王"];
  const colors=["#8effdb","#c097ff","#b3ffa2","#ffcd68"];
  const spells=[
    ["goldHook","如意钩","横移避钩",1.18,19],
    ["wellLock","封泉葫芦","引至泉锁",2.75,22],
    ["sting","倒马毒桩","远离毒池",1.05,16],
    ["chord","琵琶断弦","避亮弦",1.29,19],
    ["shelter","芭蕉罡风","躲到石后",1.95,24],
    ["fanLeaf","飞叶斩","穿叶隙",1.2,20],
    ["cudgel","混铁棍","避开落点",1.46,23],
    ["quench","烈焰封山","夺扇灭火",2.24,26]
  ];
  function create(s,api){
    const {ctx,canvas,quiet,face,hurt,burst,popup,chime}=api;
    const {player:p,camera,world,chapter}=s;
    const {ring,disc,path,spark,flame,seal,sprite}=campaignArt(s,api);
    prepare(chapter);
    let boss,fx,phase=chapter-16,stun=0,pools=[];
    function spawn(e){boss=e;boss.type=titles[phase];}
    function particles(q,ink,n=16){
      if(!quiet)for(let i=0;i<n;i++)burst(q.x,q.y-28,ink,165);
    }
    function clear(){
      boss.cast=null;fx=null;s.bossEffects=[];s.hudNext=0;
    }
    function defeat(){clear();pools=[];stun=0;particles(boss,colors[phase],28);}
    function change(){
      // Preserve hits, target identity, formation progress and the single health pool.
      clear();phase=3;
      api.bossMusic?.(2);
      boss.type=titles[phase];boss.skillIndex=0;boss.skillTimer=1;
      boss.attack=1.3;boss.actionRemaining=0;boss.speed=1.23*(boss.chaseFactor??1);
      particles(boss,"#ffcd68",24);
      popup("牛魔王夺扇 · 当心混铁棍",p.x,p.y-106,"#ffdf83");
      chime([392,262,196],.4);
    }
    function interrupt(msg){
      fx.broken=true;stun=2.35;s.hudNext=0;
      popup(msg,p.x,p.y-100,"#baffeb");particles(boss,"#96ffe0");
      chime([659,784,988],.27);
    }
    function cast(){
      const [kind,name,hint,delay,damage]=spells[phase*2+boss.skillIndex%2];
      const hard=boss.hp<=boss.maxHp*.5;
      const dx=p.x<world.width*.5?1:-1,dy=p.y<world.height*.5?1:-1;
      const alt=boss.skillIndex%4>=2;
      const f=fx={kind,name,hint,delay,damage,hard,age:0,warning:delay,end:delay+.5,
        origin:point(boss),owner:boss,target:point(p),marks:[]};
      const a=f.angle=Math.atan2(p.y-boss.y,p.x-boss.x);
      if(kind==="goldHook"){
        f.reach=dist(boss,p)+112;f.radius=(hard?44:37)*s.bossScale;
        if(s.wall)f.reach=s.wall.length(f.origin,a,f.reach,f.radius);
        f.travel=Math.max(.49,f.reach/650);f.end=delay+2*f.travel+.24;
        f.head=point(boss);f.returnHit={};
      }else if(kind==="wellLock"){
        f.lockAt=1.65;f.radius=(hard?78:66)*s.bossScale;
        f.lock={x:p.x+dx*108,y:p.y+dy*48};
        s.paths?.objective(f.lock,p);
      }else if(kind==="sting"){
        f.count=hard?4:3;f.radius=55*s.bossScale;
        f.end=delay+(f.count-1)*.81+.38;
      }else if(kind==="chord"){
        f.horizontal=alt;f.width=(hard?35:30)*s.bossScale;
        const center=alt?p.y:p.x;
        for(let j=0;j<(hard?3:2);j++){
          const lines=[];
          for(let i=-4;i<=4;i++){
            const n=center+(i*2+j%2)*91;
            const q=alt?{x:p.x,y:n}:{x:n,y:p.y};
            const axis=alt?p.x:p.y;
            const span=s.wall?.span(q,alt?0:Math.PI/2,world.width,f.width);
            lines.push({n,lo:span?axis-span.back:0,hi:span?axis+span.front:world.width});
          }
          f.marks.push({at:delay+j*1.04,lines});
        }
        f.end=f.marks.at(-1).at+.37;
      }else if(kind==="shelter"){
        f.dir=dx;f.rock={x:p.x+dx*61,y:p.y+dy*62};
        f.cover={x:f.rock.x+dx*69,y:f.rock.y,halfWidth:69/s.bossScale,halfHeight:51/s.bossScale};
        s.paths?.objective(f.cover,p);
        f.rock={x:f.cover.x-dx*69,y:f.cover.y};
      }else if(kind==="fanLeaf"){
        f.radius=36*s.bossScale;f.dir=dy;
        f.start=p.y-dy*152;f.y=f.start;
        f.end=delay+1.92;
        const len=(f.end-delay)*336;
        for(let i=-4;i<=4;i++){
          const x=p.x+i*154;
          const reach=s.wall?.length({x,y:f.start},dy*Math.PI/2,len,f.radius)??len;
          if(reach>0)f.marks.push({x,reach});
        }
      }else if(kind==="cudgel"){
        f.radius=90*s.bossScale;f.shardRadius=25*s.bossScale;f.end=delay+1.28;
        const len=55+(f.end-delay)*242;
        for(let i=0;i<8;i++){
          const angle=a+tau*i/8,reach=s.wall?.length(f.target,angle,len,f.shardRadius)??len;
          if(reach>55)f.marks.push({angle,reach,...point(p)});
        }
      }else{
        f.fan={x:p.x+dx*132,y:p.y+dy*(alt?73:32)};
        s.paths?.objective(f.fan,p);
        f.radius=45/s.bossScale;
      }
      boss.moving=false;face(boss,p.x-boss.x,p.y-boss.y);
      boss.skillIndex++;boss.cast={kind,name,duration:delay,remaining:delay};
      s.bossEffects=[f];s.hudNext=0;
      chime([[392,587],[494,370],[659,784],[196,147]][phase],.26);
    }
    function hit(mark,inside,damage=fx.damage){
      if(mark.fired)return;
      mark.fired=true;
      if(inside)hurt(damage,true,false,false,fx);
      chime([165,110],.16,.025);
    }
    function updatePools(dt){
      for(const q of pools){
        q.left-=dt;q.next-=dt;
        if(q.left>0&&q.next<=0&&dist(q,p)<=q.radius && !s.wall?.blocks(q,p)){
          hurt(8,true,false,false,{name:"残留毒池",hint:"毒刺落下后绕开残留的紫色毒池"});q.next=.92;
        }
      }
      pools=pools.filter(q=>q.left>0);
    }
    function tick(dt){
      const f=fx;f.age+=dt;
      const t=f.age-f.delay;
      f.warning=boss.cast.remaining=Math.max(0,-t);
      switch(f.kind){
        case "goldHook":{
          if(t<0||t>2*f.travel)break;
          const u=t/f.travel;
          f.head=polar(f.origin,f.angle,f.reach*(1-Math.abs(1-u)));
          if(f.reach>0 && dist(f.head,p)<=f.radius && !s.wall?.blocks(f.head,p))hit(u>1?f.returnHit:f,true);
          break;
        }
        case "wellLock":
          if(!f.locked){
            f.target=point(p);
            if(f.age>=f.lockAt){
              f.locked=true;f.aligned=dist(f.lock,f.target)<=46;
              chime([880],.17);s.hudNext=0;
            }
          }
          if(t>=0&&!f.fired){
            hit(f,dist(p,f.target)<=f.radius && !s.wall?.blocks(f.target,p));
            particles(f.target,"#90f4ff");
            if(f.aligned)interrupt("泉锁已破");
          }
          break;
        case "sting":
          if(f.marks.length<f.count&&f.age>=.81*f.marks.length)
            f.marks.push({...point(p),at:f.age+f.delay});
          for(const q of f.marks)if(!q.fired&&f.age>=q.at){
            hit(q,dist(p,q)<=f.radius && !s.wall?.blocks(q,p));
            pools.push({...point(q),radius:f.radius,left:3.65,next:.8});
            particles(q,"#abfc68",7);
          }
          break;
        case "chord":
          for(const m of f.marks)if(!m.fired&&f.age>=m.at){
            const along=f.horizontal?p.x:p.y,side=f.horizontal?p.y:p.x;
            hit(m,m.lines.some(({n,lo,hi})=>Math.abs(side-n)<=f.width && along>=lo && along<=hi));
            chime([523,659,784],.22);
          }
          break;
        case "shelter":
          if(t>=0){
            const c=f.cover;
            hit(f,Math.abs(p.x-c.x)>c.halfWidth||Math.abs(p.y-c.y)>c.halfHeight);
          }
          break;
        case "fanLeaf":
          if(t>=0){
            f.y=f.start+f.dir*t*336;
            if(!f.fired&&f.marks.some(m=>t*336<=m.reach && Math.hypot(p.x-m.x,p.y-f.y)<=f.radius &&
              !s.wall?.blocks({x:m.x,y:f.y},p)))hit(f,true);
          }
          break;
        case "cudgel":
          if(t>=0){
            if(!f.fired)particles(f.target,"#ffac43",20);
            hit(f,dist(f.target,p)<=f.radius && !s.wall?.blocks(f.target,p));
            for(const m of f.marks){
              if(55+t*242>m.reach)continue;
              Object.assign(m,polar(f.target,m.angle,55+t*242));
              if(dist(m,p)<=f.shardRadius && !s.wall?.blocks(m,p))hit(m,true,14);
            }
          }
          break;
        case "quench":
          if(!f.broken&&!f.fired){
            if(dist(p,f.fan)<=f.radius){
              interrupt("借扇息火");f.end=f.age+.64;
            }else if(t>=0)hit(f,true);
          }
          break;
      }
      if(f.age>=f.end){
        boss.attack=Math.max(.55,boss.attack);
        boss.skillTimer=api.recovery(boss, 3.65);clear();
      }
    }
    function changing(){return phase===2&&boss.hp<=boss.maxHp/2;}
    function update(dt){
      if(!boss||boss.dead||s.bossDefeated)return;
      if(s.fury?.active){updatePools(dt);return;}
      if(changing()){change();return;}
      stun=Math.max(0,stun-dt);updatePools(dt);
      if(s.eliteCall && s.eliteCall.gate)return;
      if(fx)tick(dt);
      else if(!stun&&(boss.skillTimer-=dt)<=0 && !s.doomSeal && !s.wall?.blocks(boss,p)){cast();tick(0);}
    }
    function label(){
      if(stun>0)return "破招 · 停手 "+stun.toFixed(1);
      if(!fx)return boss&&boss.hp<=boss.maxHp/2?"狂暴":"";
      const f=fx;
      let hint=f.hint,left=f.warning;
      if(f.kind==="wellLock"&&!f.locked){
        hint=dist(f.target,f.lock)<=46?"已对准":"引到锁上";left=f.lockAt-f.age;
      }
      if(f.locked)hint="快离开";
      if(f.kind==="goldHook"&&f.age>=f.delay+f.travel)hint="回钩";
      if(f.kind==="sting"||f.kind==="chord"){
        const mark=f.marks.find(m=>!m.fired);
        if(mark)left=mark.at-f.age;
      }
      if(f.kind==="cudgel"&&f.fired)hint="躲碎岩";
      return f.name+" · "+hint+(left>0?" "+left.toFixed(1):"");
    }

    // Ground warnings and projectiles share the same centres, radii and clocks as tick().
    function hook(f,t){
      ctx.save();ctx.translate(f.origin.x,f.origin.y);ctx.rotate(f.angle);
      const r=f.radius,d=dist(f.origin,f.head);
      if(t<0)cue.flight({x:0,y:0},0,f.reach,r,1+t/f.delay);
      else if(t<f.travel)cue.flight({x:f.reach,y:0},Math.PI,f.reach,r,t/f.travel);
      if(t>=0&&t<=2*f.travel){
        for(let x=6;x<d;x+=15){
          disc(x,0,11,6,"#5c2d1a");disc(x,0,9,4,"#ffda7c");disc(x,0,6,2,"#90501e");
        }
        ctx.translate(d,0);
        ring(0,0,r,"#fff2bcab");
        const h=[-28,0,15,0,24,-8,24,-21,16,-27,5,-25,-4,-13,9,-17,14,-13,10,-8,-28,-8];
        path(h,"#4d221e",7);path(h,"#ffbf31");path([-27,-6,12,-6,19,-12,18,-20,11,-24],"#fff9b9",3);
        spark(22,-21,8,"#ffd335");
      }
      ctx.restore();
    }
    function well(f,t){
      const q=f.lock,g=f.target;
      cue.area(g,f.radius,t,f.delay);
      if(!f.fired){
        seal(q,46,Math.min(1,f.age/f.lockAt),"#38f3c2");
        disc(q.x,q.y,28,28,"#145d58");
        ring(q.x,q.y-4,12,"#ffe9aa",6,Math.PI,tau);
        ctx.fillStyle="#ffbe38";ctx.fillRect(q.x-17,q.y-5,34,23);
        disc(q.x,q.y+4,4,4,"#50201b");path([q.x,q.y+4,q.x,q.y+12],"#50201b",4);

        if(!f.locked&&dist(q,g)<=46)ring(q.x,q.y,51,"#b6ffdb",5);
        const x=g.x,y=g.y-(quiet?86:Math.min(117,-t*310));
        BossPixels.draw(ctx,"flask",x,y-10,69);
      }else{
        for(let i=0;i<12;i++){
          const a=i*tau/12,h=quiet?22:Math.sin(t*tau)*26;
          const u=polar(g,a,f.radius*.68);
          path([u.x,u.y,u.x+Math.sin(i)*6,u.y-h],"#157e8b",8);
          path([u.x,u.y,u.x+Math.sin(i)*6,u.y-h],"#bbfff1",4);
        }
        ring(g.x,g.y,f.radius*.9,"#91fff6",4);
      }
    }
    function poison(f){
      for(const m of f.marks){
        cue.area(m,f.radius,f.age-m.at,f.delay);
        if(m.fired)continue;
        const u=1-(m.at-f.age)/f.delay;
        ctx.save();ctx.translate(m.x,m.y-(quiet?55:85*(1-u**4)));
        for(let j=0;j<4;j++){
          const x=24+j*8,y=-31-j*14;
          disc(x,y,15,11,"#301532");disc(x,y-2,12,8,"#9251b8");disc(x-4,y-5,5,2,"#efbafe");
        }
        path([9,-45,29,-32,23,-13,0,0,10,-21],"#330c4a");
        path([10,-42,24,-30,20,-17,4,-5,14,-22],"#b5ff49");
        spark(5,-6,6,"#deffa2");ctx.restore();
      }
    }
    function strings(f){
      const next=f.marks.find(m=>!m.fired);
      for(const m of f.marks){
        if(m!==next&&(!m.fired||f.age-m.at>.24))continue;
        const delay=m===f.marks[0]?f.delay:1.04;
        ctx.save();ctx.translate(camera.x,camera.y);
        if(f.horizontal)ctx.transform(0,1,1,0,0,0);
        const h=f.horizontal?canvas.width:canvas.height;
        const offset=f.horizontal?camera.x:camera.y;
        for(const {n,lo,hi} of m.lines){
          const x=n-(f.horizontal?camera.y:camera.x),w=f.width;
          if(x< -w||x>(f.horizontal?canvas.height:canvas.width)+w)continue;
          const top=Math.max(-2,lo-offset),bottom=Math.min(h+2,hi-offset);
          if(top>=bottom)continue;
          const start={x,y:top},age=f.age-m.at;
          cue.lane(start,Math.PI/2,bottom-top,w,age,delay,false);
          // Two taut strings snap across the full lane at the same instant.
          if(age<0){
            for(const side of [-1,1]){
              const u=x+side*w*.38;
              path([u,top,u,bottom],"#59213d",5);
              path([u,top,u,bottom],"#ffd7b7",2);
              for(let y=top+60;y<bottom;y+=142)spark(u,y,4,"#fff2a0");
            }
          }else BossPixels.seam(ctx,start,Math.PI/2,bottom-top,w,age,"string",quiet);
        }
        ctx.restore();
      }
    }
    function shelter(f,t){
      const q=f.rock,c=f.cover;
      cue.field(camera,canvas,t,f.delay,c);
      for(let i=0;i<25;i++){
        const y=camera.y+(i+.4)*canvas.height/25;
        if(Math.abs(y-q.y)<54)continue;
        const x=camera.x+(i*277+(quiet?0:f.age*430*f.dir)+2100)%(canvas.width+200)-100;
        path([x-110*f.dir,y+6,x-22*f.dir,y,x,y-9,x-4*f.dir,y-17,x-17*f.dir,y-13],t<0?"#c5ffddac":"#edffed",t<0?3:7);
      }
      ctx.fillStyle="#116e5ec4";ctx.fillRect(c.x-c.halfWidth,c.y-c.halfHeight,2*c.halfWidth,2*c.halfHeight);
      ctx.lineWidth=4;ctx.strokeStyle="#87ffbf";ctx.strokeRect(c.x-c.halfWidth,c.y-c.halfHeight,2*c.halfWidth,2*c.halfHeight);
      for(let a=-1;a<=1;a++){
        const x=c.x+33*a;
        path([x-7*f.dir,c.y-14,x+6*f.dir,c.y,x-7*f.dir,c.y+14],"#adffbc",5);
      }
      ctx.save();ctx.translate(q.x,q.y);
      path([-41,46,-34,-38,-16,-70,7,-64,18,-37,16,52],"#362439");
      path([-37,42,-29,-38,-15,-65,1,-57,13,-36,9,46,-17,30],"#716177");
      path([-29,-38,-15,-65,1,-57,6,-40,-13,-19],"#d5abb1");
      path([-23,23,-12,-9,7,-31,2,7,-8,14,2,35],"#4b3c53");
      ctx.restore();
    }
    function leaf(q,angle,size){
      ctx.save();ctx.translate(q.x,q.y);ctx.rotate(angle);ctx.scale(size,size);
      BossPixels.draw(ctx,"leaf",0,0,66);
      ctx.restore();
    }
    function leaves(f,t){
      for(const m of f.marks){
        if(t*336>m.reach)continue;
        const x=m.x,y=f.y;
        if(t<0){
          cue.flight({x,y},f.dir*Math.PI/2,m.reach,f.radius,1+t/f.delay);
        }else{
          for(let j=-1;j<=1;j++)path([x+14*j,y-15*f.dir,x+11*j,y-85*f.dir],"#d0ff9599",4);
        }
        ring(x,y,f.radius,"#e0ffad",2);
        leaf({x,y},f.dir>0?Math.PI:0,.97);
      }
    }
    function smash(f,t){
      const q=f.target;
      if(t<0){
        for(const m of f.marks)
          cue.flight(polar(q,m.angle,55),m.angle,m.reach-55,f.shardRadius,1+t/f.delay);
      }else{
        if(t<.4){
          ctx.save();ctx.globalAlpha*=clamp((.4-t)*5,0,1);
          for(let j=0;j<10;j++){
            ctx.save();ctx.translate(q.x,q.y);ctx.rotate(tau*j/10);
            const d=f.radius*(.75+.18*Math.sin(j*7));
            const crack=[0,0,d*.36,9,d*.62,-8,d,-2];
            path(crack,"#401827",8);path(crack,"#ff7525",4);ctx.restore();
          }
          ctx.restore();
        }
        for(const m of f.marks){
          if(55+t*242>m.reach)continue;
          ctx.save();ctx.translate(m.x,m.y);ctx.rotate(m.angle);
          path([-6,-18,-63,0,-6,18],"#f35a28a1");path([-6,-11,-45,0,-6,11],"#ffc532");
          BossPixels.draw(ctx,"rock",0,0,43);
          ctx.restore();
        }
      }
      cue.area(q,f.radius,t,f.delay);
      if(t<.2){
        ctx.save();ctx.translate(q.x,q.y+Math.min(0,t*260));ctx.rotate(.23);
        ctx.fillStyle="#221d30";ctx.fillRect(-20,-206,40,207);
        ctx.fillStyle="#463349";ctx.fillRect(-16,-206,24,207);
        ctx.fillStyle="#7b7080";ctx.fillRect(-14,-206,8,207);
        for(let i=0;i<7;i++){
          const y=-146+13*i;
          ctx.fillStyle="#a85b35";ctx.fillRect(-12,y,6,6);ctx.fillRect(-6,y+5,7,5);ctx.fillRect(1,y,7,5);
          ctx.fillStyle="#f6bd58";ctx.fillRect(-12,y,5,3);
        }
        for(const y of [-200,-170,-52,-25]){
          ctx.fillStyle="#be6023";ctx.fillRect(-23,y,46,16);
          ctx.fillStyle="#ffdb69";ctx.fillRect(-22,y,36,8);
          ctx.fillStyle="#fff7c4";ctx.fillRect(-15,y,9,7);
        }
        ctx.restore();
      }
    }
    function fire(f,t){
      if(f.broken){
        const d=.64-f.end+f.age;
        for(let i=0;i<3;i++)ring(f.fan.x,f.fan.y,25+d*400+i*24,"#adffde",3);
      }else{
        cue.field(camera,canvas,t,f.delay,f.fan,f.radius);
        const r=42+Math.max(0,-t)*90;
        for(let i=0;i<18;i++){
          const q=polar(p,i*tau/18,r);
          flame(q.x,q.y+10,quiet?34:42+Math.sin(i+f.age*13)*11,i%2===0);
        }
        if(!f.fired){
          seal(f.fan,f.radius,f.age/f.delay,"#81ffbd");
          disc(f.fan.x,f.fan.y,36,36,"#165443");
          leaf(f.fan,.55,1);spark(f.fan.x+23,f.fan.y-22,9,"#ffea7b");
        }
      }
    }
    const painters={goldHook:hook,wellLock:well,sting:poison,chord:strings,shelter,fanLeaf:leaves,cudgel:smash,quench:fire};
    let cue;
    function draw(){
      cue ??= SkillCues(ctx,quiet,.47);
      if(!fx&&!stun)return;
      ctx.save();ctx.translate(-camera.x,-camera.y);
      if(fx)painters[fx.kind](fx,fx.age-fx.delay);
      if(stun)for(let i=0;i<4;i++){
        const a=i*tau/4+(quiet?0:stun*4);
        spark(boss.x+33*Math.cos(a),boss.y-167+Math.sin(a)*10,8,"#fff49d");
      }
      ctx.restore();
    }
    function shadow(){
      for(const q of pools){
        const x=q.x-camera.x,y=q.y-camera.y;
        ctx.save();ctx.globalAlpha=clamp(q.left*3,0,1);
        disc(x,y,q.radius,q.radius,"#481150c7");ring(x,y,q.radius,"#afee66",3);
        ring(x,y,q.radius-8,"#bf61ca",2);
        for(let i=0;i<9;i++){
          const a=i*2.4,r=Math.sqrt(i)*13;
          const size=quiet?4:4+Math.sin(i+q.left*5)*2;
          disc(x+Math.cos(a)*r,y+Math.sin(a)*r,size,size,"#adf572");
        }
        ctx.restore();
      }
    }
    // Each pose stores its source rectangle and the horizontal foot anchor.
    const frames=[
      [[87,4,276,421,211],[535,4,289,421,650],[980,0,259,424,1114],[1420,0,268,424,1552]],
      [[80,3,310,422,205],[554,3,269,426,645],[994,3,252,429,1107],[1413,3,238,429,1547]],
      [[60,444,343,434,213],[532,444,319,434,658],[966,445,272,436,1103],[1419,445,254,436,1544]],
      [[24,444,404,433,190],[487,444,374,433,630],[902,445,409,432,1107],[1376,445,366,432,1555]]
    ];
    const mobs=[
      [[20,11,269,354,139],[332,11,267,354,451],[634,11,297,359,782],[958,11,276,359,1097]],
      [[4,424,295,363,156],[327,424,287,363,469],[629,420,309,369,779],[957,420,283,369,1093]],
      [[20,848,256,384,145],[342,848,247,384,458],[646,844,266,393,786],[959,844,268,393,1099]]
    ];
    function bossHeight(){return [154,153,156,169][phase] * (chapter===18 && s.challenge?.special ? 1.2 : 1);}
    function actor(e){
      if(e.boss)sprite(e,phase===0||phase===3?sheets.lords:sheets.ladies,frames[phase],bossHeight(),colors[phase]);
      else sprite(e,sheets.mob,mobs[chapter-16],61,colors[phase]);
    }
    function scenery(){
      if(quiet)return;
      const h=canvas.height;
      // The combat clock stops during the victory animation.
      if(chapter===18&&s.bossDefeated&&s.bossDeaths.length){
        const t=s.bossDeaths[0].deathTime, w=canvas.width;
        ctx.save();
        ctx.globalAlpha=Math.min(1,t*2);
        ctx.fillStyle="#27568483";ctx.fillRect(-12,-12,w+24,h+24);
        for(let i=0;i<96;i++){
          const x=(i*197+w-t*84)%w,y=(i*137+t*710)%h;
          path([x,y,x-3,y+21],"#bff6ffac",2);
          if(i%4===0){
            const u=(t+i*.237)%1;
            disc(i*153%w,h*(.5+(i*43%48)/100),u*21,u*4,"#81dce955");
          }
        }
        ctx.restore();
        return;
      }
      // Drifting petals, glints and embers share the terrain's coordinate system.
      const spanX=world.width+320,spanY=world.height+320;
      for(let i=0;i<155;i++){
        const x=Math.round((i*229+s.time*18+12*Math.sin(s.time+i)+20)%spanX)-160-camera.x;
        const dy=(i*141+s.time*(28+i%7*3))%spanY;
        const y=Math.round(chapter===16?dy:spanY-dy)-160-camera.y;
        if(x<-10||x>canvas.width+10||y<-10||y>h+10)continue;
        if(chapter===16)path([x,y,x+5,y-2,x+8,y+1,x+3,y+4],"#ffb0d4be");
        else if(chapter===17)disc(x,y,2,2,"#cbb0ff91");
        else path([x,y,x-2,y+6],"#ffc05eab",2);
      }
    }
    return {changing,stunned:()=>stun>0,spawn,defeat,update,label,draw,scenery,shadow,bossHeight,actor,control:()=>!!fx||stun>0};
  }
  return {prepare,create};
})();
