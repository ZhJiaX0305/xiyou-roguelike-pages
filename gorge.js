// 鹰愁涧 · a raised dragon court, four pools and a continuous stone promenade.
var GorgeArt = (function(){
  "use strict";
  const TAU=Math.PI*2;
  const tide = ["#6adfdc","#78e6ff","#d2b9ff"];
  function glow(c,x,y,r,color){
    const g=c.createRadialGradient(x,y,0,x,y,r);
    g.addColorStop(0,color);g.addColorStop(1,color.slice(0,7)+"00");
    c.fillStyle=g;c.fillRect(x-r,y-r,2*r,2*r);
  }
  function arc(c,x,y,r,col,width=1,a=0,b=TAU){
    c.beginPath();c.arc(x,y,r,a,b);c.strokeStyle=col;c.lineWidth=width;c.stroke();
  }
  const sprites=[
    [145,0,98,94],[128,119,64,58],[87,119,41,71],[244,119,34,46],
    [324,119,34,27],[358,119,27,27],[278,119,46,34],[192,119,52,53],
    [0,0,145,119],[0,201,20,20],[243,0,93,93],[0,119,87,82]
  ];
  const POOL=0,PATH=1,SUNKEN=3,BANK=4;
  const rx=147,ry=108;
  const inside=(x,y)=>(x/rx)**2+(y/ry)**2<=1;
  // Tile centres are measured from the court. Only the water texture varies
  // randomly. The route is identical before and after decoding the atlas.
  function material(x,y){
    const a=Math.abs(x),b=Math.abs(y);
    if(a>27||b>22)return BANK;
    const ring=Math.hypot(x,y*1.25);
    const edge=Math.min(27-a,22-b);
    const pool=a<=16+Math.round(1.4*Math.sin(y*.47)) && b<=12+Math.round(Math.cos(x*.57)) &&
      a>=4 && b>=4 && ring>=8.7 && a+b<=25;
    const shore=edge<2+Math.round(Math.sin(.36*x+.52*y)) && a>4 && b>3;
    if(!pool&&!shore)return PATH;
    return (a*13+b*7+x*y)%9===0 ? SUNKEN : POOL;
  }
  function water(data,x,y){
    const {mx,my,grid,N,PAD,banks}=data;
    if(inside(x/2-mx,y/2-my))return false;
    for(const [bx,by,w,h] of banks)if(Math.abs(x-bx)<w && ((x-bx)/w)**2+((y-by)/h)**2<1)return false;
    const row=grid[Math.floor(y/(N*2))+PAD];
    if(!row)return false;
    const tile=row[Math.floor(x/(N*2))+PAD];
    return tile===POOL||tile===SUNKEN;
  }
  function paint({cols,rows,PAD,N,c,cx,cy,ground,grid,atlas,rnd,pick,int,box,put}){
    const mx=cx*N,my=cy*N,glints=[],lights=[];
    const data={mx,my,grid,N,PAD,glints,lights,banks:[]};
    function mark(id,x,y,k=1){
      const a=atlas[id],w=Math.round(a.width*k),h=Math.round(a.height*k);
      c.drawImage(a,Math.round(x-w*.5),Math.round(y-h*.5),w,h);
    }
    for(let j=-PAD;j<rows+PAD;j++)for(let i=-PAD;i<cols+PAD;i++)
      grid[j+PAD][i+PAD]=material(i+.5-cx,j+.5-cy);
    // Pixel clusters of different depths and reflections straddle tile seams.
    const blue=['#102e51','#103655','#103b5c','#0d4263','#0e4b69','#125570','#15617a'];
    box(-PAD*N,-PAD*N,ground.width,ground.height,blue[0]);
    for(let y=-40;y<rows*N+40;y+=4){
      const swell=Math.sin(y*.034)*.84+Math.sin(y*.093)*.38;
      for(let x=-50;x<cols*N+44;x+=10){
        const v=3+swell+1.12*Math.cos(x*.023+y*.019)+.79*Math.sin(x*.053-y*.034)+rnd()*.78;
        const ix=Math.max(0,Math.min(6,Math.floor(v)));
        box(x-int(6),y,17,4,blue[ix]);
        box(x+int(6),y-1,4+int(12),1,blue[ix]);
        if(rnd()<.36)box(x,y+1,3+int(9),1,pick(['#2da8b638','#061e4d55']));
      }
    }
    for(let n=0;n<800;n++){
      let x=int(cols*N),y=int(rows*N);
      for(let k=0;k<3+int(6);k++){
        box(x,y,3+int(8),1,pick(['#2986a081','#4edcd553','#072d5375']));
        x+=int(10)-3;y+=int(3)-1;
      }
    }
    // Dry flagstones have a light bevel and broken corners. Drowned stones
    // are smaller, tinted blue and remain part of the water for footfalls.
    function flag(x,y,w,h,submerged){
      const edge=1+int(3),base=pick(['#426381','#3e627e','#436783','#456885','#395b7b']);
      const cut=1+int(3);
      for(let r=0;r<h;r++){
        const l=Math.max(0,edge-r,r-h+cut),b=Math.max(0,cut-r,r-h+edge);
        box(x+l,y+r,w-l-b-1,1,r===0?'#6492a8':r>=h-2?'#213e60':base);
        if(r<h-2)box(x+l,y+r,1,1,'#80bdd261');
      }
      for(let k=0;k<14;k++){
        const px=x+3+int(w-9),py=y+2+int(h-6);
        box(px,py,1+int(5),1,pick(['#b1e4ed23','#141e4733','#38457255']));
      }
      if(rnd()<.42){
        let px=x+6+int(w-11);
        for(let a=2;a<7;a++){
          box(px,y+h-a,2,1,'#243f5f');px+=pick([-1,-1,0,1]);
        }
      }
      if(submerged)box(x,y,w,h,'#00647c4e');
    }
    for(let j=0;j<rows;j++)for(let i=0;i<cols;i++){
      const kind=grid[j+PAD][i+PAD],x=i*N,y=j*N;
      if(kind===SUNKEN){
        c.globalAlpha=.65;flag(x+int(4),y+int(4),N-3,N-4,true);c.globalAlpha=1;
      }else if(kind===PATH){
        box(x,y+1,N,N,'#132e4e');
        flag(x,y,N,N,false);
        if((i%6===3&&j%6===4)||((i===27||j===22)&&(i+j)%5===0))mark(9,x+10,y+10);
        // Capped edges and brass anchors distinguish the causeways from the pool.
        for(const sign of [-1,1]){
          for(const vertical of [false,true]){
            const side=grid[j+PAD+(vertical?0:sign)][i+PAD+(vertical?sign:0)];
            if(side!==POOL&&side!==SUNKEN)continue;
            const strip=(a,b,w,h,ink)=>vertical?box(x+b,y+a,h,w,ink):box(x+a,y+b,w,h,ink);
            const e=sign>0?N-4:0;
            strip(0,e,N,4,'#152d44');strip(0,e+1,N,2,'#6599a5');
            strip(0,e+1,N-2,1,'#96c7c6');
            if((i+j)%3===0){strip(8,e-1,5,6,'#223847');strip(9,e,3,4,'#dfb36e');strip(9,e,2,1,'#ffe4a7');}
          }
        }
        if(grid[j+PAD+1][i+PAD]===POOL)box(x+4,y+N+2,7+int(9),1,'#68d4cf98');
      }
    }
    // The circular platform is edged with double bands of glazed stone and
    // twelve brass studs. All cuts are stepped in whole native pixels.
    for(let y=-ry;y<=ry;y++){
      const span=Math.floor(rx*Math.sqrt(1-y*y/(ry*ry)));
      box(mx-span,my+y+5,2*span+1,2,'#112945');
      box(mx-span,my+y+2,2*span+1,2,'#1a425f');
      box(mx-span,my+y,2*span+1,1,'#203c59');
    }
    c.save();c.beginPath();c.ellipse(mx,my,rx,ry,0,0,TAU);c.clip();
    for(let y=-100;y<100;y+=20){
      const offset=y%40===0?-140:-160;
      for(let x=offset;x<135;x+=40){
        if(Math.hypot(x+20,(y+10)*rx/ry)<rx-6)flag(mx+x,my+y,40,20,false);
      }
    }
    c.restore();
    for(let y=-ry-4;y<=ry+4;y++)for(let x=-rx-10;x<=rx+10;x++){
      const r=Math.hypot(x,y*rx/ry);
      if(r>rx+4||r<rx-22)continue;
      const a=Math.atan2(y*rx/ry,x),edge=Math.abs(Math.sin(24*a));
      let col;
      if(r>rx)col=r<rx+2?'#15334f':'#387fa3';
      else if(r>rx-2)col='#7cbabf';
      else if(r>rx-5||r<rx-20)col='#102c46';
      else if(r<rx-18)col='#78b6b2';
      else if(edge<.15)col='#12334b';
      else if(r>rx-8||r<rx-15)col='#286578';
      else col=edge>.76?'#4c9c9e':'#31848b';
      box(mx+x,my+y,1,1,col);
    }
    for(let i=0;i<12;i++){
      const a=TAU*(i+.5)/12,x=mx+Math.round((rx-11)*Math.cos(a)),y=my+Math.round((ry-8)*Math.sin(a));
      box(x-4,y-3,9,7,'#122b42');box(x-3,y-2,7,5,'#b68043');box(x-2,y-2,4,2,'#f2ce8e');
    }
    for(const sign of [-1,1]){
      for(let a=0;a<4;a++){
        const x=mx+sign*(rx-13+a*6),y=my+sign*(ry-14+a*5);
        box(x-3,my-26,6,52,'#162e4d');box(x-2,my-25,4,50,'#537795');box(x-2,my-25,1,50,'#7fa8b2');
        box(mx-30,y-2,60,5,'#1d3855');box(mx-29,y-2,58,3,'#537994');box(mx-29,y-2,58,1,'#91b1be');
      }
    }
    mark(8,mx,my);
    // Dim the relief to keep pale attacks legible against the dragon.
    for(let y=-61;y<=61;y++){
      const half=Math.floor(74*Math.sqrt(1-y*y/3721));
      box(mx-half,my+y,2*half+1,1,'#123e6090');
    }
    // Low banks join each pair of ornaments to the waterline. Record the
    // same footprints for the wading effect before placing reeds and glints.
    function bank(x,y,side,id){
      const w=id===10?94:81,h=id===10?30:26;
      x+=side*42;y-=6;
      data.banks.push([x,y,w*2,h*2]);
      for(let k=-h;k<=h;k++){
        const span=Math.round(w*Math.sqrt(1-k*k/(h*h)));
        const l=x/2-span+Math.floor(3*Math.sin(k*.47)+1.5*Math.sin(k*1.6));
        const len=2*span+int(5);
        box(l-4,y/2+k+5,len+8,3,'#2d919a');
        box(l-2,y/2+k+3,len+4,3,'#122744');
        box(l,y/2+k,len,2,k>h*.59?'#254158':'#26505a');
        for(let n=0;n<len;n+=6){
          box(l+n,y/2+k,3+int(4),1,pick(['#174757','#235361','#36766d','#233c51']));
        }
      }
      for(let i=0;i<14;i++){
        const a=i*TAU/14;
        if(Math.sin(a)>.25 && id===10 && Math.cos(a)*side<.43)continue;
        mark(1,x/2+Math.cos(a)*(w-6),y/2+Math.sin(a)*(h-4)-4,.22+rnd()*.21);
      }
      mark(1,x/2-side*47,y/2-13,.9);
      mark(5,x/2+side*51,y/2+8,.64);
      if(id===10){
        mark(1,x/2+side*21,y/2-28,.99);
        mark(1,x/2-side*71,y/2-24,.92);
        for(let i=0;i<21;i++)box(x/2-side*21-20+int(42),y/2+int(21),4+int(10),1,'#4aafbd');
      }
    }
    function island(x,y,id,zoom,block){
      put(id,x,y,zoom,block);
      if(id===3)lights.push([x,y]);
      const width=id===10?82:48;
      for(let k=0;k<14;k++){
        const px=x/2+int(width)-width/2,py=y/2+int(12);
        if(water(data,px*2,py*2))box(px,py,3+int(11),1,pick(['#127d98','#58bdc9','#113e62']));
      }
    }
    // Each landing has its own silhouette and clear approaches for combat.
    for(const [x,y,id,side] of [[608,766,10,1],[1580,742,11,-1],[623,1146,0,1],[1579,1146,2,-1],
      [373,396,11,1],[1364,313,2,1],[1810,458,0,-1],[343,1434,2,1],[854,1578,11,-1],[1747,1390,7,-1]]){
      bank(x,y,side,id);
      island(x,y,id,id===10?.97:1,id===10?37:24);
      island(x+side*108,y+10,id===7||id===10?3:id===2?7:3,.92,id===2?25:17);
      mark(5,x/2-side*35,y/2-1,.85);
      mark(6,x/2+side*26,y/2+11,.63);
      mark(4,x/2-side*15,y/2+24,.76);
    }
    // Lotus beds and single pads sit at fixed coordinates, away from stone.
    for(let i=0;i<95;i++){
      const x=12+int(cols*N-24),y=10+int(rows*N-20);
      if(!water(data,x*2,y*2)||Math.hypot(x-mx,(y-my)*1.3)<165)continue;
      for(let j=0;j<3;j++){
        const px=x+int(38)-19,py=y+int(22)-11;
        if(!water(data,px*2,py*2))continue;
        box(px-4,py-2,9,5,'#103e47');box(px-3,py-3,7,5,'#197069');box(px-2,py-3,4,1,'#55a781');
      }
      if(i%3===0)mark(4,x,y,.48+rnd()*.47);
    }
    for(let i=-1;i<24;i++){
      const x=i*100+int(18);
      put(pick([0,1,11]),x,-52,1.3);
      const id=[3,10,11,17].includes(i)?10:1;
      island(x,25-int(22),id,id===10?1.08:1.05+rnd()*.54,0);
      put(pick([1,5,0,11]),x,1901+int(59),1.27);
      put(1,x+52,1956+int(24),1.53);
    }
    for(const sign of [-1,1])for(let j=-1;j<21;j++){
      const x=sign<0?-88:2288,y=j*98+int(28);
      put(1,x,y,1.46);
      put(pick([1,0,0,11]),x-sign*12,y+int(48),1.12);
      if(rnd()<.8)mark(pick([4,5]),(x-sign*80)/2,y/2,.86);
    }
    c.fillStyle='#081a3b23';c.fillRect(-PAD*N,-PAD*N,ground.width,ground.height);
    for(let i=0;i<520;i++){
      const x=int(cols*N)*2,y=int(rows*N)*2;
      if(water(data,x,y))glints.push([x,y,4+int(12)*2,rnd()*TAU]);
    }
    return data;
  }
  // Water glints change locally. No surface effect scrolls the map.
  function animate(s,c,data,quiet){
    const cam=s.camera,t=quiet?0:s.time;
    for(const [wx,wy,len,phase] of data.glints){
      const x=wx-cam.x,y=wy-cam.y;
      if(x<-32||y<-8||x>c.canvas.width||y>c.canvas.height)continue;
      const k=Math.sin(t*1.8+phase);
      if(k<=.2)continue;
      c.globalAlpha=k*.48;c.fillStyle="#82e8e7";
      c.fillRect(x,y,Math.round(len*k/2)*2,2);
      if(k>.86)c.fillRect(x-6,y+4,6,2);
    }
    for(const [wx,wy] of data.lights){
      const x=wx-cam.x,y=wy-cam.y;
      if(x<-50||x>c.canvas.width+50||y>c.canvas.height||y<-88)continue;
      c.fillStyle="#ffbc58";
      for(let i=0;i<9;i++){
        if(!water(data,wx,wy+8+i*7))continue;
        const wobble=Math.sin(i*1.9+t*2.6);
        c.globalAlpha=.64-i*.06;
        c.fillRect(x-14+i+Math.round(wobble*5)*2,y+8+i*7,26-i*2,2);
      }
    }
    c.globalAlpha=1;
  }
  function accent(s,c,obj,x,y,quiet){
    const t=quiet?0:s.time;
    if(obj.id===3)glow(c,x,y-obj.h*.49,59,"#ffae4159");
    if(obj.id!==10||quiet)return;
    c.fillStyle="#c2ffff";
    const h=obj.h;
    for(let i=0;i<17;i++){
      const p=(t*1.31+i*.381)%1;
      c.globalAlpha*=.99;
      c.fillRect(x-obj.w*.13+(i*17%39)*obj.w/150,y-h*.79+Math.floor(p*h*.65/2)*2,2,6+i%5*2);
    }
    for(let i=0;i<16;i++){
      const a=(t*1.42+i*.331)%1;
      const dx=(i%2?1:-1)*(10+i%7*4+a*31);
      c.fillRect(x+Math.round(dx),y-17-Math.round(13*Math.sin(a*Math.PI)-24*a),3,3);
    }
  }
  function ripple(c,time,quiet){
    if(quiet)return;
    c.save();c.translate(0,6);c.scale(1,.265);
    for(const delay of [0,.5]){
      const u=(time*1.36+delay)%1;
      c.globalAlpha=.6*(1-u);arc(c,0,0,21+u*29,"#94fcf7",1.8,0,Math.PI*1.57);
    }
    c.restore();
  }
  function guardian(c,s,e,quiet){
    const life=e.bossDeath?Math.max(0,1-e.deathTime/e.deathDuration):1;
    const color=tide[e.bossDeath?2:MountainArt.phase(e)-1],time=quiet?0:s.time;
    c.save();c.translate(0,-78);c.globalAlpha=life;
    glow(c,0,0,142,color+"8f");
    const r=85+(1-life)*52;
    arc(c,0,0,r,"#0b1d44",6);arc(c,0,0,r,color,2);arc(c,0,0,r+6,"#ffdf9b",1.3);
    c.rotate(time*.14);
    for(let i=0;i<12;i++){
      c.rotate(TAU/12);
      arc(c,0,-r-2,5,"#102846",3);arc(c,0,-r-2,4,"#ffe6a6",2);
      arc(c,0,0,r+11,"#cefffe",2,-1.47,-1.22);
    }
    c.restore();
    c.save();c.scale(1,.32);
    for(let i=0;i<3;i++){
      const u=(time*.66+i/3)%1;
      c.globalAlpha=(1-u)*life*.86;
      arc(c,0,0,48+u*58,color,3,0,TAU);
    }
    c.restore();
  }
  const map=createTileWorld({sprites,paint,water,animate,accent,seedStart:2057,
    landmark:o=>o.id===10?"falls":null,
    flooded:(i,j)=>material(i-27,j-22)!==PATH,
    backdrop:"#113756",bossTint:"#160e402c",shadow:"#06173591"});
  return Object.assign({guardian,ripple},map);
})();
