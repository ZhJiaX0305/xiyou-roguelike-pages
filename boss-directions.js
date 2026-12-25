// Directional sprites for the campaign. The caller has already translated
// to the feet and applied world depth. Never advance combat clocks in draw().
var BossDirections = (function(){
  "use strict";
  const forms=[null,[0],[1],[2],[3],[4],[5],[6],[7],[8,9],[10],[11],[12],[13,14,15],[16],[17],[18],[20],[21,19]];
  const steps=[10,11,12,13,14,15,16,17,18,20,21,19,6,7,8,9];
  function form(e){
    const list=forms[e.chapter];
    if(!list)return -1;
    if(e.chapter===9)return list[e.role==="silver"?1:0];
    if(e.chapter===13)return list[e.type==="羊力大仙"?2:e.type==="鹿力大仙"?1:0];
    if(e.chapter===18)return list[e.type==="牛魔王"?1:0];
    return list[0];
  }

  function walkFile(i){
    // The second volume groups all four characters in one four-row sheet.
    return "boss-step-"+Math.min(5,1+Math.floor(i/3));
  }
  const cache={};
  function sheet(name){
    if(!cache[name]){
      const image=cache[name]=new Image();
      image.src="./assets/pixel/boss-animation/"+name+".webp";
    }
    return cache[name];
  }
  function prepare(chapter){
    const active=new Set();
    for(const id of forms[chapter]||[]){
      active.add(sheet("boss-strike-"+(1+Math.floor(id/2))));
      const i=steps.indexOf(id);
      if(i>=0 && typeof BossGait==="undefined")active.add(sheet(walkFile(i)));
    }
    return [...active];
  }
  // Timed marks can overlap. Turn for the next strike only after the
  // previous tell has resolved. Tracking spells follow only to their lock.
  function castBeat(e,fx){
    const cast=e.cast;
    let age=-cast.remaining, target=null, hold=.34;
    if(fx && fx.owner===e && fx.kind===cast.kind){
      const f=fx, t=f.age;
      age=t-(f.delay??f.warningTotal);
      if(f.kind==="gourd")target={x:e.x+Math.cos(f.angle),y:e.y+Math.sin(f.angle)};
      if(f.kind==="wellLock"||f.kind==="thunder")target=f.target;
      if(["bones","stars","claw","skyBolt","sting","chord"].includes(f.kind)){
        hold=.29;
        for(let i=0;i<f.marks.length;i++){
          const mark=f.marks[i];
          if(!mark)continue;
          const at=mark.at ?? mark.time ?? (f.kind==="bones" ? .9+.75*i : 1.05+i);
          age=t-at;
          if(mark.x!==undefined)target=mark;
          if(age<hold)break;
        }
      }
      if(f.kind==="hammer" && age>hold)age=t-f.echo;
      if(f.kind==="rush"){
        hold=f.travel+.16;
        const back=f.hard && age>hold;
        if(back)age=t-f.back;
        const from=back?f.to:f.origin,to=back?f.origin:f.to;
        target={x:e.x+to.x-from.x,y:e.y+to.y-from.y};
      }
    }
    let dir=e.facing||0;
    if(target){
      const x=target.x-e.x,y=target.y-e.y;
      if(Math.hypot(x,y)>.01)dir=Math.abs(x)>Math.abs(y)?(x<0?3:1):(y<0?2:0);
    }
    return {dir,age,hold};
  }
  function facing(e,fx){
    return e.cast ? castBeat(e,fx).dir : e.facing||0;
  }
  function pose(e,fx,quiet){
    const id=form(e);
    if(!e.boss || e.bossDeath || id<0)return null;
    let dir=e.facing||0, action, age=0;
    if(e.cast){
      const beat=castBeat(e,fx);
      dir=beat.dir;age=beat.age;
      action=age<-.045?"raise":age<beat.hold?"strike":"recover";
    }else if(e.action==="attack" && e.actionRemaining>0){
      age=e.actionDuration-e.actionRemaining;
      action=e.actionRemaining>.12?"strike":"recover";
    }else if(e.meleeReady){
      action="raise";
    }
    if(action && action!=="recover"){
      const side=dir%2, index=(side?4:dir)+(action==="strike"?1:0);
      return {id,dir,action,age,flip:dir===1,frame:strikes[id][index],
        name:"boss-strike-"+(1+Math.floor(id/2))};
    }
    const walk=steps.indexOf(id);
    if(!action && walk>=0 && !(dir%2) && e.moving && !quiet){
      const step=Math.floor((e.walkDistance||0)/16)%4;
      // Pass through the chapter's planted stance between opposing steps.
      if(step%2){
        const frame=walks[walk][dir+(step>>1)];
        return {id,dir,action:"walk",frame,flip:frame[6]===true,name:walkFile(walk)};
      }
    }
    return null;
  }
  function draw(e,c,height,quiet,fx,imgStance,bounds){
    const p=pose(e,fx,quiet);
    if((!p || p.action==="walk") && imgStance && typeof BossGait!=="undefined" &&
        BossGait.draw(e,c,height,quiet,form(e),imgStance,bounds))return true;
    if(!p)return false;
    const img=sheet(p.name);
    if(!img.complete || !img.naturalWidth)return false;
    const [l,t,r,b,pivot,stature,swap,floor=b]=p.frame;
    const scale=height/stature, x=Math.round((l-pivot)*scale),y=Math.round((t-floor)*scale);
    const w=Math.round((r-l)*scale),h=Math.round((b-t)*scale);
    c.save();
    c.imageSmoothingEnabled=false;
    if(p.flip)c.scale(-1,1);
    if(!quiet && p.action==="strike"){
      const kick=Math.sin(Math.PI*Math.min(1,Math.max(0,p.age)/.26));
      c.translate(p.dir%2?-Math.round(height*.055*kick):0,0);
    }
    if(Array.isArray(swap)){
      // Alternate only the boots when a weapon or a cape is asymmetric.
      const [a,cut,z]=swap, x0=Math.round((a-pivot)*scale),x1=Math.round((z-pivot)*scale);
      const top=Math.round((cut-b)*scale);
      c.save();c.beginPath();c.rect(x,y,w,h);c.rect(x0,top,x1-x0,-top);c.clip("evenodd");
      c.drawImage(img,l,t,r-l,b-t,x,y,w,h);
      c.restore();c.scale(-1,1);
      c.drawImage(img,a,cut,z-a,b-cut,-x1,top,x1-x0,-top);
    }else c.drawImage(img,l,t,r-l,b-t,x,y,w,h);
    // The first six chapters have no shared volume aura. Gather points of
    // light along the shoulders during a spell, leaving melee swings clear.
    if(e.cast && e.chapter<=6 && !quiet && p.action==="raise"){
      const charge=1-e.cast.remaining/e.cast.duration;
      const ink=["#ffb83e","#6defff","#ffae59","#fbd966","#91ceff","#b8ff86"][p.id];
      for(let i=0;i<8;i++){
        const u=(i/8+charge*1.5)%1, sign=i%2?1:-1;
        const x=Math.round(sign*height*(.47-.22*u)),y=-Math.round(height*(.1+.86*u));
        c.fillStyle=ink;c.fillRect(x-2,y-4,4,8);c.fillRect(x-4,y-2,8,4);
        c.fillStyle="#fff9db";c.fillRect(x-1,y-1,2,2);
      }
    }
    c.restore();
    return true;
  }
  // Per-form crops: left, top, right, bottom, pivot X, neutral stature,
  // optional leg correction and ground Y. Front pair, rear pair, left pair.
  const strikes=[
    [[51,19,313,337,182,299],[372,99,699,349,538,299],[57,372,306,689,182,299],[369,454,701,689,535,299],[49,722,330,1048,165,299],[330,811,697,1058,545,299]],
    [[755,17,1042,338,891,280],[1091,92,1434,336,1230,280],[749,362,1028,689,895,280],[1091,449,1434,689,1218,280],[745,718,1016,1054,890,280],[1037,791,1425,1050,1305,280]],
    [[67,7,325,358,182,282],[398,99,699,364,516,282],[75,365,315,706,177,282],[375,465,713,704,470,282],[58,725,294,1063,170,282],[294,820,701,1060,563,282]],
    [[765,6,1018,357,896,274],[1091,108,1429,357,1237,274],[756,364,1006,704,874,274],[1070,464,1433,705,1192,274],[748,727,1003,1060,859,274],[1022,816,1423,1060,1260,274]],
    [[76,8,314,358,185,279],[421,99,681,353,525,279],[76,373,306,716,182,279],[409,460,710,716,517,279],[71,733,310,1070,192,279],[354,824,683,1070,551,279]],
    [[757,48,1047,352,903,300],[1117,69,1417,351,1266,300],[768,402,1044,714,904,300],[1138,432,1416,714,1265,300],[769,744,1026,1071,933,300],[1078,796,1412,1068,1296,300]],
    [[67,18,320,346,188,319],[383,31,686,346,551,319],[66,379,304,690,181,319],[385,388,707,689,524,319],[69,734,309,1051,191,319],[362,742,695,1050,557,319]],
    [[757,10,1055,346,910,290],[1113,86,1429,350,1260,290],[755,366,1031,684,891,290],[1106,448,1436,687,1237,290],[747,719,1047,1052,902,290],[1072,802,1437,1049,1298,290]],
    [[63,19,304,337,189,284],[377,65,675,337,536,284],[51,370,298,691,166,284],[380,409,702,691,510,284],[45,741,339,1056,176,284],[339,779,686,1056,550,284]],
    [[781,4,1024,337,911,297],[1135,65,1400,337,1278,297],[773,363,1015,691,882,297],[1099,416,1439,690,1239,297],[759,723,1031,1056,908,297],[1051,776,1424,1056,1312,297]],
    [[16,8,337,331,174,323],[367,28,711,328,535,323],[21,369,326,689,175,323],[362,392,735,687,512,323],[27,738,327,1053,166,323],[341,761,714,1049,537,323]],
    [[772,7,1033,332,901,280],[1105,65,1440,334,1230,280],[768,367,1013,686,895,280],[1095,425,1442,689,1206,280],[775,721,1021,1055,875,280],[1047,785,1427,1053,1290,280]],
    [[56,28,319,345,182,315],[374,48,713,346,540,315],[58,384,306,697,181,315],[372,403,714,698,539,315],[79,726,331,1056,173,315],[361,759,708,1056,553,315]],
    [[797,5,1023,346,921,294],[1142,59,1421,345,1250,294],[797,360,1015,694,894,294],[1140,410,1440,694,1237,294],[783,717,1039,1056,922,294],[1084,761,1424,1056,1310,294]],
    [[49,15,300,348,209,326],[379,25,665,348,537,326],[63,362,308,702,169,326],[374,381,711,702,507,326],[42,729,278,1056,178,326],[320,741,665,1056,533,326]],
    [[760,18,1019,348,909,317],[1115,39,1385,348,1248,317],[769,364,1024,701,880,317],[1086,402,1429,702,1229,317],[755,722,1015,1056,924,317],[1049,755,1412,1057,1292,317]],
    [[48,2,319,352,184,297],[411,54,667,354,545,297],[69,363,297,710,184,297],[401,422,696,710,526,297],[54,728,305,1065,174,297],[344,778,690,1063,555,297]],
    [[776,0,1051,353,916,294],[1132,84,1422,353,1265,294],[759,362,1027,710,892,294],[1106,450,1437,710,1220,294],[767,728,1001,1063,875,294],[1051,798,1427,1063,1295,294]],
    [[64,10,317,353,197,295],[405,63,702,352,536,295],[52,367,297,696,173,295],[369,428,717,696,492,295],[58,711,298,1051,181,295],[330,773,684,1049,557,295]],
    [[745,2,1047,353,898,290],[1095,81,1419,359,1255,290],[747,361,1031,696,889,290],[1083,442,1426,692,1240,290],[744,719,1057,1048,897,290],[1057,790,1436,1048,1312,290]],
    [[68,3,297,350,183,337],[415,45,698,350,526,337],[63,368,302,711,185,337],[392,407,654,711,530,337],[72,729,305,1070,189,337],[384,758,683,1070,567,337]],
    [[773,2,1023,350,905,295],[1104,66,1377,350,1260,295],[776,363,1002,710,884,295],[1123,427,1426,711,1234,295],[784,726,1014,1068,899,295],[1060,787,1404,1068,1296,295]]
  ];
  const walks=[
    [[72,3,333,357,205,355],[417,3,687,358,556,355],[769,3,1030,355,897,355],[1134,3,1379,357,1254,355]],
    [[88,365,340,690,203,325],[419,365,675,690,542,325],[773,366,1024,688,902,325],[1127,366,1368,687,1250,325]],
    [[84,696,323,1071,209,376],[425,695,672,1071,549,376],[774,696,1019,1071,896,376],[1137,696,1365,1071,1244,376]],
    [[114,0,353,325,237,325],[429,0,665,324,545,325],[781,0,1017,325,888,325],[1099,0,1334,323,1207,325]],
    [[126,330,348,685,237,355],[437,334,653,685,548,355],[776,334,1000,684,883,355],[1104,336,1322,684,1206,355]],
    [[120,700,349,1041,237,342],[431,700,649,1041,541,342],[773,698,1012,1040,885,342],[1104,698,1324,1034,1210,342]],
    [[53,0,319,337,200,337],[415,0,686,337,543,337],[778,5,1050,333,904,337],[1119,5,1393,336,1265,337]],
    [[51,346,326,662,182,325],[408,348,690,673,557,325,true],[764,352,1037,672,894,325],[1135,353,1412,669,1273,325]],
    [[71,673,318,1068,192,395],[414,675,673,1068,545,395],[784,676,1029,1068,906,395],[1139,677,1383,1068,1259,395]],
    [[91,0,309,356,196,356],[435,0,654,356,544,356],[795,0,1014,356,904,356],[1157,0,1363,356,1264,356]],
    [[85,362,316,718,202,356],[433,362,661,718,548,356],[782,362,1017,718,900,356],[1151,362,1375,718,1261,356]],
    [[58,725,318,1070,191,345],[415,725,670,1070,546,345],[776,725,1029,1070,902,345],[1133,725,1402,1070,1265,345]],
    [[56,1,268,312,156,311],[361,1,580,312,469,311],[678,1,889,312,784,311],[994,1,1199,312,1094,311]],
    [[15,315,295,607,156,290],[334,315,614,607,472,290,[407,516,530]],[650,315,924,607,780,290],[962,315,1238,607,1095,290]],
    [[32,620,277,934,158,314],[347,620,589,934,470,314],[665,620,904,934,782,314],[977,620,1217,934,1096,314]],
    [[10,936,276,1254,158,318],[326,936,581,1254,470,318],[675,936,918,1254,782,318],[994,936,1229,1254,1097,318]]
  ];
  // Reserve the tallest pose across directions so the caption stays still
  // as the weapon comes down and the boss turns.
  const clearance=strikes.map(frames=>Math.max(1,...frames.map(
    ([,top,,bottom,,stature,,floor=bottom])=>(floor-top)/stature
  )));
  function castHeight(e){return clearance[form(e)]||1;}
  return {draw,prepare,pose,form,facing,castHeight};
})();

