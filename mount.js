// White Dragon Horse. Equipment is independent of refundable training and run stats.
var DragonHorse = (function(){
  "use strict";
  const skins = [
    // coat (shadow, mid, light), mane (shadow, mid, light), saddle, trim, glint
    ["玉龙白马","朱缨金鞍 · 步步生莲","通关鹰愁涧","8694bc ccdcf0 fffdf3 425077 84aec9 e3ffff 9f202c ffb538 fffbb4"],
    ["青云踏雪","青玉双角 · 流云绕蹄","3000 因果金币","638db3 b3e3e0 f5fff2 145574 1daca4 83ffe1 195373 f1b544 e5fff3"],
    ["赤焰龙驹","熔岩重甲 · 烈焰奔袭","通关五庄观","321627 752028 d43715 861032 ff5622 ffd641 411b30 ffb332 fff49c"],
    ["幽冥夜骐","幽骨面甲 · 百鬼夜行","通关平顶山","1e183c 493761 8871a0 351976 8d4ce3 59e6ff 271242 b795ff adffff"],
    ["金鳞天马","日轮金翼 · 飞羽流光","通关火焰山","a65728 f4b23c fff5a0 a54f27 ffd047 fffce2 a52b22 ffad27 fffff3"],
    ["敖烈真身","碧海龙鳞 · 破浪化龙","通关困难鹰愁涧","408299 93e0dc ffffee 113e66 108b96 62ffda 135670 ffc042 fffdb1"],
    ["九霄雷龙","七星雷鼓 · 紫电破空","十八关五重天劫全通","28245c 504baa 9694f2 27134c 8653ff 8ffeff 32235c ffcd55 feffff"]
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

  const cache=new Map();
  const bounce=[0,-1,-3,-2,0,-1,-3,-2];
  // Foot positions relative to the saddle. Stance passes the ground under
  // the horse, then the knee folds and the toe clears it on the return.
  const stride=[[-7,0],[-10,-2],[-5,-7],[3,-9],[11,-4],[9,0],[4,0],[-2,0]];
  function layer(s,view,phase,running,front){
    const key=[s.id,view,phase,+running,+front].join("/");
    if(cache.has(key))return cache.get(key);
    if(cache.size>=112)cache.delete(cache.keys().next().value);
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
      else {c.translate(0,-34);c.scale(.68,.82);c.rotate(-1.22+sway*.07);}
      const h=(running?0:9)+sway*2;
      if(id===1){
        // Three curling cloud locks threaded with jade ribbons.
        for(let i=2;i>=0;i--){
          c.save();c.translate(i*5,-i*5);c.scale(1-i*.12,1-i*.09);
          shape(root,1,1,-10,2,-19,h,-29,h,-34,h-6,-33,h+2,-28,h+7,-18,h+9,-9,h+6,-3,6);
          fill(mane,-2,2,-13,6,-25,h+3,-31,h+1,-26,h+6,-17,h+7,-9,h+5);
          line(tip,-8,4,-17,h+2,-24,h+3,-29,h+1);
          c.restore();
        }
        line(metal,0,2,-9,13,-23,h+14,-31,h+11);gem(-26,h+13);
      }else if(id===2){
        fill("#b51f23",4,4,-6,-11,-13,-7,-29,-16+sway,-22,-3,-35,-6,-29,2,-33,h+4,-25,h+2,-31,h+10,-19,h+5,-9,h+7);
        fill(mane,1,4,-8,-8,-10,-3,-24,-10+sway,-17,0,-31,-3,-21,4,-27,h+4,-18,h,-19,h+4,-7,9);
        fill(tip,2,3,-6,-4,-5,1,-17,-4,-12,3,-23,1,-14,6,-18,h+1,-8,7);
        fill(white,0,3,-10,1,-8,4,-12,6,-5,6);
      }else if(id===3){
        for(let i=0;i<3;i++){
          c.save();c.translate(i*3,i*5);const v=sway*(i-1)*3;
          fill(root,2,1,-9,-5,-17,v-1,-25,v-3,-31,v-12,-31,v,-23,v+6,-14,v+4,-8,3,0,7);
          fill(mane,-1,1,-9,-3,-17,v+1,-28,v-3,-24,v+2,-15,v+3,-9,1);
          line(tip,-13,v+1,-21,v+1,-26,v-1,-29,v-5);c.restore();
        }
      }else if(id===5){
        shape(root,3,4,-6,0,-10,-7,-9,-16,-15,-21,-24,-21,-32,-15,-25,-15,-19,-16,-16,-12,-18,-3,-14,5,-6,10,2,10);
        fill(mid,0,4,-8,1,-13,-6,-12,-16,-19,-20,-24,-19,-15,-15,-16,-5,-12,3,-5,8);
        line(light,-1,8,-9,5,-15,-2,-15,-12,-17,-16,-22,-18);
        shape(mane,-23,-18,-31,-21+sway,-35,-17,-31,-17,-35,-8+sway,-28,-12,-26,-7);
        line(tip,-33,-11+sway,-28,-16,-25,-17);
        for(let i=0;i<3;i++)fill(mane,-7-i,-1-i*4,-3-i,-7-i*4,-9-i,-5-i*4);
      }else if(id===6){
        for(const sign of [-1,1]){
          c.save();c.scale(1,sign);
          shape(root,2,0,-8,-8,-18,-5,-31,-13+sway,-24,-2,-29,1,-18,3,-9,1,-4,6);
          fill(mane,0,0,-9,-6,-18,-3,-28,-9+sway,-21,-2,-25,0,-11,-2,-6,3);
          line(tip,-3,0,-10,-4,-15,-2,-13,0,-22,-3,-28,-9+sway);
          c.restore();
        }
      }else{
        for(let i=2;i>=0;i--){
          const x=-33+i*4,y=h+9+i*4;
          shape(root,3,1,-5,-3,-13,0,x+10,y-7,x+3,y-3,x,y-6,x+2,y,x+9,y+2,x+17,y-1,-4,7,3,6);
          fill(mane,0,0,-9,0,x+12,y-7,x+4,y-2,x+10,y,x+19,y-5,-6,4);
          line(tip,-6,0,-11,2,x+11,y-5,x+5,y-3);
        }
        line(metal,-2,1,-8,1,-11,6,-15,8,-19,7);
        gem(-7,3);
      }
      c.restore();
    }
    function wing(){
      c.save();c.translate(-12,-30);
      const lift=running?[0,5,10,7,1,-5,-9,-5][phase]:sway*2;
      // Long primaries fold down over the short inner fan.
      for(let i=6;i>=0;i--){
        const x=-43+Math.floor(i*i*.58),y=-39+i*8+lift;
        shape(gold,0,0,-17,-11+i*3,x+7,y+13,x,y,x+14,y+10,-9,-13+i*3,1,-6);
        fill(i%2?white:"#ffe79c",x+2,y+4,x+14,y+12,-6,-6+i*2,x+9,y+12);
        line(metal,x+5,y+8,x+11,y+12,-12,-5+i*2);
      }
      shape(gold,3,-7,-12,-11,-26,-22,-22,-12,-28,-15,-24,-5,-26,-6,-20,2,-13,6,1,5);
      for(let i=0;i<4;i++){
        const x=-24+i,y=-18+i*6;
        fill(metal,0,-4+i*2,x,y,x+6,y+8,-7,-1+i*2);
        line(jewel,x+2,y+3,x+8,y+7,-6,-4+i*2);
      }
      gem(-9,-3);c.restore();
    }
    function barding(){
      if(id===0){
        shape(cloth,-25,-35,-10,-37,-10,-20,-17,-15,-26,-20);
        line(metal,-25,-32,-24,-22,-17,-18,-12,-23,-13,-34);
        gem(-19,-28);
        for(let i=0;i<3;i++)dot("#f2502f",-24+4*i,-19+(i===1?3:0),2,5+sway);
      }
      if(id===1){
        for(let i=0;i<2;i++){
          const y=-47+i*9+sway*2;
          fill(i?metal:root,-10,-35,-26,y-4,-42,y,-55,y-4,-44,y+4,-27,y+1,-12,-30);
          line(i?jewel:tip,-12,-34,-26,y-2,-44,y+2,-51,y);
        }
      }
      if(id===2){
        shape(root,-28,-32,-31,-45,-23,-40,-24,-50,-15,-42,-11,-44,-10,-26,-19,-20,-24,-24);
        line(mane,-29,-41,-21,-35,-24,-31,-18,-28,-21,-24,-16,-23);
        line(tip,-23,-47,-18,-38,-14,-37,-20,-33,-16,-30);
      }
      if(id===3){
        shape(cloth,-28,-33,-27,-39,-12,-42,-9,-20,-15,-13,-17,-19,-26,-10,-24,-19,-34,-16);
        for(let i=0;i<4;i++){
          const x=-25+i*4;
          line(metal,x,-37,x+2,-31,x,-26,x-3,-22);
          line(tip,x,-36,x+1,-32,x,-29);
        }
        shape(root,11,-35,21,-39,25,-32,22,-24,16,-21,12,-27);
        for(let j=0;j<3;j++)line(metal,13,-32+j*3,19,-35+j*3,23,-32+j*3);
      }
      if(id===4)wing();
          if(id===3||id===6)for(let j=0;j<3;j++)shape(root,10,-35+j*4,22,-38+j*4,17,-29+j*4,11,-27+j*4);
      if(id===5||id===6){
        for(let j=0;j<3;j++)for(let i=0;i<3;i++){
          const x=-24+i*4+(j%2)*2,y=-35+j*4;
          fill(j%2?mid:dark,x,y,x+4,y,x+2,y+4);
          line(j%2?metal:root,x,y+1,x+2,y+4,x+4,y+1);
          dot(tip,x+1,y+1,2);
        }
      }
    }
    // Profile pieces are anchored to the brow, mirrored pieces frame the front view.
    function crown(){
      c.save();
      if(side)c.translate(30,-55);
      else {c.translate(5,-46);c.scale(.94,.84);}
      const x=side?-1:1;
      if(id===0){
        if(side){
          shape(cloth,1,-2,0,-10,-6,-15,-15,-14+sway,-20,-8+sway,-10,-10,-3,-7,-2,0);
          fill("#ff6235",-1,-8,-6,-13,-13,-13+sway,-16,-10+sway,-7,-11);
        }
        shape(metal,-3,3,1,-7,5,3,2,7);line(white,1,-5,1,2);dot(cloth,1,1,2,3);
        line(gold,1,9,4,14,5,19+sway);dot(cloth,4,15+sway,4,7);dot(metal,4,15+sway,4,2);
      }
      if(id===1){
        c.scale(x,1);
        shape(root,-1,1,4,-10,10,-12,15,-18,14,-12,9,-8,15,-8,21,-13+sway,18,-6,7,-5,3,2);
        line(tip,1,0,6,-8,11,-10,14,-15);
        line(light,5,-6,14,-6,18,-9+sway);
        gem(2,0);
      }
      if(id===2){
        c.scale(x,1);
        fill("#ff3715",1,5,0,-10,9,-21+sway,8,-11,19,-17,16,-11,25,-12+sway,21,-5,13,-2,25,1,16,6);
        fill(tip,2,2,3,-9,6,-13+sway,6,-7,16,-13,10,-5,21,-9,13,0,19,2,9,2);
        fill(white,3,0,5,-6,7,-4,13,-7,8,1);
        shape(dark,-3,6,2,-4,11,-7,16,-13,14,-5,10,-1,4,1,2,7);
        line(metal,0,2,3,-3,12,-6);
      }
      if(id===3){
        c.scale(x,1);
        shape(ink,-2,2,1,-7,6,-11,10,-11,16,-16,16,-23,20,-18,19,-11,14,-6,6,-4,4,4);
        line(metal,0,1,3,-7,13,-10,17,-15,17,-19);
        line(mane,5,-5,13,-7,17,-11);
        shape("#c6b7d6",0,0,8,-4,4,2,5,9,0,14,-2,6,-7,4,-5,-1);
        line(white,4,-1,0,2,0,10);
        fill(ink,-6,2,2,4,-3,9,-6,8);
        line(tip,-5,4,-2,6,0,5);dot(white,-3,5,2);
      }
      if(id===4){
        c.scale(x,1);
        for(let i=2;i>=0;i--){
          const a=10+i*4,b=-20+i*7;
          shape(gold,0,4,2,-5,a,b,a-2,b+8,6,2+i);
          line(white,3,-2+i,a-2,b+5,a-1,b+3);
        }
        shape(metal,-6,5,-1,-7,5,1,3,9,-1,13,-1,5);
        line(jewel,-5,4,-1,-5,1,2);gem(2,2);
      }
      if(id===5){
        c.scale(x,1);
        shape(gold,-2,1,4,-8,4,-14,7,-11,9,-16,9,-9,14,-11,19,-22,19,-14,23,-16,19,-9,12,-6,7,-6,3,2);
        line(jewel,0,0,7,-8,15,-10,18,-17);line(metal,6,-8,5,-12);
        for(let i=2;i>=0;i--){
          const y=3+i*4;
          shape(root,3,y,18-i*2,y-5+sway,12,y+2,5,y+5);
          line(tip,5,y+1,14-i*2,y-2+sway);
        }
        gem(1,0);
      }
      if(id===6){
        shape(root,-3,4,4,-6,9,-6,16,-13,13,-4,6,1,13,3,5,6);
        shape(mane,-2,2,7,-14,10,-12,21,-24+sway,13,-7,10,-8,6,0);
        line(white,1,0,8,-12,10,-10,18,-19+sway);
        line(tip,6,-2,12,-4,10,0,16,-2);
        shape(dark,-5,0,3,-3,8,6,4,5,3,13,-2,9,1,5);
        line(metal,-4,0,2,-1,7,5);line(tip,-1,3,3,5,1,8);
      }
      c.restore();
    }
    function head(){
      const crest=phase===3?1:0;
      const wind=phase*Math.PI/(running?4:2)-2.5;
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
        crown();
        if(id===5){
          shape(light,36,-46,45,-48,50,-45,50,-41,45,-40,44,-37,38,-38,37,-40);
          line(root,49,-43,44,-42,38,-41);dot(ink,46,-46,2);
          fill(mane,36,-40,42,-37,31,-31+sway,34,-35,29,-34);
          whisker(dot,41,-38,running?-18:-13,running?6:10,1.5,wind-.9);
          whisker(dot,46,-41,running?-25:-19,running?5:8,2.5,wind);
        }
      }else{
        for(const sign of [-1,1]){
          c.save();c.scale(sign,1);
          shape(mid,4,-47,10,-56+crest,10,-49,8,-44);
          line(root,7,-48,9,-52);
          if(back)crown();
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
            if(id===5)whisker(dot,5,-27,19,running?-5:2,2,wind);
            c.restore();
          }
          shape(dark,-5,-30,0,-31,5,-30,5,-26,2,-24,-3,-24,-5,-26);
          dot(ink,-4,-29,2,2);dot(ink,3,-29,2,2);
          shape(mane,-9,-46,-5,-50,1,-52,9,-48,4,-47,0,-41,-2,-45,-7,-43);
          for(const sign of [-1,1]){c.save();c.scale(sign,1);crown();c.restore();}
          gem(0,-42);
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
        barding();
      }else{
        shape(mid,-15,-28,-14,-38,-9,-44,9,-44,14,-38,15,-28,11,-19,4,-16,-6,-16,-13,-22);
        fill(dark,-14,-27,0,-22,14,-27,11,-19,5,-17,-6,-17,-13,-23);
        for(const sign of [-1,1]){
          c.save();c.scale(sign,1);
          fill(light,4,-34,10,-39,13,-34,12,-26,8,-22,4,-23);
          if(id===4)wing();
          if(id===3||id===6)for(let j=0;j<3;j++)shape(root,10,-35+j*4,22,-38+j*4,17,-29+j*4,11,-27+j*4);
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

  function dragon(c,s,age){
    const [dark,mid,light,root,mane,tip,,metal]=s.colors;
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
  function aura(c,id,side,t){
    const color=fxColors[id],w=side?32:23;
    c.save();
    if(id===4||id===6){
      // Solar aureole and the ring of storm drums sit behind the rider.
      const sun=id===4,r=sun?32:40;
      c.translate(0,-45);
      glow(c,0,0,53,color,.44);
      for(const radius of [r-3,r]){
        c.strokeStyle=sun?"#ffe895ba":"#9b83ffbb";c.lineWidth=1;
        c.beginPath();c.arc(0,0,radius,0,tau);c.stroke();
      }
      for(let i=0;i<(sun?24:7);i++){
        const a=t*(sun?.32:.7)+i*tau/(sun?24:7),x=Math.cos(a)*r,y=Math.sin(a)*r;
        if(sun){
          c.save();c.rotate(a);stroke(c,i%3?color:white,1,[r,0,r+(i%3?4:10),0]);c.restore();
        }else{
          for(const [radius,fill] of [[7,ink],[6,"#ffc35e"],[5,"#393078"]]){
            c.fillStyle=fill;c.beginPath();c.arc(x,y,radius,0,tau);c.fill();
          }
          stamp(c,id,x,y,.35);
          if(Math.sin(a*3+t*6)>.5){
            const u=Math.cos(a+tau/7)*r,v=Math.sin(a+tau/7)*r;
            stroke(c,"#94faff",1,[x,y,(x+u)*.62,(y+v)*.62,(x+u)*.53,(y+v)*.53,u,v]);
          }
        }
      }
    }else{
      for(let i=0;i<2;i++){
        const sign=i?1:-1,k=t*3+i*3.14,y=Math.round(Math.sin(k)*2);
        const x=sign*w;
        if(id===3){
          const h=-36+Math.sin(k)*7;
          glow(c,x*1.32,h,19,color,.75);stamp(c,id,x*1.32,h,.78);
        }else if(id===2){
          glow(c,x*.6,-5,18,color,.72);
          stamp(c,id,x*.6,-6,.64+.18*Math.sin(t*10+i));
        }else{
          glow(c,x,-3,16,color,.46);
          stamp(c,id,x,y-2,id===0?.57:.74);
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
    const dx=p.heading?.x||0,dy=p.heading?.y||0;
    for(let i=0;i<6;i++){
      const u=(time*1.8+i/6)%1,w=i%2?9:-9;
      const x=-dx*(10+u*68)+dy*w,y=-dy*(10+u*68)-dx*w*.55-u*(id===3?46:10);
      stamp(c,id,x,y,(1-u*.55)*(id===0?.68:.84),id===4?u*4:0,1-u);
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
    }else{
      for(let i=-1;i<=1;i++){
        const pts=[46,0];
        for(let j=1;j<=10;j++){
          const seed=j*j*17+i*3+Math.floor(phase*2);
          const x=46-j*18+Math.sin(seed)*9,y=i*30+Math.sin(seed*1.7)*16;
          if(j%2)pts.push(x+14,y-6,x+19,y+2);
          pts.push(x,y);
          if(j%3===1){
            stroke(c,"#9bdcff",2,[x,y,x-22,y+i*14,x-14,y+i*16,x-37,y+i*26]);
            spark(c,x,y,5,"#b092ff");
          }
        }
        stroke(c,"#6c35fa99",13,pts);stroke(c,"#9c9aff",6,pts);stroke(c,white,2,pts);
      }
    }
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
    const phase=moving?Math.floor(p.walkDistance/6)%8:quiet?0:Math.floor(run.time*3)%4;
    const y=moving?bounce[phase]:phase===1?1:0;
    c.save();c.imageSmoothingEnabled=false;
    c.fillStyle="#21102762";c.beginPath();c.ellipse(0,-1,side?33:21,6,0,0,Math.PI*2);c.fill();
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
      c.drawImage(layer(s,view,phase,moving,front),-60,-88);c.restore();
    }
    part(false);
    if(sheet.complete&&sheet.naturalWidth){
      c.save();c.translate(0,y-29);c.scale(.84,.84);
      StaffArt.rider(run,c,sheet,face,quiet,ornaments);c.restore();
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
      c.save();
      const rush=pose===3,zoom=rush?(dir%2?1.34:.86):pose===2?1.68:pose===1?1.84:2;
      c.translate(canvas.width/2+(rush&&dir%2?(dir===1?51:-51):0),rush?(dir%2?145:dir===0?169:89):canvas.height-16);
      c.scale(zoom,zoom);
      const angle=[Math.PI/2,0,-Math.PI/2,Math.PI][dir];
      const heading={x:Math.cos(angle),y:Math.sin(angle)};
      const player={skills:{},moving:pose===1,walkDistance:time*100,heading};
      if(pose===2)player.strike={angle,time:time-time%1.2+.09,duration:.42};
      const age=quiet?.12:(time%2)/3;
      const dash=rush?{...heading,left:.2-age,guard:1-age}:null;
      // A user-selected pose can show a still attack or dragon even with motion off.
      draw(c,{player,mount:s,bearing:dir,dash,time},sheet,quiet&&pose===0);
      c.restore();
    }
    function icon(canvas,s){
      const c=canvas.getContext("2d");
      c.clearRect(0,0,40,40);
      for(const part of [false,true])c.drawImage(layer(s,1,0,false,part),73,10,44,44,0,0,40,40);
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
