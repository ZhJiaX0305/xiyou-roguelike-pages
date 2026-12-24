// Battle notices share the field's coordinates and pause with the game clock.
var BattleUI = (function () {
  "use strict";
  var circle = 2 * Math.PI;
  var font = '"PingFang SC","Microsoft YaHei","Heiti SC","Songti SC",sans-serif';
  var cells = {fist:0,step:1,sutra:2,staff:3,beads:4,robe:5,blast:6,rage:7,
    power:8,cool:9,pickup:10,pierce:11,volley:4,fan:6,speed:1,heavy:8,focus:2,
    merit:10,guard:8,reach:3,vitality:5,recovery:9,blood:7,rest:8};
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

  function skill(c,s,sheet,quiet) {
    var n=s.skillNotice, age=s.time-n.time;
    if(age>=1.9) return;
    var u=unit(c), h=c.canvas.height, y=h-34*u;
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
    var emblem=window.SkillEmblems && window.SkillEmblems[n.id];
    if(emblem) c.drawImage(emblem,16,-14,28,28);
    else if(sheet.naturalWidth) {
      var index=cells[n.id]||0, sw=sheet.naturalWidth/4, sh=sheet.naturalHeight/3;
      c.drawImage(sheet,index%4*sw,Math.floor(index/4)*sh,sw,sh,16,-14,28,28);
    }
    c.shadowColor="#10131c"; c.shadowBlur=3;
    c.fillStyle=n.color; c.fillText(n.name,55,0);
    c.font="bold 14px "+font; c.fillStyle="#ffdd8c"; c.fillText("Lv."+n.level,levelX,0);
    c.restore();
  }
  return {lotus:lotus,skill:skill};
})();
