// Shared sprite pivots, four-way gait, cast, hit and death animation for later chapters.
function campaignArt(s,api){
    "use strict";
    const {canvas,ctx,quiet}=api, camera=s.camera, tau=Math.PI*2;
    function ring(x,y,r,ink,width=2,from=0,to=tau){
      ctx.beginPath();ctx.arc(x,y,r,from,to);
      ctx.strokeStyle=ink;ctx.lineWidth=width;ctx.stroke();
    }
    function disc(x,y,w,h,ink){
      ctx.fillStyle=ink;ctx.beginPath();ctx.ellipse(x,y,w,h,0,0,tau);ctx.fill();
    }
    function path(points,ink,width){
      ctx.beginPath();ctx.moveTo(points[0],points[1]);
      for(let i=2;i<points.length;i+=2)ctx.lineTo(points[i],points[i+1]);
      if(width){ctx.strokeStyle=ink;ctx.lineWidth=width;ctx.stroke();}
      else{ctx.closePath();ctx.fillStyle=ink;ctx.fill();}
    }
    function spark(x,y,size,ink){
      ctx.fillStyle=ink;ctx.fillRect(x-size,y-1,size*2,3);ctx.fillRect(x-1,y-size,3,size*2);
      ctx.fillStyle="#fff9db";ctx.fillRect(x-2,y-2,4,4);
    }
    function flame(x,y,h){
      ctx.save();ctx.translate(x,y);ctx.scale(h/50,h/50);
      path([-15,0,-19,-14,-11,-10,-7,-33,-2,-25,5,-50,11,-25,9,-16,17,-23,16,-7,11,0],"#ed3916");
      path([-10,0,-12,-9,-6,-5,3,-34,8,-10,12,-14,10,0],"#ffac27");
      path([-5,0,2,-18,5,0],"#fff8a3");
      ctx.restore();
    }
    function seal(q,r,progress,ink){
      disc(q.x,q.y,r,r,ink+"33");
      ring(q.x,q.y,r,ink,3);
      ring(q.x,q.y,r-6,"#fff6ca",3,-tau/4,tau*(progress-.25));
    }
    function sprite(e,img,poses,height,color){
      const x=Math.round(e.x-camera.x),y=Math.round(e.y-camera.y);
      const margin=e.boss?195:150;
      if(x< -margin||x>canvas.width+margin||y< -40||y>canvas.height+(e.boss?300:230))return;
      const dead=e.bossDeath||e.mobDeath,scale=api.scale(e.y);
      if(e.boss && s.chapter===18 && s.challenge?.special) height*=1.2;
      const step=e.moving&&!dead&&!quiet?(e.walkDistance||0)/(e.boss?22:15):0;
      const fx=s.bossEffects?.[0];
      const dir=e.boss && typeof BossDirections!=="undefined" ? BossDirections.facing(e,fx) : e.facing||0;
      const side=dir%2;
      // Side steps for live minions come from MobDirections. Death and
      // loading use the planted pose on the original sheet.
      const frame=side?(e.boss?Math.floor(step)%2:0):dir===2?3:2;
      const [u,v,w,h,pivot]=poses[frame];
      const k=height/h,dx=Math.round((u-pivot)*k),dw=Math.round(w*k);
      const attack=e.action==="attack"&&e.actionRemaining>0;
      ctx.save();ctx.translate(x,y);ctx.scale(scale,scale);
      const fall=dead?e.deathTime/e.deathDuration:0;
      ctx.globalAlpha=1-fall;
      disc(0,1,e.boss?48:18,e.boss?11:5,"#130c20a6");
      if(e.cast){
        const charge=1-e.cast.remaining/e.cast.duration;
        disc(0,0,59,13,color+"5e");
        for(let i=0;i<10;i++){
          const a=tau*i/10+(quiet?0:s.time*3);
          spark(Math.cos(a)*56,-15-charge*85+12*Math.sin(a),6,color);
        }
      }
      if(!e.boss && !dead && typeof MobDirections!=="undefined" &&
          MobDirections.draw(e,ctx,height,quiet)){
        ctx.restore();
        api.health(x,y-(height+5)*scale,34*scale,e.hp/e.maxHp,"#75d3a5");
        return;
      }
      if(e.boss && !dead && typeof BossDirections!=="undefined" &&
          BossDirections.draw(e,ctx,height,quiet,fx)){
        if(e.hit>.09&&!quiet)spark(-10,-height*.5,10,"#ffe29a");
        ctx.restore();return;
      }
      if(dir===1)ctx.scale(-1,1);
      if(dead){ctx.rotate(-fall*.65);ctx.translate(0,fall*height*.35);}
      if(!quiet){
        if(attack&&!e.boss){
          const push=9*Math.sin(Math.PI*e.actionRemaining/e.actionDuration);
          ctx.translate(side?-push:0,side?0:dir===2?-push:push);ctx.rotate(side?-.11:0);
        }
        if(!e.boss&&e.hit>.09)ctx.translate(2,0);
      }
      if(img.naturalWidth){
        if(step && !side && !e.boss){
          const mid=pivot-u,cut=Math.round(h*.78),top=Math.round(cut*k);
          const stride=Math.sin(step*Math.PI)*4;
          ctx.drawImage(img,u,v,w,cut,dx,-height,dw,top);
          for(const sign of [-1,1]){
            const left=sign<0,lift=Math.round(Math.max(0,sign*stride));
            ctx.drawImage(img,left?u:pivot,v+cut,left?mid:w-mid,h-cut,
              left?dx:0,-height+top,left?-dx:dw+dx,height-top-lift);
          }
        }else ctx.drawImage(img,u,v,w,h,dx,-height,dw,height);
      }
      if(!dead&&e.hit>.09&&!quiet)spark(-10,-height*.5,10,"#ffe29a");
      ctx.restore();
      if(!dead&&!e.boss)api.health(x,y-(height+5)*scale,34*scale,e.hp/e.maxHp,"#75d3a5");
    }
    return {ring,disc,path,spark,flame,seal,sprite};
}
