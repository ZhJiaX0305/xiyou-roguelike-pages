// Grounded campaign walks. Coordinates below are measured on the original
// sprites at height 180, with the feet centred at (120,180).
var BossGait = (function(){
  "use strict";
  // Each row has a step length, lift and shin colours, followed by the
  // front, profile and rear cuts. Single visible boots are paired under
  // the robe. No weapon, tail or hand is mirrored between consecutive steps.
  // Front/rear: boot rectangle, stance half-width, optional extra cutouts.
  // Profile: boot rectangle, sole angle, hip centre, old-leg outlines.
  const rigs={
    1:[32,6,"#18233c","#303f65", // 水府妖将
      [126,149,148,175,15,[[96,134,124,134,124,185,96,185]]],
      [111,146,141,172,0,119,[[103,140,144,140,145,183,105,183]]],
      [100,142,120,166,14,[[119,141,142,141,142,185,119,185]]]],
    3:[31,6,"#30212a","#583a32", // 黄风怪
      [108,158,121,179,11,[[118,158,144,158,144,182,118,182]]],
      [120,155,137,180,0,111,[[73,169,88,147,109,147,102,182,73,182],[115,150,136,149,136,173,151,173,151,183,117,183]]],
      [118,155,132,177,13,[[117,154,133,152,134,183,116,183]]]],
    4:[36,7,"#2d243a","#493955", // 沙悟净
      [99,158,121,180,15,[[119,158,151,158,151,184,119,184]]],
      [67,153,97,180,-18,109,[[60,165,77,144,108,151,96,184,60,184],[112,149,139,148,139,170,166,170,166,184,115,184]]],
      [92,155,114,180,16,[[110,155,145,155,145,183,110,183]]]],
    5:[25,4,"#241e29","#433342", // 镇元子
      [106,168,124,180,10,[[101,168,148,168,147,183,101,183]]],
      [137,166,160,176,0,117,[[70,165,159,163,165,182,70,185]]],
      [96,169,114,180,10,[[90,164,133,164,133,183,90,183]]]],
    6:[24,5,"#6b3947","#e6b6ae", // 白骨夫人
      [104,171,120,179,10],
      [100,158,124,177,0,116,[[95,164,123,158,126,180,95,180]]],
      [119,159,137,179,10,[[100,153,130,153,131,182,98,182]]]],
    7:[34,7,"#2a1f29","#483138", // 黄袍怪
      [80,156,103,175,26],
      [102,150,132,173,0,121,[[99,145,141,145,134,183,98,183]]],
      [97,149,120,180,20,[[121,139,150,139,150,183,121,183]]]],
    8:[32,6,"#331b21","#603433", // 金角
      [77,154,103,176,25],
      [96,149,127,176,0,118,[[93,147,141,147,135,183,94,183]]],
      [98,152,119,174,20,[[120,140,146,140,146,183,120,183]]]],
    9:[32,6,"#1c213a","#384369", // 银角
      [78,153,104,175,25],
      [99,147,130,175,0,121,[[97,144,139,144,135,182,97,182]]],
      [98,152,120,175,20,[[119,140,146,140,146,183,119,183]]]],
    10:[36,7,"#201922","#422c2b", // 青毛狮子
      [76,151,105,178,27],
      [62,143,103,180,-34,114,[[60,156,84,137,111,146,88,183,60,183],[129,144,151,140,164,179,126,181]]],
      [80,156,106,178,25]],
    11:[29,7,"#702223","#b43b20", // 红孩儿
      [79,150,106,175,21],
      [69,151,103,177,-28,122,[[68,155,93,147,110,153,100,183,67,183],[142,148,160,143,176,176,145,183]]],
      [82,151,106,175,21]],
    12:[36,6,"#1a1d2b","#353449", // 鼍龙
      [69,151,102,179,30],
      [67,147,105,180,-31,123,[[64,158,87,145,114,146,96,183,63,183],[142,149,174,147,182,177,144,181]]],
      [75,155,102,178,30]],
    13:[30,5,"#37232a","#6a4340", // 虎力大仙
      [74,159,102,179,26],
      [69,150,105,180,-34,118,[[67,155,93,148,111,154,99,182,65,182],[139,158,165,153,178,182,139,182]]],
      [75,159,103,179,25]],
    14:[28,5,"#332632","#685050", // 鹿力大仙
      [82,158,106,178,21],
      [78,154,108,177,-32,120,[[76,154,101,153,115,157,105,181,76,182],[137,156,161,155,169,181,138,181]]],
      [92,162,118,178,15]],
    15:[28,5,"#30202a","#614644", // 羊力大仙
      [79,160,105,178,23],
      [73,150,105,177,-33,118,[[71,149,107,151,110,158,99,182,70,182],[140,156,165,151,176,181,140,181]]],
      [79,160,105,178,23]],
    16:[34,6,"#272030","#45354a", // 灵感大王
      [74,149,104,178,26],
      [69,145,107,179,-34,122,[[66,153,95,138,115,151,101,183,64,183],[143,146,174,147,181,182,140,182]]],
      [78,153,105,178,25]],
    17:[38,7,"#281d27","#4e3537", // 青牛精
      [61,151,97,179,34],
      [59,148,100,179,-30,121,[[57,148,93,139,110,150,94,182,56,182],[144,147,173,147,188,181,146,182]]],
      [64,152,96,179,34]],
    18:[27,5,"#29202a","#554437", // 如意真仙
      [88,162,113,178,18],
      [68,150,99,177,-37,119,[[67,148,91,148,107,156,95,181,67,181],[134,158,160,155,168,181,131,181]]],
      [88,160,112,178,18]],
    19:[39,7,"#241922","#493030", // 牛魔王
      [72,153,103,178,29],
      [52,145,97,180,-33,116,[[49,151,87,136,109,147,88,182,48,182],[134,151,159,150,174,181,132,181]]],
      [72,156,104,178,29]],
    20:[27,5,"#25152e","#563158", // 蝎子精
      [111,157,126,178,10],
      [68,157,100,178,-31,121,[[66,157,92,144,103,146,91,181,65,181],[139,160,162,159,171,180,140,181]]],
      [112,164,127,178,10]],
    21:[24,4,"#612628","#a74425", // 铁扇公主
      [114,170,129,179,10],
      [59,157,82,175,-30,120,[[58,157,80,151,86,157,80,181,56,181],[140,168,162,164,160,180,139,181]]],
      [112,171,130,179,10]]
  };
  function step(e,length,lift){
    const dir=e.facing||0, phase=((e.walkDistance||0)/length)%2;
    const dx=e.walkX??[0,1,0,-1][dir],dy=e.walkY??[1,0,-1,0][dir];
    function foot(i){
      const t=(phase+i)%2,u=Math.max(0,t-1);
      // One planted step cancels one step of travel. Match ground speed
      // again at the end of the swing, with zero vertical speed on contact.
      const travel=length*(.5-t+2*u*u*(3-2*u));
      return {x:dx*travel,y:dy*travel,lift:lift*Math.sin(Math.PI*u)**2,air:u};
    }
    return {phase,feet:[foot(0),foot(1)]};
  }
  function stride(e,id){
    if(id===2)return step(e,34,8); // Pig has a separate trouser and boot rig.
    const [length,lift]=rigs[id];
    return step(e,Math.round(length*.85),lift);
  }
  function layer(w,h){
    const c=document.createElement("canvas");
    c.width=w;c.height=h;
    return c;
  }
  const cache=new Map();
  function parts(id,dir,img,frame){
    const key=id*3+dir;
    if(cache.has(key))return cache.get(key);
    const rig=rigs[id],mask=rig[4+dir],side=dir===1;
    const [l,t,r,b,span,hip,holes]=mask;
    const [x,y,w,h,pivot]=frame;
    // Cut once at double resolution. The same cut is used for both legs;
    // the original torso, weapons and cloak always stay on top.
    const body=layer(560,368),g=body.getContext("2d");
    g.scale(2,2);g.translate(20,0);g.imageSmoothingEnabled=false;
    g.drawImage(img,x,y,w,h,120+(x-pivot)*180/h,0,w*180/h,180);
    const boot=layer((r-l)*2,(b-t)*2);
    boot.getContext("2d").drawImage(body,-(l+20)*2,-t*2);
    if(!side){
      g.clearRect(l-1,t,r-l+2,182-t);
      if(!hip)g.clearRect(236-r,t,r-l+10,182-t);
      // Clear asymmetric toes beyond the mirrored boot. Leave the
      // hanging centre panel, weapon tips and the dragon's tail intact.
      if(id===1)g.clearRect(123,160,5,21);
      if(id===7 && !dir)g.clearRect(76,161,30,21);
      if([10,12,13,14,15,16,17,19].includes(id)){
        const inner=id===17?138:id===13||id===14||id===15?126:133;
        g.clearRect(inner, t+3, 175-inner, 182-t);
      }
    }
    g.globalCompositeOperation="destination-out";
    for(const path of (side?holes:hip)||[]){
      g.beginPath();
      for(let i=0;i<path.length;i+=2)g.lineTo(path[i],path[i+1]);
      g.closePath();g.fill();
    }
    g.globalCompositeOperation="source-over";
    // A few profiles have a raised rear heel or a separate toe pixel.
    // Trim beneath the silhouette without cutting adjacent staffs or tails.
    if(side){
      const trim={
        3:[[76,166,27],[137,172,17]],4:[[143,169,23]],
        6:[[97,168,37]],7:[[133,152,17]],8:[[132,153,11]],9:[[131,153,15]],
        10:[[94,151,30],[147,151,12]],
        11:[[158,144,23]],12:[[96,155,24],[166,155,21]],
        13:[[57,151,22],[99,164,65],[156,154,22]],
        14:[[61,154,22],[155,162,19]],15:[[60,146,28],[153,160,21]],
        16:[[103,157,50],[168,156,17]],17:[[91,151,20],[166,149,26]],
        18:[[97,158,22]],19:[[87,158,86]],21:[[149,165,23]]
      };
      for(const [x,y,w] of trim[id]||[])g.clearRect(x,y,w,182-y);
    }
    // Darken the far boot so the two feet read separately as they pass.
    const far=layer(boot.width,boot.height),shade=far.getContext("2d");
    shade.drawImage(boot,0,0);
    shade.globalCompositeOperation="source-atop";shade.fillStyle="#160f2852";
    shade.fillRect(0,0,far.width,far.height);
    const art={body,boot,far};
    cache.set(key,art);
    return art;
  }
  function draw(e,c,height,quiet,id,img,frame){
    const rig=rigs[id];
    if(!rig || !img?.naturalWidth || !frame || e.bossDeath)return false;
    const side=!!(e.facing%2),dir=side?1:e.facing===2?2:0;
    const facingRight=id<6, flip=side && (e.facing===1)!==facingRight?-1:1;
    const [l,t,r,b,span,hip]=rig[4+dir], width=r-l, thick=b-t;
    const {body,boot,far}=parts(id,dir,img,frame);
    const walking=e.moving&&!quiet&&!e.cast&&!e.meleeReady&&!(e.actionRemaining>0);
    // Keep the same phase when the pursuit changes direction.
    const gait=stride(e,id),wave=walking?gait.phase*Math.PI:0;
    const bob=walking?Math.round(2*Math.cos(wave*2-.6)):0;
    const sway=side?0:Math.round(2*Math.sin(wave));
    const scale=height/180,unit=1/(scale*(Math.abs(c.getTransform?.()?.a)||1.3));
    const center=side?hip:120;
    c.save();c.imageSmoothingEnabled=false;c.scale(scale*flip,scale);
    function leg(i){
      const sign=i?1:-1, foot=gait.feet[i];
      const spacing=side?(walking?2:10):span;
      const x=Math.round(sign*spacing+(walking?foot.x*unit*flip:0));
      const floor=Math.round(walking?foot.y*unit:0)-(side&&!i?4:0);
      const y=floor-Math.round(walking?foot.lift*unit:0);
      const size=Math.round(Math.min(width*.40,side?12:span*.75));
      const join=side?sign*5:Math.round(sign*span*.83);
      const knee=Math.round((join+x)*.5+(side?(facingRight?1:-1)*(2+(walking?foot.lift*.55:0)):0));
      const top=-Math.max(28,thick+10)+bob;
      const ankle=y-Math.round(thick*.56);
      c.fillStyle="#2114254d";c.beginPath();c.ellipse(x,floor,width*.5,2,0,0,Math.PI*2);c.fill();
      c.lineJoin=c.lineCap="round";
      for(const [ink,half] of [["#201520",size+1],[rig[2],size-1],[rig[3],size*.55]]){
        c.strokeStyle=ink;c.lineWidth=2*half;
        c.beginPath();c.moveTo(join+sway,top);
        c.lineTo(knee,Math.round(.5*(top+ankle)));c.lineTo(x,ankle);c.stroke();
      }
      c.save();c.translate(x,y);
      if(!side && (l>120?!i:i))c.scale(-1,1);
      if(side){
        c.rotate(span*Math.PI/180+(walking?(facingRight?1:-1)*.13*Math.sin(foot.air*Math.PI*2):0));
      }
      const toe=side?Math.round(width*.40*Math.sin(Math.abs(span)*Math.PI/180)):0;
      c.drawImage(side&&!i?far:boot,-Math.round(width*.5),-thick+toe,width,thick);
      c.restore();
    }
    leg(0);leg(1);
    c.translate(sway,bob);
    if(side)c.rotate(.015*Math.sin(wave));
    c.drawImage(body,-center-20,-180,280,184);
    c.restore();return true;
  }
  return {draw,stride};
})();
