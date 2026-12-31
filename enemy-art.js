// Projectiles and warnings share the same chapter palette.
var EnemyArt = (function () {
  "use strict";
  const tau = Math.PI * 2;
  const projectiles = [
    ["#e69356","stone"],["#58e8fc","pearl"],["#ffd567","arrow"],
    ["#bde7ff","blade"],["#cb82ff","pearl"],["#ff6852","fruit"],
    ["#78ff61","fire"],["#ffcc43","star"],["#ff4945","crystal"],
    ["#56ffb3","crystal"],["#ff941a","fire"],["#9166ec","pearl"],
    ["#ffd744","seal"],["#87cbff","crystal"],["#ffd549","ring"],
    ["#ff7bba","flower"],["#c8fa51","arrow"],["#ff6913","fire"]
  ];
  function prepare(id) {
    prepareElite(id);
    return typeof MobDirections!=="undefined" ? MobDirections.prepareArcher(id) : null;
  }
  function oval(c,x,y,w,h,fill,edge,width) {
    c.beginPath(); c.ellipse(x,y,w,h,0,0,tau);
    if (fill) { c.fillStyle=fill; c.fill(); }
    if (edge) { c.strokeStyle=edge; c.lineWidth=width; c.stroke(); }
  }
  function polygon(c,points,fill,edge,width) {
    c.beginPath(); c.moveTo(points[0],points[1]);
    for (let i=2;i<points.length;i+=2)c.lineTo(points[i],points[i+1]);
    c.closePath();
    if(edge){c.strokeStyle=edge;c.lineWidth=width;c.stroke();}
    c.fillStyle=fill; c.fill();
  }
  function shooter(s,c,e,scale,health,quiet) {
    const x=Math.round(e.x-s.camera.x),y=Math.round(e.y-s.camera.y);
    if(x< -80||x>c.canvas.width+80||y<0||y>c.canvas.height+100)return;
    const fall=e.mobDeath?e.deathTime/e.deathDuration:0;
    const float=quiet?0:Math.sin(s.time*3.6+e.animSeed)*2.5;
    const height=Math.round(55*scale);
    c.save();
    c.globalAlpha=1-fall;
    oval(c,x,y,18*scale,4*scale,"#23162760");
    c.translate(x,y+Math.round(float-7+fall*11));
    if(fall && !quiet)c.rotate(-fall*.85);
    if(e.hit>0)c.globalAlpha*=.6;
    const drawn=typeof MobDirections!=="undefined" && MobDirections.draw(e,c,height,quiet);
    if(!drawn){
      oval(c,0,-26,18,18,projectiles[e.chapter-1][0],"#39263a",3);
      polygon(c,[-19,-32,0,-24,12,-34,8,-20,-13,-20],"#44182d");
    }
    c.restore();
    if(!e.mobDeath)health(x,Math.max(5,y-height-16),36*scale,e.hp/e.maxHp,"#60dfff");
  }
  // Ground shapes use the same locked coordinates, radii and timing as combat.
  function plume(c,id,ink,u) {
    const height=12+Math.sin(Math.PI*u)*40;
    if(id===6 || id===14 || id===17 || id===7){
      // Vines, ice and stingers rise from the marked ground.
      for(const side of [-1,1,0]){
        c.save();c.rotate(side*.52);c.scale(.8,side?.72:1);
        polygon(c,[-9,0,-5,-height*.6,6,-height,9,-height*.5,7,0],ink,"#422039",2);
        polygon(c,[6,-height,2,-height*.45,7,0,9,-height*.5],"#fff7ce");
        if(id===6)polygon(c,[-5,-12,-20,-23,-21,-34,-7,-28],ink,"#344826",2);
        c.restore();
      }
    }else if(id===11 || id===18){
      for(let i=-1;i<=1;i++){
        c.save();c.translate(i*10,0);c.scale(1,i?.7:1);
        polygon(c,[-9,0,-13,-21,-4,-15,-6,-height,7,-height*.58,12,-8,6,0],"#ff6619","#962130",3);
        polygon(c,[-6,0,-2,-height*.57,4,-19,6,0],"#ffef8a");c.restore();
      }
    }else if(id===2 || id===12){
      for(let i=0;i<3;i++)oval(c,0,-height*i*.45,27-i*6,6,null,i===1?ink:"#edffff",3);
    }else if(id===16){
      for(let i=0;i<5;i++){c.rotate(tau/5);oval(c,14,0,15,8,ink,"#fff0c2",2);}
      oval(c,0,0,6,6,"#ffe266");
    }else if(id===8 || id===9){
      const mark=sprite(id===8?7:14);
      c.imageSmoothingEnabled=false;
      c.drawImage(mark,-13,-13,26,26);
    }else{
      for(let i=0;i<5;i++){
        c.save();c.translate((i-2)*13,-height*(i%2?.4:.8));c.rotate(i+u*2);
        polygon(c,[-7,-5,2,-9,8,-1,6,6,-5,5],ink,"#642c31",2);
        polygon(c,[-7,-5,2,-9,8,-1,-2,-3],"#fff0b5");c.restore();
      }
    }
  }
  function eliteGround(s,c,e,quiet) {
    const move=e.eliteMove,cue=SkillCues(c,quiet);
    c.save();c.translate(-s.camera.x,-s.camera.y);
    for(const h of move.hits){
      const t=move.age-h.at,delay=Math.min(1.28,h.at-(h.lock||0));
      if(h.x===undefined||t< -delay||t>(h.travel||0)+.44)continue;
      if(h.kind==="line"){
        const a=Math.atan2(h.by-h.y,h.bx-h.x),len=Math.hypot(h.bx-h.x,h.by-h.y);
        if(h.travel){
          // The return rush has its own windup after the outbound dash.
          const windup=h===move.hits[1]?h.at-move.hits[0].at-move.hits[0].travel:delay;
          if(t< -windup)continue;
          if(t<0)cue.flight(h,a,len,h.r,1+t/windup);
          else if(t<h.travel){
            const u=t/h.travel;
            c.save();c.translate(h.x,h.y);c.rotate(a);
            c.fillStyle=e.art.color+"55";c.fillRect(0,-h.r,len*u,2*h.r);
            oval(c,len*u,0,h.r,h.r,null,"#fff0c8",3);c.restore();
          }
        }else{
          cue.lane(h,a,len,h.r,t,delay);
          if(t>=0&&!quiet&&(e.chapter===14||e.chapter===18)){
            c.save();c.translate(h.x,h.y);c.rotate(a);c.globalAlpha=1-t/.44;
            for(let x=25;x<len;x+=56){c.save();c.translate(x,0);plume(c,e.chapter,e.art.color,t/.44);c.restore();}
            c.restore();
          }
        }
      }else{
        cue.area(h,h.r,t,delay,h.inner,h.angle,h.half);
        if(t>=0&&!quiet&&!h.inner&&h.kind!=="fan"){
          c.save();c.translate(h.x,h.y);c.globalAlpha=1-(t/.44)**2;
          plume(c,e.chapter,e.art.color,t/.44);c.restore();
        }
      }
    }
    c.restore();
  }
  // Only draw short-lived impact accents above the actors. Red warnings stay on the floor.
  function eliteImpact(s,c,e) {
    const m=e.eliteMove, ink=e.art.color;
    for(const h of m.hits){
      const t=m.age-h.at;
      if(t<0 || t>.42)continue;
      const u=t/.42;
      c.save();c.translate(h.x-s.camera.x,h.y-s.camera.y);
      c.globalAlpha=Math.min(1,1.65*(1-u));
      if(e.chapter===13 && h.bx!==h.x){
        c.translate((h.bx-h.x)/2,0);
        c.lineJoin="round";
        c.beginPath();c.moveTo(-5,-190);c.lineTo(13,-135);c.lineTo(-15,-90);
        c.lineTo(6,-95);c.lineTo(-8,-53);c.lineTo(12,-57);c.lineTo(0,0);
        c.strokeStyle="#ff9b2e99";c.lineWidth=16;c.stroke();
        c.strokeStyle=ink;c.lineWidth=8;c.stroke();c.strokeStyle="#fffdf0";c.lineWidth=3;c.stroke();
        for(const side of [-1,1]){
          c.save();c.scale(side,1);polygon(c,[0,-26,17,-39,19,-33,46,-54,19,-24,15,-30],"#fff7bc");c.restore();
        }
      }else if(h.kind!=="line" && h.kind!=="fan" && !h.inner){
        if(e.chapter===17){
          c.save();c.rotate(-.22);
          polygon(c,[-8,3,-5,-42,13,-78,5,-32,10,1],ink,"#561d6f",3);
          polygon(c,[13,-78,2,-21,5,0,-2,-34],"#f7dfff");c.restore();
        }
        const n=h.r>42?10:6;
        for(let i=0;i<n;i++){
          const a=tau*(i+.15)/n,r=h.r*(.36+.76*u);
          c.save();c.translate(Math.cos(a)*r,Math.sin(a)*r*.54-(24+i%3*14)*4*u*(1-u));
          c.rotate(a+u*3);
          if(e.chapter===1 || e.chapter===5 || e.chapter===15){
            polygon(c,[-7,-3,1,-8,7,-4,6,6,-4,5],ink,"#5d3433",2);
            polygon(c,[-7,-3,1,-8,7,-4,-1,-1],"#fff0b5");
          }else if(e.chapter===16)oval(c,0,0,8,4,ink,"#fff1ed",1.5);
          else polygon(c,[-4,0,0,-11,4,0,0,8],"#fff7da",ink,2.5);
          c.restore();
        }
      }
      c.restore();
    }
  }
  function eliteLabel(s,c,e,quiet,scale) {
    const m=e.eliteMove, y=e.y-s.camera.y;
    if(y<8 || y>c.canvas.height+76)return;
    const x=e.x-s.camera.x;
    if(x<0 || x>c.canvas.width)return;
    const hit=m.hits.filter(h=>!h.done && h.x!==undefined).sort((a,b)=>a.at-b.at)[0];
    if(!hit)return;
    c.save();c.translate(Math.max(58,Math.min(c.canvas.width-58,x)),Math.max(16,y-eliteBarHeight(e.chapter,scale)-30-(quiet?0:m.lift)));
    c.font='bold 20px "PingFang SC","Microsoft YaHei",sans-serif';
    c.textAlign="center";c.textBaseline="middle";
    c.lineWidth=5;c.lineJoin="round";c.strokeStyle="#341229";
    c.strokeText(e.art.name,0,0);c.fillStyle="#fff1b7";c.fillText(e.art.name,0,0);
    c.restore();
  }
  const eliteSheets=[];
  const elites=[
    // Crop coordinates are measured on the original sheets. Each frame gives
    // left, top, right, bottom and the horizontal pivot between the feet.
    // Optional cutouts isolate long weapons and tails crossing a cell boundary.
    [90, [20,20,344,340,174],[366,19,684,340,516],[698,50,1029,340,874],[1029,49,1442,325,1242]],
    [91, [11,366,346,700,180],[362,366,688,700,516],[710,377,1037,700,856,568,992,1037],[992,413,1448,700,1264,568,992,1037]],
    [82, [0,754,345,1022,191],[345,754,678,1022,531],[678,783,1025,1022,860],[1025,754,1448,1004,1250]],
    [82, [6,30,351,313,155],[364,22,701,313,506],[710,46,1036,313,862],[1036,43,1448,313,1250]],
    [95, [9,356,330,678,181],[348,356,671,678,531],[695,343,1055,678,889],[1060,362,1448,678,1270]],
    [98, [8,692,358,1045,180],[360,692,700,1045,530],[704,692,1065,1045,876,894,1065,1027],[1027,698,1448,1048,1273,894,1065,1027]],
    [93, [8,10,358,346,182],[371,10,703,346,523],[714,9,1027,346,886],[1027,26,1443,346,1266]],
    [82, [8,382,350,657,182],[366,382,716,657,547],[730,411,1064,657,896],[1064,367,1445,639,1257]],
    [94, [12,705,349,1059,161],[375,705,705,1059,516],[710,678,1065,1059,856,872,1065,1005],[1005,718,1442,1059,1280,872,1065,1005]],
    [84, [8,25,362,311,184],[379,26,715,311,537],[735,25,1081,311,892],[1081,25,1448,322,1262]],
    [92, [0,338,351,665,177],[356,323,726,665,544],[741,338,1080,665,899],[1080,348,1445,665,1262]],
    [88, [0,705,360,1031,204],[360,705,720,1031,563],[730,701,1060,1031,884,814,1060,1034],[1034,735,1448,1031,1310,814,1060,1034]],
    [89, [7,10,330,346,181],[388,10,708,340,536],[743,0,1053,362,896],[1053,30,1448,361,1313]],
    [89, [0,373,363,680,177],[369,368,719,680,531],[726,365,1055,680,873],[1055,396,1448,680,1300]],
    [98, [23,711,361,1056,181],[386,711,702,1056,536],[723,753,1064,1056,897],[1064,743,1448,1056,1268]],
    [92, [0,12,348,346,153],[365,12,705,346,529],[726,0,1054,346,872],[1054,17,1448,346,1313]],
    [77, [0,412,348,663,192],[362,403,705,663,559],[714,362,1068,663,916],[1068,418,1448,663,1301]],
    [98, [8,730,360,1047,182],[365,726,716,1047,541],[716,706,1071,1047,900],[1071,750,1448,1047,1280]],
  ];
  function prepareElite(id) {
    const n=Math.floor((id-1)/3);
    if(!eliteSheets[n]){
      const image=eliteSheets[n]=new Image();
      image.src="./assets/pixel/boss-animation/elite-"+(n+1)+".webp";
    }
    prepareEliteWalk(id);
    prepareEliteCombat(id);
    return eliteSheets[n];
  }
  const combatSheets=[];
  function prepareEliteCombat(id){
    const n=Math.floor((id-1)/3);
    if(!combatSheets[n]){
      const combat=combatSheets[n]=new Image();
      combat.src="./assets/pixel/boss-animation/elite-combat-"+(n+1)+".webp";
    }
    return combatSheets[n];
  }
  // Reference stature, then front windup / release, rear windup / release.
  // Keep the scale across a pair so that raised weapons and crouches change
  // the silhouette, not the size of the body. Pivots follow the planted feet.
  const combatFrames=[
    [324,[36,14,329,344,184],[378,30,710,357,545],[746,11,1056,346,900],[1112,45,1417,357,1265]],
    [321,[6,359,347,721,197],[402,395,724,723,529],[748,357,1076,722,886],[1120,400,1441,723,1246]],
    [324,[37,725,339,1060,190],[394,749,690,1061,544],[750,727,1043,1061,897],[1116,772,1401,1067,1260]],
    [282,[77,14,339,340,192],[382,72,703,344,545],[779,13,1030,339,905],[1123,52,1403,340,1262]],
    [306,[70,353,315,714,193],[390,430,701,713,545],[774,353,1029,713,904],[1126,426,1397,713,1261]],
    [337,[31,725,352,1072,192],[380,766,706,1072,543],[729,724,1059,1070,894],[1102,768,1415,1072,1257]],
    [323,[16,11,328,344,194],[377,40,693,345,551],[762,11,1065,343,891],[1128,43,1433,346,1258]],
    [292,[35,402,340,684,190],[398,372,694,692,543],[748,409,1051,680,899],[1135,392,1390,696,1261]],
    [324,[59,728,314,1060,188],[386,746,700,1060,543],[764,733,1023,1060,892],[1123,757,1403,1060,1261]],
    [314,[73,14,338,333,200],[384,34,724,342,546],[775,15,1037,337,905],[1082,39,1417,337,1250]],
    [328,[46,359,342,694,194],[392,378,691,694,545],[761,364,1048,695,905],[1103,393,1415,695,1257]],
    [323,[15,702,319,1068,193],[362,728,685,1071,547],[762,702,1064,1068,897],[1080,748,1424,1065,1256]],
    [302,[65,0,305,352,192],[435,59,671,362,547],[792,0,1035,351,903],[1166,2,1382,352,1275]],
    [321,[37,368,339,699,192],[427,403,665,706,544],[749,368,1059,699,904],[1150,362,1386,704,1272]],
    [322,[38,706,332,1070,185],[395,759,699,1072,538],[761,715,1049,1066,907],[1138,722,1411,1074,1260]],
    [316,[58,3,315,360,185],[390,49,690,364,546],[771,4,1019,361,897],[1074,60,1430,362,1230]],
    [308,[32,372,331,691,180],[390,433,698,698,544],[751,369,1048,693,903],[1106,442,1403,693,1253]],
    [284,[37,710,336,1053,185],[364,783,728,1055,545],[747,710,1043,1053,893],[1080,798,1425,1053,1252]]
  ];
  const walkSheets=[];
  // Each row is front A/B, back A/B. Bounds and torso pivot are in sheet
  // pixels. For same-foot pairs, mirror a symmetric pose or just the boots
  // below a hem so that a weapon never changes hands between steps.
  const verticalFrames=[
    [[66,16,352,343,206],[405,16,688,343,545,true],[750,16,1050,343,903],[1101,16,1389,343,1244,true]],
    [[76,359,344,701,205],[413,359,682,701,545],[764,361,1034,701,903],[1106,361,1378,701,1247,[1200,610,1296]]],
    [[71,725,333,1035,204],[414,725,672,1035,545,true],[770,730,1025,1035,896],[1117,730,1373,1035,1246,true]],
    [[71,36,346,330,198],[425,36,692,330,542,[486,223,605]],[766,36,1027,330,903],[1111,36,1375,330,1246]],
    [[75,365,329,678,203],[427,364,674,677,550,[457,575,643]],[766,365,1032,675,901],[1118,365,1376,675,1246,true]],
    [[54,696,354,1045,203],[404,696,695,1045,548,true],[744,696,1047,1045,898],[1091,696,1396,1045,1246,true]],
    [[73,14,350,343,214],[411,14,695,343,555],[757,14,1044,343,899],[1094,14,1387,343,1236]],
    [[86,368,330,667,214],[431,368,670,667,556,[470,530,642]],[779,368,1007,664,894],[1117,368,1354,664,1237]],
    [[85,683,330,1052,207],[430,683,671,1051,548,true],[765,683,1009,1052,893],[1111,683,1357,1052,1237,true]],
    [[80,8,305,325,194],[429,8,658,325,544,true],[796,8,1016,325,906],[1152,8,1376,325,1266]],
    [[22,346,346,680,183],[378,354,704,680,545,true],[747,360,1063,678,905],[1103,359,1428,678,1266]],
    [[37,702,318,1054,185],[408,702,678,1054,545,[473,926,627]],[762,706,1042,1053,904],[1128,706,1401,1053,1265,[1128,706,1401,957]]],
    [[48,12,316,337,195],[395,12,665,337,543],[770,21,1041,337,894],[1145,21,1402,337,1258]],
    [[37,365,340,684,197],[387,365,702,684,550],[744,365,1050,685,897],[1111,365,1411,685,1263,true]],
    [[34,706,332,1052,181],[395,706,705,1049,546],[752,706,1049,1051,904],[1118,706,1410,1052,1269,[1196,944,1342]]],
    [[55,16,334,349,205],[412,16,682,352,542,[412,16,682,208]],[774,16,1041,348,902],[1110,16,1387,349,1236,[1179,259,1293]]],
    [[73,375,330,695,207],[413,375,673,695,543],[762,375,1035,686,899],[1112,375,1377,686,1245,[1154,605,1336]]],
    [[43,720,351,1039,203],[379,720,692,1039,540,true],[735,720,1060,1039,900],[1088,720,1404,1039,1242,true]],
  ];
  function prepareEliteWalk(id){
    const n=Math.floor((id-1)/3);
    if(!walkSheets[n]){
      const walk=walkSheets[n]=new Image();
      walk.src="./assets/pixel/boss-animation/elite-walk-"+(n+1)+".webp";
    }
    return walkSheets[n];
  }
  function verticalSprite(c,img,frame,height) {
    const [l,t,r,b,pivot,swap]=frame;
    const k=height/(b-t), x=Math.round((l-pivot)*k), w=Math.round((r-l)*k);
    c.save();
    if(swap===true)c.scale(-1,1);
    if(Array.isArray(swap)){
      // Only reflect the painted leg region. Use identical destination edges
      // for both parts to avoid seams at fractional screen scales.
      const [left,top,right,bottom=b]=swap;
      const x0=Math.round((left-pivot)*k),x1=Math.round((right-pivot)*k),y=Math.round((top-b)*k);
      const h=Math.round((bottom-b)*k)-y;
      c.beginPath();c.rect(x,-height,w,height);c.rect(x0,y,x1-x0,h);
      c.clip("evenodd");
      c.drawImage(img,l,t,r-l,b-t,x,-height,w,height);
      c.restore();c.save();c.scale(-1,1);
      c.drawImage(img,left,top,right-left,bottom-top,-x1,y,x1-x0,h);
    }else{
      c.drawImage(img,l,t,r-l,b-t,x,-height,w,height);
    }
    c.restore();
  }
  // Pose changes follow combat time, including the pause between successive blows.
  function elitePose(e,quiet) {
    if(e.mobDeath)return 2;
    const m=e.eliteMove;
    if(m){
      if(m.lift>0)return 3;
      for(const h of m.hits){
        const t=m.age-h.at;
        if(t>=-.085 && t<(h.travel||0)+.24)return 3;
      }
      // After the last impact go straight to idle, without flashing a
      // windup for one frame at the start of recovery.
      return m.hits.some(h=>h.at>m.age)?2:0;
    }
    if(e.action==="attack" && e.actionRemaining>0)return e.actionRemaining>.31?2:3;
    return e.moving&&!quiet?Math.floor(e.walkDistance/14)%2:0;
  }
  function eliteSprite(c,img,model,pose,scale) {
    const [l,t,r,b,pivot,split,seamTop,seamBottom]=model[pose+1];
    const k=Math.min(model[0]/(model[1][3]-model[1][1]),138/(r-l))*scale;
    const x=Math.round((l-pivot)*k), y=-Math.round((b-t)*k), w=Math.round((r-l)*k);
    c.save();
    if(split){
      const edge=l===Math.min(seamTop,seamBottom)?x+w:x;
      const top=x+Math.round((seamTop-l)*k), bottom=x+Math.round((seamBottom-l)*k);
      const s=y+Math.round((split-t)*k);
      c.beginPath();c.moveTo(edge,y);c.lineTo(top,y);c.lineTo(top,s);
      c.lineTo(bottom,s);c.lineTo(bottom,0);c.lineTo(edge,0);c.closePath();c.clip();
    }
    c.drawImage(img,l,t,r-l,b-t,x,y,w,-y);c.restore();
  }
  // Keep the gold bar level across both steps, including full weapon windups.
  const barOffsets=elites.map(([height,...side],i)=>{
    const [stature,...combat]=combatFrames[i];
    const tallest=frames=>Math.max(...frames.map(f=>f[3]-f[1]));
    return height*Math.max(tallest(side)/(side[0][3]-side[0][1]),tallest(combat)/stature);
  });
  function eliteBarHeight(chapter,scale) {
    return Math.round(barOffsets[chapter-1]*scale)+9;
  }
  function elite(s,c,e,scale,health,quiet) {
    const x=Math.round(e.x-s.camera.x),y=Math.round(e.y-s.camera.y);
    if(x< -140||x>c.canvas.width+140||y<0||y>c.canvas.height+228)return;
    const model=elites[e.chapter-1],img=prepareElite(e.chapter);
    const move=e.eliteMove,fall=e.mobDeath?e.deathTime/e.deathDuration:0;
    const lift=move&&!quiet?Math.round(move.lift):0;
    const pose=elitePose(e,quiet);
    // Stay on the same axis during windup, impact and recovery. Fall back
    // to the matching standing pose if the combat sheet is still decoding.
    const vertical=!e.mobDeath && (e.facing===0 || e.facing===2);
    const combat=vertical && pose>=2 && prepareEliteCombat(e.chapter);
    const useCombat=combat && combat.complete && combat.naturalWidth;
    const walk=vertical && !useCombat && prepareEliteWalk(e.chapter);
    const useWalk=walk && walk.complete && walk.naturalWidth;
    c.save();c.translate(x,y);c.globalAlpha=1-fall;
    oval(c,0,1,(33-lift*.21)*scale,7*scale,"#210f1c88");
    if(e.chief){
      oval(c,0,1,42*scale,11*scale,"#ff442638","#ff7342",4);
      oval(c,0,1,36*scale,8*scale,null,"#ffe097",2);
    }
    if(move){
      oval(c,0,0,36*scale,10*scale,"#55182044",e.art.color,2);
      if(!quiet)for(let i=0;i<6;i++){
        const a=tau*i/6+move.age*4,z=(move.age*1.6+i/6)%1;
        oval(c,Math.cos(a)*39,-z*68+Math.sin(a)*10,3,3,e.art.color,"#fff9b7",1);
      }
    }
    c.translate(0,-lift);
    if(!useCombat && !useWalk && e.eliteRight)c.scale(-1,1);
    if(fall && !quiet)c.rotate(fall*.95);
    if(e.hit>.21 && !quiet)c.globalAlpha*=.72;
    if(useCombat){
      const row=combatFrames[e.chapter-1],frame=row[1+e.facing+(pose-2)];
      verticalSprite(c,combat,frame,Math.round((frame[3]-frame[1])*model[0]*scale/row[0]));
    }else if(useWalk){
      const frame=verticalFrames[e.chapter-1][e.facing+(pose===1?1:0)];
      verticalSprite(c,walk,frame,Math.round(model[0]*scale));
    }else if(img.naturalWidth && img.complete){
      eliteSprite(c,img,model,pose,scale);
    }else{
      // Keep the threat visible during image decoding, even on a cold offline start.
      oval(c,0,-34,28,31,"#4e202c","#ffbe4f",3);
      polygon(c,[-17,-38,0,-31,17,-38,11,-28,-11,-28],"#ffea9d");
    }
    c.restore();
    if(!e.mobDeath){
      const h=eliteBarHeight(e.chapter,scale);
      if(e.mutation){
        const ty=Math.max(move?42:5,y-lift-h)-9;
        c.save();c.font="bold 13px sans-serif";c.textAlign="center";c.lineWidth=4;
        c.strokeStyle="#351829";c.strokeText(e.mutation,x,ty);
        c.fillStyle=e.mutation==="铁甲"?"#a4ecff":e.mutation==="雷鸣"?"#edb3ff":"#ffdf75";
        c.fillText(e.mutation,x,ty);c.restore();
      }
      health(x,Math.max(move?42:5,y-lift-h),(e.chief?62:48)*scale,e.hp/e.maxHp,e.chief?"#ff7942":"#ffbe4e");
    }
  }
  function gateSeal(s,c,gate,quiet) {
    if(s.sceneArt)return MountainArt.gate(c,s,gate,quiet);
    const u=1-gate.left/1.4, turn=quiet?0:u*1.4;
    const boss=s.eliteCall.owner;
    c.save(); c.translate(gate.x-s.camera.x,gate.y-s.camera.y);
    const dx=boss.x-gate.x,dy=boss.y-gate.y-75;
    for(let i=0;i<12;i++){
      const k=(i+turn*2)%12/12;
      c.fillStyle=i%2?"#ffe282":"#ff9947";
      c.fillRect(dx*(1-k)-2,dy*(1-k)-Math.sin(k*Math.PI)*32,4,4);
    }
    const light=c.createLinearGradient(0,-110,0,0);
    light.addColorStop(0,"#ffc55c00");light.addColorStop(1,"#ffba4088");
    c.fillStyle=light; c.fillRect(-38,-110,76,110);
    for(let i=0;i<12;i++){
      const k=(i*.37+turn)%1;
      c.fillStyle="#fff3a2"; c.fillRect(Math.sin(i*5)*37,-k*87,3,7);
    }
    c.scale(1,.55);
    oval(c,0,0,54,54,"#74200ca6","#ffb332",4);
    oval(c,0,0,46,46,null,"#fff4b0",2);
    oval(c,0,0,42*(1-u)+4,42*(1-u)+4,null,"#ffe56d",4);
    c.rotate(turn);
    for(let i=0;i<8;i++){
      c.rotate(tau/8);
      polygon(c,[0,-63,7,-51,0,-40,-7,-51],"#ffcf54","#7b301f",3);
      c.fillStyle="#fffac2";c.fillRect(-2,-54,4,7);
    }
    c.restore();
  }
  // Fixed, separated pixels stay on the locked bearing as the player dodges.
  // Only their colour advances. Snap after projection so diagonals stay sharp.
  function aimMark(c,x,y,lit,flare){
    // Stepped lozenges echo the gold inlays on the skill seals.
    const edge=flare?7:5;
    for(let i=1-edge;i<edge;i+=2){
      const w=edge-Math.abs(i);
      c.fillStyle="#50152b";c.fillRect(x-w-1,y+i-1,w*2+2,2);
      if(w>1){
        c.fillStyle=lit?"#ffb132":"#ff7148";c.fillRect(x-w+1,y+i-1,w*2-2,2);
      }
    }
    c.fillStyle=lit?"#fff3a2":"#ffbe88";
    c.fillRect(x-1,y-3,2,2);
    if(flare){
      c.fillRect(x-2,y-3,4,6);c.fillRect(x-3,y-2,6,4);
    }else{
      c.fillStyle=lit?"#fff5aa":"#c43124";c.fillRect(x-2,y-1,4,2);
    }
  }
  function aimFeather(c,x,y,dx,dy,lit){
    // One notched arrowhead stays at the far end, even before the first mark lights.
    for(const outline of [true,false]){
      for(let i=-3;i<=3;i++){
        const back=6-3.5*Math.abs(i);
        for(let j=0;j<=(Math.abs(i)<2?1:0);j++){
          const u=back-j*3;
          const px=x+Math.round(dx*u-dy*i*2.5),py=y+Math.round(dy*u+dx*i*2.5);
          if(outline){
            c.fillStyle="#491428";c.fillRect(px-4,py-4,8,8);
          }else{
            c.fillStyle=lit?(j?"#ffac33":"#fff7c3"):(j?"#e63429":"#ffae64");
            c.fillRect(px-2,py-2,4,4);
          }
        }
      }
    }
  }
  function warnings(s,c,quiet) {
    if(s.eliteCall && s.eliteCall.gate)gateSeal(s,c,s.eliteCall.gate,quiet);
    for(const e of s.enemies){
      if(e.eliteMove && !e.dead)eliteGround(s,c,e,quiet);
      const a=e.aim || e.firedPath;
      if(!a || e.dead)continue;
      const x=a.x-s.camera.x,y=a.y-s.camera.y-28;
      const progress=e.aim?a.progress:1;
      c.save();
      if(!e.aim)c.globalAlpha*=Math.min(1,Math.max(0,(e.release-.16)/.06));
      for(const offset of a.offsets || [0]){
        const len=s.wall ? s.wall.length(a,a.angle+offset,a.range+55,5) : a.range+55;
        if(len<10)continue;
        const steps=Math.max(2,Math.round(len/22));
        const dx=Math.cos(a.angle+offset),dy=Math.sin(a.angle+offset);
        for(let i=1;i<steps;i++){
          const d=len*i/steps,age=progress*steps-i;
          aimMark(c,Math.round(x+dx*d),Math.round(y+dy*d),age>=0,!quiet && age>=0 && age<1);
        }
        aimFeather(c,Math.round(x+dx*len),Math.round(y+dy*len),dx,dy,progress>=1-.5/steps);
      }
      c.restore();
    }
  }
  // Pixel masks face right. Two chapter tones, a dark facet, gold and ivory
  // are shared across the atlas. The ink silhouette is stamped only once.
  const masks={
    stone:[
      "   gggaa  ","  gwgabaag"," gwgaabbbg"," agaabccbg"," abbcgwgab",
      " bcbgwgbba"," bbgwgcbca","  aggbcbb ","   aggga  "
    ],
    pearl:[
      "   gaag   "," gawwwwag "," awawaaaw ","gwwabbbbag","awaabwwaba",
      "aaabwgaaba","gabbaaaabg"," abbbbbca "," gabccbag ","   gaag   "
    ],
    arrow:[
      "gg      gg       "," agg    bgwa     ","  rag   bawwag   ","ggggggggggwwwwag ",
      " rrrrrrrraaaaabbg","  rag   baabbg   "," agg    bbg      ","gg      gg       "
    ],
    blade:[
      "  aw   ","  baw  ","   baw ","    baw","    baw","   baaw",
      "   baaw","  bbbw "," bbaw  "," baw   "," aw    ","w      "
    ],
    fruit:[
      "  ll  g  ","   llgll ","  ggllg  "," gwaagag ","gwwaaaabg",
      "gwaarabbg","gaaarrbbg"," abrrbba ","  abbbg  ","    g    "
    ],
    fire:[
      "   a         ","    aaa  a   "," aa  bbaaaa  ","   aabbaaaga "," aabaaaggggga",
      "  aaggggwwwwg","   aaggwwwwgg"," aaabaaaaggg ","   aabaaaaa  ","  a  aa      "
    ],
    star:[
      "     g     ","    gag    ","    gwg    ","   gawag   "," gggawaagg ",
      "gagawwwagag"," ggaawaagg ","   bawab   ","    gag    ","    bgb    ","     g     "
    ],
    crystal:[
      "     aag   ","   aawwgg  "," aawwgaawg ","gwwgaaaaawg",
      " abbaaaabg ","   bbbbag  ","     bbg   "
    ],
    seal:[
      "  r ggggggggg"," rrgwwwwwwwwg","rr ggrrrgrrwg"," rgwwrgrrwrwg",
      "rr ggrrrgrrwg"," rrgwwwwwwwwg","  r ggggggggg"
    ],
    ring:[
      "   gwwwg   ","  wagggag  "," wag   bag ","ga       ag","wg       bw",
      "wg       bw","wb       ag","ga       ab"," abg   bag ","  abgggag  ","   bagab   "
    ],
    flower:[
      "    aga   ","   awgaa  "," aa bab ga","gwabbbawag"," aagwggbb ",
      "  bgwggb  "," aagbbbaa ","gwaa  awag"," ab    bg "
    ]
  };
  const shadows=["#9a4933","#167bb6","#cf772b","#5483c3","#8135a3","#d62b44",
    "#319548","#bd5e2b","#c1294d","#137b78","#ce3121","#583096",
    "#ae522d","#467bc4","#b86137","#cb3866","#548333","#c53120"];
  const ammo=[];
  function sprite(id){
    if(ammo[id])return ammo[id];
    const [color,key]=projectiles[id],rows=masks[key];
    const ink={a:color,b:shadows[id],c:"#542539",g:"#ffce54",w:"#fffce0",r:"#e33236",l:"#76ce45"};
    const img=document.createElement("canvas");
    img.width=rows[0].length+2;img.height=rows.length+2;
    const g=img.getContext("2d");
    for(const outline of [true,false])rows.forEach((row,y)=>{
      for(let x=0;x<row.length;x++)if(row[x]!==" "){
        g.fillStyle=outline?"#37172a":ink[row[x]];
        if(outline)g.fillRect(x,y,3,3);else g.fillRect(x+1,y+1,1,1);
      }
    });
    return ammo[id]=img;
  }
  function wake(c,id,remaining){
    const [color,kind]=projectiles[id],phase=Math.floor(remaining/4)&7;
    // Centred on the flight bearing. A warm underglow separates enemy
    // missiles from loot, while the debris matches the material in flight.
    c.fillStyle="#ff372e45";c.fillRect(-19,-6,25,12);
    c.fillStyle="#bd233a8c";c.fillRect(-27,-4,23,8);
    c.fillStyle="#ffad3f";c.fillRect(-20,-2,16,4);
    if(kind==="arrow"||kind==="blade"||kind==="crystal"){
      c.fillStyle=color;c.fillRect(-32+phase,-1,22,2);
      c.fillStyle="#fff2b2";c.fillRect(-44+phase,-1,7,2);
      if(kind==="arrow")return;
      for(const side of [-1,1]){
        c.fillStyle=shadows[id];c.fillRect(-24,-1+side*5,9,2);
        c.fillStyle=color;c.fillRect(-18,side*7,10,2);
      }
      return;
    }
    const flame=kind==="fire";
    for(let i=0;i<(flame?8:5);i++){
      const k=(i*5+phase)%14,x=-11-2*k;
      const y=Math.round(Math.sin(i*4+k*.23)*(4+.38*k));
      const size=k<6?5:3;
      c.fillStyle=flame?color:shadows[id];
      c.fillRect(x,y,size+(flame?6:1),size);
      c.fillStyle=i%2?color:"#fff5b0";
      c.fillRect(x+1,y,flame?6:size-1,2);
      if(kind==="star"||kind==="ring")c.fillRect(x+1,y-2,2,6);
    }
  }
  function shots(s,c,quiet,depthScale) {
    for(const e of s.enemies)if(e.eliteMove && !e.dead){
      if(!quiet)eliteImpact(s,c,e);
      eliteLabel(s,c,e,quiet,depthScale(e.y));
    }
    if(!s.hostileShots.length)return;
    const id=s.chapter-1,img=sprite(id);
    for(const b of s.hostileShots){
      c.save();c.translate(Math.round(b.x-s.camera.x),Math.round(b.y-s.camera.y-28));c.rotate(b.angle);
      c.imageSmoothingEnabled=false;
      if(!quiet)wake(c,id,b.remaining);
      c.drawImage(img,-img.width,-img.height,img.width*2,img.height*2);
      c.restore();
    }
  }
  return {prepare,prepareElite,prepareEliteWalk,prepareEliteCombat,shooter,elite,warnings,shots};
})();
