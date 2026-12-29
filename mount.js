// White Dragon Horse. Equipment is independent of refundable training and run stats.
var DragonHorse = (function(){
  "use strict";
  const skins = [
    ["玉龙白马","朱缨金鞍 · 步步生莲","通关鹰愁涧","#84aec9"],
    ["青云踏雪","青玉双角 · 流云绕蹄","3000 因果金币","#1daca4"],
    ["赤焰龙驹","熔岩重甲 · 烈焰奔袭","通关五庄观","#ff5622"],
    ["幽冥夜骐","幽骨面甲 · 百鬼夜行","通关平顶山","#8d4ce3"],
    ["金鳞天马","日轮金翼 · 飞羽流光","通关火焰山","#ffd047"],
    ["敖烈真身","碧海龙鳞 · 破浪化龙","通关困难鹰愁涧","#108b96"],
    ["九霄雷龙","七星雷鼓 · 紫电破空","十八关五重天劫全通","#8653ff"]
  ].map(([name,note,goal,tint],id)=>({id,name,note,goal,tint}));
  const cost=3000;
  const grades=["普通","精良","稀有","稀有","史诗","传说","神话"];
  const rims=["#e1d9cc","#77e5a6","#75baff","#75baff","#daa1ff","#ffae54","#ff7079"];
  // A try-on is a reservation. Only entering a rideable stage spends it.
  function today(){return Math.floor((Date.now()+28800000)/86400000);}
  function available(m,id){
    return m.whiteDragon && id>0 && !!skins[id] && !owns(m,id) && !(m.rideDays?.[id]>=today());
  }
  function pending(m){
    return m.tryDay===today() && available(m,m.tryRide) ? m.tryRide : 0;
  }
  function owns(m,id){
    return !!(m.whiteDragon && [true,m.cloudHorse,m.templeCleared,m.lotusCleared,m.emberCleared,
      m.hardClears & 2,m.sky.length===18 && m.sky.every(n=>n===5)][id]);
  }
  function restore(m,data){
    m.cloudHorse=data.cloudHorse===true;
    m.ride=data.ride!==false;
    m.steed=Number.isInteger(data.steed)&&owns(m,data.steed)?data.steed:0;
    m.rideDays=skins.map(s=>Number.isSafeInteger(data.rideDays?.[s.id])?data.rideDays[s.id]:0);
    m.tryDay=data.tryDay;
    m.tryRide=Number.isInteger(data.tryRide)&&available(m,data.tryRide)?data.tryRide:0;
  }
  function equip(m,id,buy){
    if(!m.whiteDragon || !skins[id])return false;
    if(!owns(m,id)){
      if(!buy || id!==1 || m.coins<cost)return false;
      m.coins-=cost;
      m.cloudHorse=true;
    }
    m.steed=id;m.ride=true;m.tryRide=0;
    return true;
  }
  function saddle(run,m){
    if(run.mount || run.chapter<3)return;
    const id=pending(m);
    if(id || (m.ride && owns(m,m.steed))){
      run.mount=skins[id||m.steed];
      if(id){
        m.rideDays[id]=today();
        m.tryRide=0;
        run.tryRide=true;
      }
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

  // Each pixel steps away from the muzzle. Only the free end follows the wind.
  function whisker(dot,x,y,dx,drop,wave,phase){
    const length=Math.abs(dx),dir=Math.sign(dx);
    let previous=y;
    for(let i=0;i<=length;i++){
      const t=i/length;
      const h=Math.round(y+drop*(1-(1-t)**3)+wave*t*Math.sin(phase-5*t));
      const color=t<.32?"#edfffa":t<.78?"#83f7ec":"#4abbbf";
      if(t<.38)dot("#127a89",x+dir*i,h+1);
      if(Math.abs(h-previous)>1)dot(color,x+dir*i,h+Math.sign(previous-h));
      dot(color,x+dir*i,h);
      previous=h;
    }
  }

  // Each row holds the profile and one half of each axial view. The satin
  // blanket, flowing tail and head stay separate from the articulated legs.
  const atlas=new Image();
  atlas.src="./assets/pixel/runtime/steeds.webp";
  const cache=new Map(),bounce=[0,0,-1,-2,-2,-1,0,0,-1,-2,-2,-1];
  // Fore/aft reach and toe lift for a diagonal trot.
  const stride=[[-10,0],[-11,3],[-8,5],[-3,7],[4,6],[9,4],
                [11,2],[12,1],[11,0],[6,0],[0,0],[-5,0]];
  const half=stride.length/2;
  function layer(s,view,phase,running,front){
    const key=[s.id,view,phase,+running,+front].join("/");
    if(cache.has(key))return cache.get(key);
    if(cache.size>=112)cache.delete(cache.keys().next().value);
    const img=document.createElement("canvas");img.width=132;img.height=92;
    const c=img.getContext("2d");c.translate(68,88);c.imageSmoothingEnabled=false;
    const {dot,line,fill,shape}=brush(c);
    const id=s.id,side=view===1,back=view===2;
    const bob=running?bounce[phase]:+(phase===1);
    const swing=Math.sin(phase*Math.PI/(running?half:2));
    const [shade,coat,lit]=[
      ["#827896","#e5dfe5","#f9f9f9"],["#578d6f","#bcdecb","#f3fbf2"],
      ["#2a0d15","#502832","#965241"],["#281240","#47304e","#714f65"],
      ["#927252","#f5e6cb","#fdfbf0"],["#277a82","#79c9bf","#dbf8ec"],
      ["#24143a","#482962","#7960a5"]
    ][id];
    function leg(x,fore,far,offset){
      const [reach,lift]=running?stride[(phase+offset)%stride.length]:[far?(fore?-8:8):0,0];
      const toe=side?reach:Math.round(reach*.12),foot=-lift-bob-(far?3:0);
      const knee=side?Math.round(toe*.54+(fore?1+lift*.62:-2-lift*.28)):0;
      const h=foot-9+Math.round(lift*.46);
      c.save();c.translate(x,0);
      shape(far?shade:coat,-5,-22,5,-21,5,-16,knee+3,h,toe+3,foot-4,
            toe-4,foot-4,knee-3,h,-5,-15);
      if(!far){
        fill(lit,0,-17,4,-17,knee+2,h,toe+2,foot-4,toe-1,foot-5,knee-1,h-1);
        line(shade,-4,-15,knee-2,h,toe-3,foot-4);
        line(coat,knee-2,h,knee,h+1,toe-1,foot-5);
        line(lit,knee+1,h-1,knee+2,h);
        dot(shade,toe-2,foot-6,4);
      }
      c.translate(toe,foot);
      shape(far?ink:"#423042",-4,-4,3,-4,5,-1,5,0,-4,0);
      dot(far?gold:"#e29337",-3,-5,7,2);
      dot(far?"#c18254":"#ffec83",-2,-5,4);
      if(!far)dot("#937474",1,-2,2);
      c.restore();
    }
    // Carry the coat over the atlas edge with a rounded thigh and shoulder.
    function join(x,fore){
      const armored=id===2||id===3||id===6;
      const top=side?(armored?-16:-18):back?-15:-14;
      const bend=side&&running?Math.round(stride[(phase+(fore?0:half))%stride.length][0]*.12):0;
      c.save();c.translate(x,0);
      fill(coat,-4,top+1,-1,top+2,3,top,4,top+2,3+bend,-13,bend,-11,-3+bend,-13);
      fill(lit,-2,top+2,2,top,3,top+2,2+bend,-13,bend,-12,-1,top+4);
      line(shade,-4,top+2,-3+bend,-13,-2+bend,-12);
      if(armored||id===5){
        line(shade,-4,top,-1,top+2,4,top-1);
        line(id===2?"#ff9435":id===3?"#c497ed":id===5?"#a3fff3":"#60cdff",-3,top,-1,top+1,2,top);
      }
      c.restore();
    }
    function blit(x,y,w,h,dx,dy,dw=w,dh=h){
      c.drawImage(atlas,x,66*id+y,w,h,dx,dy,dw,dh);
    }
    c.translate(0,bob);
    if(!front){
      leg(side?-16:-6,false,true,0);leg(side?18:6,true,true,half);
      leg(side?-16:-8,false,false,half);leg(side?18:8,true,false,0);
      if(side){
        // Pivot the plume from the dock. Keep the wing rooted on the saddle.
        const cut=id===4?33:40,top=id===4?34:0;
        c.save();c.translate(cut-64,-31);c.rotate((running ? .2:0)+swing*(running ? .12:.055));
        blit(0,top,cut+2,66-top,-cut,top-35);c.restore();
        if(top)blit(0,0,cut,top,-64,-66);
        blit(cut,0,120-cut,66,cut-64,-66);
        join(-16,false);join(18,true);
      }else if(back){
        for(const sign of [-1,1]){
          c.save();c.scale(sign,1);blit(150,0,30,52,-30,-66);c.restore();
        }
      }
    }else{
      for(const sign of side?[1]:[-1,1]){
        c.save();c.scale(sign,1);c.translate(side?0:13,-38);
        shape("#901c23",-10,-1,3,-2,8,3,6,10,-6,7);
        fill("#dc3826",-8,0,3,-1,6,3,-1,3,-3,6);
        line("#ffbf46",-7,1,2,1,6,4,4,8,-6,5);
        shape("#533134",1,8,6,9,7,12,10,13,9,15,1,15);
        line(white,2,14,8,14);line("#e6ac55",0,10,1,16,9,16,10,14);
        c.restore();
      }
      if(!side){
        for(const sign of [-1,1]){
          c.save();c.scale(sign,1);
          if(back){
            blit(150,34,30,18,-30,-32);
            join(-8,false);
            c.translate(0,-16);c.rotate(sign*swing*(running ? .17:.08));
            blit(174,49,6,17,-6,-1);
          }
          else{blit(120,0,30,54,-25,-58,25,46);join(-8,true);}
          c.restore();
        }
      }
      if(id===5&&!back){
        const wind=phase*Math.PI/(running?half:2);
        if(side)whisker(dot,47,-32,-29,running?3:11,3,wind);
        else for(const sign of [-1,1])whisker(dot,sign*4,-25,sign*19,running?-5:2,2,wind);
      }
    }
    cache.set(key,img);return img;
  }

  function dragon(c,s,age){
    const dark="#408299",mid="#93e0dc",light="#ffffee",root="#113e66",mane=s.tint,tip="#62ffda",metal="#ffc042";
    const {dot,shape,line,fill}=brush(c);
    const tailY=Math.round(Math.sin(162*.056+age*20)*21);
    fill(mane,-129,tailY,-148,tailY-12,-145,tailY-3,-158,tailY-7,-151,tailY+3,-155,tailY+11);
    line(tip,-133,tailY,-146,tailY+1,-154,tailY-4);
    for(let i=164;i>=0;i--){
      const r=9-Math.floor(i/20),y=Math.round(Math.sin(i*.056+age*20)*i*.13),x=24-i;
      dot(root,x,y-r,1,2*r+1);dot(mid,x,y-r+1,1,2*r-1);
      dot(light,x,y+Math.floor(r*.3),1,Math.ceil(r*.7));
      if(i%7===0){
        fill(mane,x,y-r+1,x-9,y-r-6,x-5,y-r+2);line(tip,x,y-r,x-8,y-r-5);
        line(root,x,y-r+2,x-3,y-1,x,y+1);
      }
    }
    shape(mane,38,-3,22,-20,19,-13,5,-17,14,-8,0,-7,14,-1,4,9,20,7,14,16,31,10);
    shape(metal,26,-6,10,-24,19,-20,21,-26,24,-17,33,-9);
    shape(light,20,-6,29,-12,39,-7,45,-2,56,-2,57,4,49,9,28,8,23,4);
    fill(dark,23,1,30,4,42,3,47,7,30,7);
    line(root,28,-7,39,-2,33,0,30,-1);
    dot(metal,33,-4,4,3);dot(ink,52,0,3,2);
    line(root,54,4,43,4,39,6,30,5);dot(white,43,5,2,3);
    whisker(dot,49,6,-48,12,5,age*20);
    whisker(dot,47,-1,-42,-12,4,age*20-1);
  }
  const fxColors=["#ff7094","#3ffadd","#ff5214","#9251ff","#ffbc29","#2bd9ff","#865aff"];
  const tau=Math.PI*2;
  // Small, reusable sprites keep the same pixel contours in the stable and in combat.
  const stamps=new Map();
  function stamp(c,id,x,y,size=1,angle=0,opacity=1){
    if(opacity<=0||size<=0)return;
    if(!stamps.has(id)){
      const img=document.createElement("canvas");img.width=img.height=32;
      const ctx=img.getContext("2d");ctx.translate(16,16);
      const {dot,line,fill}=brush(ctx),a=fxColors[id];
      if(id===0){
        for(const sign of [-1,1]){
          ctx.save();ctx.scale(sign,1);
          fill("#ba2361",0,3,5,-4,14,-4,10,2,5,4);
          fill(a,1,2,6,-3,13,-4,8,1);line(white,3,1,8,-3,13,-4);
          fill("#ff91ac",0,2,2,-6,9,-10,7,-3,3,1);line(white,1,1,5,-6,9,-10);
          ctx.restore();
        }
        fill("#ffc140",-4,-2,0,-13,4,-2,0,3);fill(white,-2,-3,0,-11,2,-3,0,1);
        line("#ffe69e",-12,5,7,5,14,4);
      }else if(id===1){
        fill("#268aa9",-15,4,-11,-2,-7,-2,-4,-9,4,-9,8,-5,9,0,15,0,11,5,1,8,-10,7);
        fill("#92fcea",-14,3,-9,-1,-5,0,-3,-6,3,-8,7,-4,7,2,13,1,10,4,-4,6);
        line(white,-14,3,-10,0,-6,0,-3,-6,3,-8,7,-4,7,0,4,3,0,2,-1,-1,2,-3,4,-1);
        line(white,-9,4,-6,2,-3,4);
      }else if(id===2){
        fill("#d7211e",-12,-3,-6,0,-8,-10,-2,-6,2,-15,6,-6,5,-1,11,-6,9,5,3,9,-6,8);
        fill("#ff7b12",-9,1,-3,3,-5,-6,0,-2,2,-10,4,3,8,0,5,7,-4,7);
        fill("#fff581",-4,5,0,-4,2,3,5,2,2,7,-2,7);
      }else if(id===3){
        fill("#491382",-8,3,-12,-6,-7,-4,-4,-13,0,-7,8,-15,7,-5,12,-7,9,4,4,9,-4,9);
        fill(a,-7,2,-9,-3,-5,-1,-4,-9,0,-3,5,-10,5,0,9,-3,6,6,0,10,-6,6);
        fill("#81ffff",-6,0,-3,-3,3,-3,6,0,6,4,3,5,2,8,-2,8,-3,5,-6,4);
        line(white,-4,-1,0,-3,4,-1);
        for(const i of [-1,1])fill("#30094c",i,3,4*i,0,4*i,3,2*i,4);
      }else if(id===4){
        fill("#d47a13",-10,8,-7,-2,-1,-9,11,-13,7,-4,2,0,5,0,0,5,-8,8);
        fill("#ffda5e",-9,6,-5,-4,1,-9,10,-12,3,-3,-2,0,2,1,-7,6);
        line(white,-12,12,0,-4,10,-12);line(white,-8,1,-4,-5,2,-9);
      }else if(id===5){
        fill("#116ab5",-14,7,-8,0,-6,-6,0,-10,7,-9,12,-4,11,0,8,2,6,-2,3,-2,3,2,8,5,14,4,6,9,-8,10);
        fill(a,-13,7,-6,-3,0,-8,7,-8,11,-4,10,0,7,-3,2,-3,1,3,7,7,-4,7);
        line(white,-10,3,-5,-5,0,-9,7,-9,11,-5,10,0,8,-3,5,-4,2,-2);
        dot(white,-10,-7,3,3);dot(white,-5,-12,2,2);
      }else{
        fill(a,-11,4,4,-15,1,-4,11,-6,-4,14,-1,3);
        fill("#7cffff",-8,2,2,-11,-1,-2,8,-4,-2,10,1,1);
        line(white,1,-7,-5,1,5,-2,0,6);
      }
      stamps.set(id,img);
    }
    c.save();c.globalAlpha*=opacity;c.translate(x,y);if(angle)c.rotate(angle);
    c.drawImage(stamps.get(id),-16*size,-16*size,32*size,32*size);c.restore();
  }
  function glow(c,x,y,r,color,alpha){
    const g=c.createRadialGradient(x,y,0,x,y,r);
    g.addColorStop(0,color);g.addColorStop(1,color+"00");
    c.save();c.globalAlpha*=alpha;c.fillStyle=g;c.fillRect(x-r,y-r,2*r,2*r);c.restore();
  }
  function stroke(c,color,width,points){
    c.strokeStyle=color;c.lineWidth=width;c.beginPath();c.moveTo(points[0],points[1]);
    for(let i=2;i<points.length;i+=2)c.lineTo(points[i],points[i+1]);
    c.stroke();
  }
  function spark(c,x,y,r,color){
    const {dot}=brush(c);
    dot(color,x-r,y,2*r+1);dot(color,x,y-r,1,2*r+1);dot(white,x-1,y-1,3,3);
  }
  // Branches share a travelling pulse. No frame-by-frame random jitter.
  function lightning(c,points,power=1){
    stroke(c,"#5422d980",7*power,points);
    stroke(c,"#996cff",3.5*power,points);
    stroke(c,"#b7ffff",1.6*power,points);
    if(power>=1)stroke(c,white,.85,points);
  }
  function stormWake(c,p,t){
    const d=p.heading;
    if(!d)return;
    c.save();c.rotate(Math.atan2(d.y,d.x));c.lineJoin="round";
    for(const sign of [-1,1]){
      const step=(t*2+(sign+1)/4)%1,x=-17-step*52;
      c.save();c.scale(1,sign);c.globalAlpha*=1-step;
      glow(c,x,10,15,"#8e4aff",.85);
      lightning(c,[x+12,6,x,10,x-6,7,x-3,13,x-17,16],.74);
      spark(c,x,10,3,"#90eaff");c.restore();
    }
    c.restore();
  }
  // A horned thunder spirit breaks out ahead of the rider, then sheds its crest.
  function thunderRush(c,u,age){
    const {fill,line}=brush(c);
    const head=64+17*u,beat=age*18;
    c.lineJoin="round";
    for(const sign of [-1,1]){
      c.save();c.scale(1,sign);
      const band=23+9*u;
      glow(c,-46,band,37,"#703dff",.55);
      for(let i=0;i<3;i++){
        const y=band+12*i+Math.sin(beat+i+sign)*4,x=-65-21*i-u*25;
        fill("#7134df83",head-12,1,12,y,x+22,y-7,x,y+5,x+53,y-2,10,y+7);
        lightning(c,[head-6,3,12,y-3,-29,y+5,x+33,y-4,x+38,y+2,x,y],1-i*.2);
        if(i===1)lightning(c,[x+32,y-3,x+12,y+13,x+18,y+13,x-6,y+21],.6);
        spark(c,x,y,4-i,"#b6a4ff");
      }
      c.restore();
    }
    c.save();c.translate(head,-2);
    glow(c,0,0,40,"#48bbff",.85);
    // Swept antler, stepped brow, open jaw and luminous fangs.
    fill("#693bee",-8,-12,-40,-47,-22,-40,-26,-54,-1,-27,4,-11);
    lightning(c,[-30,-41,-13,-30,-20,-45,2,-17]);
    fill("#331d7f",-28,-4,-51,-27,-25,-20,-33,-34,3,-21,12,-5,28,-5,23,6,0,6,19,16,5,20,-25,11,-42,19);
    fill("#578dff",-32,-19,-13,-13,-18,-25,2,-16,10,-2,26,-3,23,2,-3,3,-17,-2);
    fill("#c4ffff",-18,-18,1,-13,13,0,26,-3,24,2,10,3);
    line(white,-24,-26,3,-18,12,-5,27,-5,23,5,1,5);
    fill(white,15,4,20,4,16,11);
    fill("#9bdeff",-9,5,2,14,19,15,6,19,-17,11);
    fill("#261352",-24,-13,4,-6,2,0,-10,-2);
    line("#ffac32",-15,-9,-4,-4,0,-5);
    spark(c,-6,-6,4,"#ffe979");
    lightning(c,[21,0,10,-9,-19,-12,-29,-22,-63,-26],.7);
    lightning(c,[18,16,0,23,-17,21,-40,31],.8);
    c.restore();
  }
  function aura(c,id,side,t){
    const color=fxColors[id],w=side?32:23;
    c.save();
    if(id===4||id===6){
      // Solar aureole and the ring of storm drums sit behind the rider.
      const sun=id===4,r=sun?30:42;
      c.translate(0,-45);
      if(!sun){
        c.lineJoin="round";
        for(const sign of [-1,1]){
          c.save();c.scale(sign,1);
          const tip=58+Math.sin(t*3)*3;
          glow(c,38,-9,27,color,.48);
          lightning(c,[26,-30,44,-35,40,-27,tip,-33,47,-16,54,-17,40,0],.85);
          spark(c,tip,-33,3,"#9ceeff");c.restore();
        }
      }
      c.globalAlpha*=.72;glow(c,0,0,49,color,.44);
      for(const radius of [r-3,r]){
        c.strokeStyle=sun?"#ffe895ba":"#9b83ffbb";c.lineWidth=1;
        c.beginPath();c.arc(0,0,radius,0,tau);c.stroke();
      }
      for(let i=0;i<(sun?24:7);i++){
        const a=t*(sun?.32:.7)+i*tau/(sun?24:7),x=Math.cos(a)*r,y=Math.sin(a)*r;
        if(sun){
          c.save();c.rotate(a);stroke(c,i%3?color:white,1,[r,0,r+(i%3?4:10),0]);c.restore();
        }else{
          const pulse=(1+Math.cos(i*tau/7-t*3))*.5;
          glow(c,x,y,8+pulse*6,"#94ceff",pulse);
          for(const [radius,fill] of [[6,ink],[5,"#ffc35e"],[4,"#393078"]]){
            c.fillStyle=fill;c.beginPath();c.arc(x,y,radius,0,tau);c.fill();
          }
          stamp(c,id,x,y,.31);
          if(pulse>.54){
            const u=Math.cos(a+tau/7)*r,v=Math.sin(a+tau/7)*r;
            lightning(c,[x,y,x*.84+u*.36,y*.84+v*.36,(x+u)*.55,(y+v)*.55,u*.88+x*.3,v*.88+y*.3,u,v],.9);
          }
        }
      }
    }else{
      for(let i=0;i<2;i++){
        const sign=i?1:-1,k=t*3+i*3.14,y=Math.round(Math.sin(k)*2);
        const x=sign*w;
        if(id===3){
          const h=-20+Math.sin(k)*5;
          glow(c,x*1.32,h,14,color,.6);stamp(c,id,x*1.32,h,.52);
        }else if(id===2){
          glow(c,x*.6,-5,18,color,.72);
          stamp(c,id,x*.6,-6,.64+.18*Math.sin(t*10+i));
        }else{
          glow(c,x,-3,16,color,.46);
          stamp(c,id,x,y-2,id===0?.44:.55);
        }
      }
    }
    c.restore();
    for(let i=0;i<5;i++){
      const u=(i*.2+t*.57)%1,x=(i%2?1:-1)*(w+8*Math.sin(i*8+t*2));
      c.save();c.globalAlpha*=Math.sin(u*Math.PI);
      spark(c,x,-u*(id===2?57:36),i%2+1,color);c.restore();
    }
  }
  function tracks(c,id,p,time){
    if(id===6)stormWake(c,p,time);
    const dx=p.heading?.x||0,dy=p.heading?.y||0;
    for(let i=0;i<6;i++){
      const u=(time*1.8+i/6)%1,w=i%2?9:-9;
      const x=-dx*(10+u*68)+dy*w,y=-dy*(10+u*68)-dx*w*.55-u*(id===3?46:10);
      stamp(c,id,x,y,(1-u*.55)*(id===0?.68:.84),id===4?u*4:0,(1-u)*.72);
    }
  }
  // Local +X follows the dodge vector. The guard continues after displacement ends.
  function rushArt(c,s,d,age){
    const id=s.id,color=fxColors[id],u=Math.min(1,age/.2),phase=age*18;
    c.save();c.translate(0,-32);c.rotate(Math.atan2(d.y,d.x));
    if(d.x<0)c.scale(1,-1);
    c.globalAlpha*=Math.min(1,(.48-age)/.28);
    const {fill,line}=brush(c);
    glow(c,-25,0,70,color,.54);
    if(id===0){
      for(let i=-3;i<=3;i++){
        c.save();c.translate(-5,4);c.rotate(i*.39);
        const len=49+u*46-10*Math.abs(i);
        fill("#d4357399",0,0,-len*.6,-16,-len,-2,-len*.6,14);
        fill("#ff96afbf",-8,0,-len*.66,-11,-len+2,-2,-len*.62,5);
        line("#ffe8af",-8,-3,-len*.6,-14,-len,-2,-len*.58,12);
        spark(c,-len,-2,4,white);c.restore();
      }
      stamp(c,0,-60,23,1.46);
    }else if(id===1){
      for(let j=-1;j<=1;j++){
        const pts=[];
        for(let i=0;i<=32;i++)pts.push(40-i*5,j*21+Math.sin(i*.22+phase+j*2)*16);
        stroke(c,"#0ca2978c",11,pts);stroke(c,"#8affea",3,pts);stroke(c,white,1,pts);
        for(let i=0;i<3;i++){
          const k=2*(10+i*9+Math.floor(u*4));
          stamp(c,1,pts[k],pts[k+1],1.2-i*.21);
          spark(c,pts[k]+12,pts[k+1]-10,4,white);
        }
      }
    }else if(id===2){
      for(let i=-3;i<=3;i++){
        const x=-85-40*Math.sin(i*17+phase)-30*u,y=i*13;
        fill("#d02a12",32,0,-23,y-12,x,y+6,-55,y+11,-5,y+15);
        fill("#ff6510",30,0,-27,y-9,x+9,y+6,-46,y+6,-5,y+10);
        fill("#ffda33",24,0,-25,y-6,x+30,y+5,-31,y+4);
        line(white,-6,y*.7,-35,y-3,x+43,y+3);
      }
      for(let i=0;i<12;i++){
        const t=(age*3+i*.17)%1;
        spark(c,-136*t,(i%2?1:-1)*(15+30*t+6*Math.sin(i)),2,"#ffac26");
      }
    }else if(id===3){
      for(let i=0;i<3;i++){
        const x=-38-i*33;
        c.save();c.translate(x,0);c.globalAlpha*=.85-i*.18;
        glow(c,0,0,40,"#3b0c86",1);
        stamp(c,3,0,-4+Math.sin(phase+i)*8,2.3-i*.36);
        c.restore();
        for(const sign of [-1,1]){
          c.save();c.translate(x,0);c.scale(1,sign);
          fill("#9355fa",26,0,12,23,-16,39,-43,40,-8,28,8,20);
          line("#7ffeff",26,0,12,23,-16,39,-43,40);c.restore();
        }
      }
    }else if(id===4){
      for(let i=0;i<18;i++){
        const t=(i/18+age*2)%1,y=45*Math.sin(i*19),x=44-178*t;
        stroke(c,"#ffcf6399",2,[x-25,y*1.1,x+22,y*.84]);
        stamp(c,4,x,y,1.15-t*.6,phase*.3+i,1-t*.7);
      }
      for(const sign of [-1,1]){
        c.save();c.scale(1,sign);
        fill("#ffe480",55,0,28,30,-22,50,-86,49,-30,44,25,25);
        line(white,55,0,28,30,-22,50,-86,49);spark(c,-22,50,6,white);c.restore();
      }
    }else if(id===5){
      for(let i=0;i<6;i++)stamp(c,5,-113+i*26,14+10*Math.sin(i+phase),1.35,0,.8);
      dragon(c,s,age);
    }else thunderRush(c,u,age);
    c.restore();
  }
  // Follow the staff tip so aim stays independent of the mount's facing.
  function ornaments(c,points,id){
    for(let i=5;i<points.length;i+=3){
      const p=points[i],r=8;
      stamp(c,id,p.x+Math.sin(p.angle)*r,p.y-Math.cos(p.angle)*r,.34+i*.021,0,.86);
    }
  }
  function draw(c,run,sheet,quiet){
    const p=run.player,s=run.mount,face=run.bearing,side=face%2,view=side?1:face;
    const d=run.dash,fast=d&&d.left>0,moving=p.moving||fast;
    const phase=moving?Math.floor(p.walkDistance/8)%stride.length:quiet?0:Math.floor(run.time*3)%4;
    const y=moving?bounce[phase]:phase===1?1:0;
    c.save();c.imageSmoothingEnabled=false;
    c.fillStyle="#21102762";c.beginPath();c.ellipse(0,-1,side?33:21,6,0,0,Math.PI*2);c.fill();
    if(!atlas.naturalWidth){
      if(sheet.complete&&sheet.naturalWidth)c.drawImage(sheet,76,0,240,320,-30,-80,60,80);
      c.restore();return;
    }
    if(!quiet){
      const age=d?1-d.guard:Infinity;
      if(age<.48)rushArt(c,s,d,age);
      if(!fast){
        aura(c,s.id,side,run.time);
        if(moving)tracks(c,s.id,p,run.time);
      }
    }
    if(!quiet&&fast&&s.id===5){c.restore();return;}
    function part(front){
      c.save();if(face===3)c.scale(-1,1);
      c.drawImage(layer(s,view,phase,moving,front),-68,-88);c.restore();
    }
    const ready=sheet.complete&&sheet.naturalWidth;
    if(!ready||face!==3)part(false);
    if(ready){
      const seat=()=>{c.save();c.translate(0,y-29);c.scale(.84,.84);};
      // Facing left, the neck separates the far arm from the rider.
      const horseBase=face===3?()=>{c.restore();part(false);seat();}:null;
      seat();
      StaffArt.rider(run,c,sheet,face,quiet,ornaments,horseBase);
      c.restore();
    }
    part(true);
    c.restore();
  }

  function menu($,m,sheet,save){
    const panel=$("mountPanel"),stage=$("steedStage"),home=$("homeHorse"),route=$("routeHorse");
    const list=$("steedList"),action=$("steedAction"),walk=$("steedWalk");
    const trial=$("steedTrial");
    const quiet=window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;
    let chosen=0,mode=0,face=1,confirm=false,frame,epoch,midnight;
    const controls=[...panel.querySelectorAll("[data-pose]")];
    function portrait(canvas,s,pose,dir,time){
      const c=canvas.getContext("2d");
      c.clearRect(0,0,canvas.width,canvas.height);
      c.save();
      const rush=pose===3,storm=rush&&s.id===6;
      const zoom=storm?(dir%2?1.18:.74):rush?(dir%2?1.34:.86):pose===2?1.68:pose===1?1.84:2;
      if(rush)c.lineJoin="round";
      const offset=storm?18:51;
      c.translate(canvas.width/2+(rush&&dir%2?(dir===1?offset:-offset):0),rush?(dir%2?145:storm?(dir===0?138:114):dir===0?169:89):canvas.height-16);
      c.scale(zoom,zoom);
      const angle=[Math.PI/2,0,-Math.PI/2,Math.PI][dir];
      const heading={x:Math.cos(angle),y:Math.sin(angle)};
      const player={skills:{},moving:pose===1,walkDistance:time*118.8,heading};
      if(pose===2)player.strike={angle,riding:true,time:time-time%1.2+.09,duration:.42};
      const age=quiet?.12:(time%2)/3;
      const dash=rush?{...heading,left:.2-age,guard:1-age}:null;
      draw(c,{player,mount:s,bearing:dir,dash,time},sheet,quiet&&pose===0);
      c.restore();
    }
    function icon(canvas,s){
      const c=canvas.getContext("2d");
      c.clearRect(0,0,40,40);
      c.imageSmoothingEnabled=false;
      if(atlas.naturalWidth)c.drawImage(atlas,76,66*s.id,43,43,0,0,40,40);
    }
    function refresh(){
      const id=pending(m),show=m.whiteDragon&&(m.ride||id),skin=skins[id||m.steed];
      $("steedLabel").textContent=id?"试骑":"坐骑";
      $("menu").classList.toggle("riding",show);
      if(show){
        portrait(home,skin,0,1,0);
        portrait(route,skin,0,1,0);
      }
      icon($("steedIcon"),skin);
    }
    function tick(now){
      if($("camp").classList.contains("hidden")||panel.classList.contains("hidden"))return;
      // The first frame timestamp can predate the click.
      const t=quiet?[0,.19,.21,.1][mode]:Math.max(0,now-epoch)/1000;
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
      const waiting=pending(m),queued=waiting===chosen&&!!waiting;
      panel.style?.setProperty("--grade",rims[chosen]);
      panel.style?.setProperty("--aura",s.tint);
      $("steedGrade").textContent=grades[chosen];
      $("steedHonor").hidden=chosen!==6;
      const cleared=m.sky?.filter(n=>n===5).length||0;
      $("steedHonor").textContent=cleared===18?"✦ 渡劫成圣 ✦":
        "专属称号「渡劫成圣」 · 五重通关 "+cleared+"/18";
      trial.hidden=!m.whiteDragon||owned;
      trial.disabled=!available(m,chosen);
      trial.textContent=queued?"取消试骑":trial.disabled?"今日已试骑":"免费试骑一局";
      $("steedRule").textContent=waiting?skins[waiting].name+" · 下次进入第三关及以后试骑一局":
        !trial.hidden?"每款每日一局 · 北京时间零点刷新 · 移速 +10%":"第三关起可骑乘 · 所有外观移速 +10%";
      $("steedName").textContent=s.name;
      $("steedNote").textContent=s.note;
      $("steedCount").textContent="已收集 "+skins.filter(v=>owns(m,v.id)).length+" / "+skins.length;
      $("steedGoal").textContent=!m.whiteDragon?"通关第二关鹰愁涧，解锁骑乘":active?
        (waiting?"试骑后自动恢复":"已装备 · 第三关起骑乘出战"):owned?"已解锁 · 可直接骑乘":shop&&m.coins<cost?
        "还差 "+(cost-m.coins)+" 因果金币":shop?"3000 因果金币兑换":s.goal+"解锁";
      action.hidden=!trial.hidden&&!shop;
      action.disabled=(active&&!waiting)||(!owned&&(!shop||m.coins<cost));
      action.textContent=active&&!waiting?"骑乘中":owned?"装备并骑乘":shop?(confirm?"确认花费 3000 金币":"兑换并骑乘"):"尚未解锁";
      walk.hidden=!trial.hidden;
      walk.disabled=!m.whiteDragon||(!m.ride&&!waiting);
      walk.textContent=m.whiteDragon&&!m.ride&&!waiting?"步行中":"切换步行";
      for(const v of skins){
        const btn=list.children[v.id],ok=owns(m,v.id);
        btn.classList.toggle("locked",!ok);
        btn.classList.toggle("equipped",ok&&m.ride&&v.id===m.steed);
        btn.setAttribute("aria-pressed",chosen===v.id);
        btn.setAttribute("aria-label",v.name+"，"+grades[v.id]+(ok?"，已解锁":"，"+v.goal+"解锁"));
      }
      play();
    }
    function addChoice(s){
      const el=document.createElement("button"),canvas=document.createElement("canvas");
      canvas.width=canvas.height=40;
      icon(canvas,s);el.appendChild(canvas);el.title=s.name;
      el.style.setProperty("--tint",s.tint);
      el.style.setProperty("--rim",rims[s.id]);
      el.addEventListener("click",()=>{chosen=s.id;confirm=false;render();});
      list.appendChild(el);
    }
    controls.forEach((el,i)=>el.addEventListener("click",()=>{mode=i;play();}));
    $("steedTurn").addEventListener("click",()=>{face=(face+1)%4;play();});
    trial.addEventListener?.("click",()=>{
      if(!available(m,chosen))return render();
      m.tryRide=pending(m)===chosen?0:chosen;
      m.tryDay=today();
      confirm=false;save();render();
    });
    walk.addEventListener("click",()=>{m.tryRide=0;m.ride=false;confirm=false;save();render();});
    action.addEventListener("click",()=>{
      if(!owns(m,chosen)&&!confirm){confirm=true;render();return;}
      if(equip(m,chosen,confirm)){confirm=false;save();render();}
    });
    function loaded(){
      refresh();
      for(const s of skins){
        const canvas=list.children[s.id]?.firstChild;
        if(canvas)icon(canvas,s);
      }
      if(!panel.classList.contains("hidden"))play();
    }
    function resetAtMidnight(){
      clearTimeout(midnight);
      midnight=setTimeout(()=>{
        refresh();
        if(!$("camp").classList.contains("hidden")&&!panel.classList.contains("hidden")){
          confirm=false;render();
        }
        resetAtMidnight();
      },86400000-(Date.now()+28800000)%86400000+50);
    }
    if(typeof setTimeout==="function")resetAtMidnight();
    sheet.addEventListener("load",loaded);
    atlas.addEventListener("load",loaded);
    return {refresh,open(){
      if(!list.children.length)skins.forEach(addChoice);
      chosen=pending(m)||m.steed;face=1;mode=0;confirm=false;
      render();
    }};
  }
  // Reserve 22.5 degrees each side of vertical for front and back.
  function profile(x,y){return Math.abs(x)>.4142*Math.abs(y);}
  // Shared riderless portrait for the unlock ceremony and skin previews.
  function passPortrait(canvas,id,done){
    const paint=()=>{
      const c=canvas.getContext('2d');
      c.clearRect(0,0,132,78);
      c.drawImage(layer(skins[id],1,0,false,false),0,-17);
      done?.();
    };
    if(atlas.naturalWidth)paint();
    else atlas.addEventListener('load',paint,{once:true});
  }
  return {skins,owns,restore,equip,saddle,draw,menu,profile,passPortrait};
})();
