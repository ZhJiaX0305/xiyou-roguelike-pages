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
    if (kind === "pig" && e.moving) {
      var stride = Math.floor((e.walkDistance || 0) / 5) % 16;
      return {atlas:"pig-walk", row:frameIndex(e.facing), frame:Math.floor(stride/4), stride:stride, action:"walk"};
    }
    return { atlas: kind + "-walk", row: e.facing || 0, frame: e.moving ? Math.floor((e.walkDistance || 0) / 10) % 4 : 0, action: e.moving ? "walk" : "idle" };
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
  function composePigStep(ctx, atlas, pose) {
    var dir = pose.row, rig = pigRig[dir], cell = atlas.data.frames[dir*4];
    var side = dir === 1 || dir === 3, sign = dir === 3 || dir === 2 ? -1 : 1;
    var unit = atlas.data.nominalHeight/165;
    var cycle = pose.stride * Math.PI / 8;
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
  function draw(e, ctx, height, quiet) {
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
    var index = frameIndex(selected.row) * 4 + frameIndex(selected.frame), f = (atlas.data.frames || [])[index];
    if (!f || !(f.w > 0) || !(f.h > 0) || !(atlas.data.nominalHeight > 0)) return false;
    var scale = height / atlas.data.nominalHeight;
    ctx.save(); ctx.imageSmoothingEnabled = false;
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
