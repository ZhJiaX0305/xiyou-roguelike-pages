/* Four-direction walk and dedicated combat frames. Artwork is never stretched to fake a gait. */
var BossAnimation = (function () {
  "use strict";
  // Several walk/combat pairs share a single sheet. Load only the active cast.
  var images = {};
  function atlasFor(key) {
    var data = BOSS_ATLAS_DATA[key];
    if (!data) return null;
    if (!images[data.src]) {
      var image = new Image();
      image.src = data.src;
      images[data.src] = image;
    }
    return {image:images[data.src],data:data};
  }
  function prepare(chapter, companion) {
    if(typeof BossDirections!=="undefined")BossDirections.prepare(chapter);
    var cast = [null, ["rat","stone"],["ghost","water"],["boar","pig"],
      ["wind-mob","wind-boss"],["sand-mob","sand-boss"],["temple-mob","temple-boss"]][chapter] || [];
    if (companion === "shaseng") cast.push("sand-boss");
    if (companion === "bajie") cast.push("pig");
    if (companion === "wukong") atlasFor("wukong-ally");
    if (companion) atlasFor("ally-"+companion);
    cast.forEach(function(key){atlasFor(key+"-walk");atlasFor(key+"-combat");});
  }
  function frameIndex(value) {
    return Number.isFinite(value) ? Math.max(0, Math.min(3, Math.floor(value))) : 0;
  }
  function actionFrame(remaining, duration) {
    return duration > 0 ? frameIndex((1 - remaining / duration) * 4) : 0;
  }
  function deathFrame(e) { return e.deathDuration > 0 ? frameIndex(e.deathTime / e.deathDuration * 4) : 0; }
  // Each attack has two anticipation frames and two release frames.
  // The first release frame coincides with areaStrikeAt, including on arrival.
  function companionPose(e) {
    var kind=e.companion, dir=frameIndex(e.facing), moving=e.moving;
    if (e.windup || e.swing>0) {
      var facing=e.strikeFacing==null ? dir : frameIndex(e.strikeFacing);
      var progress=e.windup ? 1-e.attackTimer/e.lead : 1-e.swing/e.recovery;
      return {atlas:"ally-"+kind, row:facing===0?0:facing===2?1:2,
        frame:(e.windup?0:2)+(progress>=.5?1:0), flip:facing===3,
        action:e.windup?"windup":"attack"};
    }
    var action=moving?"walk":"idle";
    if(kind==="bajie"){
      var stride=moving ? Math.floor(e.walkDistance/3.1)%16 : 0;
      return {atlas:"pig-walk",row:dir,frame:Math.floor(stride/4),stride:moving?stride:undefined,action:action};
    }
    var step=moving ? Math.floor(e.walkDistance/(kind==="wukong"?13:15))%4 : 0;
    if(kind==="shaseng"){
      // Both rear contact poses lift a heel. Pass through a planted stance
      // between them, keeping the crescent staff in the same hand.
      return {atlas:"sand-boss-walk",row:dir,frame:dir===2?[0,1,0,3][step]:step,action:action};
    }
    // In the back view both lifted poses lead with the same boot. Swap
    // just the boots on the opposite step, leaving the sash and tail alone.
    return {atlas:"wukong-ally",row:dir===3?1:dir,frame:dir%2?step:[0,1,0,3][step],
      flip:dir===3,swapFeet:dir===2 && step===3,action:action};
  }
  function pose(e) {
    if (e.companion) return companionPose(e);
    var kind = e.chapter === 6 ? "temple-boss" : e.chapter === 5 ? "sand-boss" : e.chapter === 4 ? "wind-boss" : e.chapter === 3 ? "pig" : e.chapter === 2 ? "water" : "stone";
    if (!e.boss && (e.atlasKind || e.type === "山鼠妖" || e.type === "水鬼")) {
      var mob = e.atlasKind || (e.type === "水鬼" ? "ghost" : "rat");
      if (e.mobDeath) return { atlas: mob + "-combat", row: 2, frame: deathFrame(e), action: "death" };
      if (e.actionRemaining > 0) return { atlas: mob + "-combat", row: e.action === "hurt" ? 1 : 0, frame: actionFrame(e.actionRemaining, e.actionDuration), action: e.action };
      return { atlas: mob + "-walk", row: e.facing || 0, frame: e.moving ? Math.floor((e.walkDistance || 0) / 14) % 4 : 0, action: e.moving ? "walk" : "idle" };
    }
    if (e.type === "巡庄野猪妖") return { atlas: "boar-walk", row: e.facing || 0, frame: e.moving ? Math.floor((e.walkDistance || 0) / 10) % 4 : 0, action: "walk" };
    if (e.bossDeath) return { atlas: kind + "-combat", row: 3, frame: deathFrame(e), action: "death" };
    // Finish raising the rake during the warning, so the first damaging
    // frame is already swinging down.
    if (kind === "pig" && e.cast && e.cast.remaining < .12)
      return {atlas:"pig-combat",row:1,frame:0,action:"windup"};
    if (e.cast) return { atlas: kind + "-combat", row: 0, frame: actionFrame(e.cast.remaining, e.cast.duration), action: "windup" };
    if (e.actionRemaining > 0) {
      var progress = 1 - e.actionRemaining / e.actionDuration;
      if (kind === "pig" && e.action === "attack")
        return {atlas:"pig-combat",row:1,frame:frameIndex(1+progress*3),action:"attack"};
      return { atlas: kind + "-combat", row: e.action === "hurt" ? 2 : 1, frame: frameIndex(progress * 4), action: e.action };
    }
    if (e.boss && e.chapter===1 && e.moving) return stonePose(e);
    if (kind === "pig" && e.moving) {
      var stride = Math.floor((e.walkDistance || 0) / 5) % 16;
      return {atlas:"pig-walk", row:frameIndex(e.facing), frame:Math.floor(stride/4), stride:stride, action:"walk"};
    }
    return { atlas: kind + "-walk", row: e.facing || 0, frame: e.moving ? Math.floor((e.walkDistance || 0) / 10) % 4 : 0, action: e.moving ? "walk" : "idle" };
  }
  // The first cell in each row is the neutral stance. The old raised soles
  // are kicks, and the two back-view poses both lift the same foot.
  function stonePose(e) {
    const dir=frameIndex(e.facing), distance=(e.walkDistance||0)%80;
    const stride=Math.floor(distance/5);
    const dx=e.walkX ?? [0,1,0,-1][dir], dy=e.walkY ?? [1,0,-1,0][dir];
    function foot(index) {
      const t=(distance/40+index)%2, swing=Math.max(0,t-1);
      // Walk back relative to the hip while planted. Ease forward only in
      // the air, matching the ground velocity at takeoff and touchdown.
      const advance=20-40*t + 80*swing*swing*(3-2*swing);
      return {x:dx*advance,y:dy*advance,lift:9*Math.sin(Math.PI*swing),phase:t};
    }
    return {atlas:"stone-walk",row:dir,action:"walk",frame:Math.floor(stride/4),
      stride,feet:[foot(0),foot(1)]};
  }

  // Cut rigid parts once in neutral-frame coordinates. Share the right
  // profile for both lateral directions so the near fist covers the thigh.
  const stoneParts=[];
  let stoneBuffer;
  function cutStone(atlas,dir) {
    const f=atlas.data.frames[dir*4], side=dir===1, rear=dir===2;
    function crop(points,cell=f) {
      const layer=document.createElement("canvas");
      layer.width=cell.w;layer.height=cell.h;
      const c=layer.getContext("2d");
      c.beginPath();
      for(let i=0;i<points.length;i+=2)c.lineTo(points[i],points[i+1]);
      c.closePath();c.clip();
      c.drawImage(atlas.image,cell.x,cell.y,cell.w,cell.h,0,0,cell.w,cell.h);
      return layer;
    }
    const mirror=p=>p.map((n,i)=>i%2?n:301-n);
    const leg=[91,187,118,187,120,209,130,224,129,241,114,250,82,251,68,245,66,231,72,206];
    const shoe=[59,267,76,244,119,244,130,255,135,295,45,295,45,269];
    const arm=[0,113,48,116,82,140,74,156,68,160,65,189,74,205,68,228,48,244,0,244];
    const hem=[0,0,301,0,301,124,245,145,224,150,211,142,214,187,185,191,183,208,
      171,225,169,260,150,278,132,260,130,225,119,212,118,191,87,187,92,142,77,150,56,145,0,124];
    if(side){
      const step=atlas.data.frames[5];
      return {
        body:crop([0,0,241,0,241,135,196,150,194,194,182,213,179,242,157,242,151,255,141,258,127,245,
          136,199,100,193,86,161,69,150,36,142,0,125]),
        arms:[crop([214,144,220,140,267,149,267,215,218,214,203,198,207,172],step),
          crop([0,128,44,120,77,135,87,161,100,177,99,185,114,193,121,207,120,227,109,237,79,249,59,249,39,237,0,173])],
        shoes:[crop([129,265,160,261,183,251,199,250,206,263,234,268,234,292,121,292,129,261]),
          crop([22,258,48,251,83,252,99,258,114,274,114,292,11,292,11,262])],
        knees:[crop([110,226,117,199,137,184,158,180,182,189,196,205,200,227,180,233,143,245,126,241],step)]
      };
    }
    if(rear)shoe[5]=248;
    return {body:crop(hem),arms:[crop(arm),crop(mirror(arm))],
      shoes:[crop(shoe),crop(mirror(shoe))],knees:[crop(leg),crop(mirror(leg))]};
  }

  function drawStoneWalk(ctx,atlas,p,scale,zoom) {
    const side=p.row%2===1, dir=side?1:p.row, flip=p.row===3?-1:1;
    const f=atlas.data.frames[dir*4], unit=1/(scale*zoom);
    const art=stoneParts[dir] || (stoneParts[dir]=cutStone(atlas,dir));
    if(!stoneBuffer){
      stoneBuffer=document.createElement("canvas");
      stoneBuffer.width=400;stoneBuffer.height=384;
    }
    const c=stoneBuffer.getContext("2d"), wave=p.stride*Math.PI/8;
    c.clearRect(0,0,400,384);c.save();c.imageSmoothingEnabled=false;
    c.translate(200,330);c.scale(flip,1);
    const bob=Math.round(5*Math.cos(2*wave-Math.PI/4));
    const sway=side?0:Math.round(-5*Math.sin(wave));
    const arm=Math.round((side?15:5)*Math.cos(wave));
    const draw=(part,x,y)=>c.drawImage(part,Math.round(x),Math.round(y));
    const X=-Math.round(f.anchorX)+sway,Y=-f.h+bob;
    function rock(x,y,w,h,color) {
      c.fillStyle=color;c.beginPath();c.ellipse(x,y,w,h,0,0,2*Math.PI);c.fill();
    }
    function leg(i) {
      const foot=p.feet[i], near=i===1;
      const hip=side?(near?-22:22):(near?49:-49);
      const ankle=(side?(near?-7:7):(near?59:-59));
      const x=Math.round(ankle+flip*foot.x*unit);
      const floor=Math.round(foot.y*unit)-(side&&!near?14:0);
      const y=floor-Math.round(foot.lift*unit);
      const knee=Math.round((x+hip+sway)/2+(side?foot.lift:0));
      const ky=Math.round(.57*(y-bob))-74+bob;
      rock(x,floor,39-foot.lift,5,"#28132255");
      // Each ankle overlaps the knee. The belt masks the tops of both legs.
      rock(hip+sway,-84+bob,36,34,"#261523");
      rock(knee,ky,37,36,"#311a2c");
      rock(Math.round((knee+x)/2),Math.round((ky+y-26)/2),33,35,"#392032");

      if(side){
        draw(art.knees[0],knee-153,ky-210);
      }else{
        draw(art.knees[i],knee-(near?200:101),ky-219);
      }
      draw(art.shoes[i],x-(side?(near?63:177):(near?210:91)),y-f.h);
      if(foot.phase<.30){
        const age=foot.phase/.30;
        c.fillStyle="rgba(255,202,122,"+(.68*(1-age))+")";
        for(const sign of [-1,1]){
          c.fillRect(x+sign*Math.round(38+age*19),floor-Math.round(11*Math.sin(age*3)),5,4);
          c.fillRect(x+sign*Math.round(30+age*14),floor-3,8,3);
        }
      }
    }
    if(side){
      rock(X+187,Y+169,28,26,"#231321");
      rock(X+189,Y+170,24,22,"#482338");
      draw(art.arms[0],X-24-arm,Y+24);
      rock(X+72,Y+161,34,35,"#392032");
    }
    leg(0);leg(1);
    draw(art.body,X,Y);
    if(side){
      c.translate(X+53,Y+132);c.rotate(-arm/102);
      draw(art.arms[1],-53,-132);
    }
    else{
      const swing=dir===2?arm:-arm;
      draw(art.arms[0],X+Math.round(arm*.5),Y+swing);
      draw(art.arms[1],X+Math.round(arm*.5),Y-swing);
    }
    c.restore();
    ctx.drawImage(stoneBuffer,0,0,400,384,-Math.round(200*scale),-Math.round(330*scale),
      Math.round(400*scale),Math.round(384*scale));
  }

  // The original raised-knee poses alternate two kicks. Keep the carrying pose
  // anchored at the sash, and animate the two wrapped boots independently.
  // Coordinates refer to the first cell of each row of pig-walk.webp.
  var pigRig = [
    { waist:162, hem:71, boots:[[97,154,43],[169,220,40]] },
    { waist:156, hem:88, boots:[[87,150,45],[164,230,44]] },
    { waist:155, hem:69, boots:[[92,146,43],[169,218,45]] },
    { waist:154, hem:88, boots:[[80,146,44],[168,229,44]] }
  ];
  function pigStep(distance, foot) {
    // During contact the shoe moves backwards by exactly the distance walked.
    // The other leg passes low, rising only in the middle of its forward swing.
    var t = (distance / 40 + foot) % 2;
    if (t < 1) return { travel:20-40*t, lift:0, tilt:0 };
    t -= 1;
    return { travel:40*t*t*(3-2*t)-20, lift:Math.sin(t*Math.PI)*9, tilt:Math.sin(t*Math.PI*2)*.20 };
  }
  // Cache at native resolution so the pixel rows stay solid under depth scaling.
  var pigFrames = [];
  function drawPigWalk(ctx, atlas, pose, scale) {
    var key = pose.row*16 + pose.stride;
    if (!pigFrames[key]) {
      var sprite = document.createElement("canvas");
      sprite.width = 320; sprite.height = 300;
      var g = sprite.getContext("2d");
      g.imageSmoothingEnabled = false; g.translate(160,290);
      composePigStep(g,atlas,pose);
      pigFrames[key] = sprite;
    }
    ctx.drawImage(pigFrames[key],0,0,320,300,-Math.round(160*scale),-Math.round(290*scale),Math.round(320*scale),Math.round(300*scale));
  }
  function composePigStep(ctx, atlas, pose, gait, units) {
    var dir = pose.row, rig = pigRig[dir], cell = atlas.data.frames[dir*4];
    var side = dir === 1 || dir === 3, sign = dir === 3 || dir === 2 ? -1 : 1;
    var unit = atlas.data.nominalHeight/165;
    var cycle = gait ? gait.phase*Math.PI : pose.stride * Math.PI / 8;
    var bounce = Math.round(3 * Math.sin(cycle)*Math.sin(cycle));
    var sway = side ? 0 : Math.round(3 * Math.cos(cycle));
    var bottom = cell.y + cell.h;
    ctx.save();
    ctx.fillStyle="#37221e";ctx.fillRect(-44,-99-bounce,88,33);
    // Work in the source sprite's pixel coordinates. The rear leg passes
    // behind the nearer one; the belt and hand cover the hip joints.
    for (var layer=0;layer<2;layer++) {
      var foot = dir===3 ? 1-layer : layer;
      var movement = pigStep(pose.stride * 5,foot);
      var boot = rig.boots[foot], span = boot[1]-boot[0];
      var ankle = side ? sign*movement.travel*unit + (foot ? 4 : -4) : (foot ? 35 : -35);
      var floor = -movement.lift*unit + (side ? (layer ? 0 : -3) : (sign*movement.travel-20)*.11);
      if(gait){
        const leg=gait.feet[foot];
        ankle=(foot?1:-1)*(side?4:35)+leg.x*units;
        floor=(leg.y-leg.lift)*units-(side&&!layer?4:0);
        movement={lift:leg.lift,tilt:Math.sin(leg.air*Math.PI*2)*.13};
      }
      var hip = (foot ? 1 : -1)*(side ? 7 : 31)+sway;
      var knee = ankle + (side ? sign*(1+movement.lift*.4) : 0);
      ctx.save();
      ctx.translate(Math.round(ankle),Math.round(floor));
      ctx.rotate(side ? movement.tilt*sign : 0);
      // Keep only the bindings at the top of each crop, excluding the old cuff.
      ctx.beginPath();
      ctx.rect(-21,-boot[2],42,16);
      ctx.rect(-Math.round(span/2),-boot[2]+16,span,boot[2]-16);
      ctx.clip();
      ctx.drawImage(atlas.image,boot[0],bottom-boot[2],span,boot[2],-Math.round(span/2),-boot[2],span,boot[2]);
      ctx.restore();
      // Pleated trouser leg, with a bent knee above the cloth bindings.
      var cuff = Math.round(floor-boot[2]+5);
      for (var y=-91-bounce;y<=cuff;y+=2) {
        var t=(y+91+bounce)/(cuff+91+bounce);
        var mid=hip+(knee-hip)*t;
        var half=34+4*Math.sin(t*Math.PI)-8*Math.pow(t,5);
        var x=Math.round((mid-half)/2)*2, w=2*Math.round(half);
        ctx.fillStyle="#231518";ctx.fillRect(x,y,w,2);
        if (y>cuff-3) continue;
        ctx.fillStyle=side && !layer ? "#32201e" : "#472b23";ctx.fillRect(x+3,y,w-6,2);
        ctx.fillStyle=side && !layer ? "#402720" : "#57352a";
        ctx.fillRect(x+6,y,Math.round(w*.55),2);
        if (t>.45 && t<.82) {
          ctx.fillStyle="#36211e";ctx.fillRect(x+Math.round((t-.45)*30)+5,y,5,2);
        }
      }
    }
    var top = cell.h-rig.hem;
    ctx.drawImage(atlas.image,cell.x,cell.y,cell.w,top,cell.x-rig.waist+sway,-cell.h-bounce,cell.w,top);
    if (side) {
      // Sash tails and the lowered hand overlap the near thigh.
      var start = dir===1 ? 76 : 154;
      ctx.drawImage(atlas.image,start,bottom-88,81,15,start-rig.waist,-88-bounce,81,15);
    }
    if (dir===0) {
      // The knot hangs lower than the two side panels.
      ctx.drawImage(atlas.image,139,bottom-71,51,25,139-rig.waist+sway,-71-bounce,51,25);
    }
    ctx.restore();
  }
  // Combat crops sometimes include the rake teeth at ground level.
  // Anchor on the stance, excluding the weapon from the foot position.
  var pigStance = [110,117,111,130, 139,67,105,100, 139,121,118,114];
  function draw(e, ctx, height, quiet, zoom=1) {
    if(!e.boss && !e.companion && !e.mobDeath && typeof MobDirections!=="undefined"){
      if(MobDirections.draw(e,ctx,height,quiet))return true;
      // Recover in the original directional stance. Do not turn sideways on hit.
      if(e.actionRemaining>0 || quiet){
        if(e.hit>.09 && !quiet)ctx.globalAlpha*=.64;
        e=Object.assign({},e,{actionRemaining:0,moving:!quiet && e.moving});
      }
    }
    if(e.boss && !e.bossDeath && typeof BossDirections!=="undefined"){
      if(BossDirections.draw(e,ctx,height,quiet))return true;
      // During recovery keep looking down the same lane. Never switch to a
      // front-only reaction when a hit interrupts a rear walk.
      if(e.cast || e.actionRemaining>0 || quiet){
        if(e.hit>.09 && !quiet)ctx.globalAlpha*=.86;
        e=Object.assign({},e,{cast:null,actionRemaining:0,moving:!quiet && e.moving && !e.cast});
      }
    }
    var selected = pose(e), atlas = atlasFor(selected.atlas);
    if (e.companion && (e.windup || e.swing>0) && (!atlas || !atlas.image.naturalWidth)) {
      // Loading a new atlas must never make a summoned ally disappear.
      selected=companionPose({companion:e.companion,facing:e.strikeFacing,moving:false});
      atlas=atlasFor(selected.atlas);
    }
    if (!atlas || !atlas.image.complete || !atlas.image.naturalWidth) return false;
    if (e.boss && !e.bossDeath && [2,4,5,6].includes(e.chapter) &&
        (selected.action==="walk" || selected.action==="idle") && typeof BossGait!=="undefined") {
      const row=selected.row===3?1:selected.row;
      const base=atlas.data.frames[row*4+(e.chapter===2?1:0)];
      if(base && BossGait.draw(e,ctx,height,quiet,e.chapter-1,atlas.image,
        [base.x,base.y,base.w,base.h,base.x+base.anchorX]))return true;
    }
    var index = frameIndex(selected.row) * 4 + frameIndex(selected.frame), f = (atlas.data.frames || [])[index];
    if (!f || !(f.w > 0) || !(f.h > 0) || !(atlas.data.nominalHeight > 0)) return false;
    var scale = height / atlas.data.nominalHeight;
    ctx.save(); ctx.imageSmoothingEnabled = false;
    if (selected.atlas==="stone-walk" && selected.action==="walk") {
      drawStoneWalk(ctx,atlas,selected,scale,zoom);
      ctx.restore();return true;
    }
    if(e.boss && selected.atlas==="pig-walk" && selected.stride!==undefined && typeof BossGait!=="undefined"){
      const gait=BossGait.stride(e,2);
      const units=1/(scale*(Math.abs(ctx.getTransform?.()?.a)||zoom));
      ctx.scale(scale,scale);
      composePigStep(ctx,atlas,selected,gait,units);
      ctx.restore();return true;
    }
    if (selected.stride !== undefined) {
      drawPigWalk(ctx,atlas,selected,scale);
      ctx.restore(); return true;
    }
    if (e.companion ? selected.flip : selected.action !== "walk" && selected.action !== "idle" && e.facing === 3) ctx.scale(-1, 1);
    if (e.bossDeath || e.mobDeath) ctx.globalAlpha *= Math.min(1, (e.deathDuration - e.deathTime) / .3);
    // Every frame is anchored to the alpha silhouette's feet, including low death poses.
    var pivot = selected.atlas==="pig-walk" ? pigRig[frameIndex(selected.row)].waist-f.x : f.anchorX;
    if (selected.atlas==="pig-combat" && index<pigStance.length) pivot = pigStance[index];
    var x=Math.round(-pivot*scale), w=Math.round(f.w*scale), h=Math.round(f.h*scale);
    if(selected.swapFeet){
      var boots=Math.round(49*scale);
      ctx.drawImage(atlas.image,f.x,f.y,f.w,f.h-49,x,-h,w,h-boots);
      ctx.scale(-1,1);
      ctx.drawImage(atlas.image,f.x,f.y+f.h-49,f.w,49,x,-boots,w,boots);
    }else ctx.drawImage(atlas.image, f.x, f.y, f.w, f.h, x,-h+Math.round((f.belowFeet||0)*scale),w,h);
    ctx.restore(); return true;
  }
  return { draw: draw, pose: pose, prepare: prepare };
})();
