// 第五至十八章. The map and each prop share a fixed 2200 × 1800 world.
// Each packed sprite uses its original in-game size [left, top, width, height].
var JourneyTiles=(function(){
  "use strict";
  const sheets=[
    [
      [257,143,110,110],[149,365,47,48],[0,365,67,58],[241,365,44,41],
      [142,143,115,113],[0,143,142,133],[196,365,45,45],[266,276,80,77],
      [150,0,149,138],[96,276,95,88],[98,365,51,50],[285,365,48,36],
      [0,0,150,143],[191,276,75,79],[67,365,31,54],[0,276,96,89]
    ],
    [
      [154,0,145,139],[87,359,65,70],[152,359,47,63],[0,435,56,54],
      [85,273,80,81],[250,273,66,79],[149,140,151,119],[300,140,87,94],
      [165,273,85,81],[0,140,149,133],[0,273,85,86],[270,359,68,59],
      [0,0,154,140],[0,359,87,76],[338,359,40,58],[199,359,71,60]
    ],
    [
      [0,0,150,150],[79,390,64,69],[211,390,57,63],[332,390,53,59],
      [0,150,145,134],[111,284,93,93],[143,390,68,66],[0,460,42,50],
      [145,150,148,134],[204,284,85,82],[268,390,64,62],[0,390,79,70],
      [0,284,111,106],[150,0,138,138],[289,284,82,79],[42,460,52,49]
    ],
    [
      [160,0,144,137],[0,154,104,102],[281,256,55,56],[0,256,76,77],
      [0,0,160,154],[285,154,86,81],[104,154,92,92],[336,256,43,56],
      [220,256,61,59],[167,333,47,38],[0,333,38,56],[155,256,65,67],
      [196,154,89,88],[38,333,57,56],[76,256,79,77],[95,333,72,47]
    ]
  ];
  // Four inner landmarks, a north landmark, and a separate border sprite.
  // Positions are hand-set to keep routes through the centre open.
  // Ink set: shadow, terrain, light, stone, edge, inlay, highlight, water/soil.
  const plans={
    5:['流沙河','382227 965239 d9975b 915734 bd8053 417479 ffc978 234c50',
       [0,1,2,3],[[0,639,783,.94],[2,1546,726,1.12],[3,706,1119,1.2],[1,1514,1134,1.2],[0,1266,355,1.38]],2],
    6:['人参果园','122d2b 346041 91a851 657964 96a589 2e514b e2c379 244434',
       [4,5,6,7],[[0,638,785,.93],[3,1570,756],[2,713,1132],[0,1550,1168,.93],[1,1100,364,1.08]],3],
    7:['白骨洞','171426 38324d 75618a 535065 796c7d 28243f 8bebdc 241e34',
       [8,9,10,11],[[1,674,763],[2,1545,737,1.15],[3,711,1118],[1,1540,1163,1.06],[0,987,361,1.05]],1],
    8:['金殿','181432 292d5f 8174ac 4d537f 7679a1 862e42 e7ad56 1c2249',
       [12,13,14,15],[[1,674,754,.96],[1,1526,754,.96],[2,718,1121,1.18],[2,1482,1121,1.18],[0,1100,362,1.16]],3],
    9:['莲花洞','2a193b 614773 9879b1 786186 aa8eb1 4d365f f0b970 32204b',
       [0,1,2,3],[[1,638,755],[2,1532,751,1.12],[3,750,1141],[3,1590,1140,1.45],[0,1100,359,1.14]],3],
    10:['白玉阶','172b36 2e504c 729462 74877b a5ac91 39555a e7c074 1c3844',
       [4,5,6,7],[[0,645,760],[3,1560,752,.98],[1,691,1154,.97],[1,1515,1154,.97],[2,1100,349,1.12]],3],
    11:['火云洞','211321 67292b b84b2c 653742 9b5441 982c26 ff973d 351b2a',
       [8,9,10,11],[[0,665,761,.95],[2,1558,758,.94],[3,724,1112,1.12],[0,1544,1169],[1,1100,326,1.11]],3],
    12:['水神旧府','0c1930 184367 4196a3 355774 528699 1b395d 7de8dd 0e2b46',
       [12,13,14,15],[[3,642,748,1.15],[1,1550,754],[1,664,1152,.95],[2,1496,1144,1.03],[0,1160,373,1.1]],3],
    13:['五雷法坛','201d35 444550 857561 596075 9290a0 7c3736 f1c263 313045',
       [0,1,2,3],[[2,662,762],[1,1555,745],[3,691,1135],[2,1493,1149],[0,1100,341,1.08]],3],
    14:['封河冰面','0e2d51 3975a0 a6dbeb 6292b0 98ccdd 315f92 e7fcff 103358',
       [4,5,6,7],[[1,652,790],[2,1558,749,1.12],[3,745,1105],[1,1550,1164,1.12],[0,938,363,1.08]],1],
    15:['金兜洞','222935 525539 9c985c 767369 9e9981 3b544e e1dbb9 353a33',
       [8,9,10,11],[[1,643,753],[3,1558,735,1.21],[3,660,1121],[2,1528,1146],[0,1192,363,1.14]],3],
    16:['落胎泉','31263b 587657 b4ad74 967c85 c4a094 78516c fcc0bb 2a6366',
       [12,13,14,15],[[0,623,788,.95],[2,1561,758],[3,670,1112,1.19],[0,1564,1175,1.1],[1,1045,377,1.09]],0],
    17:['琵琶洞','150f2e 38264e 745493 514062 806087 2e214c c687ea 251336',
       [0,1,2,3,8,9,10,11],[[1,649,774,.97],[3,1540,772],[2,709,1128],[7,1536,1141],[0,983,335,1.12]],4],
    18:['火焰山','190f20 572029 c74627 4b3241 82413b 822825 ff8639 270f22',
       [4,5,6,7,12,13,14,15],[[2,610,772,.96],[1,1540,766],[3,680,1113],[4,1534,1157],[0,1100,339,1.14]],7]
  };
  const SOIL=0,ROAD=1,FLAG=2,WATER=3,WOOD=4,ICE=5,LAWN=6;
  const {abs,sin,cos,hypot,round,floor,PI}=Math,TAU=2*PI;
  // Grid plan, centred on the spawn. Each chapter has its own topology.
  function material(id,x,y){
    const a=abs(x),b=abs(y),r=hypot(x,y*1.26),cross=Math.min(a,b);
    switch(id){
      case 5:{ // broken river ferry, with two sand spits
        const bend=abs(y-3*sin(x*.35));
        if(a<5&&b<3||bend<2.5&&a<22||a<2&&b<=11)return WOOD;
        return bend>9+2*sin(x*.31+y*.48)||a>21+sin(y)*2?SOIL:WATER;
      }
      case 6:return (a<7&&b<6||cross<=1||a===15||b===13)?FLAG:
        (a<10&&b<9||cross<3)?ROAD:LAWN;
      case 7:return abs(x+3*sin(y*.36))<2||abs(y+x*.43)<1?FLAG:
        abs(x+3*sin(y*.36))<5||abs(y+x*.43)<4?ROAD:SOIL;
      case 8:return a<6||b<4||a+b<14||a===16||b===14?FLAG:abs(a-11)<3&&b>6&&b<14?WATER:ROAD;
      case 9:return r<8||abs(a-.7*b)<2.3||b<2?FLAG:abs(r-15)<2?ROAD:SOIL;
      case 10:return a<3||b<3||a+b<11||a===14||abs(b-14)<=1?FLAG:
        a<14&&b<14?LAWN:abs(a-19)<3?WATER:ROAD;
      case 11:return abs(r-12)<1.35||abs(r-5)<1.2||b<2||a<2?FLAG:SOIL;
      case 12:{ // Stone quays surround the river. Both ends of each pier meet a bank.
        const spine=abs(x+1.6*sin(y*.32)),crossing=abs(y-4*sin(x*.28));
        if(a<6&&b<5 || spine<4 || crossing<3&&a<=21)return WOOD;
        if(r<7 || abs(x+1.4*cos(y*.5))>18 || b>=16 || a+b>29)return FLAG;
        if(abs(b-11)<=1 && a<21)return WOOD;
        return WATER;
      }
      case 13:return Math.max(a,b)<8||cross<3||a+b===16?FLAG:a<19&&b<15?ROAD:SOIL;
      case 14:return a>=24||b>=19||abs(a-14)<=1||r<9||abs(y-x*.36)<5||abs(x+3*sin(y*.4))<5?ICE:
        abs(sin(x*.32)+cos(y*.39))<.32?WATER:ICE;
      case 15:return abs(r-8)<1.5||abs(r-16)<1.3||abs(x-3*cos(y*.34))<2?FLAG:
        abs(y+2*sin(x*.32))<4||r<8?ROAD:LAWN;
      case 16:return abs(y-3*sin(x*.29))<1.8||abs(x-3*sin(y*.32))<2||r<5?FLAG:
        r>7&&r<13.5||abs(y+3*cos(x*.35))<2?WATER:LAWN;
      case 17:return abs(y-.32*x-2*sin(x*.44))<2||abs(x+4*sin(y*.34))<2?FLAG:
        abs(r-12)<2.4||r<7?ROAD:SOIL;
      case 18:return abs(y+.41*x)<2||abs(x+1.9*sin(y*.46))<2.3||r<5?FLAG:SOIL;
    }
  }
  // Build outlines directly on the two-unit pixel grid.
  function compile(id,colors,bases,border,{N,PAD,cols,rows,c,grid,box,atlas,int,pick,put,rnd}){
    const [dark,soil,leaf,stone,light,trim,gold,deep]=colors;
    const mx=cols*N/2,my=rows*N/2;
    const flow=[],embers=[],banks=[];
    const tile=(i,j)=>grid[j+PAD]?.[i+PAD];
    const mark=(x,y,w,h,ink)=>box(mx+round(x),my+round(y),w,h,ink);
    function line(x,y,u,v,ink,width=1){
      const n=Math.max(abs(x-u),abs(y-v),1);
      for(let k=0;k<=n;k++)mark(x+(u-x)*k/n,y+(v-y)*k/n,width,width,ink);
    }
    function oval(x,y,w,h,ink){
      for(let k=-h;k<=h;k++){
        const a=round(w*Math.sqrt(1-k*k/(h*h)));
        mark(x-a,y+k,a*2+1,1,ink);
      }
    }
    function arc(x,y,r,color,width=1,n=60,begin=0,end=TAU,ratio=.76){
      for(let k=0;k<n;k++){
        const a=begin+(end-begin)*k/n,b=begin+(end-begin)*(k+1)/n;
        line(x+cos(a)*r,y+sin(a)*r*ratio,x+cos(b)*r,y+sin(b)*r*ratio,color,width);
      }
    }
    function stamp(index,x,y,k){
      const sprite=atlas[index],w=round(sprite.width*k),h=round(sprite.height*k);
      c.drawImage(sprite,round(x-w/2),round(y-h),w,h);
    }
    function flag(x,y,w,h){
      const face=pick([light+'29',dark+'19',dark+'08',light+'15']);
      box(x,y,w,h,stone);box(x+1,y+1,w-2,h-2,face);
      box(x,y+h-2,w,2,dark+'ab');box(x+w-1,y,1,h-1,dark+'96');
      box(x+1,y,w-3,1,light);box(x,y+1,1,h-4,light+'ad');
      for(let m=0;m<8;m++)box(x+2+int(w-9),y+2+int(h-5),1+int(6),1,pick([light+'55',dark+'38']));
      if(rnd()<.32)for(let m=0;m<5;m++)box(x+w-8+floor(m/2),y+m,1,1,dark+'90');
    }
    const extra={
      5:[3,1,2,3,2,0],6:[0,3,2,3,2,0],7:[2,3,1,3,2,1],8:[3,3,2,2,1,1],
      9:[3,1,2,3,3,2],10:[1,3,3,1,0,3],11:[3,0,3,0,2,3],12:[1,3,2,1,3,2],
      13:[3,2,1,1,2,3],14:[2,1,3,2,1,2],15:[1,3,2,1,3,3],16:[3,0,0,2,0,1],
      17:[6,4,5,6,1,4],18:[6,5,7,5,6,3]
    }[id];
    const sites=bases.concat(extra.map((num,i)=>{
      const [x,y]=[[334,399],[1812,316],[214,982],[1986,945],[495,1526],[1695,1498]][i];
      return [num,x+int(122)-60,y+int(118)-58,.79+rnd()*.39];
    }));
    sites.push([extra[3],987+int(222),1655,.81]);
    for(let j=-PAD;j<rows+PAD;j++)for(let i=-PAD;i<cols+PAD;i++)
      grid[j+PAD][i+PAD]=material(id,i-27,j-22);
    for(let j=-PAD;j<rows+PAD;j++)for(let i=-PAD;i<cols+PAD;i++){
      const x=i*N,y=j*N,t=tile(i,j),u=x-mx,v=y-my;
      if(t===FLAG){
        const pair=tile(i+1,j)===FLAG&&rnd()<.64;
        flag(x,y,pair?40:20,N);if(pair)i++;
      }else if(t===WOOD){
        const horiz=id===12?abs(i-27)<4:abs(i-27)<2&&abs(j-22)>2;
        const board=(a,b,w,h,ink)=>horiz?box(x+a,y+b,w,h,ink):box(x+b,y+a,h,w,ink);
        for(let n=0;n<20;n+=10){
          board(0,n,20,10,'#432431');board(0,n,20,9,pick(['#995837','#96543a','#86503a','#774137']));
          board(0,n,20,1,'#db9957');
          for(let k=0;k<6;k++)board(int(13),n+1+int(7),2+int(6),1,pick(['#ffd99244','#42192350']));
          board(2,n+4,2,2,'#4c302c');board(2,n+4,1,1,'#e5b176');
        }
      }else if(t===WATER){
        box(x,y,N,N,deep);box(x,y,N,N,stone+'18');
        for(let n=0;n<13;n++)box(x+int(16),y+int(N),3+int(10),1,pick([light+'38','#a0eff524','#00123639']));
        if(rnd()<.38)flow.push([x*2+int(30),y*2+int(30),rnd()*6]);
        for(const d of [-1,1]){
          if(tile(i+d,j)!==WATER)for(let k=0;k<20;k+=2)box(x+(d<0?0:17)+int(2),y+k,2+int(3),2,'#99eddd73');
          if(tile(i,j+d)!==WATER)for(let k=0;k<20;k+=3)box(x+k,y+(d<0?0:17)+int(3),4,2,'#abeedb77');
        }
      }else if(t===ICE){
        box(x,y,N,N,stone);
        for(let k=0;k<8;k++)box(x+int(N),y+int(N),4+int(12),1,pick(['#beefff55','#4279b944']));
        if(rnd()<.3)line(u,v+11,u+19,v+2,'#c9ffff55',2);
      }else{
        const lawn=t===LAWN;
        box(x,y,N,N,t===ROAD?stone:soil);
        if(t===ROAD)box(x,y,N,N,dark+'44');
        for(let k=0;k<12;k++)box(x+int(18),y+int(18),2+int(10),1+int(3),pick([dark+'25',light+'18',leaf+'20']));
        for(let k=0;k<(lawn?19:9);k++){
          const a=x+int(N),b=y+int(N);
          box(a,b,1+int(4),1,pick([leaf+'a6',light+'76',dark+'88']));
          if(lawn){
            box(a,b-2,1,2,leaf+'c0');box(a+1,b-1,1,2,dark+'88');
            if(rnd()<.065)box(a-1,b-3,2,2,gold);
          }
        }
        if(t===SOIL&&id===5){
          for(let k=0;k<4;k++)line(u,v+5*k,u+18,v+5*k-4,leaf+'45');
        }
      }
    }
    function band(r,color,w=1,n=64,b=0){arc(0,0,r,color,w,n,b,TAU+b);}
    function seal(r,n,b=0){
      for(const [offset,ink,w] of [[0,dark,6],[0,gold,1],[-3,trim,4],[-6,dark,2],[-8,light,1]])band(r+offset,ink,w,n,b);
      for(let k=0;k<n;k++){
        const a=TAU*k/n+b,x=cos(a)*(r-2),y=sin(a)*(r-2)*.76;
        oval(x,y,4,4,dark);oval(x,y,3,3,gold);oval(x,y,1,1,trim);
      }
    }
    function flower(petals,size,col){
      for(let n=0;n<petals;n++){
        const a=TAU*n/petals-PI/2;
        for(let j=0;j<3;j++){
          const w=[.36,.31,.18][j]*TAU/petals;
          const len=size-j*6;
          for(let i=0;i<len;i++){
            const angle=Math.sin(i/len*PI)*w;
            line(i*cos(a-angle),i*sin(a-angle)*.76,i*cos(a+angle),i*sin(a+angle)*.76,[dark,col,gold+'8e'][j],2);
          }
        }
      }
      oval(0,0,13,10,dark);oval(0,0,10,7,gold);oval(0,0,6,4,trim);
    }
    function fissure(x,y,angle,steps,depth){
      for(let i=0;i<steps;i++){
        const a=angle+(rnd()-.5)*1.4,u=x+cos(a)*(5+int(14)),v=y+sin(a)*(7+int(10));
        line(x,y,u,v,deep+'bd',depth+1);line(x,y-1,u,v-1,gold+'b9');
        if(depth&&i%5===2)fissure(u,v,a+pick([1,-1]),4,depth-1);
        x=u;y=v;
      }
    }
    // Basalt veins taper as they branch from the rim towards the floor.
    // Break the veins at intact stone pavements and under the centrepiece.
    function lava(x,y,angle,steps,size){
      for(let k=0;k<steps;k++){
        const a=angle+(rnd()-.5)*1.65,u=x+cos(a)*(9+int(15)),v=y+sin(a)*(9+int(15));
        const r=Math.max(1,round(size*(1-k/steps)));
        if(cell(mx+x,my+y)===SOIL && cell(mx+u,my+v)===SOIL && hypot(u,v*1.2)>116){
          for(const [w,ink] of [[r+7,deep],[r+3,'#9c3426'],[r,'#fc712c'],[1,'#ffd178']]){
            const d=floor(w/2);
            line(x-d,y-d,u-d,v-d,ink,w);
          }
          if(rnd()<.23)embers.push([(mx+x)*2,(my+y)*2,rnd()]);
        }
        if(size>2&&k%6===3)lava(u,v,a+pick([-1,1]),6,2);
        x=u;y=v;
      }
    }
    if(id===11||id===18)for(const side of [-1,1]){
      const gap=id===11?190:128;
      for(let j=-420;j<440;j+=gap)lava(555*side,j+int(61),side<0?.32:3.46,31,id===11?4:8);
      for(let i=-456;i<480;i+=gap)lava(i+int(67),455*side,-side*1.72,26,id===11?3:6);
    }
    // Landmark floors deliberately use different patterns and silhouettes.
    if(id===5||id===12){
      // Iron strapping and paired mooring posts in the boardwalk.
      for(const d of [-1,1]){
        const rail=(x,y,w,h,color)=>id===5?mark(x,y,w,h,color):mark(y,x,h,w,color);
        for(let j=-1;j<=1;j+=2){
          const x=d*78,y=j*42;
          rail(x-4,-48,9,97,dark);rail(x-3,-48,6,97,trim);
          rail(x-2,-48,1,96,light);
          for(let k=-36;k<=36;k+=12)rail(x-1,k,3,2,gold);
          rail(x-9,y-7,17,14,dark);rail(x-7,y-5,13,10,stone);rail(x-5,y-3,9,6,light);
        }
      }
    }else if(id===6){
      seal(112,8,PI/8);seal(67,8,PI/8);
      oval(0,0,43,33,trim);oval(0,0,40,30,light);
      for(let y=-30;y<=30;y++){
        const w=round(Math.sqrt(900-y*y)*4/3);mark(-w,y,w+1,1,trim);
      }
      for(const d of [-1,1]){
        oval(0,d*15,20,15,d>0?light:trim);oval(0,d*15,6,5,d>0?trim:light);
      }
      for(let k=0;k<8;k++)for(let j=0;j<3;j++){
        const a=k*PI/4,r=74+6*j;
        for(const d of [-1,1]){
          const edge=(k>>j)&1?0:3;
          line(cos(a)*r-sin(a)*d*edge,(sin(a)*r+cos(a)*d*edge)*.76,
            cos(a)*r-sin(a)*18*d,(sin(a)*r+cos(a)*18*d)*.76,trim,3);
        }
      }
    }else if(id===7){
      for(let i=-13;i<=14;i++){
        const x=round(47*sin(i*.37))+12*(i%2),y=i*18;
        oval(x,y,5,7,dark+'bd');oval(x,y+9,4,2,dark+'9c');
        for(let n=-1;n<=1;n++)oval(x+n*4,y-7+abs(n),1,1,gold+'ac');
      }
      for(let i=0;i<14;i++)fissure(int(950)-475,int(790)-395,rnd()*TAU,6,1);
    }else if(id===8){
      for(const x of [-59,59]){
        mark(x-3,-450,7,900,dark);mark(x-1,-450,3,900,gold);
        for(let y=-422;y<450;y+=30)oval(x,y,4,3,gold);
      }
      mark(-55,-450,111,900,trim+'cf');
      for(let x=-48;x<=48;x+=96)mark(x,-450,2,900,gold+'a0');
      for(let j=-3;j<=3;j++){
        const y=j*121;
        for(let i=0;i<8;i++)arc(0,y,35-i*2,gold+'55',1,4,i%2*PI/4,TAU+i%2*PI/4);
      }
      const constellation=[[-127,-24],[-87,-48],[-43,-39],[0,-5],[31,24],[85,34],[114,11]];
      constellation.forEach(([x,y],i)=>{
        if(i)line(...constellation[i-1],x,y,gold+'b5',2);
        oval(x,y,6,5,dark);oval(x,y,4,3,gold);mark(x-1,y-6,2,12,gold);
      });
    }else if(id===9){
      flower(8,98,trim);flower(8,57,stone);
      for(const d of [-1,1])arc(0,0,129,d<0?'#f2c576':'#a5ccf2',3,28,d<0?1.82:-1.32,d<0?4.46:1.32);
    }else if(id===10){
      for(const d of [-1,1])for(let i=-6;i<=6;i++){
        const y=i*20;
        mark(48*d,y,4,19,trim);mark(48*d+1,y,2,16,light);
        mark(y,48*d,19,4,trim);mark(y,48*d+1,16,2,light);
      }
      seal(103,4);seal(74,4);
      for(let i=-2;i<=2;i++)arc(0,0,30+i,trim,2,4,PI/4,TAU+PI/4,1);
    }else if(id===11){
      for(let i=0;i<5;i++){
        const angle=TAU*i/5-PI/2,x=113*cos(angle),y=86*sin(angle);
        arc(x,y,26,dark,5,12);arc(x,y,26,gold,2,12);
        line(x*.75,y*.75,x*.33,y*.33,trim,5);line(x*.75,y*.75,x*.33,y*.33,gold,1);
        oval(x,y,14,11,trim);oval(x,y,8,6,'#ff9842a3');
      }
      seal(130,5,-PI/2);flower(5,42,trim);
    }else if(id===13){
      seal(146,4,PI/4);seal(122,4,PI/4);
      for(const d of [-1,1])for(const e of [-1,1]){
        mark(76*d-8,56*e-8,17,17,dark);mark(76*d-6,56*e-6,13,13,gold);
        mark(76*d-4,56*e-4,9,9,trim);
      }
      for(const [x,y] of [[0,0],[-47,0],[47,0],[0,-39],[0,39]]){
        arc(x,y,21,trim,4,8,PI/8,TAU+PI/8);
        for(const [u,v,w,h] of [[3,-11,-6,0],[-6,0,5,0],[5,0,-4,11]])line(x+u,y+v,x+w,y+h,gold,3);
      }
    }else if(id===14){
      for(let k=0;k<47;k++)fissure(int(1000)-500,int(810)-405,rnd()*TAU,5+int(9),1);
      for(let n=0;n<6;n++){
        const a=n*PI/3,r=91;
        line(0,0,r*cos(a),r*sin(a)*.76,'#d9ffff7a',3);
        for(const d of [-1,1])for(const z of [35,59]){
          const x=z*cos(a),y=z*sin(a);
          line(x,y*.76,x+cos(a+d*.99)*25,(y+sin(a+d*.99)*25)*.76,'#d9ffff7a',2);
        }
      }
    }else if(id===15){
      for(const r of [47,122,161]){
        band(r,dark,6);band(r,light,4);band(r,gold,2);
        for(let k=0;k<8;k++){
          const a=k*PI/4;
          arc(0,0,r,trim,4,3,a-.06,a+.06);arc(0,0,r,gold,1,3,a-.04,a+.04);
        }
      }
    }else if(id===16){
      flower(5,82,'#c37487');flower(5,46,'#eeabc0');
      for(let n=0;n<220;n++){
        const a=rnd()*TAU,r=95+int(350);
        mark(r*cos(a),r*sin(a)*.77,2+int(3),2,pick(['#f4afc8','#ffdfdf','#fa9ea9']));
      }
    }else if(id===17){
      for(let k=0;k<7;k++){
        const a=TAU*k/7,x=131*cos(a),y=102*sin(a);
        line(0,0,x,y,light+'b8');
        for(const r of [46,81,120])arc(0,0,r,'#dcb4fb88',1,7);
        oval(x,y,4,3,gold);
      }
      for(let i=-2;i<=2;i++)line(-89,-40+i*7,89,40+i*7,gold+'8d');
    }else if(id===18){
      for(const d of [-1,1]){
        for(let k=0;k<8;k++){
          const x=round(55*cos(k*1.6))+d*95,y=k*112-412;
          fissure(x,y,d*.65,9,1);
        }
      }
      for(let i=-5;i<=5;i++){
        const a=-PI/2+i*.21;
        line(0,39,101*cos(a),39+89*sin(a),i%2?trim:leaf,4);
        line(0,39,101*cos(a),39+89*sin(a),gold+'aa',1);
      }
      arc(0,39,101,dark,6,40,-2.62,-.52,.88);
      arc(0,39,101,gold,2,40,-2.62,-.52,.88);oval(0,39,8,6,gold);
    }
    // Decorative stone beds and short shadows keep the vertical sprites grounded.
    const lightTypes={5:1,6:2,7:2,8:2,9:2,10:0,11:0,12:2,13:3,14:3,15:2,16:2,17:6,18:3};
    function place(num,x,y,k=1){
      const sprite=atlas[num],w=round(sprite.width*k),h=round(sprite.height*k);
      const flagpole=id===13&&num===2,anchor=flagpole?.23:.5;
      const foot=round(w*(flagpole?.26:h>w*1.22?.36:.45));
      const X=round(x/2),Y=round(y/2),over=cell(X,Y);
      if(over===WATER){
        const rw=foot+13,rh=round(rw*.41);
        banks.push([X,Y,rw,rh]);
        // Stepped shoal, with the near edge slightly darker than the crest.
        for(let dy=-rh;dy<=rh;dy+=2){
          const span=round(rw*Math.sqrt(1-dy*dy/(rh*rh)));
          const left=X-span-int(5),width=span*2+int(6)+5;
          box(left-2,Y+dy+2,width+5,4,light+'ad');
          box(left,Y+dy,width,4,dark);
          box(left+2,Y+dy,width-3,2,dy>rh*.65?soil:stone);
        }
        for(let i=0;i<18;i++)box(X+int(rw)-rw/2,Y+int(rh)-rh/2,2+int(6),1,light+'80');
      }
      oval(X-mx+4,Y-my-3,foot+4,Math.max(7,round(foot*.27)),dark+'95');
      for(let i=0;i<12;i++){
        const px=X+pick([-1,1])*(foot+int(13)-5),py=Y+int(13)-4;
        box(px,py,3+int(4),2,dark+'c1');box(px,py-1,3,1,light);
      }
      if(num===lightTypes[id])embers.push([x,y-round(h*1.1),rnd()]);
      put(num,x,y,k,Math.max(11,round(foot*1.19)),w>100?3.25:1.75,anchor);
    }
    sites.forEach(args=>place(...args));
    const lamp=lightTypes[id];
    for(const sign of [-1,1]){
      if(![5,11,14,16].includes(id)){
        const x=bases[4][1]+sign*211,y=bases[4][2]+43;
        if(!sites.some(([,u,v])=>hypot(u-x,v-y)<128))place(lamp,x,y,.75);
      }
    }
    // The border is beyond the movement limits. Vary both depth and overlap.
    const rim=atlas[border],k=91/rim.width;
    function fringe(x,y){
      put(border,x,y,k*(.83+rnd()*.53));
      if(rnd()<.42)stamp(border,x/2+44,y/2+9,k*(.26+rnd()*.3));
    }
    if([8,10,13].includes(id)){
      // Courtyard walls. The outer roof tiles sit beyond the walking limits.
      function wall(x,y,vertical,n){
        const rect=(a,b,w,h,color)=>vertical?box(x+b,y+a,h,w,color):box(x+a,y+b,w,h,color);
        rect(0,0,n,62,dark);
        for(let i=0;i<n;i+=24){
          for(let j=0;j<4;j++){
            const a=i+j%2*12,b=j*14;
            rect(a,b,23,13,j%2?stone:deep);
            rect(a,b,23,1,light+'99');
          }
        }
        rect(0,7,n,25,dark);rect(0,30,n,2,gold);
        for(let i=0;i<n;i+=6){
          rect(i,8,5,18,trim);rect(i,9,1,15,light);rect(i,26,5,3,stone);
          if(i%120===0){
            rect(i-7,0,15,56,dark);rect(i-5,2,11,50,trim);
            rect(i-7,5,15,3,gold);rect(i-6,43,13,4,stone);
          }
        }
      }
      for(const y of [-58,903])wall(-100,y,false,1300);
      for(const x of [-60,1102])wall(x,-40,true,990);
      for(let j=0;j<4;j++){
        const num=id===13?(j%2?2:3):id===8?2:3;
        for(const x of [-12,2212])put(num,x,301+406*j,.84);
        for(const y of [22,1900])put(num,275+j*550,y,.86);
      }
    }else{
      for(let x=-134;x<2460;x+=114+int(39)){
        fringe(x,-9+int(36));fringe(x+int(68),1840+round(158*rim.height/rim.width)+int(42));
      }
      for(let y=0;y<2070;y+=74+int(39)){
        fringe(-82+int(33),y);fringe(2249+int(34),y+int(55));
      }
    }
    // Restrained world-space lighting keeps the attack indicators legible.
    for(let x=-450;x<1100;x+=310+int(235)){
      const g=c.createLinearGradient(x,0,x+190,85);
      g.addColorStop(0,gold+'00');g.addColorStop(.38,gold+'19');g.addColorStop(1,gold+'00');
      c.fillStyle=g;c.fillRect(-120,-120,1340,1140);
    }
    c.fillStyle=dark+'29';c.fillRect(-120,-120,1340,1140);
    return {flow,embers,banks,cell};
    function cell(x,y){return tile(floor(x/N),floor(y/N));}
  }
  function water({cell,banks},x,y){
    x/=2;y/=2;
    return cell(x,y)===WATER&&!banks.some(([a,b,w,h])=>((x-a)/w)**2+((y-b)/h)**2<1);
  }
  function animate(s,c,data,quiet){
    if(quiet)return;
    const {x,y}=s.camera,{width,height}=c.canvas;
    for(const [u,v,t] of data.flow){
      if(u<x-32||u>x+width||v<y||v>y+height)continue;
      const lum=sin(t+s.time*2.3);
      if(lum<.35||!water(data,u,v))continue;
      c.fillStyle='#99e9ec';c.globalAlpha=.4*lum;
      c.fillRect(u-x,v-y,round(13*lum)*2,2);
    }
    for(const [u,v,t] of data.embers){
      if(u<x-30||u>x+width+30||v<y||v>y+height+52)continue;
      const p=(s.time*.73+t)%1;
      c.fillStyle=emberInk[s.chapter]||'#ffde84';c.globalAlpha=.68*sin(PI*p);
      c.fillRect(u-x+round(8*sin(p*6+t*7)),v-y-round(p*36),3,4);
    }
    c.globalAlpha=1;
  }
  const emberInk={7:'#75ffd1',9:'#ffc1ff',10:'#62ffd1',12:'#81faff',13:'#82e4ff',16:'#ffbcda',17:'#bf8bf2'};
  // Reserve a walkable route from the cast origin to short-lived objectives.
  // Only footprints intersecting the route are affected, only during the cast.
  function passable(s,b){
    if(!s?.bossEffects?.length)return false;
    return s.bossEffects.some(f=>{
      const near=q=>q && hypot(q.x-b.baseX,q.y-b.y)<b.block+82;
      if(f.kind==='moon')return abs(f.x-b.baseX)<b.block+48;
      if(f.kind==='tide')return abs(f.gap-b.baseX)<b.block+48;
      if(f.kind==='rain')return f.marks.some(near);
      if(f.kind==='pot'||f.kind==='hoop')return hypot(f.target.x-b.baseX,f.target.y-b.y)<b.block+180;
      return near(f.safe)||near(f.lock)||near(f.cover)||near(f.fan);
    });
  }
  // Do not let scenery hide a sweep, a safe circle or a temporary objective.
  function coversWarning(s,p){
    if(!s.bossEffects?.length)return false;
    const dx=abs(s.player.x-p.x),dy=abs(s.player.y-p.y+p.h/2);
    if(dx<p.w/2+265&&dy<p.h/2+230)return true;
    if(s.volume)return false; // volume telegraphs render above the terrain.
    return s.bossEffects.some(f=>{
      const r=f.radius||f.length||90;
      return hypot(f.x-p.x,f.y-p.y+p.h/2)<r+hypot(p.w,p.h)*.5;
    });
  }
  const scenes={};
  for(const key of Object.keys(plans)){
    const id=Number(key),index=floor((id-5)/4);
    const [arena,palette,indices,sites,border]=plans[key];
    const colors=palette.split(' ').map(v=>'#'+v);
    const sprites=indices.map(i=>sheets[index][i]);
    const art=createTileWorld({
      sprites,seedStart:8737*id,animate,water,coversWarning,passable,
      flooded:[5,8,10,12,14,16].includes(id) ? (i,j)=>material(id,i-27,j-22)===WATER : null,
      paint(args){
        return compile(id,colors,sites,border,args);
      },
      flip:(num,x)=>num===1&&(id===8?x<1100:x%3!==0),
      backdrop:colors[0],bossTint:colors[0]+'31',shadow:colors[0]+'91',
      accent(s,c,o,x,y,quiet){
        const lit={5:1,7:2,8:2,9:2,10:0,11:0,12:2,13:3,14:3,16:2,17:6,18:3};
        if(o.id!==lit[id])return;
        const radius=45+(quiet?0:4*sin(s.time*4+o.x));
        y-=o.h*(id===11||id===10||id===16?.34:.62);
        const glow=c.createRadialGradient(x,y,0,x,y,radius);
        glow.addColorStop(0,(emberInk[id]||'#ffc048')+'69');glow.addColorStop(1,colors[6]+'00');
        c.fillStyle=glow;c.fillRect(x-radius,y-radius,radius*2,radius*2);
      }
    });
    
    art.guardian=(c,s,e)=>{
      c.save();c.translate(0,-65);
      const g=c.createRadialGradient(0,0,6,0,0,112);
      g.addColorStop(0,colors[6]+'68');g.addColorStop(1,colors[6]+'00');
      c.fillStyle=g;c.fillRect(-112,-112,224,224);c.restore();
    };
    scenes[id]={arena,art,atlas:'pilgrim-'+(index+1),theme:[colors[0],colors[7],colors[6]]};
  }
  return scenes;
})();
