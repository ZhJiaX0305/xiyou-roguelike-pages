// World-space skill telegraphs. t is seconds relative to impact, never wall time.
function SkillCues(c,quiet,impactOpacity) {
  "use strict";
  const tau=2*Math.PI, unit=x=>Math.max(0,Math.min(1,x));
  // Reuse the exact locked path above the actors, without repainting the fill.
  function edge(trace,hot,track=false){
    if(c!==SkillCues.fieldContext)return;
    SkillCues.edges.push({matrix:c.getTransform(),trace,hot,track});
  }
  function stroke(color,width){
    c.strokeStyle=color;c.lineWidth=width;c.stroke();
  }
  function arrow(x,y,a,hot){
    c.save();c.translate(x,y);c.rotate(a);
    for(let i=-2;i<=2;i++){
      const dx=4-4*Math.abs(i);
      c.fillStyle="#581527";c.fillRect(dx-5,4*i-3,11,6);
      c.fillStyle=hot?"#fff8b7":"#ff9466";c.fillRect(dx-3,4*i-2,7,4);
    }
    c.restore();
  }
  // The dotted part is the locked path. A single bright tip tracks cast progress.
  // Parameterize by travel time, including curved paths and wall-clamped dashes.
  function track(point,r,progress,steps=1){
    const u=unit(progress);
    function trace(until){
      const start=point(0);
      c.beginPath();c.moveTo(start.x,start.y);
      for(let i=1;i<steps*until;i++){
        const p=point(i/steps);c.lineTo(p.x,p.y);
      }
      const p=point(until);c.lineTo(p.x,p.y);
      return p;
    }
    function tip(v,hot){
      const p=point(v),q=point(Math.max(0,v-.02));
      arrow(p.x,p.y,Math.atan2(p.y-q.y,p.x-q.x),hot);
    }
    c.save();c.lineJoin="round";c.lineCap="round";
    edge(()=>trace(1),u>.78,true);
    trace(1);stroke("#96152d4d",2*r);
    stroke("#511a2c",5);stroke("#d64325",3);
    c.setLineDash([2,12]);stroke("#ffbc73",3);c.setLineDash([]);
    if(u<.95)tip(1,false);
    if(u>0){
      trace(u);stroke("#ce401b",5);stroke("#fff195",2);
      c.setLineDash([1,24]);stroke("#ffbf53",4);c.setLineDash([]);tip(u,true);
    }
    c.restore();
  }
  function flight(q,a,len,r,u){
    const x=len*Math.cos(a),y=len*Math.sin(a);
    track(v=>({x:q.x+x*v,y:q.y+y*v}),r,u);
  }
  // The same closed path clips both the brocade and the countdown. Dark
  // lacquer reads over sand and snow, the gold lip over water and caves.
  function paint(t,delay,clock){
    if(t>=0){
      c.globalAlpha*=(impactOpacity??1)*unit(1-t/.31);
      c.fillStyle=quiet?"#ffb63a":t<.065?"#fff2a0":"#ff962a";
      c.fill();stroke("#ffe677",3);c.clip();
      return;
    }
    const u=unit(1+t/delay),hot=unit(1+t/.23);
    c.fillStyle="rgba(154,19,35,"+(.55+.16*u)+")";c.fill();
    stroke("#441527",6);
    stroke(hot?"#fff5b3":"#ffb561",3);
    c.clip();
    BossPixels.clouds(c);
    stroke("#ee421f78",14);
    stroke(hot?"#ffffd1":"#ffda83",3);
    clock(quiet?.54:u,hot);
  }
  // Faceted studs distinguish a stationary seal from a travelling arrow.
  function stud(x,y,hot){
    c.fillStyle="#702035";c.fillRect(x-5,y-5,10,10);
    c.fillStyle=hot?"#fffcd6":"#ffd278";
    c.fillRect(x-3,y-5,6,10);c.fillRect(x-5,y-3,10,6);
    c.fillStyle="#bf3a23";c.fillRect(x-2,y-2,4,4);
  }
  function lane(q,a,len,r,t,delay,round=true){
    if(t>=.31)return;
    c.save();c.translate(q.x,q.y);c.rotate(a);c.lineJoin="round";
    function trace(){
      c.beginPath();
      if(round){
        c.arc(len,0,r,-Math.PI/2,Math.PI/2);c.arc(0,0,r,Math.PI/2,Math.PI*1.5);
      }else c.rect(0,-r,len,r*2);
      c.closePath();
    }
    trace();
    if(t<0)edge(trace,t>-.23);
    paint(t,delay,(u,hot)=>{
      // A stationary pair of borders closes across the whole lane at once.
      const gap=(r-3)*(1-u);
      c.fillStyle="rgba(255,92,25,"+(.15+.25*hot)+")";
      c.fillRect(-r,-r,len+2*r,r-gap);c.fillRect(-r,gap,len+2*r,r-gap);
      for(const sign of [-1,1]){
        if(r>24){
          c.fillStyle="#ffce7299";c.fillRect(0,sign*(r-8)-1,len,2);
          for(let x=39;x<len;x+=94)stud(x,sign*(r-8),hot);
        }
        c.fillStyle=hot?"#fffbd2":"#ffcc70";c.fillRect(-r,sign*gap-1,len+2*r,2);
      }
    });
    if(t>=0){
      const width=quiet?5:2+unit(1-t/.115)*12;
      c.fillStyle="#fffde0";c.fillRect(-r,-width/2,len+2*r,width);
      if(!quiet)for(let x=5,i=0;x<len;x+=42,i++){
        const y=(i%2?1:-1)*r*(.18+.65*t/.31);
        c.beginPath();c.moveTo(x-16,y);c.lineTo(x-4,y-3);c.lineTo(x+15,y);c.lineTo(x+4,y+2);c.fill();
        c.fillRect(x-6,-y+(i%3-1)*3,4,4);
      }
    }
    c.restore();
  }
  function area(q,r,t,delay,inner=0,angle=0,half=Math.PI){
    if(t>=.31)return;
    c.save();c.translate(q.x,q.y);c.rotate(angle);c.lineJoin="round";
    function trace(){
      c.beginPath();
      if(half<Math.PI)c.moveTo(inner*Math.cos(half),-inner*Math.sin(half));
      c.arc(0,0,r,-half,half);
      if(inner){
        if(half===Math.PI)c.moveTo(-inner,0);
        c.arc(0,0,inner,half,-half,true);
      }
      c.closePath();
    }
    trace();
    if(t<0)edge(trace,t>-.23);
    paint(t,delay,(u,hot)=>{
      const band=r-inner;
      if(band>21){
        // Paired arcs, with breaks at the stud settings. Keep every
        // ornament inside the hit shape, including narrow fan sectors.
        const n=Math.max(1,Math.min(24,Math.round(2*half*r/78)));
        const step=2*half/n,edge=r-10;
        c.beginPath();
        for(let i=0;i<n;i++){
          const a=-half+i*step;
          c.moveTo(edge*Math.cos(a),edge*Math.sin(a));
          c.arc(0,0,edge,a,a+step*.36);
          c.moveTo(edge*Math.cos(a+step*.64),edge*Math.sin(a+step*.64));
          c.arc(0,0,edge,a+step*.64,a+step);
        }
        stroke("#ffcf72a8",2);
        if(r>37)for(let i=0;i<n;i++){
          c.save();c.rotate(-half+(i+.5)*step);c.translate(edge,0);
          c.fillStyle="#ffd27d";
          c.fillRect(-2,-13,4,3);c.fillRect(-2,10,4,3);
          c.rotate(Math.PI/4);stud(0,0,hot);c.restore();
        }
      }
      const ring=inner+band*(1-u);
      c.beginPath();c.arc(0,0,ring,-half,half);
      stroke("#901529aa",6);stroke(hot?"#fffbd2":"#ffd17c",2.5);
    });
    if(t>=0){
      c.beginPath();c.arc(0,0,r-3,-half,half);stroke("#fffde0",4);
    }
    c.restore();
  }
  // Full-field attacks retain their puzzle symbols and leave the sanctuary clear.
  function field(camera,canvas,t,delay,safe,r){
    if(t>=.31)return;
    const {x,y}=camera,{width:w,height:h}=canvas;
    c.save();c.beginPath();c.rect(x,y,w,h);
    if(safe){
      if(r){c.moveTo(safe.x+r,safe.y);c.arc(safe.x,safe.y,r,0,tau);}
      else c.rect(safe.x-safe.halfWidth,safe.y-safe.halfHeight,2*safe.halfWidth,2*safe.halfHeight);
    }
    c.clip("evenodd");
    c.globalAlpha*=t<0?.2+.15*unit(1+t/delay):.48*unit(1-t/.31);
    c.fillStyle=t<0?"#ab152b":"#fff397";c.fillRect(x,y,w,h);
    if(t<0){
      c.globalAlpha*=2;
      c.beginPath();c.rect(x,y,w,h);BossPixels.clouds(c);
    }
    c.restore();
  }
  // A travelling front with an open passage, e.g. a tidal wave.
  function wave(start,dir,len,gap,r,u,world){
    for(const [lo,hi] of [[0,gap-r],[gap+r,world.width]]){
      const count=Math.ceil((hi-lo)/112);
      for(let i=0;i<count;i++)flight({x:lo+(i+.5)*(hi-lo)/count,y:start},dir*Math.PI/2,len,9,u);
    }
  }
  return {track,flight,lane,area,field,wave};
}

// Only the ground pass queues outlines. Older WebViews keep the original floor cues.
SkillCues.edges=[];
SkillCues.beginEdges=function(c){
  SkillCues.edges.length=0;
  SkillCues.fieldContext=typeof c.getTransform==="function" ? c : null;
};
SkillCues.drawEdges=function(c){
  SkillCues.fieldContext=null;
  if(!SkillCues.edges.length)return;
  c.save();
  c.lineJoin="round";
  for(const {matrix:m,trace,hot,track} of SkillCues.edges){
    c.setTransform(m.a,m.b,m.c,m.d,m.e,m.f);
    trace();
    c.setLineDash(track ? [5,11] : []);
    c.strokeStyle="#49182bbd";c.lineWidth=5;c.stroke();
    c.strokeStyle=hot ? "#fff4b9" : "#ff9959df";c.lineWidth=2.5;c.stroke();
  }
  c.restore();
  SkillCues.edges.length=0;
};

// Small material sprites for regular boss attacks. One cached bitmap per
// design, with the heavy edge, lit face and two-tone shadows of the actors.
var BossPixels=(function(){
  "use strict";
  const art={},cache={};
  function tile(name,inks,rows){art[name]={inks:inks.split(" "),rows};}
  tile("bone","271932 584160 478e9b 82d2c6 d3b790 fff0bf ffffea",[
    "         0","        060","       0650","      0650","     06540",
    "    065410","   0655410","   055410","  065510","  065410",
    "  055410"," 0654410"," 0655410"," 05655410","065455610",
    "035410530","023210320"," 0000000"
  ]);
  tile("mask","30172f 805068 bf7272 d7b18a f3daa8 fffbe3 c2272c",[
    "  000   000"," 06440004460"," 06455555460","  055565550",
    " 04556665540"," 04555655540"," 03045554030","  400454004",
    "  356454653","  036454630","   3455543","   04 6 40",
    "    03430","     000"
  ]);
  tile("ice","162e56 245395 1e88ba 37cdeb 97f5ff efffff",[
    "       0","      050","      540","     05430","     54320",
    "    054320","    543210"," 0 0543210"," 500543210  0"," 450543210 050",
    " 0545432100530","  45343210530","  05343215320","  0243214310",
    "  031214320","   02133210","    012210","     0000"
  ]);
  tile("fire","942333 dc3420 ff6720 ffa31b ffdb38 fff4a2",[
    "      1","     12","     22   2","    1321"," 1  2321",
    "   12331  1"," 1 12332 12"," 2123342121"," 1223443321",
    " 1234544321","112345543211","123445543321","123455554321",
    " 1234554321","  01233210","    0110"
  ]);
  // Left halves of the ground petal and the upright blossom. The last
  // column is the centre seam, including the gold thread on each petal.
  const lotusInks="65122c 9c0f37 d40836 ff2744 ff6333 ffab25 ffe36b fffacd";
  const mirror=rows=>rows.map(row=>row+row.slice(0,-1).split("").reverse().join(""));
  tile("petal",lotusInks,mirror([
    "     6","     5","    53","    43","   523","   413","  5213",
    "  4223"," 53224"," 42234"," 32234","532335","432345","422345",
    " 23456"," 34456","  4556","  4567","   567","    67"
  ]));
  tile("redLotus",lotusInks,mirror([
    "                    7",
    "                   65",
    "                  643",
    "                 6423",
    "     6           5323",
    "     654        63224",
    "     653451    652234",
    "      542355   532235",
    "      532234506422345",
    "       42223466233456",
    "64     14322342434566",
    " 66551  1432346345677",
    "  5434456043234645677",
    "   432223564334655677",
    "    13222344334566677",
    "     1332334555556667",
    "       13433456666665",
    "         134445555543",
    "           1233333211",
    "              0111100"
  ]));
  tile("hammer","2f1626 703139 a34b23 e78c29 ffc842 fff1a3 197881 53eada",[
    "      000","     05430","      030"," 00  05430  00","052005454300250",
    "054205454302450"," 0543545433450"," 0244354534420"," 0234254524320",
    "  02343434320","  01545454510"," 0032123212300","054453676354450",
    "023443676344320"," 0112145412110","   012333210","     02320","      000"
  ]);
  tile("flask","401728 92272b de5223 e98b23 ffc551 fff6b1 c7262c",[
    "    0000","    0430","    0250","   054430","  05444320","  05343320",
    "  04333220","   022210  66","   066666660","  04433220  60",
    " 0554433320","054544433320","054433333210","043333322210",
    "033332222110"," 0222222110","  01111110","   000000"
  ]);
  tile("rock","261a2e 48263a 764044 a85940 ce7d4c fc9b33 fff187",[
    "    00000","  00443440"," 0433222340","04332211230","03222151120",
    "03211565220","02155112620"," 0621122510"," 021221110","  0011100","    000"
  ]);
  tile("leaf","2e202b 633621 d8932a ffe579 176244 239455 70bc39 b5f870",[
    "       0","      030","     03730","    0373760","   037636560","  03766365560",
    "  07676356540"," 0766673755540"," 0766663555540","036766636657420",
    "036677637755420","036666737555420"," 0366663555420","  03676356520",
    "   037737520","    0333320","      020","      030","      020"
  ]);
  function draw(c,key,x,y,h,flip=false){
    if(h<=0)return;
    let img=cache[key];
    if(!img){
      const {inks,rows}=art[key];
      img=document.createElement("canvas");img.width=Math.max(...rows.map(row=>row.length));img.height=rows.length;
      const g=img.getContext("2d");
      rows.forEach((row,v)=>[...row].forEach((k,u)=>{
        if(k!==" "){g.fillStyle="#"+inks[k];g.fillRect(u,v,1,1);}
      }));
      cache[key]=img;
    }
    const w=h*img.width/img.height;
    c.save();c.imageSmoothingEnabled=false;
    c.translate(Math.round(x),Math.round(y));
    if(flip)c.scale(-1,1);
    c.drawImage(img,-w/2,-h/2,w,h);c.restore();
  }
  // The complete lane lights at once. Only the transverse spread changes.
  function seam(c,q,a,len,r,t,kind,quiet){
    if(t<0||t>=.37)return;
    const u=quiet ? .42:t/.37;
    const fire=kind==="fire",ice=kind==="ice",gold=kind==="gold";
    const dark=fire?"#8d1f2d":ice?"#143956":gold?"#803122":"#482050";
    const edge=fire?"#ff7017":ice?"#6ae8ff":gold?"#ffb834":"#ff83d0";
    c.save();c.translate(q.x,q.y);c.rotate(a);
    c.beginPath();c.rect(0,-r,len,2*r);c.clip();
    c.globalAlpha*=Math.min(1,(.37-t)*6);
    const count=Math.ceil(len/(ice?30:24)),stride=len/count;
    // A cross can span the whole map. Cull stamps outside the viewport
    // without changing their world-space phase as the camera moves.
    const matrix=c.getTransform?.();
    let first=0,last=count;
    if(matrix&&c.canvas&&Number.isFinite(matrix.a)){
      const {a:cos,b:sin,e:x,f:y}=matrix;
      const scale2=cos*cos+sin*sin;
      const center=((c.canvas.width/2-x)*cos+(c.canvas.height/2-y)*sin)/scale2;
      const margin=(c.canvas.width*Math.abs(cos)+c.canvas.height*Math.abs(sin))/(2*scale2)+2*r;
      first=Math.max(0,Math.floor((center-margin)/stride));
      last=Math.min(count,Math.ceil((center+margin)/stride));
    }
    c.beginPath();c.moveTo(0,0);
    for(let j=1;j<=count;j++){
      const y=ice?Math.sin(j*2.3)*.25:fire?Math.cos(j*3)*.09:gold?0:Math.sin(j*.81+u*6)*.23;
      c.lineTo(j*stride,y*r);
    }
    for(const [ink,width] of [[dark,17],[edge,11],["#fffbd7",4]]){
      c.strokeStyle=ink;c.lineWidth=width;c.stroke();
    }
    for(let i=first;i<last;i++){
      const x=stride*(i+.5+.22*Math.sin(i*5)),side=i%2?1:-1;
      const h=r*(.35+.41*Math.sin(u*Math.PI)+.14*Math.cos(i*9));
      c.fillStyle=edge;c.fillRect(x-5,side*h-2,9,5);
      c.fillStyle="#fff6cf";c.fillRect(x-3,side*h-2,5,3);
      if(fire||ice){
        c.save();c.translate(x,0);c.scale(1,side);
        c.rotate(fire?-.84+.16*Math.sin(i):.42*Math.sin(i*4));
        const size=h*(1.16+.18*Math.sin(i*8));
        draw(c,kind,0,-h*.28,size,i%3===0);
        if(ice&&i%3===1)draw(c,kind,13,-h*.12,size*.69,true);
        c.restore();
      }else{
        c.fillStyle=edge;c.fillRect(x-10,side*h*.5,15,3);
      }
    }
    c.restore();
  }
  function bolt(c,x,y,seed,t,quiet,small=false){
    if(t<0||t>=.36)return;
    c.save();c.translate(x,y);c.globalAlpha*=Math.min(1,(.36-t)*7);
    const shift=seed+(quiet?0:Math.floor(t*15)),w=small?3:6;
    c.beginPath();c.moveTo(0,0);
    for(let i=1;i<=26;i++){
      const dx=Math.round(Math.sin(shift+i*2.5)*7+Math.sin(i*.55+seed)*6)*(small?1:2);
      const dy=-i*35;
      c.lineTo(dx,dy);
      if((i+Math.floor(seed))%6===2){
        const turn=dx<0?-1:1;
        c.lineTo(dx+turn*26,dy-14);c.lineTo(dx+turn*22,dy-28);c.lineTo(dx+turn*42,dy-45);c.moveTo(dx,dy);
      }
    }
    c.lineJoin="bevel";
    for(const [color,width] of [[small?"#39319088":"#742dcc99",w*4],[small?"#5ca8ff":"#b284ff",w*2],["#f1ffff",w*.78]]){
      c.strokeStyle=color;c.lineWidth=width;c.stroke();
    }
    c.restore();
  }
  // One pixel tile shared by all ground seals. Fill the current path,
  // including its holes, so no pattern leaks into a safe pocket.
  let cloud;
  function clouds(c){
    if(!c.createPattern)return;
    if(!cloud){
      const tile=document.createElement("canvas");
      tile.width=112;tile.height=68;
      const g=tile.getContext("2d");
      for(const [x,y] of [[7,10],[62,44]]){
        g.fillStyle="#ffb95740";
        for(const [dx,dy,w,h] of [[0,9,12,2],[9,5,3,5],[11,4,5,2],[16,1,3,5],[18,0,9,2],
          [26,2,3,3],[23,5,6,2],[21,4,3,2],[29,5,5,2],[33,7,3,3],[24,9,19,2],[12,13,17,2]]){
          g.fillRect(x+dx,y+dy,w,h);
        }
      }
      g.fillStyle="#ffda8157";
      for(const [x,y] of [[74,23],[25,53]]){
        g.fillRect(x-3,y,8,2);g.fillRect(x,y-3,2,8);
      }
      cloud=c.createPattern(tile,"repeat");
    }
    if(cloud){c.fillStyle=cloud;c.fill();}
  }
  return {draw,seam,bolt,clouds};
})();
