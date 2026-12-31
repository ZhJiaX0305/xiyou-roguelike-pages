// 高老庄 · 田埂、青石院与晒谷场。All positions are world pixels, independent of the camera.
var VillageArt=(function(){
  "use strict";
  const sprites=[
    [0,0,142,121],[142,0,116,96],[258,0,108,96],[0,121,104,96],
    [233,121,70,54],[174,121,59,62],[303,121,34,51],[104,121,70,64],
    [0,217,50,29],[337,121,34,30],[50,217,24,21],[74,217,26,21]
  ];
  const GRASS=0,LANE=1,STONE=2,GRAIN=3,COURT=4;
  function paint({c,cols,rows,PAD,N,grid,box,put,rnd,int,pick,atlas}){
    const mx=cols*N/2,my=rows*N/2;
    const stamp=(id,x,y,s=1)=>{
      const a=atlas[id],w=Math.round(a.width*s),h=Math.round(a.height*s);
      c.drawImage(a,Math.round(x-w/2),Math.round(y-h),w,h);
    };
    // Tile plan. Two bends in the cart road and two side lanes link six farms.
    const road=x=>my+Math.round(32*Math.sin((x-mx)/103));
    const field=(x,y)=>(
      (x<176&&y>118&&y<339)||(x>855&&y>86&&y<348)||
      (x>280&&x<446&&y>135&&y<291)||(x>654&&x<775&&y>244&&y<307)||
      (x>265&&x<453&&y>593&&y<809)||(x>672&&x<864&&y>556&&y<699)||
      (x>907&&y>606)||(x<132&&y>627));
    function classify(x,y){
      const u=Math.abs(x-mx),v=Math.abs(y-my);
      if(u<161&&v<121&&u+v<246)return COURT;
      if(u<39&&y>28&&y<800||Math.abs(y-road(x))<18)return STONE;
      if(u<62+6*Math.sin(y*.075)||Math.abs(y-road(x))<54||
        Math.abs(u-327-21*Math.cos(y*.015))<36||Math.abs(y-151)<25||Math.abs(y-757)<28)return LANE;
      return field(x,y)?GRAIN:GRASS;
    }
    for(let j=-PAD;j<rows+PAD;j++)for(let i=-PAD;i<cols+PAD;i++)
      grid[j+PAD][i+PAD]=classify(i*N+10,j*N+10);
    const tile=(i,j)=>grid[j+PAD]?.[i+PAD];
    function slab(x,y,w,h,tones){
      const [shade,light,face,wear]=tones;
      box(x+1,y,w-2,h,shade);box(x,y+1,w,h-2,shade);
      box(x+1,y+1,w-2,h-3,face);box(x+2,y+1,w-5,1,light);
      box(x+1,y+2,1,h-5,light);
      for(let k=0;k<6;k++)box(x+2+int(w-8),y+2+int(h-5),1+int(5),1,wear);
      if(rnd()<.28){box(x+w-4,y+h-3,3,1,shade);box(x+w-2,y+h-4,1,1,shade);}
    }
    const greens=['#556134','#606939','#686e3d','#686438'];
    const dirt=['#ab7049','#b5784e','#ba7d51','#b7784a'];
    const wheat=[],ears=[];
    for(let j=-PAD;j<rows+PAD;j++)for(let i=-PAD;i<cols+PAD;i++){
      const x=i*N,y=j*N,t=tile(i,j),grass=t===GRASS,crop=t===GRAIN;
      const palette=grass?greens:dirt;
      const index=Math.round(1.5+.7*Math.sin(x*.039+y*.02)+.72*Math.cos(y*.05));
      box(x,y,N,N,crop?'#84532d':palette[index]);
      for(let k=0;k<13;k++){
        const px=x+int(20),py=y+int(20);
        box(px,py,3+int(9),1+int(3),pick(grass?['#30382b28','#c8b64a2c']:['#69393920','#ffbb6738']));
      }
      if(crop){
        for(let k=0;k<2;k++){
          box(x,y+k*10,N,3,'#613c2a');
          wheat.push([x+int(4)+8,y+10*k+10,.79+rnd()*.15]);
        }
      }
      if(grass){
        for(let k=0;k<16;k++){
          let px=x+int(N),py=y+int(N);
          box(px-2,py,4,1,'#34342677');box(px,py-2,1,2,pick(['#bfb24f','#848538','#94973a']));
          box(px+1,py-2,1,1,'#e5bf5d70');
        }
        if(rnd()<.09)stamp(11,x+9,y+16,.46+rnd()*.46);
      }else if(t===LANE||t===STONE){
        for(let k=0;k<15;k++){
          const px=x+int(N),py=y+int(N);
          box(px,py,1+int(4),1,pick(['#895135','#965338','#eaa453','#d48e52']));
        }
        if(t===STONE&&rnd()<.93){
          const n=16+int(4);
          slab(x+int(2),y+1,n,16+int(4),['#80503f','#d5a675',pick(['#b48a69','#ad8162','#b68b68']),'#93765f88']);
        }
        for(const side of [-1,1]){
          if(tile(i+side,j)===GRASS)for(let k=0;k<10;k++)box(x+(side<0?0:16)+int(4),y+int(N),int(5)+1,2,pick(greens));
          if(tile(i,j+side)===GRASS)for(let k=0;k<8;k++)box(x+int(N),y+(side<0?0:17)+int(4),int(5)+1,2,pick(greens));
        }
      }
    }
    for(const [x,y,s] of wheat.sort((a,b)=>a[1]-b[1])){
      stamp(10,x,y,s);
      if(int(3)===0)ears.push([x*2,y*2-28,rnd()*2]);
    }
    // Soil lips at the edges of furrows. Keep the field walkable.
    for(let j=0;j<rows;j++)for(let i=0;i<cols;i++)if(tile(i,j)===GRAIN){
      const x=i*N,y=(j+1)*N;
      if(tile(i,j+1)!==GRAIN){
        box(x,y+1,N,3,'#663725');box(x,y+1,N,1,'#de9b47');
        for(let k=0;k<7;k++)box(x+int(N),y+int(6),3,1,'#dcb049');
      }
      if(tile(i-1,j)!==GRAIN)box(x-3,y-N,3,N,'#68341980');
    }
    // The threshing court has clipped corners, four open entrances, and a
    // double border of kiln-fired brick with gold corner studs.
    const inset=(x,y)=>Math.min(154-Math.abs(x),111-Math.abs(y),232-Math.abs(x)-Math.abs(y));
    for(let y=-111;y<=114;y++){
      const dx=Math.min(154,232-Math.abs(y));
      box(mx-dx,my+y,dx*2+1,1,y>111?'#633d31':'#745040');
    }
    for(let y=-98;y<98;y+=14){
      for(let x=-142;x<142;){
        const w=Math.min(142-x,20+int(23));
        if(w>7)slab(mx+x,my+y,w,14,['#816050','#c9a87b',pick(['#ae8870','#b48e73','#b38b70','#a88570']),'#83605459']);
        x+=w;
      }
    }
    for(let y=-111;y<=111;y++)for(let x=-154;x<=154;x++){
      const d=inset(x,y);
      if(d<0||d>13)continue;
      const ax=Math.abs(x),ay=Math.abs(y);
      const entry=ax<30||ay<25;
      const grout=entry?(d%5===0):((ax>121&&ay>78?ax:ax>121?ay:ax)%13===0);
      const color=d===0||d===12?'#5a3d35':d===1||d===11?'#e1ad6a':d===2||d===10?'#794c37':
        grout?'#673f32':entry?'#bb8b62':d===5||d===7?'#b17549':'#8c5636';
      box(mx+x,my+y,1,1,color);
    }
    for(const sx of [-1,1])for(const sy of [-1,1]){
      for(const [ax,ay] of [[35,105],[148,30],[118,105],[148,75]]){
        const x=mx+ax*sx,y=my+ay*sy;
        box(x-4,y-4,9,9,'#633d31');box(x-3,y-3,7,7,'#cc8944');box(x-2,y-2,5,4,'#f0bc65');
      }
    }
    // A pair of ears of wheat inlaid in the stone. Low contrast keeps
    // projectile warnings and loot distinct from the floor.
    for(let y=-56;y<=56;y++)for(let x=-74;x<=74;x++){
      const u=Math.abs(x),v=Math.abs(y);
      const d=Math.min(71-u,54-v,Math.round((95-u-v*1.27)*.69));
      if(d>=0&&d<=7)box(mx+x,my+y,1,1,['#785449','#c1986a','#875942','#926047','#996548','#805744','#d1a36e','#785449'][d]);
      if(d>7&&(u+v)%3!==1)box(mx+x,my+y,1,1,'#703e2e24');
    }
    // Curved stems with alternating paired kernels.
    for(const dir of [-1,1]){
      const stem=t=>[mx+dir*Math.round(39*Math.sin(t*2.69)-3),my+Math.round(35-71*t)];
      for(let i=0;i<=100;i++){
        const [x,y]=stem(i/100);
        box(x-2,y-1,5,4,'#784935');box(x-1,y-1,3,2,'#cc8d46');
      }
      for(let k=0;k<8;k++){
        const t=.305+k*.087,[x,y]=stem(t),angle=Math.atan2(105*Math.cos(t*2.69),71);
        for(const side of [-1,1]){
          const a=angle+.89*side;
          for(let q=0;q<12;q++){
            const px=x+dir*Math.round(Math.sin(a)*q),py=y-Math.round(Math.cos(a)*q);
            const r=q>2&&q<9?2:1;
            box(px-r-1,py-r,2*r+3,2*r+2,'#7e4c33');
          }
          for(let q=1;q<11;q++){
            const px=x+dir*Math.round(Math.sin(a)*q),py=y-Math.round(Math.cos(a)*q);
            const r=q>2&&q<8?2:1;
            box(px-r,py-r,2*r,2*r,q<5?'#bd8244':'#d39d54');
          }
        }
      }
    }
    // Clusters around the open lanes. The width of a house matters for
    // collisions, including the enclosed space below the roof.
    function place(id,x,y,k=1){
      const [width,ratio]=[[103,3],[91,3.3],[23,1.35],[24,1.35],[48,2.4],[38,1.6],
        [12,1.4],[42,1.8],[34,2.9],[18,1.7],[0,1],[0,1]][id];
      const r=Math.round(k*atlas[id].width*.48);
      for(let dy=-13;dy<=7;dy++){
        const span=Math.round(r*Math.sqrt(1-((dy+3)/11)**2));
        box(x/2-span-4,y/2+dy,span*2,1,'#3a202b55');
      }
      put(id,x,y,k,width*k,ratio);
    }
    for(const [x,y,k] of [[1100,362,1.12],[222,348,.84],[1910,370,.92],[1858,1542,.94],[319,1510,1.02]]){
      place(x===1100?0:1,x,y,k);
      place(9,x-105*k,y+22,.88);
      stamp(11,(x+80*k)/2,y/2+12,.94);
    }
    for(const obj of [
      [1,658,714,.97],[6,778,753],[9,581,734],[8,473,713],[3,435,644,.92],
      [2,1568,680,1.1],[4,1460,739],[8,1640,726],[9,1710,744,.86],
      [3,614,1168],[5,732,1150],[8,515,1175],[6,813,1164,.93],
      [7,1512,1156],[9,1413,1147],[8,1630,1175],[2,1755,1165,.86],
      [6,906,406,1.1],[6,1294,406,1.1],[3,788,334],[2,1416,345],
      [7,146,626],[8,264,661],[6,343,378],[3,154,1074],[4,334,1160],
      [3,2058,396,.95],[5,1846,673],[6,1970,690],[7,2018,1188],[8,1916,1203],
      [4,822,1477],[6,941,1524],[2,552,1520],[8,670,1530],[8,1374,1456],
      [3,1490,1472],[7,1590,1488,.88],[5,1146,1696,.9],[9,1232,1708,.83]
    ])place(...obj);
    // Patches of flowers and trampled straw at the feet of the larger props.
    for(const [x,y] of [[555,711],[626,745],[802,751],[1525,724],[1620,703],[1663,755],
      [532,1176],[687,1168],[771,1163],[1545,1155],[1654,1185],[1460,1160],
      [781,347],[1292,419],[1807,682],[272,682],[1537,1496],[1836,1558]]){
      stamp(11,x/2,y/2,.88);
      for(let n=0;n<22;n++)box(x/2+int(48)-24,y/2+int(11),2+int(3),1,pick(['#ce9146','#eca744','#f5cd69']));
    }
    // Perimeter orchard and tiled compound wall outside the playable area.
    for(let x=-245;x<2470;x+=102){
      put(pick([3,3,2]),x,-52-int(40),1.3+rnd()*.35);
      put(pick([2,3,3]),x,2004+int(63),1.24+rnd()*.32);
    }
    for(let y=-20;y<958;y+=37)for(const x of [-38,1136]){
      put(pick([2,3,3]),2*x+int(24)-12,2*y,1+rnd()*.5);
      stamp(11,x<0?int(12):1100-int(12),y+8,1.25);
    }
    for(const y of [1,942]){
      box(-120,y-44,1340,44,'#ae7756');
      for(let x=-120;x<1220;x+=40){
        box(x,y-43,39,35,'#d9a670');box(x,y-8,40,8,'#78503e');
        box(x+1,y-7,38,4,'#977157');box(x,y-42,3,35,'#813b2a');
        for(let k=0;k<40;k+=5){
          box(x+k,y-58,5,18,'#202331');box(x+k,y-57,4,14,'#385052');
          box(x+k,y-57,2,12,'#62807a');box(x+k,y-43,4,2,'#9f8252');
        }
        if(x%120===0)stamp(11,x,y+7,1.1);
      }
      for(const x of [206,1100,1998])if(y!==1||x!==1100)put(0,x,y===1?22:2046,1.09);
    }
    // Dappled sunset, fixed to the world along with the shadows.
    for(let x=-400;x<1250;x+=210+int(170)){
      const beam=c.createLinearGradient(x,0,x+195,98);
      beam.addColorStop(0,'#ffde8800');beam.addColorStop(.32,'#ffcc601e');
      beam.addColorStop(.43,'#ffcc600a');beam.addColorStop(.72,'#ffcc601e');
      beam.addColorStop(1,'#ffde8800');c.fillStyle=beam;
      c.fillRect(-PAD*N,-PAD*N,(cols+2*PAD)*N,(rows+2*PAD)*N);
    }
    c.fillStyle='#49223a20';c.fillRect(-PAD*N,-PAD*N,(cols+2*PAD)*N,(rows+2*PAD)*N);
    return ears;
  }
  function animate(s,c,ears,quiet){
    if(quiet)return;
    c.fillStyle='#ffed87';
    for(const [u,v,phase] of ears){
      const x=u-s.camera.x,y=v-s.camera.y;
      if(x<-12||y<-6||x>c.canvas.width+12||y>c.canvas.height+6)continue;
      const t=Math.sin(s.time*2-u*.025-v*.008+phase);
      if(t<.65)continue;
      c.globalAlpha=(t-.65)*1.6;
      c.fillRect(x-4,y,6,2);c.fillRect(x+2,y-2,4,2);
    }
    c.globalAlpha=1;
  }
  function accent(s,c,obj,x,y,quiet){
    if(obj.id!==6&&obj.id!==0)return;
    const pulse=quiet?1:1+.06*Math.sin(s.time*3+obj.x);
    for(const dx of obj.id===6?[.17]:[-.287,.287]){
      const xx=x+obj.w*dx,yy=y-obj.h*(obj.id===6?.582:.438),r=48*pulse;
      const g=c.createRadialGradient(xx,yy,0,xx,yy,r);
      g.addColorStop(0,'#ffe3758c');g.addColorStop(1,'#ff751300');
      c.fillStyle=g;c.fillRect(xx-r,yy-r,2*r,2*r);
    }
  }
  // Boss telegraphs are drawn on the ground. Fade only scenery that can
  // cover the sweep or one of the three rake lanes.
  function coversWarning(s,obj){
    if(!s.bossEffects?.length)return false;
    const r=Math.hypot(obj.w,obj.h)/2;
    return s.bossEffects.some(fx=>{
      if(!(fx.warning>0))return false;
      const x=obj.x-fx.x,y=obj.y-obj.h/2-fx.y;
      if(fx.kind==='rakeSweep'){
        const d=Math.hypot(x,y);
        if(d<=r)return true;
        return d<=fx.radius+r && (x*Math.cos(fx.angle)+y*Math.sin(fx.angle))/d>=Math.cos(fx.arc/2+Math.asin(r/d));
      }
      if(fx.kind==='rakeCast')for(let lane=-1;lane<=1;lane++){
        const a=fx.angle+lane*.30,along=x*Math.cos(a)+y*Math.sin(a);
        if(along>=-r&&along<=fx.length+r&&Math.abs(y*Math.cos(a)-x*Math.sin(a))<=r+fx.width/2)return true;
      }
      return false;
    });
  }
  function guardian(c,s,e,quiet){
    // Light stays behind the silhouette. Leave the rake warning lanes clear.
    const phase=MountainArt.phase(e);
    c.save();c.translate(0,-78);
    if(e.bossDeath)c.globalAlpha*=Math.max(0,1-e.deathTime/e.deathDuration);
    const r=110+(quiet?0:Math.sin(s.time*3)*4);
    const g=c.createRadialGradient(0,0,18,0,0,r);
    g.addColorStop(0,['','#ffb73999','#ff783eaa','#ff342faa'][phase]);
    g.addColorStop(1,'#ff582100');c.fillStyle=g;c.fillRect(-r,-r,2*r,2*r);
    c.restore();
  }
  const map=createTileWorld({sprites,paint,animate,accent,coversWarning,seedStart:3097,
    landmark:o=>o.id===0?"north":o.id===1?"house":null,
    masonry:["#482c2c","#965740","#da975b","#3d5656","#fbc76e"],
    backdrop:'#8b5c40',bossTint:'#41122a24',shadow:'#26182491'});
  return Object.assign({guardian},map);
})();
