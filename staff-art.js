// Common Tang Sanzang basic attack for the campaign and the Wuxing trial.
// All coordinates are local to the existing player sprite, before depth scaling.
var StaffArt = (function(){
  "use strict";
  const sat=x=>Math.max(0,Math.min(1,x));
  function path(c,pts,fill,line,w=1){
    c.beginPath();
    for(let i=0;i<pts.length;i+=2) i?c.lineTo(pts[i],pts[i+1]):c.moveTo(pts[0],pts[1]);
    if(fill){c.closePath();c.fillStyle=fill;c.fill();}
    if(line){c.lineWidth=w;c.strokeStyle=line;c.stroke();}
  }
  function light(c,x,y,r,color){
    const g=c.createRadialGradient(x,y,0,x,y,r);g.addColorStop(0,color);g.addColorStop(1,color.slice(0,7)+"00");
    c.fillStyle=g;c.fillRect(x-r,y-r,r*2,r*2);
  }
  // Work in the original sheet's pixel coordinates. Trim each planted pose at
  // the cuff so the staff baked into the walk cycle never shows behind the swing.
  const castBodies=[
    {x:196,top:0,y:-69,h:320,flip:-1,edge:[65,0,119,0,138,36,138,56,154,84,158,139,148,165,153,181,155,208,144,240,140,255,137,320,300,320,300,0]},
    {x:165,top:325,y:-65,h:300,flip:1,edge:[68,325,221,325,221,356,204,389,203,452,211,478,207,512,202,527,215,562,215,625,68,625]},
    {x:181,top:628,y:-68,h:320,flip:1,edge:[72,628,237,628,237,678,219,710,217,758,226,800,216,808,223,839,232,875,238,948,72,948]},
    // The left profile has its own robe and beads on the near side.
    {x:201,top:952,y:-63,h:300,flip:-1,edge:[155,952,310,952,310,1252,157,1252,157,1150,151,1122,159,1102,165,1080,158,1067,158,1010,149,985]}
  ];
  // The lower robe and boots belong to locomotion, never to the swing.
  // Clip out the vertical staff painted into the walk sheet. On the side
  // views the leading boot crosses in front of the shaft on frames 1 and 3.
  const waist=-15;
  function lowerBody(c,p,frame){
    const facing=p.facing||0;
    const left=facing===3,side=left||facing===1;
    const step=side&&p.moving&&(p.frame&1);
    const limit=left?11:10;
    const toe=step?(left?1:-2):16;
    c.save();
    if(left||facing===0)c.scale(-1,1);
    if(facing===0)path(c,[-28,17,-28,-22,-17,-22,-10,-18,12,-17,15,-13,15,17]);
    // Keep the moving hem. Cut along the robe seam, above the feet and
    // inside the resting sleeve printed on the walk sheet.
    else if(facing===2)path(c,[-27,-22,8,-20,10,-14,12,-6,13,0,14,17,-27,17]);
    else path(c,[-27,-21,8,-17,limit,-13,limit,-8,12,-6,14,-3,14,toe,24,toe+3,24,17,-27,17]);
    c.clip();
    if(left||facing===0)c.scale(-1,1);
    frame(p,true);
    c.restore();
  }
  function torso(c,sheet,q){
    const r=castBodies[q.row===1 && q.side<0?3:q.row];
    c.save();
    path(c,[-32,-80,32,-80,32,-26,18,-18,12,waist+2,0,waist+5,-12,waist+2,-20,-19,-32,-24]);c.clip();
    // Lean around the waist. The walk layer has already been drawn, so
    // neither this transform nor the attack direction moves a planted foot.
    c.translate(0,waist);
    c.rotate((q.row===1?.085:.035)*q.power-.045*q.lift);
    c.scale(1,1-.046*q.power+.016*q.lift);
    c.translate(0,-waist);
    c.scale(r.flip,1);c.translate(0,r.y);c.scale(.25,84/320);c.translate(-r.x,-r.top);
    path(c,r.edge);c.clip();
    c.drawImage(sheet,r.x-120,r.top,240,r.h,r.x-120,r.top,240,r.h);
    c.restore();
  }
  const smooth=x=>{x=sat(x);return x*x*(3-2*x)};
  // Positive X always points towards the weapon. The rear stroke lifts up,
  // the side stroke sweeps out, and a frontal stroke comes down across the robe.
  function swingPose(a,age){
    const dx=Math.cos(a.angle),dy=Math.sin(a.angle);
    const profile=a.riding&&DragonHorse.profile(dx,dy),downCut=profile&&dy>.68;
    const row=profile?1:dy>.68?0:dy<-.68?2:1;
    // Keep the right hand on the near side only when facing right.
    const side=row===0?-1:row===2?1:dx<0?-1:1;
    const aim=dx*side;
    const t=age/a.duration,load=smooth((t+.25)/.25),cut=smooth(t/(downCut ? .2 : .24));
    const recover=smooth((t-.34)/.66),power=cut*(1-recover),lift=load*(1-cut);
    // Cast beside the bridle, keeping the right wrist outside the horse's ears.
    const mounted=a.riding&&row===0,far=profile&&dx<0;
    const end=mounted?Math.PI-.1-aim*.4:row===0?Math.PI+.14-aim:
      row===2?Math.asin(aim)-.22:Math.PI/2+Math.asin(dy)+(downCut ? .16 : .09);
    const cock=row===2?1.18:row===0?.45:-.22;
    const angle=cock*lift+end*power;
    const wristShift=row===0&&!mounted?9*Math.max(0,aim)*power:0;
    const hx=[19,17,18][row]+[4,3,3][row]*lift+[mounted?10:-14,downCut?14:9,-1][row]*power+wristShift;
    // Clear the mane with the far wrist and slide the grip back for low cuts.
    const rise=far?14-8*Math.max(0,dy):0;
    const hy=[-20,-22,-22][row]-[8,7,3][row]*lift+[mounted?3:6,dy*6-1-rise,-8][row]*power;
    const reach=34+power*(row===0?1:far?8+11*smooth(1+dy*1.5):downCut?14:8);
    return {side,row,angle,hx,hy,reach,power,lift,wristShift,t,mounted,
      x:hx+Math.sin(angle)*reach,y:hy-Math.cos(angle)*reach};
  }
  function swingTrail(c,a,q,ornaments,mount){
    const fade=smooth(q.t/.18)*(1-smooth((q.t-.27)/.23));
    if(!fade)return;
    // Sample the same moving hand and finial as the sprite, including sliding grip.
    const points=[];
    for(let i=0;i<=12;i++){
      const t=Math.min(q.t,.28)-(.28*(1-i/12))*(1-smooth((q.t-.26)/.26));
      const p=swingPose(a,Math.max(0,t)*a.duration);
      points.push(p);
    }
    c.save();c.globalAlpha*=fade;
    for(const [offset,width,color] of [[0,10,'#ffad354f'],[1,3,'#ffda69'],[2,1.4,'#fffbd1'],[-8,1.2,'#fff0a8be']]){
      const line=[];
      for(const sign of [1,-1])for(let i=0;i<=12;i++){
        const j=sign===1?i:12-i,p=points[j],r=offset+sign*width*j/12;
        line.push(p.x+r*Math.sin(p.angle),p.y-r*Math.cos(p.angle));
      }
      path(c,line,color);
    }
    if(ornaments&&mount)ornaments(c,points,mount.id);
    c.restore();
  }
  function weapon(c,sheet,q,heavy){
    const {hx,hy,angle,reach,t}=q;
    c.save();c.translate(hx,hy);c.rotate(angle);
    // Foreshorten the butt as the staff turns down.
    let end=65-reach-Math.min(16,64-reach)*smooth((angle-1.85)/.85);
    if(q.mounted)end=Math.min(end,Math.max(7,(hx-17)/Math.max(.01,Math.sin(angle))));
    c.drawImage(sheet,224,506,17,80,-2.15,-reach+23,4.3,end+reach-26);
    c.drawImage(sheet,222,587,21,26,-2.65,end-6,5.3,6.5);
    c.save();c.translate(0,-reach);
    path(c,[-3,-1,10,-1,10,30,-8,30,-8,11,-3,5]);c.clip();
    c.drawImage(sheet,204,351,66,116,-7.55,0,17,29.9);
    c.restore();
    const fire=smooth(t/.17)*(1-smooth((t-.23)/.22));
    if(fire){
      c.save();c.globalAlpha*=fire;
      light(c,0,-reach+5,heavy?25:18,'#ffbd3cc9');
      path(c,[0,-reach-6,1.6,-reach,7,-reach+2,1.6,-reach+3,0,-reach+10,-1.6,-reach+3,-7,-reach+2,-1.6,-reach],"#fffbc4");
      c.restore();
    }
    c.restore();
  }
  // In the front view the shoulder sits under the white crown ribbon.
  // Keep the upper arm attached to the collar when the hand crosses the sash.
  function frontShoulder(c,q){
    path(c,[10,-20,17,-19,16,-12,14,-7,12,-6,10,-14],"#ab322a","#361923",1.3);
    const rise=2*q.lift-q.power;
    c.save();c.translate(0,-rise);c.lineJoin="round";
    path(c,[6,-30,11,-30,15,-28,17,-25,18,-21,17,-16,11,-14,6,-18],
      "#822032","#30131c",1.6);
    path(c,[8,-29,11,-29,15,-27,16,-24,15,-21,11,-22],"#be3932");
    path(c,[10,-29,14,-27,16,-24,16,-22,12,-26,10,-26],"#f8bf56");
    path(c,[12,-19,17,-23,17,-21,14,-17],"#d68136");
    c.restore();
  }
  // The elbow stays out as the wrist sweeps across the chest. Corresponding
  // points trace the sleeve clockwise so the cuff never folds inside out.
  const lowered=[10,-22,14,-25,17,-24,20,-22,20,-16,19,-12,16,-10,13,-12,11,-16];
  const raised= [11,-24,15,-27,18,-28,23,-30,24,-25,23,-20,20,-17,16,-15,12,-18];
  const folded= [ 5,-17,10,-20,14,-23,18,-21,18,-16,16,-13,12,-11, 7,-10, 5,-11];
  const extended=[11,-23,15,-25,20,-23,28,-21,29,-16,26,-11,21,-10,16,-12,12,-16];
  function frontSleeve(c,q){
    const {lift,power,wristShift}=q;
    const finish=q.mounted?extended:folded;
    const outline=lowered.map((v,i)=>{
      const shift=i===0||i===16?wristShift:i===2||i===14?wristShift*.65:0;
      return v+(raised[i]-v)*lift+(finish[i]-v)*power+shift;
    });
    const [x0,y0,x1,y1,x2,y2,x3,y3,x4,y4,x5,y5,x6,y6,x7,y7]=outline;
    c.save();c.lineJoin="round";
    path(c,outline,"#cc9b70","#361923",1.4);
    path(c,[x0+1,y0+.5,x1,y1+1,x2,y2+1,x3-1,y3+1,x4-1,y4-1,
      x5-1,y5-2,x6,y6-2,x7+1,y7-2],"#ffedca");
    path(c,[x1,y1+1.5,x2,y2+1,x3-2,y3+1.5,x2-1,y2+4],"#fffbea");
    c.restore();
  }
  // Facing right, the staff arm is closest to the camera. The raised
  // elbow overlaps the chest even in the gap between two strikes.
  function nearSleeve(c,hx,hy,lift,power){
    const elbow=4+6*power, y=-15-4*lift-2*power;
    const hem=hy+13-5*lift-6*power;
    c.save();c.lineJoin="round";
    path(c,[-2,-23,1,-28,4,-27,elbow+2,y-7,hx-3,hy-3,hx-2,hy+1,hx-2,hem-1,
      hx-5,hem,elbow,y+3,elbow-3,y+2,-2,-19],"#bd875f","#321820",1.35);
    path(c,[-1,-23,1,-27,3,-26,elbow+1,y-6,hx-3,hy-2,hx-3,hem-3,
      hx-5,hem-2,elbow,y+1,elbow-2,y],"#ffebc4");
    path(c,[elbow,y-5,hx-4,hy-1,hx-4,hy+2,elbow+2,y-2],"#fff9df");
    path(c,[elbow,y-5,elbow+2,y-1,elbow-1,y-3],"#d8a36e");
    path(c,[hx-5,hy+2,hx-4,hem-2,hx-6,hem-3],"#e3b281");
    c.restore();
  }
  function walkSleeve(c,step){
    nearSleeve(c,[17,17.75,17.5,17.75][step],step%2?-21:-22,0,0);
  }
  function farSleeve(c,q){
    const {hx,hy,power}=q;
    const y=-24+power*(hy+23)*.35;
    c.save();c.lineJoin="round";
    path(c,[5,y-2,hx-2,hy-3,hx+1,hy+3,hx-2,hy+10-2*power,6,y+9],
      "#bd8c61","#331824",1.35);
    path(c,[6,y-1,hx-2,hy-2,hx-1,hy+2,hx-3,hy+6,7,y+5],"#ffeac5");
    path(c,[10,y+4,hx-4,hy+4,hx-5,hy+6],"#e4b983");
    c.restore();
  }
  function rearSleeve(c,q){
    const {hx,hy,power}=q;
    // Lift the elbow with the hand. Only one cuff should clear the robe.
    const ex=14+3*power,ey=-14-7*power;
    c.save();c.lineJoin="round";
    path(c,[9,-23,13,-25,hx-2,hy-3,hx+2,hy+1,ex+2,ey,ex-2,ey+2,11,-16],
      "#c19470","#361923",1.4);
    path(c,[10,-22,13,-24,hx-2,hy-2,hx+1,hy,ex+1,ey-2,ex-1,ey,12,-17],"#ffedca");
    c.restore();
  }
  function grip(c,sheet,q){
    c.drawImage(sheet,218,475,30,30,q.hx-4,q.hy-4,8,8);
  }
  function cast(c,sheet,a,age,p,frame,ornaments,mount,horseBase){
    const q=swingPose(a,age);
    const farArm=q.row===1 && q.side<0;
    if(!farArm)horseBase?.();
    c.save();c.scale(q.side,1);
    swingTrail(c,a,q,ornaments,mount);
    if(q.row===2 || farArm)weapon(c,sheet,q,p.skills.heavy);
    if(farArm){
      farSleeve(c,q);
      grip(c,sheet,q);
    }
    c.restore();
    if(farArm)horseBase?.();
    if(frame)lowerBody(c,p,frame);
    c.save();c.scale(q.side,1);
    if(q.row===0)frontShoulder(c,q);
    torso(c,sheet,q);
    path(c,[-12,-14,-5,-12,4,-13,12,-16,12,-13,4,-10,-5,-9,-12,-12],"#93252a","#461b20",.85);
    path(c,[-11,-13,-5,-11,4,-12,11,-15],null,"#eba64b",.9);
    if(q.row===0)frontSleeve(c,q);
    if(!farArm){
      if(q.row!==2)weapon(c,sheet,q,p.skills.heavy);
      if(q.row===1)nearSleeve(c,q.hx,q.hy,q.lift,q.power);
      if(q.row===2)rearSleeve(c,q);
      grip(c,sheet,q);
    }
    c.restore();
  }

  // Return false when the normal walk, dash or victory pose should be drawn.
  function draw(s,c,sheet,quiet,frame){
    const p=s.player,a=p.windup||p.strike;
    if(!a||quiet||s.dash||s.bossDefeated||!sheet.complete||!sheet.naturalWidth)return false;
    const age=s.time-a.time;
    if(age>=a.duration&&(p.moving||age>=.68))return false;
    cast(c,sheet,a,age,p,frame);
    return true;
  }
  // Keep the rider seated. Only the torso and staff turn to aim at enemies.
  function rider(s,c,sheet,facing,quiet,ornaments,horseBase){
    const p=s.player,attack=p.windup||p.strike;
    if(!quiet&&!s.dash&&attack&&s.time-attack.time<attack.duration){
      cast(c,sheet,attack,s.time-attack.time,p,null,ornaments,s.mount,horseBase);
    }else{
      cast(c,sheet,{angle:[Math.PI/2,0,-Math.PI/2,Math.PI][facing],duration:1},1,p,null,null,s.mount,horseBase);
    }
  }
  function bead(c,x,y,b,quiet,time,scale){
    // Ease the first few visible pixels out of the staff tip. Simulation,
    // contact and ricochet positions remain in world coordinates.
    if(!quiet&&b.cast&&!b.hitEnemies.length){
      const a=b.cast,t=time-a.time,release=a.duration*.19;
      if(t<release)return;
      const weight=1-sat((t-release)/(.115*9/b.speed));
      if(weight){
        const tip=swingPose(a,release);
        const height=a.riding ? .84 : 1;
        x+=(tip.x*tip.side*height*scale-b.vx*b.speed*60*(release+a.step))*weight;
        y+=((tip.y*height-(a.riding?29:0))*scale+22-b.vy*b.speed*60*(release+a.step))*weight;
      }
    }
    c.save();c.translate(x,y-22);c.rotate(Math.atan2(b.vy,b.vx));
    if(!quiet){
      path(c,[-35,-2,-5,-6,5,0,-4,6,-26,4,-17,1],"#ff9e25b5");
      path(c,[-24,0,0,-4,2,3],"#ffeda0");
    }
    light(c,0,0,22,"#ffc23bc0");
    c.fillStyle="#9f3923";c.fillRect(-7,-4,14,9);c.fillRect(-5,-7,10,14);
    c.fillStyle="#ffd344";c.fillRect(-6,-3,12,7);c.fillRect(-4,-6,8,12);
    c.fillStyle="#fffde2";c.fillRect(-2,-4,6,6);c.restore();
  }
  return {draw,bead,walkSleeve,rider};
})();
