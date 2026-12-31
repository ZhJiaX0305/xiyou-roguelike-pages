// Shared tile renderer. The playable area starts at (0, 0). Six extra
// rows and columns keep the camera covered at the boundary and during shake.
function createTileWorld(options){
  "use strict";
  const {sprites,paint,seedStart,backdrop,bossTint,shadow,water,animate,accent}=options;
  const TILE=40, PIXEL=2, PAD=6, N=TILE/PIXEL;
  let cache;
  function framing(w,h){
    return {side:Math.min(122,Math.floor(w*.18)),north:Math.min(145,Math.floor(h*.23)),
      south:Math.min(98,Math.floor(h*.15))};
  }
  function surface(w,h){
    const m=document.createElement('canvas');m.width=w;m.height=h;return m;
  }
  function compile(sheet,s){
    const cols=s.world.width/TILE,rows=s.world.height/TILE;
    const grid=Array.from({length:rows+2*PAD},()=>new Uint8Array(cols+2*PAD));
    const ground=surface(grid[0].length*N,grid.length*N),c=ground.getContext('2d');
    const objects=[],solid=[],cx=cols/2,cy=rows/2;
    let seed=seedStart;
    const rnd=()=>((seed=(Math.imul(1664525,seed)+1013904223)>>>0)/4294967296);
    const pick=a=>a[Math.floor(rnd()*a.length)];
    const int=n=>Math.floor(rnd()*n);
    const box=(x,y,w,h,color)=>{c.fillStyle=color;c.fillRect(Math.floor(x),Math.floor(y),w,h);};
    // The atlas already contains the native tile pixels. Copy each crop
    // at 1:1 so zoomed props and ground stamps share the same edges.
    const atlas=sprites.map(([x,y,w,h])=>{
      const sprite=surface(w,h),pen=sprite.getContext("2d");
      pen.imageSmoothingEnabled=false;
      pen.drawImage(sheet,x,y,w,h,0,0,w,h);
      return sprite;
    });
    c.imageSmoothingEnabled=false;
    c.translate(PAD*N,PAD*N);
    function put(id,x,y,zoom=1,block=0,footprintRatio=1.36,anchorX=.5){
      const sprite=atlas[id],w=Math.round(sprite.width*zoom)*2,h=Math.round(sprite.height*zoom)*2;
      // Long pennants need a foot pivot separate from the sprite centre.
      const prop={id,x:x+Math.round((.5-anchorX)*w),baseX:x,y,w,h,sprite,block,footprintRatio,flip:options.flip?options.flip(id,x):id===1 && x%3!==0};
      objects.push(prop);if(block)solid.push(prop);
      // Shadows are painted on the ground and stay put when a canopy fades.
      const radius=w*.21;
      for(let k=-6;k<=6;k++){
        const length=Math.round(radius*Math.sqrt(1-k*k/42));
        box(x/2-length+3,y/2+k-1,2*length,1,shadow);
      }
    }
    paths?.refresh();
    const data=paint({cols,rows,TILE,PAD,N,c,cx,cy,ground,grid,atlas,rnd,pick,int,box,put});
    objects.sort((a,b)=>a.y-b.y);
    return {data,sheet,cols,rows,grid,ground,objects,solid};
  }
  function terrain(s,c,img,quiet){
    if(!img || !img.complete || !img.naturalWidth){
      c.fillStyle=backdrop;c.fillRect(0,0,c.canvas.width,c.canvas.height);return;
    }
    if(!cache || cache.sheet!==img)cache=compile(img,s);
    const {ground}=cache;
    c.save();c.imageSmoothingEnabled=false;
    c.drawImage(ground,-PAD*TILE-s.camera.x,-PAD*TILE-s.camera.y,ground.width*2,ground.height*2);
    if(animate)animate(s,c,cache.data,quiet);
    if(s.bossSpawned){c.fillStyle=bossTint;c.fillRect(-16,-16,c.canvas.width+32,c.canvas.height+32);}
    c.restore();
  }
  function props(s,c,list){
    if(!cache)return;
    for(const obj of cache.objects){
      const x=obj.x-s.camera.x,y=obj.y-s.camera.y;
      if(y<-16||y>c.canvas.height+obj.h+16||x<-obj.w/2-16||x>c.canvas.width+obj.w/2+16)continue;
      list.push(obj);
    }
  }
  function drawProp(s,c,obj,quiet){
    const {sprite,w,h,id}=obj,x=obj.x-s.camera.x,y=obj.y-s.camera.y;
    const hides=p=>p.y<obj.y && p.y>obj.y-h-8 && Math.abs(p.x-obj.x)<w*.46+15;
    c.save();c.imageSmoothingEnabled=false;
    if(hides(s.player) || (options.coversWarning && options.coversWarning(s,obj)))c.globalAlpha=.27;
    else if(s.enemies.some(hides)||s.gems.some(hides))c.globalAlpha=.58;
    if(obj.flip){c.translate(x,y);c.scale(-1,1);c.drawImage(sprite,-w/2,-h,w,h);}
    else c.drawImage(sprite,x-w/2,y-h,w,h);
    if(accent)accent(s,c,obj,x,y,quiet);
    else if(id===3||id===7){
      const cy=y-h*(id===3?.78:.82),r=quiet?52:52+Math.sin(s.time*4+obj.x)*4;
      const g=c.createRadialGradient(x,cy,0,x,cy,r);
      g.addColorStop(0,'#ffcb5f77');g.addColorStop(1,'#ff9a2700');c.fillStyle=g;
      c.fillRect(x-r,cy-r,r*2,r*2);
    }
    c.restore();
  }
  // Compact footprints leave the main roads clear. Slide along the edges,
  // including during dashes. Big guardians and their telegraphs keep their lanes.
  function separate(p,s){
    options.wall?.pushOut(p,10);
    if(!cache||p.boss)return;
    for(const b of cache.solid){
      const x=p.x-b.baseX, y=(p.y-b.y+6)*b.footprintRatio, r=b.block+10;
      if(Math.abs(x)>=r||Math.abs(y)>=r)continue;
      const d=Math.hypot(x,y);
      if(d>=r || (options.passable && options.passable(s,b)))continue;
      p.x=b.baseX+(d?x/d:1)*r;p.y=b.y-6+(d?y/d:0)*r/b.footprintRatio;
    }
  }
  function wet(p){
    if(!cache&&options.flooded)return options.flooded(Math.floor(p.x/TILE),Math.floor(p.y/TILE));
    return !!(water && cache && water(cache.data,p.x,p.y));
  }
  function release(){cache=null;paths?.refresh();}
  const art={framing,terrain,props,drawProp,separate,wet,release};
  // A solid cliff uses the same walk grid and spawn search as a river,
  // but never reports wet ground or triggers a splash.
  const blocked=options.wall ? (i,j)=>options.wall.contains((i+.5)*TILE,(j+.5)*TILE) : options.flooded;
  const paths=blocked ? shorePaths(art,blocked) : null;
  if(paths)art.paths=paths;
  return art;
}

// One terrain plan drives the painted river and collision, even before
// the atlas loads. Decorative shoals under props aren't landing spots.
function shorePaths(art,flooded){
  "use strict";
  const {abs,floor}=Math;
  const step=20, W=2200/step,H=1800/step, size=W*H;
  const land=new Uint8Array(size),open=new Uint8Array(size);
  const next=new Int16Array(size),steps=new Int16Array(size),queue=new Int16Array(size);
  const dirs=[1,-1,W,-W];
  const index=(x,y)=>floor(y/step)*W+floor(x/step);
  const X=i=>(i%W+.5)*step, Y=i=>(floor(i/W)+.5)*step;
  for(let i=0;i<size;i++)land[i]=!flooded(floor(i%W/2),floor(i/W/2));
  let goal=-1,playerCell=-1,dirty=true;
  function dry(x,y,r=9){
    return x>=r && y>=r && x<2200-r && y<1800-r &&
      !!(land[index(x-r,y-r)] && land[index(x+r,y-r)] &&
         land[index(x-r,y+r)] && land[index(x+r,y+r)]);
  }
  function rebuild(){
    for(let i=0;i<size;i++){
      open[i]=0;
      const x=X(i),y=Y(i),q={x,y};
      if(!land[i]||x<20||x>2180||y<55||y>1785)continue;
      art.separate(q);
      open[i]=q.x===x&&q.y===y;
    }
    dirty=false;goal=playerCell=-1;
  }
  // All pursuers share the same flood fill. Only rebuild it on a cell change.
  function field(p){
    if(dirty)rebuild();
    let dest=index(p.x,p.y);
    if(playerCell===dest)return;
    playerCell=dest;
    if(!open[dest])dest=nearest(p,open);
    if(goal===dest)return;
    goal=dest;next.fill(-1);
    queue[0]=dest;next[dest]=dest;steps[dest]=0;
    for(let head=0,tail=1;head<tail;head++){
      const i=queue[head];
      for(const d of dirs){
        const j=i+d;
        if(open[j]&&next[j]<0){
          next[j]=i;steps[j]=steps[i]+1;queue[tail++]=j;
        }
      }
    }
  }
  function nearest(q,mask){
    let best=Infinity,result=-1;
    for(let i=0;i<size;i++){
      if(mask?!mask[i]:next[i]<0)continue;
      const d=(q.x-X(i))**2+(q.y-Y(i))**2;
      if(d<best){best=d;result=i;}
    }
    return result;
  }
  function clear(a,b){
    const dx=b.x-a.x,dy=b.y-a.y,n=Math.ceil(Math.max(abs(dx),abs(dy))/8);
    for(let i=1;i<=n;i++){
      const x=a.x+dx*i/n,y=a.y+dy*i/n;
      if(!dry(x,y)||!open[index(x,y)])return false;
    }
    return true;
  }
  function toward(a,p){
    field(p);
    if(clear(a,p))return p;
    let i=index(a.x,a.y);
    if(!(next[i]>=0))i=nearest(a);
    let q={x:X(i),y:Y(i)};
    // Skip visible waypoints, never cut diagonally across a wet corner.
    for(let n=0;n<10&&i!==goal;n++){
      i=next[i];
      const t={x:X(i),y:Y(i)};
      if(!clear(a,t))break;
      q=t;
    }
    return q;
  }
  // Fraction of a straight attack lane that can be traversed before the bank.
  function reach(a,b){
    const dx=b.x-a.x,dy=b.y-a.y,n=Math.ceil(Math.max(abs(dx),abs(dy))/4);
    for(let i=1;i<=n;i++){
      if(!dry(a.x+dx*i/n,a.y+dy*i/n))return (i-1)/n;
    }
    return 1;
  }
  // Resolve each axis independently so a diagonal dash slides along a bank.
  function slide(q,x,y){
    if(!dry(x,y)){
      const i=nearest({x,y},land);
      x=X(i);y=Y(i);
    }
    const n=Math.max(1,Math.ceil(Math.max(abs(q.x-x),abs(q.y-y))/6));
    const dx=(q.x-x)/n,dy=(q.y-y)/n;
    for(let i=0;i<n;i++){
      if(dry(x+dx,y))x+=dx;
      if(dry(x,y+dy))y+=dy;
    }
    q.x=x;q.y=y;
  }
  // Prefer the rolled position. If it's wet, choose a reachable point
  // nearby, keeping enemies outside the safe radius and flowers close.
  function place(q,p,min=0,box,flower=false){
    field(p);
    const radius=flower?19:9;
    function valid(x,y,i){
      if(!(next[i]>=0) || !dry(x,y,radius))return false;
      const d2=(x-p.x)**2+(y-p.y)**2;
      return d2>=min*min && (!flower || (steps[i]*step<=400 && d2<=400*400));
    }
    if(valid(q.x,q.y,index(q.x,q.y))){
      const test={x:q.x,y:q.y};
      art.separate(test);
      if(test.x===q.x && test.y===q.y)return;
    }
    let best=Infinity,spot=-1;
    for(let i=0;i<size;i++){
      const x=X(i),y=Y(i);
      const score=(x-q.x)**2+(y-q.y)**2+
        (box&&(x<box.left||x>box.right||y<box.top||y>box.bottom)?1e7:0);
      if(score<best && valid(x,y,i)){best=score;spot=i;}
    }
    if(spot<0)spot=nearest(q);
    q.x=X(spot);q.y=Y(spot);
  }
  // A timed refuge must be on this bank, within direct walking distance.
  // Rotate around a blocked destination before shortening the walk.
  function objective(q,p,avoid){
    field(p);
    const dx=q.x-p.x,dy=q.y-p.y,d=Math.hypot(dx,dy),a=Math.atan2(dy,dx);
    for(const scale of [1,.8,.6,.4]){
      for(const step of [0,1,-1,2,-2,3,-3,4,-4,5,-5,6,-6,7,-7,8]){
        const angle=a+step*Math.PI/8;
        const x=p.x+d*scale*Math.cos(angle),y=p.y+d*scale*Math.sin(angle);
        if(x<45||x>2155||y<85||y>1755||!dry(x,y,16))continue;
        if(avoid && Math.hypot(x-avoid.x,y-avoid.y)<120)continue;
        const target={x,y};
        if(clear(p,target)&&reach(p,target)===1){q.x=x;q.y=y;return;}
      }
    }
    if(avoid)place(q,p,120);
    else {q.x=p.x;q.y=p.y;}
  }
  // A front travels vertically. Mirror its gap if the horizontal route is wet.
  function opening(x,p){
    const delta=x-p.x;
    for(const k of [1,-1,.75,-.75,.5,-.5]){
      const dest=p.x+k*delta;
      if(dest<40||dest>2160)continue;
      const q={x:dest,y:p.y};slide(q,p.x,p.y);
      if(Math.abs(q.x-dest)<.01)return dest;
    }
    return p.x;
  }
  return {dry,slide,reach,toward,place,objective,opening,refresh(){dirty=true;}};
}

var MountainMap=(function(){
  "use strict";
  const SOIL=0, GRASS=1, PAVING=2, TRIM=3, ROAD=4, CLIFF=5;
  // Native pixel crops. Objects anchor at their feet.
  const sprites=[
    [126,0,97,94],[54,101,61,46],[311,0,49,65],[115,101,29,46],
    [144,101,45,34],[189,101,22,19],[256,101,31,15],[0,101,54,47],
    [0,0,126,101],[211,101,20,19],[231,101,25,16],[223,0,88,72]
  ];
  const rocks=[1,1,2,0,4,4,11];
  function paint({cols,rows,PAD,N,c,cx,cy,ground,grid,atlas,rnd,pick,int,box,put}){
    // Broken steps lead from four winding trails to the octagonal seal court.
    for(let j=-PAD;j<rows+PAD;j++)for(let i=-PAD;i<cols+PAD;i++){
      const x=i+.5-cx,y=j+.5-cy,a=Math.abs(x),b=Math.abs(y);
      const trail=Math.min(Math.abs(y-.82*Math.sin(x*.39)),Math.abs(x-1.6*Math.sin(y*.41)));
      // A narrow, eroded pilgrim track links the four outer groves.
      const outer=Math.abs(Math.hypot(x*.78,y)-14.7+.56*Math.sin((x+y)*.72));
      const road=Math.min(trail,outer*1.65+.7);
      const edge=Math.max(a-8,b-6,a+b-11);
      let type=rnd()<.48+.27*Math.sin(i*.53+j*.32)+.2*Math.cos(j*1.23)?GRASS:SOIL;
      if(road<3.4+rnd()*.95)type=SOIL;
      if(road<1.3+rnd()*.85 && rnd()>.04+.027*Math.max(0,a+b-8))type=ROAD;
      if(edge<=0)type=edge===0&&Math.min(a,b)>1?TRIM:PAVING;
      if(i<0||i>=cols||j<0||j>=rows)type=CLIFF;
      grid[j+PAD][i+PAD]=type;
    }
    function patch(x,y,w,h,col){
      for(let k=0;k<h;k++){
        const inset=Math.floor(Math.abs(k-h*.5)*w/h*.76)+int(3);
        box(x+inset,y+k,Math.max(1,w-inset-int(4)),1,col);
      }
    }
    function slab(x,y,w,h,kind){
      const trim=kind===TRIM, trail=kind===ROAD;
      const body=pick(trim?['#784239','#793d38','#80493d']:
        trail?['#aa6250','#aa5e4c','#a45a4a','#a96051']:['#a95f52','#ae6756','#af6351','#a76050','#ac6255','#a55b50']);
      const dark=trim?'#4f2934':trail?'#753c35':'#77423e', lit=trim?'#d88a54':'#d28562';
      const chip=1+int(trail?5:3),end=1+int(3);
      for(let k=0;k<h;k++){
        const l=Math.max(0,chip-k,k-h+end),r=Math.max(0,end-k,k-h+chip);
        box(x+l,y+k,w-l-r-1,1,k>=h-2?dark:body);
        if(k<h-2)box(x+l,y+k,1,1,'#e997653f');
      }
      box(x+chip,y,w-end-chip-1,1,lit);
      box(x+2,y+h-3,w-5,1,'#51203930');
      for(let n=0;n<w*.45;n++){
        const px=x+3+int(w-9),py=y+2+int(h-7);
        box(px,py,1+int(5),1,pick(['#ffd18c32','#64263a25','#64263a17']));
      }
      if(trim){
        box(x+3,y+3,w-7,h-7,'#512b32');box(x+4,y+4,w-9,h-9,body);
        box(x+6,y+6,w-13,1,'#e69d5a');box(x+6,y+6,1,h-13,'#ca7851');
        box(x+w-8,y+6,1,h-13,'#bc7148');box(x+9,y+9,w-16,1,'#e69d5a');
        box(x+9,y+9,1,h-16,'#cb7c4d');
      }else if(rnd()<(trail?.57:.23)){
        let a=x+5+int(w-10),b=y+h-3;
        for(let i=0;i<3+int(6);i++){
          box(a,b,2,1,'#693638aa');box(a+1,b+1,1,1,'#e28a6f99');
          a+=pick([-1,-1,0,1]);b--;
        }
      }
    }
    // Each tile is baked at native pixel resolution. Adjacent flagstones can
    // span two cells. The map and its variation seed never depend on viewport.
    for(let j=-PAD;j<rows+PAD;j++)for(let i=-PAD;i<cols+PAD;i++){
      const x=i*N,y=j*N,kind=grid[j+PAD][i+PAD];
      box(x,y,N,N,kind===CLIFF?'#572f37':kind===PAVING||kind===TRIM?'#81443e':'#9f513b');
    }
    for(let j=-PAD;j<rows+PAD;j++)for(let i=-PAD;i<cols+PAD;i++){
      const x=i*N,y=j*N,row=grid[j+PAD],kind=row[i+PAD];
      if(kind===PAVING||kind===TRIM){
        const n=kind===PAVING && row[i+PAD+1]===kind && rnd()<.66?2:1;
        slab(x,y,n*N,N,kind);i+=n-1;continue;
      }
      if(kind===CLIFF){patch(x-5,y-7,28,24,"#36193188");continue;}
      for(let k=0;k<9;k++){
        const px=x+int(N)-5,py=y+int(N)-4;
        patch(px,py,6+int(16),3+int(8),pick(['#c573483b','#59203931','#f5a34a2b','#7329443b']));
      }
      for(let k=0;k<17;k++){
        const px=x+int(N),py=y+int(N);
        box(px,py,1+int(4),1,pick(['#d68550','#7e4137','#c66b40','#8a4138']));
      }
      if(kind===GRASS){
        for(let k=0;k<24;k++){
          const px=x+int(N+5),py=y+int(N+4);
          box(px-1,py,4,2,'#753036');box(px,py-1,2,2,pick(['#b24628','#c55b28','#bc4a22']));
          box(px+int(2),py-1-int(3),1,2,pick(['#da772e','#ed933d','#ac3a29']));
        }
      }else if(kind===ROAD){
        const n=row[i+PAD+1]===ROAD&&rnd()<.48?2:1;
        slab(x+int(3),y+int(3),N*n-2-int(3),N-2-int(4),kind);i+=n-1;
      }
    }
    // The inlay is one world landmark and always occupies the same tiles.
    const mx=cx*N,my=cy*N;
    for(let y=-64;y<=64;y++)for(let x=-79;x<=79;x++){
      const r=Math.hypot(x,y*1.24),a=Math.atan2(y*1.24,x);
      if(r>78)continue;
      const cuts=Math.abs(Math.sin(12*a))<.078;
      const color=r>76?'#693539':r>75?'#cd7a4a':r>73?'#683836':r>64?
        (cuts?'#613336':Math.cos(24*a)>.75?'#c7874f':'#884b39'):r>63?'#e09a58':'#643337';
      box(mx+x,my+y,1,1,color);
    }
    c.drawImage(atlas[8],mx-63,my-51);
    for(const [dx,dy] of [[13,11],[13,-11],[-13,11],[-13,-11]]){
      c.drawImage(atlas[9],mx+dx*N-10,my+dy*N-10);
    }
    for(const dx of [-1,1])for(const dy of [-1,1]){
      c.drawImage(atlas[9],mx+dx*6*N-10,my+dy*4*N-10);
    }
    function mark(id,x,y,scale=1){
      const spr=atlas[id],w=Math.round(spr.width*scale),h=Math.round(spr.height*scale);
      c.drawImage(spr,Math.round(x-w/2),Math.round(y-h),w,h);
    }
    for(let j=0;j<rows;j++)for(let i=0;i<cols;i++){
      const k=grid[j+PAD][i+PAD],x=i*N+int(N),y=j*N+int(N);
      if(k===GRASS && rnd()<.46)mark(pick([5,5,10,10,6]),x,y,.52+rnd()*.65);
      else if(k===SOIL&&rnd()<.12)mark(pick([10,6,5]),x,y,.42+rnd()*.55);
      else if(k===ROAD&&rnd()<.09)mark(10,x,y,.48);
      else if(k===PAVING&&Math.hypot(x-mx,y-my)>85&&rnd()<.08)mark(10,x,y,.38);
    }
    // Compass points are open. The grove and seal stones stand off the paths.
    for(const [x,y,id,lamp] of [[-456,-158,0,2],[470,-150,11,3],[-470,275,4,3],[471,288,1,2],
      [-705,-509,1,7],[621,-589,0,3],[-681,614,11,2],[661,608,0,7],
      [-159,-650,4,2],[200,680,1,3]]){
      const u=mx*2+x,v=my*2+y,side=x<0?1:-1;
      put(id,u,v,1,id===4?0:22);
      put(lamp,u+side*94,v+15,.94,lamp===7?30:19);
      mark(5,u/2+side*24,v/2+7,.98);mark(6,u/2-side*24,v/2+14,.85);
      mark(10,u/2+side*38,v/2+20,1.1);
      put(4,u-side*72,v+6,.74);
    }
    // One continuous rocky boundary beyond the movement limits.
    for(const sign of [-1,1]){
      for(let i=-2;i<26;i++){
        const x=i*98+int(20),y=sign<0?24:1940;
        put(1,x,y-int(28),1.1+rnd()*.53);
        put(pick(rocks),x+14,y-57,.86+rnd()*.5);
        if(sign<0 && rnd()<.8)put(pick([4,5,5,6]),x+int(78),y+int(16),.75+rnd()*.57);
        if(sign>0)put(pick([4,1,11,5]),x-12,1852+int(63),1.05);
        if(i%3===1)put(0,x-20,y-30,1.37);
      }
      for(let i=-1;i<21;i++){
        const x=sign<0?-87:2287,y=i*97+int(24);
        put(1,x+sign*int(23),y,1.28+rnd()*.37);
        put(pick([0,11,4,1]),x-16*sign,y+int(32),1.05);
        if(rnd()<.8)put(pick([4,5,5,6]),x-65*sign,y+int(32),.7+rnd()*.45);
      }
    }
    // Light and shadow are part of the world, never a screen-space overlay.
    for(let x=-400;x<1500;x+=121+int(200)){
      const streak=c.createLinearGradient(x,0,x+100,60);
      streak.addColorStop(0,'#ffbc5c00');streak.addColorStop(.5,'#ffb94a24');streak.addColorStop(1,'#ffc56a00');
      c.fillStyle=streak;c.fillRect(-PAD*N,-PAD*N,ground.width,ground.height);
    }
    c.fillStyle='#38132c25';c.fillRect(-PAD*N,-PAD*N,ground.width,ground.height);
  }
  return createTileWorld({sprites,paint,seedStart:5128,backdrop:"#84453e",bossTint:"#31133933",shadow:"#2a0c256b"});
})();
