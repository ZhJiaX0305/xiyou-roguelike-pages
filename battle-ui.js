// Battle notices share the field's coordinates and pause with the game clock.
var BattleUI = (function () {
  "use strict";
  var circle = 2 * Math.PI;
  var font = '"PingFang SC","Microsoft YaHei","Heiti SC","Songti SC",sans-serif';
  var cells = {fist:0,step:1,sutra:2,staff:3,beads:4,robe:5,blast:6,rage:7,
    power:8,cool:9,pickup:10,pierce:11,volley:12,fan:13,speed:14,heavy:15,focus:16,
    merit:17,guard:18,reach:19,vitality:20,recovery:21,blood:22,rest:18};
  var petals = ["","#983d23","#f19731","#ffdc54","#fffbd3"];

  function unit(c) {
    return Math.max(.9,Math.min(1.6,c.canvas.width/420,c.canvas.height/520));
  }
  function disk(c,x,y,r) {
    c.beginPath(); c.arc(x,y,r,0,circle); c.fill();
  }
  var lotusMask = [
    "        3        ",
    "       343       ",
    "  3    343    3  ",
    "  33  34443  33  ",
    "  343 34443 343  ",
    "  3443233323443  ",
    "1 2343233323432 1",
    "12223432323432221",
    " 123323232323321 ",
    "  1234322234321  ",
    "    122333221    ",
    "       111       "
  ];
  function lotus(c,s,quiet) {
    var g=s.lotus, w=c.canvas.width, h=c.canvas.height, u=unit(c);
    var tx=g.x-s.camera.x, ty=g.y-s.camera.y, top=s.ridge||0;
    var outside=tx<0 || tx>w || ty<top || ty>h;
    var x=Math.max(51*u,Math.min(w-51*u,tx));
    var y=Math.max(top+65*u,Math.min(h-31*u,ty));
    var urgent=g.left<=3, gold=urgent?"#ff9872":"#ffe38b";
    c.save();
    c.translate(Math.round(x),Math.round(y)); c.scale(u,u);
    // A pointer appears only when the actual pickup is outside the playable view.
    if (outside) {
      c.save(); c.translate(0,-16); c.rotate(Math.atan2(ty-y,tx-x)); c.translate(42,0);
      c.fillStyle=gold; c.strokeStyle="#482439"; c.lineWidth=1.5;
      c.beginPath();c.moveTo(7,0);c.lineTo(-5,-7);c.lineTo(-2,0);c.lineTo(-5,7);c.closePath();
      c.stroke();c.fill(); c.restore();
    }
    var glow=c.createRadialGradient(0,-17,1,0,-17,39);
    glow.addColorStop(0,"#fffcc4ee");glow.addColorStop(.42,"#ffb22f77");glow.addColorStop(1,"#ffab1000");
    c.fillStyle=glow; c.fillRect(-39,-56,78,78);
    c.fillStyle="#81392075"; c.strokeStyle="#ffe17f"; c.lineWidth=1.3;
    c.beginPath(); c.ellipse(0,0,19,4,0,0,circle); c.fill(); c.stroke();
    c.save(); c.translate(-21,-34+(quiet?0:Math.round(2*Math.sin(s.time*4))));
    c.scale(2.5,2.5);
    lotusMask.forEach(function(row,j) {
      for(var i=0;i<row.length;i++) if(row[i]!==" "){c.fillStyle=petals[row[i]];c.fillRect(i,j,1,1);}
    });
    c.restore();
    // Ring measures the amount of time left to collect the flower.
    c.fillStyle="#15192cec"; disk(c,21,-35,12);
    c.lineWidth=2; c.strokeStyle=gold;
    c.beginPath(); c.arc(21,-35,10.5,-circle/4,circle*(Math.min(1,g.left/12)-.25)); c.stroke();
    c.textAlign="center"; c.textBaseline="middle"; c.font="bold 13px "+font;
    c.fillStyle=urgent?gold:"#fff7dc"; c.fillText(Math.ceil(g.left),21,-34);
    c.lineJoin="round"; c.strokeStyle="#23192ece"; c.lineWidth=3.5;
    c.font="bold 14px "+font; c.strokeText("攻击 +15%",0,16);
    c.fillStyle="#ffe990"; c.fillText("攻击 +15%",0,16);
    c.restore();
  }

  // The marker follows collision coordinates, independent of sprite and mount offsets.
  function foot(c,s) {
    const p=s.player;
    c.save();c.translate(Math.round(p.x-s.camera.x),Math.round(p.y-s.camera.y));
    c.globalAlpha=s.bossSpawned || s.dash ? 1 : .78;
    c.beginPath();c.arc(0,0,p.radius,0,circle);
    c.lineWidth=4;c.strokeStyle="#20162e";c.stroke();
    c.lineWidth=2;c.strokeStyle=s.dash?"#fff3a1":"#82ffe2";c.stroke();
    c.fillStyle="#162438";disk(c,0,0,6);
    c.fillStyle="#fffde0";disk(c,0,0,3);
    c.restore();
  }
  function skill(c,s,sheet,quiet,extra) {
    var n=s.skillNotice, age=s.time-n.time;
    if(age>=1.9) return;
    var u=unit(c), h=c.canvas.height, y=h-34*u;
    if(s.lesson && s.lesson.kind!=="lotus") y-=50*u;
    // Leave space when the lotus sits in the same corner.
    if(s.lotus && s.lotus.x-s.camera.x<248*u && s.lotus.y-s.camera.y>h-86*u) {
      y=Math.min(h-31*u,s.lotus.y-s.camera.y)-83*u;
    }
    var enter=quiet?1:Math.min(1,age/.16);
    c.save();
    c.globalAlpha=quiet?1:Math.min(enter,(1.9-age)/.4);
    c.translate(0,Math.round(y+7*u*(1-enter))); c.scale(u,u);
    c.font="bold 16px "+font; c.textBaseline="middle"; c.textAlign="left";
    var levelX=63+c.measureText(n.name).width, end=levelX+42;
    var ink=c.createLinearGradient(0,0,end+46,0);
    ink.addColorStop(0,"#10192bd6"); ink.addColorStop(.66,"#10192bb0"); ink.addColorStop(1,"#10192b00");
    c.fillStyle=ink; c.fillRect(0,-22,end+46,44);
    c.fillStyle=n.color;
    c.fillRect(15,-15,30,30);
    var index=cells[n.id]||0;
    if(index>=12){sheet=extra;index-=12;}
    if(sheet && sheet.naturalWidth) {
      var sw=sheet.naturalWidth/4, sh=sheet.naturalHeight/3;
      c.drawImage(sheet,index%4*sw,Math.floor(index/4)*sh,sw,sh,16,-14,28,28);
    }
    c.shadowColor="#10131c"; c.shadowBlur=3;
    c.fillStyle=n.color; c.fillText(n.name,55,0);
    c.font="bold 14px "+font; c.fillStyle="#ffdd8c"; c.fillText("Lv."+n.level,levelX,0);
    c.restore();
  }
  function clamp(n,lo,hi) { return Math.max(lo,Math.min(n,hi)); }
  function caption(c,text,x,y,size,ink,outline) {
    c.textAlign="center"; c.textBaseline="middle"; c.lineJoin="round";
    c.font="bold "+size+"px "+font;
    c.strokeStyle=outline; c.lineWidth=6; c.strokeText(text,x,y);
    c.fillStyle=ink; c.fillText(text,x,y);
  }

  // Read the live windup, including spells that use a separate clock from the pose.
  function bossCast(c,s,e,height) {
    const cast=e.cast, call=s.eliteCall, challenge=s.challenge;
    const x=e.x-s.camera.x, y=e.y-s.camera.y, w=c.canvas.width;
    if(x<0 || x>w || y<(s.ridge||0) || y-height>c.canvas.height)return;
    let name,progress,ink="#ff9d5e";
    if(cast?.kind==="ultimate"){
      name=challenge.title; ink="#ff7793";
      // The ultimate can have several beats, each with a different delay.
    }else if(cast?.kind==="fury"){
      name="狂·"+cast.name; ink="#ff5349";
      if(cast.remaining>0)progress=1-cast.remaining/cast.duration;
    }else if(cast?.remaining>0){
      name=cast.name;
      progress=1-cast.remaining/cast.duration;
    }else if(call?.owner===e){
      if(call.gate){
        name="召唤精英"; progress=1-call.gate.left/1.4; ink="#ffd668";
      }else if(s.doomSeal){
        name="劫印"; progress=1-s.doomSeal.warning/s.doomSeal.warningTotal;
      }else if(challenge?.hazards.some(f=>f.kind==="annulus" && f.age<0)){
        // Two separate strikes. A single countdown would hide the first impact.
        name="双重劫印";
      }
    }
    if(!name)return;
    const half=name.length*12+9;
    const cx=Math.round(clamp(x,half+6,w-half-6));
    let cy=Math.round(clamp(y-height-29,23,c.canvas.height-24));
    if(e.role==="silver" && e.twin?.cast?.kind==="ultimate" &&
       Math.abs(cx-clamp(e.twin.x-s.camera.x,half+6,w-half-6))<half*2 &&
       Math.abs(cy-Math.max(23,e.twin.y-s.camera.y-height-29))<42)cy+=43;
    c.save(); c.translate(cx,cy);
    if(cast?.kind==="ultimate"){
      c.fillStyle=ink;
      c.fillRect(-half-4,-3,6,6); c.fillRect(half-2,-3,6,6);
    }
    caption(c,name,0,0,24,cast?.kind==="fury"?"#ffcc88":"#fff1b7","#341229");
    if(progress!==undefined){
      c.fillStyle="#351126"; c.fillRect(-half,15,half*2,7);
      c.fillStyle=ink; c.fillRect(2-half,17,Math.round((half*2-4)*clamp(progress,0,1)),3);
    }
    c.restore();
  }

  // A turquoise guard at the point of contact, then a gold-edged return stroke.
  // Only the visual travels. Damage and wound removal happen on the parry frame.
  function parry(c,s,quiet) {
    const f=s.parry, t=f.age, w=c.canvas.width, h=c.canvas.height;
    const x=f.x-s.camera.x, y=f.y-s.camera.y;
    const bx=f.targetX-s.camera.x, by=f.targetY-s.camera.y;
    const dx=bx-x, dy=by-y, length=Math.hypot(dx,dy);
    const jade="#68ffec", gold="#ffce68", ink="#08243b";
    if(!quiet && t<.46){
      const u=t/.46, r=36+38*(1-(1-u)**3);
      c.save(); c.translate(x,y); c.globalAlpha=1-u*u;
      c.rotate(u*.6);
      for(let i=0;i<8;i++){
        c.rotate(circle/8);
        c.beginPath(); c.arc(0,0,r,.03,.72);
        c.lineWidth=9; c.strokeStyle="#08677e"; c.stroke();
        c.lineWidth=4; c.strokeStyle=jade; c.stroke();
        c.fillStyle=gold; c.fillRect(r-3,-3,6,6);
        c.fillStyle="#fffbe5"; c.fillRect(r+5,-1,9,3);
      }
      c.restore();
    }
    if(!quiet && t<.32 && length>46){
      const tip=Math.min(1,t/.14), tail=clamp((t-.08)/.24,0,1);
      c.save(); c.translate(x,y); c.rotate(Math.atan2(dy,dx));
      c.globalAlpha=1-tail;
      c.beginPath();
      for(let j=0;j<=16;j++){
        const u=tail+(tip-tail)*j/16;
        c.lineTo(length*u,-Math.sin(u*Math.PI)*Math.min(42,length*.2));
      }
      c.lineCap="round";
      c.lineWidth=15; c.strokeStyle="#05758999"; c.stroke();
      c.lineWidth=7; c.strokeStyle=jade; c.stroke();
      c.lineWidth=3; c.strokeStyle="#fffbd1"; c.stroke();
      c.restore();
    }
    if(!quiet && t>=.1 && t<.64){
      const u=(t-.1)/.54, reach=1-(1-u)**4;
      c.save(); c.translate(bx,by); c.globalAlpha=1-u*u;
      c.rotate(.32+u*.3);
      for(let i=0;i<12;i++){
        c.rotate(circle/12);
        const r=18+reach*(i%3?76:112), inner=12+u*78;
        c.beginPath(); c.moveTo(inner,0); c.lineTo(r*.78,-6);
        c.lineTo(r,0); c.lineTo(r*.78,6); c.closePath();
        c.fillStyle=i%3?jade:gold; c.fill();
        c.strokeStyle="#fff9ce"; c.lineWidth=2; c.stroke();
      }
      c.restore();
    }
    c.save();
    c.globalAlpha=clamp((1-t)*4,0,1);
    const cx=Math.round(clamp(s.player.x-s.camera.x,93,w-93));
    const py=s.player.y-s.camera.y;
    const cy=Math.round(clamp(py<132?py+49:py-116,32,h-36));
    c.translate(cx,cy);
    if(!quiet){
      const pop=1+.14*Math.sin(Math.PI*Math.min(1,t/.24));
      c.scale(pop,pop);
    }
    c.fillStyle="#05283bed"; c.fillRect(-67,-19,134,38);
    c.fillStyle=jade;
    for(const sign of [-1,1]){
      c.fillRect(-67,sign*19-1,134,2);
      c.fillRect(sign*71-3,-11,6,22);
      c.fillStyle=gold; c.fillRect(sign*80-3,-3,6,6); c.fillStyle=jade;
    }
    caption(c,"闪避反击",0,1,28,jade,ink);
    c.restore();
    if(t<.1 && !quiet)return;
    const tx=Math.round(clamp(bx,66,w-66));
    let ty=clamp(by-(quiet?20:56*t),30,h-30);
    if(Math.abs(cx-tx)<158 && Math.abs(cy-ty)<52)ty=cy<90?cy+57:cy-57;
    c.save(); c.globalAlpha=clamp((1-t)*4,0,1);
    const rounded=Math.round(f.amount);
    caption(c,!f.amount?"护身":rounded?"−"+rounded:"0",tx,Math.round(ty),34,"#fff49c",ink);
    c.restore();
  }
  // Lock the arrow to the same clear lane used to place the outer sand pools.
  function escape(c,s,f) {
    const dx=f.exit.x-f.x,dy=f.exit.y-f.y;
    c.save();c.translate(f.x-s.camera.x,f.y-s.camera.y);
    c.rotate(Math.atan2(dy,dx));c.lineCap="square";c.lineJoin="miter";
    for (const x of [87,110]){
      c.beginPath();c.moveTo(x-9,-12);c.lineTo(x+3,0);c.lineTo(x-9,12);
      c.strokeStyle="#102133";c.lineWidth=11;c.stroke();
      c.strokeStyle="#71ffe2";c.lineWidth=6;c.stroke();
      c.strokeStyle="#f0ffe6";c.lineWidth=2;c.stroke();
    }
    c.restore();
  }
  function orb(c,x,y,b,scale){
    c.save();c.translate(x,y);c.scale(scale,scale);c.rotate(Math.atan2(b.vy,b.vx));
    c.fillStyle=b.wrath?"#f83159a8":"#ffae30a8";
    c.fillRect(-23,-3,16,6);c.fillRect(-16,-6,10,12);
    c.fillStyle="#421831";disk(c,0,0,10);
    c.fillStyle=b.wrath?"#ff385d":"#ffae33";disk(c,0,0,8);
    c.fillStyle="#ffffbe";disk(c,1,0,5);
    c.fillRect(-3,-9,4,4);c.fillRect(-3,5,4,4);
    c.restore();
  }
  const seals={
    fist:["...11.11....","..144144111.","114441441441","144331331441","133221221331","122111111221",".1144444311.",".1443333321.",".1333222221.","..12222221..","...133331...","...111111..."],
    ward:[".....44.....","...443344...","444333333444","433334433334","433344443334","433224422334","432224422234","433324423334",".4333443334.",".4433333344.","...443344...",".....44....."],
    thunder:["......4444..",".....4444...","....4443....","...4443.....","..444444444.",".....34443..",".....4443...","....4443....","...443......","..43........"]
  };
  const inks={fist:["","#4c192d","#b03621","#ffa12d","#ffef8b"],
    ward:["","","#14636b","#47dfc8","#fdffb3"],thunder:["","","","#a688ff","#fffade"]};
  function evolutions(c,s,quiet){
    for(const f of s.evolutionFx){
      const t=(s.time-f.time)/.4;
      if(t<0 || t>=1)continue;
      const ink=inks[f.kind],glyph=seals[f.kind],size=f.kind==="thunder"?3:5;
      c.save();c.translate(Math.round(f.x-s.camera.x),Math.round(f.y-s.camera.y));
      c.globalAlpha=quiet?.65:1-t*t;
      const r=f.radius*(quiet?1:.45+.55*Math.min(1,t*2));
      c.beginPath();c.ellipse(0,0,r,r*.68,0,0,circle);
      c.strokeStyle="#451839";c.lineWidth=6;c.stroke();
      c.strokeStyle=ink[3];c.lineWidth=3;c.stroke();
      for(let i=0;i<8;i++){
        const a=circle*i/8;
        c.fillStyle=ink[4];c.fillRect(Math.round(r*Math.cos(a))-3,Math.round(r*.68*Math.sin(a))-3,6,6);
      }
      c.translate(-6*size,Math.round(-12*size-(quiet?0:f.kind==="fist"?45*Math.max(0,1-5*t):18*t)));
      for(let j=0;j<glyph.length;j++)for(let i=0;i<glyph[j].length;i++){
        const v=glyph[j][i];
        if(v!=="."){c.fillStyle=ink[v];c.fillRect(i*size,j*size,size,size);}
      }
      c.restore();
    }
  }
  return {escape,orb,evolutions,foot,lotus:lotus,skill:skill,bossCast:bossCast,parry:parry};
})();
