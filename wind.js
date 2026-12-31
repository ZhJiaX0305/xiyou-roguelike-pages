// 黄风岭 · 风蚀古道。The art grid is half the size of world coordinates.
var WindArt=(function(){
  "use strict";
  const sprites=[
    [0,0,171,154],[260,0,94,96],[171,0,89,99],[0,154,87,86],
    [87,154,61,68],[227,154,37,52],[148,154,79,68],[264,154,68,50],
    [365,154,30,23],[20,240,30,16],[0,240,20,18],[332,154,33,25]
  ];
  const SAND=0,PATH=1,PAVING=2,ROCK=3;
  const TAU=Math.PI*2;
  // The ridge runs all the way to the north boundary. Its ledges align with
  // 40-unit walk tiles. Use the same edges for movement, casts and projectiles.
  const ledges=[[800,1400,280],[840,1360,320],[920,1280,360],[960,1240,400]];
  function contains(x,y,r=0){
    return ledges.some(([left,right,foot])=>x>left-r && x<right+r && y<foot+r);
  }
  function pushOut(p,r){
    for(const [left,right,foot] of ledges){
      if(p.y>=foot+r || p.x<=left-r || p.x>=right+r)continue;
      if(foot-p.y<=Math.min(p.x-left,right-p.x))p.y=foot+r;
      else p.x=p.x<(left+right)/2 ? left-r : right+r;
    }
  }
  // Slab intersection with the first rock face along a swept segment.
  // A projectile parallel to, or moving away from, a face may skim it.
  function reach(a,dx,dy,r=0){
    let end=1;
    for(const [left,right,foot] of ledges){
      const l=left-r-a.x,h=right+r-a.x,b=foot+r-a.y;
      // Only allow outward fire when the caster already overlaps the
      // padding. A moving funnel must still stop at the next terrace.
      if(l<0 && h>0 && b>0 &&
          ((a.y>=foot && dy>0) || (a.x<=left && dx<0) || (a.x>=right && dx>0)))continue;
      let enter=0,exit=end;
      if(dx){
        enter=Math.max(enter,(dx>0?l:h)/dx);
        exit=Math.min(exit,(dx>0?h:l)/dx);
      }else if(l>=0 || h<=0)continue;
      if(dy<0)enter=Math.max(enter,b/dy);
      else if(dy>0)exit=Math.min(exit,b/dy);
      else if(b<=0)continue;
      if(enter<exit)end=enter;
    }
    return end;
  }
  const wall={contains,pushOut,reach,
    blocks(a,b,r=0){return reach(a,b.x-a.x,b.y-a.y,r)<1;},
    length(a,angle,len,r){return len*reach(a,len*Math.cos(angle),len*Math.sin(angle),r);}
  };
  function paint({c,cols,rows,N,PAD,grid,int,pick,rnd,box,put,atlas}){
    const mx=cols*N/2,my=rows*N/2,drifts=[];
    const stamp=(id,x,y,k=1)=>{
      const sprite=atlas[id],w=Math.round(k*sprite.width),h=Math.round(k*sprite.height);
      c.drawImage(sprite,Math.round(x-w/2),Math.round(y-h),w,h);
    };
    // The path winds from the south-west through the wheel to the cave.
    const trail=y=>mx+Math.round(y<my?28*Math.sin((my-y)/74):-(y-my)*.52+34*Math.sin((y-my)/54));
    const pass=x=>my+Math.round(54*Math.sin((x-mx)/117)-.29*(x-mx));
    for(let j=-PAD;j<rows+PAD;j++)for(let i=-PAD;i<cols+PAD;i++){
      const x=i*N+10,y=j*N+10,dx=x-mx,dy=y-my;
      const d=Math.min(Math.abs(x-trail(y)),Math.abs(y-pass(x))*.92);
      const edge=Math.min(x,y,cols*N-x,rows*N-y);
      const shelf=15*Math.sin(x*.043+y*.017)+12*Math.cos(.06*y);
      grid[j+PAD][i+PAD]=edge<25+shelf?ROCK:
        Math.hypot(dx,dy*1.31)<148||d<33?PAVING:d<66+shelf?PATH:SAND;
    }
    const cell=(x,y)=>grid[Math.floor(y/N)+PAD]?.[Math.floor(x/N)+PAD];
    // Long lee slopes, short bright ridges. These contours stay in world space.
    const sand=['#995537','#b46d44','#b87146','#bf7a48','#c88650','#d49458','#dfa461','#e8ac65'];
    const x0=-PAD*N,y0=-PAD*N,x1=(cols+PAD)*N,y1=(rows+PAD)*N;
    for(let x=x0;x<x1;x++){
      const a=14*Math.sin(x*.026)+8*Math.sin(x*.057),b=9*Math.cos(x*.018);
      let start=y0,prev;
      for(let y=y0;y<=y1;y++){
        const v=y+.245*x+a*Math.sin(y*.023)+b+16*Math.sin(y*.014+x*.009)+12*Math.cos(y*.021-x*.013);
        const ridge=(v+600)%100;
        const band=ridge<7?1:ridge<19?2:ridge<41?3:ridge<70?4:ridge<91?5:ridge<97?6:7;
        const kind=cell(x,y);
        const ink=kind===ROCK?'#884337':kind===SAND?sand[band]:
          kind===PATH?sand[2+Math.floor(band*.43)]:'#a96742';
        if(ink!==prev||y===y1){
          if(prev)box(x,start,1,y-start,prev);
          start=y;prev=ink;
        }
      }
    }
    function stone(x,y,w,h){
      const chip=1+int(4);
      box(x+2,y,w-4,h,'#714031');box(x,y+2,w,h-5,'#714031');
      box(x+1,y+2,w-2,h-5,pick(['#b58159','#b67950','#bf875b','#bc845e','#c28e61']));
      box(x+chip,y+1,w-2-chip,1,'#e5a768');box(x+1,y+2,1,h-6,'#d8965c');
      box(x+3,y+h-3,w-6,1,'#92543a');
      for(let k=0;k<10;k++)box(x+2+int(w-6),y+3+int(h-7),1+int(4),1,pick(['#ffd47744','#79443733']));
      if(rnd()<.4){
        const p=x+int(w-10)+4;
        for(let k=0;k<4;k++)box(p+Math.floor(k/2),y+1+k,1,1,'#7c4936');
      }
    }
    for(let j=-PAD;j<rows+PAD;j++)for(let i=-PAD;i<cols+PAD;i++){
      const x=i*N,y=j*N,t=grid[j+PAD][i+PAD];
      if(t===PAVING){
        if(rnd()<.86){
          const pair=rnd()<.65&&grid[j+PAD][i+1+PAD]===PAVING;
          if(!pair&&rnd()<.085)stamp(10,x+10,y+19,.96);
          else stone(x+int(3),y+int(2),N*(pair?2:1)-int(3),N-int(4));
          if(pair)i++;
        }
      }else if(t===SAND){
        if(rnd()<.16)drifts.push([x*2,y*2,rnd(),int(80)+80]);
        if(rnd()<.26){
          for(let k=0;k<3;k++){
            const len=int(10)+8;
            for(let q=0;q<len;q++){
              const v=y+k*4-Math.floor(q*.27);
              box(x+q,v,1,1,'#83372944');box(x+q,v+1,1,1,'#ffd67b6b');
            }
          }
        }
      }
      for(let n=0;n<12;n++){
        const px=x+int(N),py=y+int(N);
        box(px,py,1+int(5),1,pick(['#77362936','#672e2938','#ffd27b44','#f6c06e55']));
      }
      if(t===ROCK||t===SAND&&rnd()<.062)stamp(pick([9,9,8,11]),x+10,y+19,.42+rnd()*.46);
      if(t===PATH&&rnd()<.23)stamp(9,x+8,y+14,.38);
    }
    // Stepped wind rose. The three curled arms are cut into a bronze inset.
    for(let y=-121;y<=121;y++)for(let x=-157;x<=157;x++){
      const v=y*1.30,r=Math.hypot(x,v),a=Math.atan2(v,x);
      if(r>154)continue;
      const segment=Math.floor((a+Math.PI)*32/TAU);
      const cut=Math.abs(Math.sin(16*a))<.08;
      const buried=(segment===1||segment===14||segment===22||segment===30)&&r>138+int(3);
      if(buried)continue;
      let ink;
      if(r>151)ink='#6e3c35';
      else if(r>149)ink='#edb661';
      else if(r>136)ink=cut?'#603a31':r>147||r<138?'#874c35':
        segment%4===0?'#476367':segment%2?'#ad6841':'#bc7847';
      else if(r>134)ink='#e3a45e';
      else if(r>131)ink='#764237';
      else if(r>85)ink=r>127?'#74433666':cut&&r<118?'#55252133':'#57343959';
      else if(r>82)ink='#713d34';
      else if(r>80)ink='#e0aa66';
      else if(r>72)ink=cut?'#613a35':r>78?'#435655':r<74?'#663831':'#64817a';
      else if(r>69)ink='#704035';
      else ink=r>66?'#c48b50':r>64?'#754538':(x+y)%5===0?'#8c5b46':'#905f49';
      box(mx+x,my+y,1,1,ink);
    }
    for(let k=0;k<8;k++){
      const a=k*TAU/8,x=mx+Math.round(143*Math.cos(a)),y=my+Math.round(110*Math.sin(a));
      for(let h=-7;h<=7;h++){
        const w=8-Math.abs(h);
        box(x-w,y+h,w*2,1,'#5d352f');
        if(w>2)box(x-w+2,y+h,w*2-4,1,h<0?'#efb859':'#b97a3d');
        if(w>5)box(x-w+5,y+h,w*2-10,1,'#314c51');
      }
    }
    // Spiral strokes share a centre but taper towards the tips.
    for(const [rim,color] of [[2,'#5f3934'],[1,'#da9b51'],[0,'#416565'],[-1,'#62837a']]){
      for(let arm=0;arm<3;arm++)for(let n=0;n<=170;n++){
        const a=arm*TAU/3,t=n/170,angle=a+t*TAU*1.11;
        const x=mx+Math.round(30*Math.cos(a)-(31-27*t)*Math.cos(angle));
        const y=my+Math.round((30*Math.sin(a)-(31-27*t)*Math.sin(angle))/1.3);
        const w=rim+Math.round(5-3*t);
        box(x-w,y-w,2*w+1,2*w+1,color);
      }
    }
    // Patina, hairline cracks and bronze pins on the exposed stone.
    for(let n=0;n<1250;n++){
      const x=int(306)-153,y=int(232)-116,r=Math.hypot(x,y*1.3);
      if(r<64||r>134&&r<151)box(mx+x,my+y,1+int(4),1,n%2?'#ffc8692d':'#3f22352e');
    }
    for(let k=0;k<12;k++){
      const a=(k+.5)*TAU/12;
      const x=mx+Math.round(76*Math.cos(a)),y=my+Math.round(58*Math.sin(a));
      box(x-2,y-2,5,5,'#693d30');box(x-1,y-1,3,3,'#dea059');box(x-1,y-1,2,1,'#ffdd90');
    }
    // Sand tongues across the ruined edges of the causeway.
    for(let k=0;k<220;k++){
      const x=int(cols*N),y=int(rows*N);
      if(cell(x,y)!==PAVING||Math.hypot(x-mx,(y-my)*1.3)<146)continue;
      for(let q=0;q<19;q++){
        const w=2+int(20),u=x+int(45)-20;
        box(u,y+int(6)-Math.round((u-x)*.24),w,1+int(3),pick(['#d18c4d88','#c37e4788','#e4a65e99']));
      }
    }
    // Base coordinates anchor shadows and collision even for off-centre poles.
    function stand(id,x,y,k=1){
      const [radius,ratio,anchor]=[[128,3.1,.5],[54,1.9,.5],[41,1.75,.4],[29,1.52,.36],
        [15,1.28,.22],[24,1.45,.5],[48,1.75,.5],[43,2,.5]][id];
      const half=radius*k*.54;
      for(let h=-13;h<=4;h++){
        const span=Math.round(half*Math.sqrt(1-((h+4)/10)**2));
        box(x/2-span+2-h,y/2+h,span*2,1,'#40192e62');
      }
      put(id,x,y,k,radius*k,ratio,anchor);
      for(let n=0;n<3;n++){
        const side=n===0?-1:1;
        const u=x/2+side*(half+int(11)),v=y/2+int(13);
        stamp(n===0?pick([8,9,11]):9,u,v,.4+rnd()*.52);
      }
    }
    // A broad central crossing remains free for dodging three or five blades.
    for(const prop of [
      [3,1458,354,1.05],
      [4,840,432,.9],[5,1330,439,.9],
      [2,647,774,.93],[5,774,775,.92],[7,508,704,.89],
      [1,1598,748,.9],[4,1440,772,.96],[7,1718,747,.8],
      [3,625,1146,1.06],[6,775,1137,.93],
      [2,1550,1142,.95],[5,1421,1146],[7,1690,1150,.79],
      [3,348,352,.99],[7,482,390],[4,294,753,.92],[6,307,1288],
      [1,205,1464,1.1],[2,536,1542],[5,652,1560,.88],[7,437,1616,.81],
      [3,1058,1496],[7,1198,1498,.77],[4,1338,1638,1.06],[1,1506,1576,1.14],
      [6,1782,388,1.09],[2,1918,465,.93],[5,1858,905],[1,2012,895,1.22],
      [3,1907,1370],[7,2032,1404,.85],[4,726,133,.92],[7,1508,134]
    ])stand(...prop);
    // Layered sandstone cliffs continue into the camera overscan.
    for(const edge of [-1,1]){
      for(let x=-206;x<2460;x+=116+int(39)){
        const north=edge<0,y=north?-4-int(42):1982+int(65);
        put(pick([1,1,7]),x+int(47),y,1.1+rnd()*.77);
        put(7,x+54,y+int(32),.84+rnd()*.61);
        if(!north)put(7,x,1904+int(37),1.3+rnd()*.64);
        if(rnd()<.26)put(3,x-16,y-28,.91);
        stamp(pick([9,8,11]),x/2,north?15+int(15):905+int(17),.84+rnd()*.5);
      }
      for(let y=-75;y<2070;y+=64+int(38)){
        const x=(edge<0?-85:2285)+Math.round(34*Math.sin(y*.017));
        put(pick([1,1,7]),x+edge*int(32),y,1.37+rnd()*.69);
        put(7,x-37*edge,y+int(20),.81+rnd()*.52);
        if(rnd()<.5)stamp(pick([8,9,11]),edge<0?int(26):1100-int(26),y/2,.71+rnd()*.59);
      }
    }
    for(let x=-450;x<x1;x+=215+int(280)){
      const sunlight=c.createLinearGradient(x,180,x+215,276);
      sunlight.addColorStop(0,'#ffeac000');sunlight.addColorStop(.39,'#ffda841e');
      sunlight.addColorStop(.68,'#ffc2670d');sunlight.addColorStop(1,'#ffd47100');
      c.fillStyle=sunlight;c.fillRect(x0,y0,x1-x0,y1-y0);
    }
    c.fillStyle='#491d3522';c.fillRect(x0,y0,x1-x0,y1-y0);
    // Bake the entire portal into the cliff. No walkable paving, prop fade
    // or stray creature can show through the temple when a warning appears.
    for(let row=0;row<4;row++){
      const x=529-row*2,y=200+row*10;
      stone(x,y,22,10);stone(x+22,y,22,10);
    }
    for(const [left,right,foot] of ledges){
      box(left/2+28,0,(right-left)/2-56,foot/2-8,'#53252a');
      for(let i=0;i<10;i++)box(left/2+18+i,foot/2-6+i,(right-left)/2-36-2*i,1,'#42192744');
    }
    for(const [x,y,k] of [
      [432,49,1.34],[504,30,1.78],[579,53,1.65],[655,50,1.6],
      [445,88,1.58],[533,82,1.95],[607,97,1.83],[668,89,1.17],
      [440,139,1.64],[516,135,1.76],[594,125,1.33],[658,140,1.48]
    ])stamp(7,x,y,k);
    stamp(1,490,97,1.04);
    stamp(1,632,128,1.45);
    for(const [x,y,k] of [[452,154,1.26],[640,158,1.18],[486,180,1.07],[612,180,1.03]])
      stamp(7,x,y,k);
    stamp(0,550,200,1.05);
    for(const [x,y,k] of [[405,141,.85],[431,159,.7],[478,195,.78],[594,201,.52],[628,184,.92],[672,158,.96]])stamp(9,x,y,k);
    return drifts;
  }
  function animate(s,c,drifts,quiet){
    if(s.camera.y<385 && s.camera.x<1270 && s.camera.x+c.canvas.width>930)
      accent(s,c,{id:0,x:1100,w:360,h:324},1100-s.camera.x,400-s.camera.y,quiet);
    if(quiet||s.bossSpawned)return;
    // Local gusts cross small patches of sand, never the player or the HUD.
    for(const [x,y,phase,len] of drifts){
      const px=x-s.camera.x,py=y-s.camera.y;
      if(px<-222||py<0||px>c.canvas.width||py>c.canvas.height+50)continue;
      const t=(s.time*.37+phase)%1;
      if(t>.47)continue;
      c.fillStyle='#ffde93';c.globalAlpha=.42*Math.sin(t*Math.PI/.47);
      const u=px+Math.round(t*len)*2,v=py-Math.floor(t*36)*2;
      c.fillRect(u,v,20,2);c.fillRect(u-8,v+2,8,2);c.fillRect(u+22,v-2,6,2);
      c.fillRect(u+8,v+6,8,2);
    }
    c.globalAlpha=1;
  }
  function glow(c,x,y,r,ink){
    const g=c.createRadialGradient(x,y,1,x,y,r);
    g.addColorStop(0,ink);g.addColorStop(1,'#ff811900');
    c.fillStyle=g;c.fillRect(x-r,y-r,2*r,2*r);
  }
  function accent(s,c,obj,x,y,quiet){
    if(obj.id!==5&&obj.id!==0)return;
    const t=quiet?0:s.time;
    const r=54+Math.sin(t*9+obj.x)*4;
    for(const dx of obj.id===5?[0]:[-.24,.278]){
      const u=x+dx*obj.w,v=y-obj.h*(obj.id===5?.72:.295);
      glow(c,u,v,r,'#ffac2391');
      if(quiet)continue;
      for(let k=0;k<5;k++){
        const a=(k*.38+t*.93)%1;
        c.fillStyle=k%2?'#ffc943':'#fff4a6';
        c.fillRect(u+Math.round(a*17+Math.sin(k*12+a*3)*7),v-Math.round(a*37),2,3);
      }
    }
  }
  function coversWarning(s,obj){
    const w=obj.w/2,h=obj.h/2;
    // Fade a flag or rock that overlaps a marked wind lane.
    for(const e of s.enemies){
      const move=e.eliteMove;
      if(!move||e.dead)continue;
      for(const lane of move.hits){
        if(lane.kind!=='line'||move.age>lane.at+.31)continue;
        const dx=obj.x-lane.x,dy=obj.y-h-lane.y;
        const x=lane.bx-lane.x,y=lane.by-lane.y;
        if(Math.abs(dx-x/2)>w+Math.abs(x)/2+lane.r ||
           Math.abs(dy-y/2)>h+Math.abs(y)/2+lane.r)continue;
        if(Math.abs(x*dy-y*dx)<=Math.abs(x)*h+Math.abs(y)*w+lane.r*Math.hypot(x,y))return true;
      }
    }
    if(!s.bossEffects?.length)return false;
    return s.bossEffects.some(f=>{
      const dx=obj.x-f.x,dy=obj.y-h-f.y;
      if(f.kind==='tornado'||f.kind==='windBlade'){
        return Math.hypot(Math.max(0,Math.abs(dx)-w),Math.max(0,Math.abs(dy)-h))<=f.radius;
      }
      if(f.kind!=='windLanes'||f.warning<=0)return false;
      const u=Math.cos(f.angle),v=Math.sin(f.angle),a=Math.abs(u),b=Math.abs(v);
      const advance=u*dx+v*dy,extent=a*w+b*h;
      if(advance < -extent||advance>f.length+extent)return false;
      const across=u*dy-v*dx,half=Math.floor(f.lanes/2);
      const nearest=Math.max(-half,Math.min(half,Math.round(across/110)));
      return Math.abs(across-nearest*110)<=f.width/2+b*w+a*h;
    });
  }
  function guardian(c,s,e,quiet){
    c.save();
    if(e.bossDeath)c.globalAlpha*=Math.max(0,1-e.deathTime/e.deathDuration);
    glow(c,0,-76,121,e.hp<e.maxHp/2?'#ff551d9a':'#ffd34388');
    c.restore();
  }
  const map=createTileWorld({sprites,paint,animate,accent,coversWarning,wall,seedStart:4018,
    backdrop:'#aa653b',bossTint:'#35132933',shadow:'#36193475'});
  return Object.assign({guardian,wall},map);
})();
