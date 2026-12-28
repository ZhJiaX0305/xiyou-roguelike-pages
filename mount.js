// White Dragon Horse. Equipment is independent of refundable training and run stats.
var DragonHorse = (function(){
  "use strict";
  const skins = [
    // coat (shadow, mid, light), mane (shadow, mid, light), saddle, trim, glint
    ["玉龙白马","白鬃金鞍 · 踏水生莲","通关鹰愁涧","8694bc ccdcf0 fffdf3 425077 84aec9 e3ffff 9f202c ffb538 fffbb4"],
    ["青云踏雪","苍青长鬃 · 足下生云","3000 因果金币","638db3 b3e3e0 f5fff2 145574 1daca4 83ffe1 195373 f1b544 e5fff3"],
    ["赤焰龙驹","赤金鬃焰 · 蹄印留火","通关五庄观","6d2832 c54828 ff9652 8f1c30 ff5622 ffd641 411b30 ffb332 fff49c"],
    ["幽冥夜骐","玄铁覆甲 · 幽火引路","通关平顶山","1e183c 493761 8871a0 351976 8d4ce3 59e6ff 271242 b795ff adffff"],
    ["金鳞天马","金鳞羽翼 · 祥云随行","通关火焰山","a65728 f4b23c fff5a0 a54f27 ffd047 fffce2 a52b22 ffad27 fffff3"],
    ["敖烈真身","龙角银鳞 · 冲刺化龙","通关困难鹰愁涧","408299 93e0dc ffffee 113e66 108b96 62ffda 135670 ffc042 fffdb1"],
    ["九霄雷龙","紫电龙脊 · 蹄落惊雷","十八关五重天劫全通","28245c 504baa 9694f2 27134c 8653ff 8ffeff 32235c ffcd55 feffff"]
  ].map(([name,note,goal,colors],id)=>({id,name,note,goal,colors:colors.split(" ").map(x=>"#"+x)}));
  const cost=3000;
  function owns(m,id){
    return !!(m.whiteDragon && [true,m.cloudHorse,m.templeCleared,m.lotusCleared,m.emberCleared,
      m.hardClears & 2,m.sky.length===18 && m.sky.every(n=>n===5)][id]);
  }
  function restore(m,data){
    m.cloudHorse=data.cloudHorse===true;
    m.ride=data.ride!==false;
    m.steed=Number.isInteger(data.steed)&&owns(m,data.steed)?data.steed:0;
  }
  function equip(m,id,buy){
    if(!m.whiteDragon || !skins[id])return false;
    if(!owns(m,id)){
      if(!buy || id!==1 || m.coins<cost)return false;
      m.coins-=cost;
      m.cloudHorse=true;
    }
    m.steed=id;m.ride=true;
    return true;
  }
  function saddle(run,m){
    if(!run.mount && run.chapter>=3 && m.ride && owns(m,m.steed)){
      run.mount=skins[m.steed];
      run.player.speed*=1.1;
      run.bearing=0;
    }
  }

  // Pixel brush. Rasterize once per pose, keeping hard stepped contours at any scale.
  const edge="#261725",gold="#9d5026",white="#fffbe1",ink="#180f21";
  function brush(c){
    function dot(color,x,y,w=1,h=1){
      c.fillStyle=color;c.fillRect(Math.round(x),Math.round(y),w,h);
    }
    function line(color,...v){
      for(let i=2;i<v.length;i+=2){
        const x=v[i-2],y=v[i-1],dx=v[i]-x,dy=v[i+1]-y,n=Math.max(Math.abs(dx),Math.abs(dy),1);
        for(let j=0;j<=n;j++)dot(color,x+dx*j/n,y+dy*j/n);
      }
    }
    function fill(color,...v){
      let lo=0,hi=-100;
      for(let i=1;i<v.length;i+=2){lo=Math.min(lo,v[i]);hi=Math.max(hi,v[i]);}
      for(let y=lo;y<=hi;y++){
        const cuts=[];
        for(let i=0,j=v.length-2;i<v.length;j=i,i+=2){
          const a=v[i+1],b=v[j+1];
          if((a>y)!==(b>y))cuts.push(Math.round(v[i]+(v[j]-v[i])*(y-a)/(b-a)));
        }
        cuts.sort((a,b)=>a-b);
        for(let i=1;i<cuts.length;i+=2)dot(color,cuts[i-1],y,cuts[i]-cuts[i-1]+1);
      }
      line(color,...v,v[0],v[1]);
    }
    function shape(color,...v){fill(color,...v);line(edge,...v,v[0],v[1]);}
    return {dot,line,fill,shape};
  }

  const cache=new Map();
  const bounce=[0,-1,-3,-2,0,-1,-3,-2];
  // Foot positions relative to the saddle. Stance passes the ground under
  // the horse, then the knee folds and the toe clears it on the return.
  const stride=[[-7,0],[-10,-2],[-5,-7],[3,-9],[11,-4],[9,0],[4,0],[-2,0]];
  function layer(s,view,phase,running,front){
    const key=[s.id,view,phase,+running,+front].join("/");
    if(cache.has(key))return cache.get(key);
    if(cache.size>=112)cache.clear();
    const img=document.createElement("canvas");img.width=120;img.height=92;
    const c=img.getContext("2d");c.translate(60,88);
    const {dot,line,fill,shape}=brush(c);
    const [dark,mid,light,root,mane,tip,cloth,metal,jewel]=s.colors;
    const id=s.id,side=view===1,back=view===2;
    const bob=running?bounce[phase]:(phase===1?1:0);
    const sway=running?[0,1,2,2,1,0,-1,-1][phase]:[0,1,0,-1][phase];
    function gem(x,y){
      fill(edge,x-4,y,x,y-4,x+4,y,x,y+4);
      fill(metal,x-3,y,x,y-3,x+3,y,x,y+3);
      dot(cloth,x-1,y-1,3,3);dot(jewel,x-1,y-1,2,2);dot(white,x,y-3);
    }
    function leg(x,fore,far,offset){
      const [dx,dy]=running?stride[(phase+offset)%8]:[far?(fore?-7:6):0,0];
      const toe=side?dx:Math.round(dx*.19),foot=dy-bob+(far?-2:0);
      const knee=Math.round(toe*.55)+(side?(fore?1-dy/2:-4+dy/3):0);
      const k=Math.round(knee),h=foot-10;
      c.save();c.translate(x,0);
      shape(far?dark:mid,-5,-29,5,-28,4,-20,k+2,h-3,k+2,h,toe+2,foot-5,toe+4,foot-1,
        toe-3,foot-1,toe-2,foot-5,k-2,h,k-3,h-2,-4,-20);
      if(!far){
        fill(light,0,-23,3,-24,k+1,h-2,k,h-1);
        line(light,k,h,toe,foot-4);
      }
      dot(edge,toe-3,foot-3,6,3);dot(edge,toe-3,foot-1,8,2);
      dot(far?gold:metal,toe-2,foot-5,5,2);dot(jewel,toe,foot-5,2,1);
      dot(far?root:mane,toe,foot-2,3,1);c.restore();
    }
    function tail(){
      c.save();
      if(side)c.translate(-24,-34);
      else {c.translate(0,-34);c.scale(.6,1);}
      const x=side?-24:-10,y=running&&side?8+sway:22+sway;
      shape(root,3,1,-3,-2,-9,0,-14,6,x+4,y-4,x-4,y-4,x,y,x+6,y+1,x+2,y+5,x+11,y+3,-5,12,-1,6,4,5);
      fill(mane,-2,0,-8,2,x+5,y-3,x,y-2,x+6,y,x+10,y-2,-4,7);
      line(tip,-4,1,-9,4,x+6,y-2,x+3,y-2);
      line(mane,-6,8,x+11,y,x+7,y+2);
      if(id>=2)line(tip,x-1,y+3,x-6,y+2,x-9,y);
      c.restore();
    }
    function wing(){
      const dy=running?bounce[phase]*3:0;
      shape(gold,-7,-28,-17,-33,-32,-44+dy,-28,-36+dy,-34,-37+dy,-27,-30,-31,-30,-22,-25,-12,-24);
      for(let i=0;i<3;i++){
        fill(i===1?light:white,-10,-28,-29+i,-40+dy+i*5,-25+i,-34+dy+i*4,-17,-28+i);
      }
    }
    function head(){
      const crest=phase===3?1:0;
      if(side){
        shape(mid,11,-27,11,-40,21,-54,26,-59,31,-58,36,-53,37,-49,44,-42,43,-37,39,-36,31,-40,27,-41,26,-29,21,-24);
        fill(light,18,-36,23,-52,28,-57,34,-53,35,-48,42,-41,39,-39,30,-45,26,-44,23,-35);
        fill(dark,24,-33,26,-47,30,-42,36,-41,29,-40,25,-32);
        shape(mid,24,-55,22,-63+crest,28,-58,28,-55);
        line(root,24,-60,26,-57);
        // Wind-swept segmented mane, with different silhouettes per coat.
        for(let i=3;i>=0;i--){
          const x=23-i*3,y=-57+i*5,len=(id===2?15:9)+(running?4:1);
          shape(root,x+3,y-1,x-2,y-3,x-len,y-4+sway,x-6,y+1,x-len+2,y+3,x-3,y+5,x+1,y+4);
          fill(mane,x+1,y-1,x-4,y-2,x-len+4,y-2+sway,x-4,y+2);
          line(tip,x-1,y-2,x-6,y-2+sway);
        }
        shape(mane,26,-55,29,-60,35,-59,40,-52,35,-54,31,-52);
        line(tip,29,-59,34,-58,37,-55);
        line(cloth,29,-53,27,-45,31,-40,38,-42,39,-45);
        line(metal,29,-54,28,-46,32,-41,38,-44);
        line(edge,38,-44,42,-46);
        fill(dark,38,-41,42,-43,43,-40,42,-38,39,-38);
        dot(ink,41,-41,2);line(edge,40,-38,42,-39);
        dot(ink,31,-50,4,3);dot(white,32,-50);dot(mane,33,-48);
        line(edge,30,-52,34,-50);gem(27,-44);
        line(edge,27,-41,19,-36,12,-35,4,-40);
        line(metal,27,-42,19,-37,12,-36,4,-41);
        if(id>=5){
          shape(metal,29,-58,21,-63,19,-70,23,-66,25,-69,25,-64,32,-58);
          line(jewel,22,-65,26,-62,30,-60);
          line(tip,40,-37,44,-34,51,-36,54,-41);
        }
        if(id===3||id===6)shape(metal,30,-54,35,-56,40,-47,36,-50,34,-53);
      }else{
        for(const sign of [-1,1]){
          c.save();c.scale(sign,1);
          shape(mid,4,-47,10,-56+crest,10,-49,8,-44);
          line(root,7,-48,9,-52);
          if(id>=5)shape(metal,6,-47,14,-53,15,-61,12,-58,10,-62,10,-55,4,-50);
          c.restore();
        }
        shape(mid,-10,-42,-8,-48,0,-51,8,-48,10,-42,7,-31,5,-25,-5,-25,-7,-31);
        if(back){
          for(let i=0;i<4;i++)shape(i%2?root:mane,-8,-47+i*4,0,-51+i*4,9,-47+i*4,2,-37+i*4);
        }else{
          fill(light,0,-48,5,-44,2,-36,4,-30,-4,-30,-2,-38,-5,-44);
          for(const sign of [-1,1]){
            c.save();c.scale(sign,1);
            line(cloth,8,-44,6,-32,0,-30);line(metal,9,-44,7,-32,0,-31);
            dot(ink,4,-39,3,4);dot(white,5,-39);dot(mane,4,-36,2);
            line(edge,3,-40,7,-42);
            line(metal,8,-34,14,-32,16,-41);
            if(id>=5)line(tip,5,-26,12,-24,18,-29);
            c.restore();
          }
          shape(dark,-5,-30,0,-31,5,-30,5,-26,2,-24,-3,-24,-5,-26);
          dot(ink,-4,-29,2,2);dot(ink,3,-29,2,2);
          shape(mane,-9,-46,-5,-50,1,-52,9,-48,4,-47,0,-41,-2,-45,-7,-43);
          line(tip,-6,-48,0,-50,3,-49);gem(0,-42);
        }
      }
    }
    c.translate(0,bob);
    if(!front){
      if(side)tail();
      if(back)head();
      leg(side?-15:-7,false,true,2);leg(side?15:7,true,true,6);
      leg(side?-20:-10,false,false,5);leg(side?19:10,true,false,1);
      if(side){
        shape(mid,-27,-30,-25,-35,-21,-39,-14,-40,-6,-38,9,-38,17,-41,23,-39,26,-34,25,-26,19,-21,9,-22,0,-19,-13,-20,-19,-18,-25,-21);
        fill(dark,-24,-25,-18,-22,-11,-24,12,-25,24,-29,20,-22,6,-22,0,-20,-15,-21,-20,-19);
        fill(light,-25,-30,-23,-35,-19,-38,-14,-38,-8,-35,15,-37,22,-39,24,-32,12,-29,-7,-31,-17,-29);
        line(light,-24,-28,-22,-26,-22,-23);line(dark,-14,-31,-13,-25,-16,-21);
        shape(cloth,-15,-39,10,-39,13,-28,4,-20,-11,-24);
        line(metal,-13,-38,-10,-26,3,-22,11,-28);
        line(gold,-9,-36,7,-35,9,-29,4,-25,-8,-28,-10,-35);
        gem(-10,-30);
        if(id===4)wing();
        if(id===3){
          shape(root,11,-35,21,-39,25,-32,22,-24,16,-21,12,-27);
          for(let j=0;j<3;j++)line(metal,13,-32+j*3,19,-35+j*3,23,-32+j*3);
          line(tip,16,-32,19,-34,21,-33);
        }
        if(id===3||id>=5){
          for(let j=0;j<3;j++)for(let i=0;i<3;i++){
            const x=-24+i*3+j,y=-35+j*4;
            line(j%2?metal:root,x,y,x+1,y+2,x+3,y);
          }
        }
      }else{
        shape(mid,-15,-28,-14,-38,-9,-44,9,-44,14,-38,15,-28,11,-19,4,-16,-6,-16,-13,-22);
        fill(dark,-14,-27,0,-22,14,-27,11,-19,5,-17,-6,-17,-13,-23);
        for(const sign of [-1,1]){
          c.save();c.scale(sign,1);
          fill(light,4,-34,10,-39,13,-34,12,-26,8,-22,4,-23);
          if(id===4)wing();
          c.restore();
        }
        shape(cloth,-15,-39,15,-39,14,-32,0,-27,-14,-32);
        line(metal,-13,-33,0,-29,13,-33);
        if(back)tail();
      }
    }else{
      for(const sign of side?[1]:[-1,1]){
        c.save();c.scale(sign,1);
        const x=side?1:14;
        c.translate(x,-37);
        shape("#b22327",-9,-2,3,-2,7,3,4,11,-7,7);
        line("#ffbe40",-7,1,3,2,5,6,2,8,-6,5);
        shape("#583333",1,9,5,10,6,12,8,13,7,15,1,15);
        line(white,2,14,7,14);line(metal,0,11,1,16,7,16,8,14);
        c.restore();
      }
      if(!back)head();
      if(side&&id===6){
        line(tip,18,-51,14,-46,19,-46,12,-37,14,-43,10,-43,18,-51);
        line(white,15,-45,17,-45,14,-41);
      }
      if(!side&&!back)gem(0,-19);
      if(side)gem(21,-27);
    }
    cache.set(key,img);return img;
  }

  // The dash dragon is drawn along the real displacement, including diagonal dodges.
  function dragon(c,s,d){
    const [dark,mid,light,root,mane,tip,,metal]=s.colors;
    c.save();c.translate(0,-32);c.rotate(Math.atan2(d.y,d.x));
    if(d.x<0)c.scale(1,-1);
    const age=.2-d.left;
    c.globalAlpha*=Math.min(1,(.36-age)*5)*(s.id===5?1:.75);
    const {dot,shape,line,fill}=brush(c);
    for(let i=34;i>=0;i--){
      const r=8-Math.floor(i/5),y=Math.round(Math.sin(i*.29+age*20)*i*.52),x=24-i*5;
      dot(root,x,y-r,6,2*r);
      dot(mid,x,y-r+1,5,2*r-2);
      dot(light,x,y+Math.floor(r*.36),5,Math.max(1,r-4));
      line(tip,x+4,y-r,x-2,y-r-3,x,y-r+1);
      if(i%2===0)line(mane,x+3,y-r+2,x,y,x+1,y+2);
    }
    shape(mane,38,-3,22,-20,19,-13,5,-17,14,-8,0,-7,14,-1,4,9,20,7,14,16,31,10);
    shape(metal,26,-6,10,-24,19,-20,21,-26,24,-17,33,-9);
    shape(light,20,-6,29,-12,39,-7,45,-2,56,-2,57,4,49,9,28,8,23,4);
    fill(dark,23,1,30,4,42,3,47,7,30,7);
    line(root,28,-7,39,-2,33,0,30,-1);
    dot(metal,33,-4,4,3);dot(ink,52,0,3,2);
    line(metal,49,3,58,11,49,19,32,15,17,24);
    line(tip,45,0,59,-5,52,-17,37,-20,31,-28);c.restore();
  }
  function tracks(c,s,p,time){
    const [,,light,,mane,tip,,metal]=s.colors;
    const {line,fill,dot}=brush(c);
    const dx=p.heading?.x||0,dy=p.heading?.y||0;
    for(let i=0;i<5;i++){
      const t=(time*2.1+i*.2)%1;
      c.save();c.globalAlpha*=(1-t)*.9;
      c.translate(Math.round(-dx*(12+t*56)+(i%2?9:-9)),Math.round(-dy*(12+t*56)-t*8));
      if(s.id===2||s.id===3){
        const h=5+i*2;
        fill(mane,-5,0,-1,-h,1,-5,4,-9,4,-2,1,1);
        fill(tip,-2,0,0,-6,2,-1);
      }else if(s.id===6){
        line(tip,0,0,-7,-4,1,-6,-8,-12,-6,-10);dot(white,-1,0,3,2);
      }else if(s.id===4||s.id===1){
        dot(tip,-8,-3,17,4);dot(light,-4,-6,7,3);dot(mane,-6,1,11);
      }else{
        line(tip,-6,-3,-1,1,5,-3);line(light,-2,-4,0,0,2,-4);
        dot(metal,0,-5,2,2);
      }
      c.restore();
    }
  }
  function draw(c,run,sheet,quiet){
    const p=run.player,s=run.mount,face=run.bearing,side=face%2,view=side?1:face;
    const d=run.dash,fast=d&&d.left>0,moving=p.moving||fast;
    const phase=moving?Math.floor(p.walkDistance/6)%8:quiet?0:Math.floor(run.time*3)%4;
    const y=moving?bounce[phase]:phase===1?1:0;
    c.save();c.imageSmoothingEnabled=false;
    c.fillStyle="#21102762";c.beginPath();c.ellipse(0,-1,side?33:21,6,0,0,Math.PI*2);c.fill();
    if(!quiet){
      if(moving)tracks(c,s,p,run.time);
      if(d&&d.left>-.16)dragon(c,s,d);
    }
    if(!quiet&&fast&&s.id===5){c.restore();return;}
    function part(front){
      c.save();if(face===3)c.scale(-1,1);
      c.drawImage(layer(s,view,phase,moving,front),-60,-88);c.restore();
    }
    part(false);
    if(sheet.complete&&sheet.naturalWidth){
      c.save();c.translate(0,y-29);c.scale(.84,.84);
      StaffArt.rider(run,c,sheet,face,quiet);c.restore();
    }
    part(true);
    c.restore();
  }

  function menu($,m,sheet,save){
    const panel=$("mountPanel"),stage=$("steedStage"),home=$("homeHorse"),route=$("routeHorse");
    const list=$("steedList"),action=$("steedAction"),walk=$("steedWalk");
    const quiet=window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;
    let chosen=0,mode=0,face=1,confirm=false,frame,epoch;
    const controls=[...panel.querySelectorAll("[data-pose]")];
    function portrait(canvas,s,pose,dir,time){
      const c=canvas.getContext("2d");
      c.clearRect(0,0,canvas.width,canvas.height);
      c.save();c.translate(canvas.width/2,canvas.height-16);c.scale(2,2);
      const angle=[Math.PI/2,0,-Math.PI/2,Math.PI][dir];
      const heading={x:Math.cos(angle),y:Math.sin(angle)};
      const player={skills:{},moving:pose===1,walkDistance:time*100,heading};
      if(pose===2)player.strike={angle,time:time-time%1.2+.09,duration:.42};
      const dash=pose===3?{...heading,left:.2-time%1.4}:null;
      // A user-selected pose can show a still attack or dragon even with motion off.
      draw(c,{player,mount:s,bearing:dir,dash,time},sheet,quiet&&pose===0);
      c.restore();
    }
    function icon(canvas,s){
      const c=canvas.getContext("2d");
      c.clearRect(0,0,40,40);
      for(const part of [false,true])c.drawImage(layer(s,1,0,false,part),75,16,40,40,0,0,40,40);
    }
    function refresh(){
      const show=m.whiteDragon&&m.ride,skin=skins[m.steed];
      $("menu").classList.toggle("riding",show);
      if(show){
        portrait(home,skin,0,1,0);
        portrait(route,skin,0,1,0);
      }
      icon($("steedIcon"),skin);
    }
    function tick(now){
      if($("camp").classList.contains("hidden")||panel.classList.contains("hidden"))return;
      const t=quiet?[0,.19,.21,.1][mode]:(now-epoch)/1000;
      portrait(stage,skins[chosen],mode,face,t);
      if(!quiet)frame=requestAnimationFrame(tick);
    }
    function play(){
      cancelAnimationFrame(frame);
      epoch=performance.now();
      controls.forEach((el,i)=>el.setAttribute("aria-pressed",i===mode));
      tick(epoch);
    }
    function render(){
      const s=skins[chosen],owned=owns(m,chosen),active=m.ride&&m.steed===chosen&&owned;
      const shop=m.whiteDragon&&!owned&&chosen===1;
      $("steedName").textContent=s.name;
      $("steedNote").textContent=s.note;
      $("steedCount").textContent="已收集 "+skins.filter(v=>owns(m,v.id)).length+" / "+skins.length;
      $("steedGoal").textContent=!m.whiteDragon?"通关第二关鹰愁涧，解锁骑乘":active?
        "已装备 · 第三关起骑乘出战":owned?"已解锁 · 可直接骑乘":shop&&m.coins<cost?
        "还差 "+(cost-m.coins)+" 因果金币":s.goal+(shop?"兑换":"解锁");
      action.disabled=active||(!owned&&(!shop||m.coins<cost));
      action.textContent=active?"骑乘中":owned?"装备并骑乘":shop?(confirm?"确认花费 3000 金币":"兑换并骑乘"):"尚未解锁";
      walk.disabled=!m.whiteDragon||!m.ride;
      walk.textContent=m.whiteDragon&&!m.ride?"步行中":"切换步行";
      for(const v of skins){
        const btn=list.children[v.id],ok=owns(m,v.id);
        btn.classList.toggle("locked",!ok);
        btn.classList.toggle("equipped",ok&&m.ride&&v.id===m.steed);
        btn.setAttribute("aria-pressed",chosen===v.id);
        btn.setAttribute("aria-label",v.name+(ok?"，已解锁":"，"+v.goal+"解锁"));
      }
      play();
    }
    function addChoice(s){
      const el=document.createElement("button"),canvas=document.createElement("canvas");
      canvas.width=canvas.height=40;
      icon(canvas,s);el.appendChild(canvas);el.title=s.name;
      el.style.setProperty("--tint",s.colors[4]);
      el.addEventListener("click",()=>{chosen=s.id;confirm=false;render();});
      list.appendChild(el);
    }
    controls.forEach((el,i)=>el.addEventListener("click",()=>{mode=i;play();}));
    $("steedTurn").addEventListener("click",()=>{face=(face+1)%4;play();});
    walk.addEventListener("click",()=>{m.ride=false;confirm=false;save();render();});
    action.addEventListener("click",()=>{
      if(!owns(m,chosen)&&!confirm){confirm=true;render();return;}
      if(equip(m,chosen,confirm)){confirm=false;save();render();}
    });
    sheet.addEventListener("load",()=>{refresh();if(!panel.classList.contains("hidden"))play();});
    return {refresh,open(){
      if(!list.children.length)skins.forEach(addChoice);
      chosen=m.steed;face=1;mode=0;confirm=false;
      render();
    }};
  }
  return {skins,owns,restore,equip,saddle,draw,menu};
})();
