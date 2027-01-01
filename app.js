(function () {
  "use strict";

  var canvas = document.getElementById("gameCanvas");
  var ctx = canvas.getContext("2d");
  var menu = document.getElementById("menu");
  var game = document.getElementById("game");
  var levelup = document.getElementById("levelup");
  var result = document.getElementById("result");
  var choices = document.getElementById("choiceList");
  var input = { keys:{}, pointer: false, x: 360, y: 530 };
  var lastTime = 0;
  var raf = 0;
  var STAGE_DURATION = 300; // 5分钟后进入首领战
  var BREAK_DELAY = 120, BREAK_EVERY = 20, BREAK_FRACTION = .01;
  var challengeChapter, previewRank=0, previews = {};
  var skyNames=["","一重","二重","三重","四重","五重"];
  var skyRules=["","妖王觉醒 · 首领出场即狂暴","精英异变 · 疾行、雷鸣或铁甲","天道压制 · 治疗减少 30%，升级只回一半已损气血","妖王分身 · 半血召出独立攻击的幻影","万劫降临 · 绝境双招并发，雷阵每 12 秒降临"];
  var skyRewards=["","本章铜饰","本章银饰","金莲佛光","流光佛珠",""];
  function skyTitle(id){return chapterName(id)+"降妖尊者";}
  function skyReward(id,rank){return rank===5 ? "称号「"+skyTitle(id)+"」" : skyRewards[rank];}
  function skyComplete(){return meta.sky?.length===18 && meta.sky.every(function(level){return level===5;});}
  function traitList(keys) {
    return keys.map(function(key) {
      var t=window.HardMode.traits[key];
      return "<div><b>"+t[0]+"</b><span>"+t[1]+"</span></div>";
    }).join("");
  }
  var HARD_BONUS = 80;
  const SKY_BOSS_RANGE_BONUS = 40;
  var storageKey = "tangquan-v1";
  const trainingSteps = {
    spring: [100, 400, 1500, 4000, 9000],
    dash: [100, 900, 3000, 8000, 18000],
    refresh: [100, 1900, 8000]
  };
  const trainingFinalPrices = {health:100_000, luck:100_000, summonLevel:1_000_000};
  var trainings = trainingCatalog();
  var meta = loadMeta();
  var state = null;
  var landscapes = {}, battleSheets = {};
  // Battle tiles and the chapter selection panoramas are separate assets.
  var tileScenes = {
    1: {atlas:"wuxing-tiles", art:window.MountainArt, arena:"封印深处", phases:["","镇守","裂岩","焚心"]},
    2: {atlas:"gorge-tiles", art:window.GorgeArt, arena:"水府龙宫", phases:["","听潮","涌浪","怒海"], unlock:"wukong"},
    3: {atlas:"village-tiles", art:window.VillageArt, arena:"云栈洞", phases:["","守庄","扬耙","狂怒"], unlock:"whiteDragon"},
    4: {atlas:"wind-tiles", art:window.WindArt, arena:"黄风洞", phases:["","起风","卷沙","狂岚"], unlock:"bajie"}
  };
  function landscapeURL(id) {
    var key = extraChapters[id] ? extraChapters[id].key : ["","wuyishan","water-gorge","gao-village"][id];
    return "./assets/pixel/" + key + "-bg.webp";
  }
  function prepareScene(id) {
    if (!tangSheet.src) tangSheet.src = "./assets/pixel/runtime/tang-walk-sheet.webp";
    if (meta.wukong && !wukongImage.src) wukongImage.src = "./assets/pixel/runtime/sun-wukong.webp";
    if (id === 1 && !ratImage.src) {
      ratImage.src = "./assets/pixel/runtime/mountain-rat-demon.webp";
      vajraImage.src = "./assets/pixel/runtime/mountain-sealing-vajra.webp";
    }
    if (id === 2 && !waterGhostImage.src) {
      waterGhostImage.src = "./assets/pixel/runtime/water-ghost.webp";
      waterBossImage.src = "./assets/pixel/runtime/water-warlord.webp";
    }
    if (!landscapes[id]) {
      var tiles = tileScenes[id];
      var src = tiles && tiles.art ? "./assets/pixel/" + tiles.atlas + ".png" : landscapeURL(id);
      if(!battleSheets[src]){
        var scene = new Image();
        scene.src = src;
        battleSheets[src] = scene;
      }
      landscapes[id] = battleSheets[src];
    }
    if (id>=16 && window.FifthVolume) FifthVolume.prepare(id);
    else if (id>=13 && window.FourthVolume) FourthVolume.prepare(id);
    else if (id>=10 && window.ThirdVolume) ThirdVolume.prepare();
    else if (id>=7 && window.SecondVolume) SecondVolume.prepare();
    if (window.EnemyArt) EnemyArt.prepare(id);
    if (window.MobDirections) MobDirections.prepare(id);
    if (window.BossAnimation) window.BossAnimation.prepare(id,meta.companion);
  }
  var waterGhostImage = new Image(), waterBossImage = new Image();
  var ratImage = new Image(), vajraImage = new Image();
  var tangSheet = new Image(), wukongImage = new Image();
  var tangImage = new Image(); tangImage.src = "./assets/pixel/runtime/tang-sanzang.webp";
  var extraSkillSheet = new Image(); extraSkillSheet.src = "./assets/pixel/skill-emblems.webp";
  var skillSheet = new Image(); skillSheet.src = "./assets/pixel/skill-icons-board.webp";

  var journeyNeedsFocus = true, journeyStops = [], journeyChapter = 0;
  var journeyRequest = null, journeyFade = null;
  const journeyImages = new Map();
  var extraChapters = {
    4: { key: "wind", name: "黄风岭", title: "黄风岭·破风降妖", prerequisite: "bajie", clear: "windCleared", boss: "黄风怪", mob: "黄风貂妖", mobHp: 92, mobSpeed: .69, bossSpeed: 1.12,
      stages: ["黄沙山道", "风蚀石谷", "黄风洞口", "黄风洞·黄风怪"], warning: "避开三条风道 · 远离移动龙卷", opening: "黄风岭风沙骤起，看清风道再出手。", ending: "黄风止息，西行路再开。", story: "黄风怪收起三股叉，山道风沙渐息。师徒穿过黄风岭，流沙河已开放。" },
    5: { key: "sand", name: "流沙河", title: "流沙河·收服沙僧", prerequisite: "windCleared", clear: "shaseng", boss: "沙悟净", mob: "流沙水卒", mobHp: 98, mobSpeed: .67, bossSpeed: 1.06,
      stages: ["赤沙河岸", "破船浅滩", "流沙深潭", "流沙河·沙悟净"], warning: "绕到横扫背后 · 离开流沙涡池", opening: "流沙河水深，沿木桥过河。", ending: "沙悟净，归队。", story: "沙悟净收起降妖宝杖，拜入唐僧门下。沙悟净助战与五庄观已解锁。" },
    6: { key: "temple", name: "五庄观", title: "五庄观·人参果风波", prerequisite: "shaseng", clear: "templeCleared", boss: "镇元子", mob: "护园木灵", mobHp: 105, mobSpeed: .64, bossSpeed: 1.0,
      stages: ["五庄观门", "青石前庭", "人参果园", "五庄观·镇元子切磋"], warning: "走出袖风牵引 · 穿过树根空隙", opening: "人参果园起了误会，且与镇元大仙切磋一番。", ending: "误会尽释，五庄言和。", story: "一场切磋后，镇元子听明原委，师徒助人参果树恢复生机。众人握手言和，白骨岭已开放。镇元子问唐僧怎样辨真假，唐僧笑道：“贫僧看脚。嘴能说往东，脚印还在西边。”" },
    7: { key:"bone", name:"白骨岭", title:"白骨岭·三打白骨精", prerequisite:"templeCleared", clear:"boneCleared", boss:"白骨夫人", mob:"挑灯骨卒", mobHp:108, mobSpeed:.65, bossSpeed:1.06,
      stages:["松风岭","荒村渡口","白骨洞前","白骨洞·三打白骨精"], relic:"无字面具",
      opening:"少女提篮送饭，脚印里缺了半枚梅花钉。", beats:["老妇寻女，脚下竟是同一枚缺钉印。","老翁拄杖寻妻，地上却没有杖印。"],
      warning:"看青火避开真面 · 绕过脚下骨印", ending:"三相尽破，白骨现形。",
      story:"“三位施主，怎么穿的是同一双鞋？”老翁一低头，悟空一棒打碎了第三张脸。从空饭篮里抖出的家书上写着“宝象国父王亲启”。" },
    8: { key:"star", name:"宝象国", title:"宝象国·月下奎星", prerequisite:"boneCleared", clear:"starCleared", boss:"黄袍怪", mob:"披甲星狼", mobHp:102, mobSpeed:.72, bossSpeed:1.14,
      stages:["碗子山","宝象长街","金殿玉阶","金殿·黄袍怪"], relic:"奎星图",
      opening:"百花羞隔着塔窗，托师徒把家书送进王宫。", beats:["黄袍一拂，满城百姓指着唐僧喊虎。","宫灯渐暗，唐僧的虎影竟先拔出了刀。"],
      warning:"走进双星缺口 · 横移躲过两刀", ending:"月照金殿，奎星归位。",
      story:"百花羞熄灭最后一盏灯，水面只剩一头披黄袍的狼。奎木狼被召回天庭。公主送来一幅星图，双峰之间的七颗星正一颗颗消失。" },
    9: { key:"lotus", name:"平顶山", title:"平顶山·莲花洞斗法", prerequisite:"starCleared", clear:"lotusCleared", boss:"金角、银角", mob:"巡山铃妖", mobHp:112, mobSpeed:.68, bossSpeed:1.08,
      stages:["平顶山道","双峰石桥","莲花洞口","莲花洞·双王"], relic:"照影铜镜",
      opening:"巡山小妖照画像点名，一只应声的山雀被卷进葫芦。", beats:["八戒喊了声“银角大王”，山那头立刻应了声“哎”。","“唐三藏，叫你一声，你敢答应吗？”山谷里传来两声“在”。"],
      warning:"引红线穿银剑 · 带雷印到葫芦旁", ending:"双王收伏，第二卷终。",
      story:"葫芦倒转，山雀叼走了一颗仙丹。老君忙着数丹，把照影铜镜留给了八戒。夜宿宝林寺，八戒往井里一照：“师父，井里有位国王。”唐僧一怔：“那宫里坐着的是谁？”" },
    10: { key:"lion", name:"乌鸡国", title:"乌鸡国·井底王冠", prerequisite:"lotusCleared", clear:"lionCleared", boss:"青毛狮子", mob:"石狮卫", mobHp:112, mobSpeed:.69, bossSpeed:1.12,
      stages:["宝林寺后院","御花园古井","白玉阶前","金殿·青毛狮子"], relic:"半枚玉圭",
      opening:"井里那位国王不求救，只托八戒捎半枚玉圭给太子。", beats:["太子合上两半玉圭。殿上的父王，却叫不出他的小名。","铜镜一转，满殿都是狮影。只有一面镜里还照着月亮。"],
      warning:"踏进青色明镜 · 躲开金色狮爪", ending:"井月重圆，真王还朝。",
      story:"太子扶起浑身湿透的父王。青狮伏在阶前，吐出半枚玉圭。八戒往镜里一看，山路上有个娃娃倒吊在松梢，正冲他做鬼脸。" },
    11: { key:"flame", name:"火云洞", title:"火云洞·三昧真火", prerequisite:"lionCleared", clear:"flameCleared", boss:"红孩儿", mob:"炭火小妖", mobHp:106, mobSpeed:.74, bossSpeed:1.18,
      stages:["号山松林","枯松涧","五行火车阵","火云洞·红孩儿"], relic:"莲瓣灯",
      opening:"松梢上哭得好响。唐僧刚伸手，娃娃就挑走了他的行李。", beats:["八戒提水来救火，才泼一瓢，火苗竟蹿上了树梢。","净瓶落下一滴水，火海里开出一朵莲。悟空喊道：“师父，踩花！”"],
      warning:"踩青莲避火 · 横移躲开火尖枪", ending:"真火入莲，善财随行。",
      story:"观音收了五行火车。红孩儿拜作善财童子，把最后一点火种装进莲瓣灯，还给唐僧。灯顺流漂去，停在一条没有篙的渡船旁。" },
    12: { key:"river", name:"黑水河", title:"黑水河·逆浪行舟", prerequisite:"flameCleared", clear:"riverCleared", boss:"鼍龙", mob:"巡河鲶兵", mobHp:116, mobSpeed:.69, bossSpeed:1.13,
      stages:["黑水古渡","翻船湾","水神旧府","河底·鼍龙"], relic:"渡口铜铃",
      opening:"船家催着开船。沙僧低头一看，船底竟长了四只爪子。", beats:["老河神从水草里探出头来：“两盏灯之间，才是回岸的路。”","船灯一左一右亮了。水下那条黑影猛地翻了个身。"],
      warning:"从双灯之间穿浪 · 离开墨色漩涡", ending:"黑水归流，第三卷终。",
      story:"西海太子带走了鼍龙，老河神把渡口铜铃系在白马颈下。上岸时，铃声忽然淹没在一片号子声里。五百个和尚，正拉着一辆大车。" },
    13: { key:"ritual", name:"车迟国", title:"车迟国·三仙斗法", prerequisite:"riverCleared", clear:"ritualCleared", boss:"车迟国三位国师", mob:"黄符草兵", mobHp:116, mobSpeed:.7, bossSpeed:1.14,
      stages:["车迟关外","三清观","五雷法坛","御前·三仙斗法"], relic:"求雨令",
      opening:"五百僧人拉不动一车砖。唐僧伸手一摸，车轴上贴了道符。", beats:["悟空撕下黄符，车子轻了，满地的稻草却站了起来。","虎力登坛求雨。鹿力、羊力各藏了一道雨令在脚下。"],
      warning:"虎鹿羊接力 · 踩亮两道雨符破阵", ending:"法坛雨落，五百僧归。",
      story:"最后一声雷响，三位国师现了原形。老和尚捧起一把雨水，先洗去肩上的血痕。唐僧把求雨令递给他：“往后下雨，您只管收衣裳。”一行人走到陈家庄，听见有人在给活孩子念祭文。" },
    14: { key:"ice", name:"通天河", title:"通天河·夜渡冰河", prerequisite:"ritualCleared", clear:"iceCleared", boss:"灵感大王", mob:"赤甲虾兵", mobHp:110, mobSpeed:.75, bossSpeed:1.17,
      stages:["陈家庄","灵感庙","封河冰面","冰下·灵感大王"], relic:"鱼鳞灯",
      opening:"悟空变成小童坐上供桌。八戒问：“凭什么老猪扮丫头？”", beats:["灵感大王一口咬到铁耙上。满河的虾兵举着灯笼来找牙。","一夜之间，大河封冻。沙僧敲了敲冰面，底下也敲了三下。"],
      warning:"避开十字冰裂 · 留神莲锤回震", ending:"鱼归竹篮，河上灯明。",
      story:"观音提起竹篮，金鱼在篮底吐了一串泡。老鼋驮师徒过河，只求代问佛祖几时能脱壳。唐僧把这事记在灯纸上。上岸一摸，锡杖上的铜环全不见了。" },
    15: { key:"ox", name:"金兜山", title:"金兜山·巧破金刚琢", prerequisite:"iceCleared", clear:"oxCleared", boss:"青牛精", mob:"铁盾牛卒", mobHp:122, mobSpeed:.69, bossSpeed:1.2,
      stages:["金兜山麓","白石圈","金兜洞前","洞口·独角兕大王"], relic:"青牛鼻环",
      opening:"山脚画着个白圈。悟空说别出圈，八戒说圈里没饭。", beats:["一道金光掠过，金箍棒和九齿钉耙一齐飞进洞里。","沙僧发现地上有两道蹄印。头一道冲得直，回头那道更深。"],
      warning:"穿过金环缺口 · 横移避开牛角", ending:"金琢归主，第四卷终。",
      story:"老君一吹芭蕉扇，青牛低头伏地。八戒伸手讨耙，倒先接住了半山的锅碗瓢盆。又过几日，师徒来到一条清河边。船娘急喊：“那水喝不得！”八戒已经喝了两瓢。" },
    16: { key:"spring", name:"西梁女国", title:"西梁女国·智取落胎泉", prerequisite:"oxCleared", clear:"springCleared", boss:"如意真仙", mob:"桃花灵", mobHp:116, mobSpeed:.7, bossSpeed:1.14,
      stages:["子母河畔","解阳山道","破儿洞前","落胎泉·如意真仙"], relic:"西梁关牒",
      opening:"八戒捧着肚子直喊疼。船娘指向解阳山：“快去取落胎泉水！”", beats:["女王遣人送来一只玉瓶。八戒问：“陛下可说了，一瓶够两瓢吗？”","如意真仙一钩掀翻水桶。悟空眨眨眼：“师父，引他的葫芦来砸泉锁。”"],
      warning:"侧闪回钩 · 引葫芦砸开泉锁", ending:"泉水入瓶，关牒落印。",
      story:"八戒喝过泉水，第一句话便是问御膳房在哪儿。女王取出关牒，笔停了半晌，终于写下“准予西行”。唐僧合掌道别。城门外一阵琵琶响，轿帘卷走了他的袈裟。" },
    17: { key:"venom", name:"毒敌山", title:"毒敌山·夜闯琵琶洞", prerequisite:"springCleared", clear:"venomCleared", boss:"蝎子精", mob:"紫甲蝎兵", mobHp:110, mobSpeed:.75, bossSpeed:1.18,
      stages:["西门古道","紫藤石径","毒敌山巅","琵琶洞·蝎子精"], relic:"断弦玉拨",
      opening:"袈裟挂在洞口，衣角系着一根琴弦。唐僧一解，整座山都响了。", beats:["悟空捂着脑门跳回石上：“这倒马毒桩，连老孙也挨不得！”","远处传来一声鸡鸣。琴声顿了一拍，石壁上亮出几道弦光。"],
      warning:"绕开毒池 · 看准亮弦换位", ending:"昴星报晓，琵琶声歇。",
      story:"昴日星官长啼一声，蝎尾软了下来。八戒从洞里寻回袈裟，抖落半截玉拨。走过几座山头，玉拨竟烫得拿不住。卖糕的老翁说：“再往西，烙饼连灶都省了。”" },
    18: { key:"ember", name:"火焰山", title:"火焰山·三借芭蕉扇", prerequisite:"venomCleared", clear:"emberCleared", boss:"铁扇公主、牛魔王", openingBoss:"铁扇公主", mob:"赤岩火卒", mobHp:120, mobSpeed:.7, bossSpeed:1.17,
      stages:["八百里火路","翠云山","芭蕉洞外","火焰山·三借芭蕉扇"], relic:"芭蕉扇叶",
      opening:"悟空头回借扇，被一阵风吹出了两百里。八戒望望天：“还带回程么？”", beats:["二借得了把假扇。悟空只扇一下，八戒两只耳朵差点烤熟。","三借刚拿到真扇，半路来了个假八戒。真八戒急了：“他连斋饭都没问！”"],
      warning:"背风躲火 · 牛魔王现身后夺扇灭火", ending:"一扇清凉，第五卷终。",
      story:"一扇息火，二扇生风，三扇落雨。铁扇公主收回宝扇，田埂上冒出第一点新芽。师徒赶到祭赛国时，满城僧人尽戴枷锁。金光寺的塔尖，已经三年没有亮过。　下回 · 祭赛国" }
  };
  var lastChapter = Math.max.apply(null,Object.keys(extraChapters));
  if(window.JourneyTiles) Object.keys(JourneyTiles).forEach(function(id){
    var chapter=extraChapters[id];
    tileScenes[id]=Object.assign({unlock:chapter.prerequisite},JourneyTiles[id]);
  });
  function selectedCompanion(data) {
    if (data.companion === "shaseng" && data.shaseng) return "shaseng";
    return data.companion === "bajie" && data.bajie ? "bajie" : "wukong";
  }
  function refreshJourneyMap() {
    if (menu.style.setProperty) menu.style.setProperty("--chapters",lastChapter);
    var current = meta.whiteDragon ? 3 : meta.wukong ? 2 : 1;
    for (var n=4; n<=lastChapter; n++) {
      if (meta[extraChapters[n].prerequisite]) current=n;
    }
    for (var id = 1; id <= lastChapter; id++) {
      var node = $("chapter" + id + "Node");
      var unlocked = id === 1 || meta[clearKey(id-1)];
      var cleared = unlocked && meta[clearKey(id)];
      var mastered = !!(meta.hardClears & (1 << (id-1)));
      var normalButton = $(id === 1 ? "startBtn" : "startChapter"+id+"Btn");
      normalButton.textContent = cleared ? "普通" : "出发 · "+chapterName(id);
      $("hardChapter"+id+"Btn").classList.toggle("hidden", !cleared);
      var level=meta.sky?.[id-1]||0;
      $("hardChapter"+id+"Btn").textContent=mastered?"天劫":"困难";
      node.classList.toggle("bronze",level===1);
      node.classList.toggle("silver",level>=2);
      node.classList.toggle("perfect",level===5);
      normalButton.classList.toggle("hidden", !unlocked);
      node.classList.toggle("locked-node", !unlocked);
      if (extraChapters[id] && extraChapters[id].relic) $("relic"+id).classList.toggle("hidden", !cleared);
      $(id === 1 ? "currentStageStatus" : "chapter"+id+"Status").textContent = cleared ?
        (level===5 ? skyTitle(id) : level ? "已渡 · "+skyNames[level]+"天劫" : mastered ? "困难已通关" : "普通已通关") : unlocked ? "当前关卡" : "通关"+chapterName(id-1)+"解锁";
      node.classList.remove("hidden"); node.classList.toggle("is-current", id === current);
      node.style.top = "calc(" + (lastChapter - id) + " * var(--journey-step))"; node.style.bottom = "auto";
      node.style.left = id % 2 === 0 ? "3%" : "auto"; node.style.right = id % 2 === 0 ? "auto" : "3%";
    }
    $("heroTag").textContent=skyComplete()?"旃檀功德佛 · 渡劫成圣":"除了佛法，贫僧还略懂一些拳脚";
    trailMap(current);
    if (!window.routeBoot) prepareScene(current);
    var scroll = $("journeyScroll");
    if (!scroll.clientHeight) return;
    var focus = journeyNeedsFocus ? current : journeyRequest?.chapter || journeyChapter || current;
    if (state && state.hard) focus = state.chapter;
    var maxScroll = scroll.scrollHeight - scroll.clientHeight;
    var mapTop = scroll.firstElementChild.offsetTop;
    var step = $("chapter" + (lastChapter-1) + "Node").offsetTop - $("chapter" + lastChapter + "Node").offsetTop;
    // The first and last islands cannot reach the viewport centre. Reserve
    // scroll space for them without adding blank padding to the map.
    var gap = Math.min(step * .55, maxScroll / (lastChapter - 1));
    for (var chapter = 1; chapter <= lastChapter; chapter++) {
      var island = $("chapter" + chapter + "Node");
      var centre = mapTop + island.offsetTop + (island.offsetHeight - scroll.clientHeight) / 2;
      journeyStops[chapter] = clamp(centre, (lastChapter-chapter)*gap, maxScroll-(chapter-1)*gap);
    }
    scroll.scrollTop = journeyStops[focus];
    journeyNeedsFocus = false;
    requestJourneyScene(focus, false);
  }
  // All skill effects are per-run. Levels are recorded once, by chooseSkill.
  var skillPool = [
    { id: "staff", name: "锡杖回旋", max: 5, apply: function () {} },
    { id: "beads", name: "佛珠追魂", max: 5, apply: function () {} },
    { id: "robe", name: "袈裟护体", max: 5, apply: function () {} },
    { id: "sutra", name: "佛光落印", max: 5, apply: function () {} },
    { id: "fist", name: "金刚连打", max: 5, apply: function (p, m) { p.attackRate *= (100 - percentChange(0.78, m)) / 100; } },
    { id: "blast", name: "慈悲爆破", max: 5, apply: function () {} },
    { id: "rage", name: "破戒狂怒", max: 5, apply: function () {} },
    { id: "step", name: "疯僧步", max: 5, apply: function (p, m) { p.speed *= (100 + percentChange(1.12, m)) / 100; } },
    { id: "power", name: "金刚体魄", max: 5, apply: function (p, m) { p.damage = Math.round(p.damage * (100 + percentChange(1.2, m)) / 100); } },
    { id: "cool", name: "诵经急转", max: 5, apply: function (p, m) { p.cooldown *= (100 - percentChange(0.82, m)) / 100; } },
    { id: "pickup", name: "佛门广度", max: 5, apply: function (p, m) { p.pickup += Math.round(75 * m); p.xpRate += Math.round(12 * m) / 100; } },
    { id: "volley", name: "多重佛珠", max: 5, apply: function (p, m) { p.projectiles += Math.max(1, Math.round(m)); } },
    { id: "fan", name: "佛珠回响", max: 5, apply: function (p, m) { p.bounces += Math.round(m); } },
    { id: "speed", name: "破风佛珠", max: 5, apply: function (p, m) { p.projectileSpeed *= (100 + percentChange(1.35, m)) / 100; } },
    { id: "heavy", name: "金刚重击", max: 5, apply: function (p, m) { p.damage += Math.round(18 * m); p.attackRate *= 1.08; } },
    { id: "focus", name: "一念定心", max: 5, apply: function () {} },
    { id: "merit", name: "功德回响", max: 5, apply: function (p, m) { p.meritRate += Math.round(20 * m) / 100; } },
    { id: "guard", name: "罗汉金身", max: 5, apply: function (p, m) { p.maxHp += Math.round(35 * m); p.armor += Math.round(2 * m); } },
    { id: "reach", name: "三界广度", max: 5, apply: function (p, m) { p.range += Math.round(55 * m); } },
    { id: "vitality", name: "不坏金身", max: 5, apply: function (p, m) { p.maxHp += Math.round(28 * m); } },
    { id: "recovery", name: "经脉回春", max: 5, apply: function (p, m) { p.regen += Math.round(11 * m) / 20; } },
    { id: "blood", name: "慈悲回生", max: 5, apply: function (p, m) { p.lifesteal += Math.round(2.5 * m) / 100; } }
  ];
  // Each chosen card adds one skill level. Its rarity controls this upgrade's strength.
  skillPool.forEach(function (skill) { skill.weight = 1; });
  ["fist", "power", "heavy", "volley", "fan", "speed"].forEach(function (id) { var s = skillPool.find(function (x) { return x.id === id; }); if (s) s.weight = .45; });
  ["pickup", "guard", "vitality", "recovery", "blood", "step", "merit"].forEach(function (id) { var s = skillPool.find(function (x) { return x.id === id; }); if (s) s.weight = 2.2; });
  var attackSkills = ["staff", "beads", "robe", "sutra", "fist", "blast", "rage", "power", "volley", "fan", "speed", "heavy", "focus"];
  skillPool.forEach(function (skill) { skill.category = attackSkills.indexOf(skill.id) >= 0 ? "attack" : "support"; });
  function categoryLabel(category) { return category === "attack" ? "攻击技能" : "辅助技能"; }
  var restSkill = { id:"rest",name:"静心养息",category:"support",max:999,apply:function(p,m){p.maxHp += Math.round(10*m);} };
  var rarities = [
    { name: "白·普通", color: "#dedbd2", multiplier: 1 },
    { name: "绿·精良", color: "#79d68b", multiplier: 1.25 },
    { name: "蓝·稀有", color: "#72b7ff", multiplier: 1.6 },
    { name: "紫·史诗", color: "#c38aff", multiplier: 2 },
    { name: "橙·传说", color: "#ffb45c", multiplier: 2.6 }
  ];
  skillPool.forEach(function (skill) { skill.desc = upgradeText(skill.id, 1); });
  function potency(p, id) { return p.skillPower && p.skillPower[id] || p.skills[id] || 0; }
  function percentChange(factor, power) {
    return Math.round(Math.abs(Math.pow(factor, power) - 1) * 100);
  }
  function rageReduction(power) { return Math.min(70, percentChange(.65, power)); }
  // Round each level before stacking. Two green +38% upgrades must yield +76%.
  function totalBonus(p, id, base, next) {
    var history = p.skillHistory && p.skillHistory[id];
    var sum = next ? Math.round(base * next) : 0;
    if (!history) return sum + Math.round(base * potency(p,id));
    for (var i = 0; i < history.length; i++) sum += Math.round(base * rarities[history[i]].multiplier);
    return sum;
  }
  function roundedSeconds(seconds) { return Math.max(1, Math.round(seconds * 10)) / 10; }
  function intervalText(seconds) { return roundedSeconds(seconds) + " 秒"; }
  function rarityChances(luck) {
    var t = clamp(Number(luck) || 0, 0, 20) / 20;
    var start = [60, 25, 10, 4, 1], end = [20, 30, 25, 17, 8];
    return start.map(function (v, i) { return v + (end[i] - v) * t; });
  }
  function rollRarity(luck, random) {
    var chances = rarityChances(luck), roll = (random === undefined ? Math.random() : random) * 100;
    for (var i = 0; i < chances.length; i++) { roll -= chances[i]; if (roll < 0) return i; }
    return 4;
  }
  function chooseSkill(p, skill, rarity) {
    if ((p.skills[skill.id] || 0) >= skill.max) return false;
    rarity = Math.max(0, Math.min(4, Math.floor(Number(rarity) || 0)));
    var m = rarities[rarity].multiplier;
    p.skillPower = p.skillPower || {}; p.skillHistory = p.skillHistory || {};
    skill.apply(p, m); p.skills[skill.id] = (p.skills[skill.id] || 0) + 1;
    p.skillPower[skill.id] = (p.skillPower[skill.id] || 0) + m;
    p.skillHistory[skill.id] = p.skillHistory[skill.id] || []; p.skillHistory[skill.id].push(rarity);
    var recovery=upgradeHealing();
    p.hp = recovery===1 ? p.maxHp : p.hp+(p.maxHp-p.hp)*recovery;
    return true;
  }
  function availableSkills(p) {
    return skillPool.filter(function(skill) {
      if (skill.id === "merit" && !meta.wukong && state && state.running) return false;
      return (p.skills[skill.id] || 0) < skill.max;
    });
  }
  function pickUpgradeSkills(p, exclude) {
    var pool = availableSkills(p), picks = [];
    function take(candidates) {
      if (!candidates.length) return;
      // Prefer fresh cards, then preserve category coverage near the level cap.
      if (exclude && exclude.length) {
        var fresh = candidates.filter(function (s) { return !exclude.includes(s); });
        if (fresh.length) candidates = fresh;
      }
      var total = candidates.reduce(function (sum, skill) { return sum + skill.weight; }, 0);
      var roll = Math.random() * total, selected = candidates[candidates.length - 1];
      for (var i = 0; i < candidates.length; i++) {
        roll -= candidates[i].weight;
        if (roll < 0) { selected = candidates[i]; break; }
      }
      picks.push(selected); pool.splice(pool.indexOf(selected), 1);
    }
    // Reserve one attack and one support, then fill the remaining slots.
    var attacks = pool.filter(function (skill) { return skill.category === "attack"; });
    var starters = attacks.filter(function (skill) { return ["heavy","volley","beads","staff","fist","power"].includes(skill.id); });
    take(p.level === 2 && starters.length ? starters : attacks);
    take(pool.filter(function (skill) { return skill.category === "support"; }));
    while (picks.length < (p.choiceCount || 3) && pool.length) take(pool.slice());
    return picks;
  }

  function num(n) { return (Math.round(n * 100) / 100).toString(); }
  function upgradeText(id, m) {
    var texts = {
      staff: "每 2 秒横扫，额外造成 " + Math.round(20 * m) + "% 攻击力伤害，范围 +" + Math.round(15 * m) + "（首次自带 40% 伤害、60 范围）。",
      beads: "每 2 秒额外发射 1 枚青色追魂佛珠，自动转弯寻敌。追魂伤害 +" + Math.round(30 * m) + "% 攻击力、索敌范围 +" + Math.round(40 * m) + "（首次自带 100% 伤害、360 范围）；受技能冷却影响。",
      robe: "护体每 1 秒对周围敌人增加 " + Math.round(15 * m) + "% 攻击力伤害；不抵挡受伤。",
      sutra: "每 7 秒向附近敌人落印，范围伤害增加 " + Math.round(180 * m) + "% 攻击力。",
      fist: "普通攻击间隔再缩短 " + percentChange(.78, m) + "%。",
      blast: "击杀有 25% 概率爆炸，爆炸伤害增加 " + Math.round(70 * m) + "% 攻击力。",
      rage: "气血低于一半时，普攻间隔缩短 " + rageReduction(m) + "%，累计最多缩短 70%。",
      step: "移动速度提高 " + percentChange(1.12, m) + "%。",
      power: "攻击力提高 " + percentChange(1.2, m) + "%。",
      cool: "追魂、横扫、护体和落印的触发间隔缩短 " + percentChange(.82, m) + "%。不影响普攻与功德。",
      pickup: "经验拾取范围 +" + Math.round(75 * m) + "，经验倍率 +" + Math.round(12 * m) + "%。",
      volley: "每次出手额外发射 " + Math.round(m) + " 枚完整伤害佛珠。",
      fan: "每枚佛珠额外弹射 " + Math.round(m) + " 次；每次弹射伤害衰减至上一次的 80%，弹射范围 180。",
      speed: "佛珠飞行速度提高 " + percentChange(1.35, m) + "%。",
      heavy: "攻击力 +" + Math.round(18 * m) + "；普通攻击间隔增加 8%。",
      focus: "佛珠连续直击同一敌人，每层增伤 +" + Math.round(10 * m) + "%，最多 5 层。换目标清空，弹射不影响层数。",
      merit: "击杀功德倍率 +" + Math.round(20 * m) + "%。",
      guard: "最大气血 +" + Math.round(35 * m) + "，每次受伤减少 " + Math.round(2 * m) + " 点（至少受伤 1 点）。",
      reach: "普通攻击锁敌范围 +" + Math.round(55 * m) + "。", vitality: "最大气血 +" + Math.round(28 * m) + "。", recovery: "持续回血，每 20 秒共恢复 " + Math.round(11 * m) + " 点气血。", blood: "每次击杀恢复相当于攻击力 " + Math.round(2.5 * m) + "% 的气血。",
      rest: "最大气血 +" + Math.round(10 * m) + "。"
    };
    return texts[id] || "强化技能。";
  }
  function skillSummary(p, id) {
    switch (id) {
      case "staff": case "beads": case "robe": case "sutra": case "blast": case "rage":
        return attackText(p,id,0);
      case "fist": return "当前普攻间隔 " + intervalText(p.attackRate) + "（含重击影响）";
      case "step": return "当前移动速度 " + Math.round(p.speed * 60) + " / 秒";
      case "power": return "当前攻击力 " + Math.round(p.damage);
      case "cool": return "范围技能冷却倍率 " + Math.round(p.cooldown * 100) + "%";
      case "pickup": return "拾取范围 " + Math.round(p.pickup) + " · 经验倍率 " + Math.round(p.xpRate * 100) + "%";
      case "volley": return "每次共发射 " + p.projectiles + " 枚";
      case "fan": return "每枚弹射 " + p.bounces + " 次";
      case "speed": return "当前弹速 " + Math.round(p.projectileSpeed * 60) + " / 秒";
      case "heavy": return "当前攻击力 " + Math.round(p.damage) + " · 普攻间隔 " + intervalText(p.attackRate);
      case "focus": return "每层增伤 " + totalBonus(p,id,10) + "% · 上限 5 层";
      case "merit": return "功德倍率 " + Math.round(p.meritRate * 100) + "%";
      case "guard": return "最大气血 " + p.maxHp + " · 减伤 " + p.armor;
      case "reach": return "基础锁敌范围 " + p.range;
      case "vitality": case "rest": return "最大气血 " + p.maxHp;
      case "recovery": return "持续回血，每 20 秒共恢复 " + Math.round(p.regen * 20) + " 点气血" +
        (linked(p,bonds[4]) ? "，每秒额外恢复最大气血的 1%" : "");
      case "blood": return "每次击杀恢复相当于攻击力 " + Math.round(p.lifesteal * 100) + "% 的气血";
      default: return "已修行";
    }
  }

  function loadMeta() {
    var raw = null;
    try { raw = localStorage.getItem(storageKey); } catch (e) {}
    if (!raw) return normalizeMeta({});
    try { return normalizeMeta(JSON.parse(raw)); } catch (e2) { return normalizeMeta({}); }
  }
  function normalizeMeta(data) {
    data = data && typeof data === "object" ? data : {};
    var sky=Array.from({length:18},function(_,i){
      return data.hardClears & (1<<i) ? clamp(Math.floor(Number(data.sky?.[i])||0),0,5) : 0;
    });
    var profile = { sky:sky, hardClears: (Number(data.hardClears) || 0) & 0x3ffff, training: trainingLevels(data.training), firstPrizesPaid: !!data.firstPrizesPaid, coins: Math.max(0, Math.floor(Number(data.coins) || 0)), wukong: !!data.wukong, whiteDragon: !!data.whiteDragon, bajie: !!data.bajie, windCleared: !!data.windCleared, shaseng: !!data.shaseng, templeCleared: !!data.templeCleared, boneCleared: !!data.boneCleared, starCleared: !!data.starCleared, lotusCleared: !!data.lotusCleared, lionCleared: !!data.lionCleared, flameCleared: !!data.flameCleared, riverCleared: !!data.riverCleared, ritualCleared: !!data.ritualCleared, iceCleared: !!data.iceCleared, oxCleared: !!data.oxCleared, springCleared: !!data.springCleared, venomCleared: !!data.venomCleared, emberCleared: !!data.emberCleared, companion: selectedCompanion(data), upgrades: data.upgrades || 0, luck: clamp(Math.floor(Number(data.luck) || 0), 0, 20), summonLevel: clamp(Math.floor(Number(data.summonLevel) || 0), 0, 50) };
    profile.lotusSeen = data.lotusSeen === true;
    profile.parrySeen = data.parrySeen === true;
    profile.trainingSpent = Number.isSafeInteger(data.trainingSpent) && data.trainingSpent >= 0
      ? data.trainingSpent : previousTrainingSpent(profile);
    if(window.DragonHorse) DragonHorse.restore(profile,data);
    return profile;
  }
  function coinRate(luck) { return 27 + clamp(luck || 0, 0, 20) / 2; }
  function coinTier(chapter) { return Math.floor((chapter - 1) / 3); }
  function firstPrize(chapter) { return 100 + 50 * coinTier(chapter); }
  function clearKey(chapter) {
    return chapter <= 3 ? [null, "wukong", "whiteDragon", "bajie"][chapter] : extraChapters[chapter].clear;
  }
  function creditOldClears() {
    if (meta.firstPrizesPaid) return;
    var amount = 0;
    for (var id = 1; id <= lastChapter; id++) {
      if (typeof oneChapter !== "undefined" && oneChapter && id !== trialChapter) continue;
      if (meta[clearKey(id)]) amount += firstPrize(id);
    }
    meta.firstPrizesPaid = true;
    if (amount) {
      meta.coins += amount;
      saveMeta();
      say("已补发首通奖励 " + amount + " 金币");
    }
  }
  function coinLedger() {
    return { mob:0, elite:0, boss:0, bonus:0, first:0 };
  }
  function dropCoins(e) {
    var kind = e.boss ? "boss" : e.elite ? "elite" : "mob";
    if (kind === "mob" && Math.random() >= coinRate(state.luck) / 100) return;
    var amount = kind === "boss" ? 100 + 10 * (state.chapter - 1) :
      kind === "elite" ? 10 + Math.floor(Math.random() * 6) : 5;
    if (e.chief) amount*=2;
    if (kind === "elite" && state.training && state.training.double && Math.random() < .2) {
      amount *= 2;
      popup("点石成金 +" + amount,e.x,e.y-72,"#ffdc75");
    }
    var ledger = state.coins || (state.coins = coinLedger());
    ledger[kind] += amount;
    state.runCoins += amount;
    if (state.coinFlight) state.coinFlight.drop(screenX(e.x), screenY(e.y) - 22, amount, kind);
    else globalThis.TangAudio?.play("coin");
  }
  function settleCoins(win) {
    var ledger = state.coins, chapter = state.chapter;
    ledger.bonus = Math.round(ledger.mob * coinTier(chapter) / 10);
    if (win && !meta[clearKey(chapter)]) ledger.first = firstPrize(chapter);
    ledger.hard = win && state.hard ? Math.round((state.runCoins + ledger.bonus) * (state.rank?state.challenge.config.bonus:HARD_BONUS) / 100) : 0;
    state.runCoins += ledger.bonus + ledger.first + ledger.hard;
    meta.coins += state.runCoins;
    var lines = [["小怪掉落",ledger.mob],["章节加成",ledger.bonus],["精英",ledger.elite],
      ["首领",ledger.boss],["首次通关",ledger.first],[state.rank ? state.challenge.config.name+" +"+state.challenge.config.bonus+"%" : "困难通关 +"+HARD_BONUS+"%",ledger.hard]];
    $("coinBreakdown").innerHTML = lines.filter(function(line, i) { return !i || line[1]; })
      .map(function(line) { return "<span>" + line[0] + " <b>+" + line[1] + "</b></span>"; }).join("");
  }
  // Shared by the shop, storage migration, refunds and the in-battle snapshot.
  function trainingCatalog() {
    return [
      ["power","金刚拳法","attack",10], ["haste","疾风念珠","attack",10],
      ["crit","慧眼破障","attack",10], ["magic","佛法无边","attack",10],
      ["health","金刚不坏","survival",20], ["guard","铜皮铁骨","survival",10],
      ["stride","草履生风","survival",10], ["spring","回春心经","survival",5],
      ["dash","踏云无踪","survival",5],
      ["reach","广结善缘","support",10], ["xp","潜心悟道","support",10],
      ["merit","功德圆满","support",10], ["refresh","慧根深种","support",3],
      ["luck","福缘深厚","support",20],
      ["summonLevel","师徒同心","ally",50], ["allyPower","降妖伏魔","ally",10],
      ["allyGuard","佛门护佑","ally",10],
      ["revive","起死回生","special",1,30000], ["opening","开门见佛","special",1,20000],
      ["four","四大皆空","special",1,50000], ["double","点石成金","special",1,2000],
      ["blessing","佛光普照","special",1,20000]
    ].map(function (row) {
      return {id:row[0],name:row[1],group:row[2],max:row[3],price:row[4]};
    });
  }
  function legacyTraining(id) { return id === "luck" || id === "summonLevel"; }
  function trainingLevels(data) {
    var levels = {};
    trainings.forEach(function (item) {
      if (!legacyTraining(item.id)) {
        var n = Number(data && data[item.id]);
        levels[item.id] = Number.isFinite(n) ? clamp(Math.floor(n),0,item.max) : 0;
      }
    });
    return levels;
  }
  function trainingLevel(item, profile = meta) {
    return (legacyTraining(item.id) ? profile[item.id] : profile.training && profile.training[item.id]) || 0;
  }
  // Only saves without a spending ledger need the old price schedule.
  function previousTrainingSpent(profile) {
    const specials = {revive:5000, opening:3000, four:8000, double:2000, blessing:4000};
    const costs = [100,150,200,300,450,650,900,1200,1600,2100];
    let spent = 0;
    for (const item of trainings) {
      for (let n=0; n<trainingLevel(item,profile); n++) {
        const price = item.id === "luck" ? 50 + n * 25 :
          item.id === "summonLevel" ? 50 * 2 ** n :
          specials[item.id] || costs[n] || 2100 + (n - 9) * 500;
        spent += price;
      }
    }
    return spent;
  }
  function trainingCost(item, level) {
    if (item.price) return item.price;
    if (trainingSteps[item.id]) return trainingSteps[item.id][level];
    const first = 100, last = trainingFinalPrices[item.id];
    if (last) {
      // Interpolate between the first and final purchase, rounding only the quoted price.
      return Math.round(first * (last / first) ** (level / (item.max - 1)));
    }
    return first * 2 ** level;
  }
  function buyTraining(id) {
    if (state && state.running) return false;
    var item = trainings.find(function (entry) { return entry.id === id; });
    if (!item) return false;
    var level = trainingLevel(item), price = trainingCost(item, level);
    if (level >= item.max || meta.coins < price) return false;
    if (!meta.training) meta.training = trainingLevels();
    var store = legacyTraining(id) ? meta : meta.training;
    store[id] = level + 1;
    meta.coins -= price;
    meta.trainingSpent = (meta.trainingSpent || 0) + price;
    saveMeta(); updateMenu(); globalThis.TangAudio?.play("buy");
    return true;
  }
  function trainingRefund() {
    const spent = meta.trainingSpent || 0;
    const fee = Math.min(100,Math.ceil(spent / 20));
    return {spent, fee, refund:spent-fee};
  }
  function resetTraining(confirmed) {
    if (state && state.running) return false;
    var quote = trainingRefund();
    if (!quote.spent || confirmed !== quote.spent) return false;
    meta.luck = meta.summonLevel = 0;
    meta.training = trainingLevels();
    meta.trainingSpent = 0;
    meta.coins += quote.refund;
    saveMeta(); updateMenu();
    say("修行已重置 · 返还 " + quote.refund + " 金币");
    return true;
  }
  function buyLuck() { return buyTraining("luck"); }
  function buySummonUpgrade() { return buyTraining("summonLevel"); }
  function summonDuration(level) { return 5 + clamp(level || 0, 0, 50) / 10; }

  function saveMeta() { try { localStorage.setItem(storageKey, JSON.stringify(meta)); } catch (e) {} }
  function $(id) { return document.getElementById(id); }
  function show(el) { el.classList.remove("hidden"); }
  function hide(el) { el.classList.add("hidden"); }
  function rand(min, max) { return min + Math.random() * (max - min); }
  function dist(a, b) { var x = a.x - b.x; var y = a.y - b.y; return Math.sqrt(x * x + y * y); }
  function clamp(n, min, max) { return Math.max(min, Math.min(max, n)); }
  function say(text) { if (state) state.skillNotice = null; var t = $("toast"); t.textContent = text; t.classList.add("show"); clearTimeout(say.timer); say.timer = setTimeout(function () { t.classList.remove("show"); }, text.length>16 ? 3400 : 1800); }

  // Offer context is shared by the handbook, the upgrade screen and the in-run summary.
  // Each pair evolves immediately in either order. No extra roll or skill slot.
  const evolutions = {
    halo: {pair:["volley","speed"], name:"万佛朝宗", desc:"附近有敌人时，每 5 秒向八方发射金珠，每枚造成 80% 攻击力伤害。"},
    fist: {pair:["heavy","fist"], name:"大力金刚拳", desc:"每 4 次普攻，向目标砸下拳影，范围伤害为攻击力的 180%。"},
    thunder: {pair:["fan","blast"], name:"雷音震世", desc:"每枚佛珠首次弹射命中时，引爆半径 72 的雷音，造成 60% 攻击力伤害。"},
    ward: {pair:["guard","robe"], name:"不动明王", desc:"受伤后反震周围敌人，造成 150% 攻击力伤害，冷却 3 秒。"},
    sight: {pair:["focus","power"], name:"佛眼破妄", desc:"直击同一目标从第 3 次起破甲，直击伤害提高 25%，无视精英铁甲。"},
    wrath: {pair:["rage","blood"], name:"魔佛一念", desc:"气血低于一半时，普攻伤害提高 30%，击杀回血翻倍。"}
  };
  for(const bond of Object.values(evolutions))bond.evolution=true;
  var bonds = [
    { pair:["beads","fan"], name:"双龙戏珠", desc:"每次追魂从左右各发射一枚青珠。" },
    { pair:["staff","robe"], name:"金刚伏魔", desc:"锡杖横扫半径增加 40，伤害翻倍。" },
    { pair:["sutra","blast"], name:"红莲业火", desc:"落印时必定引爆半径 105 的红莲，追加 200% 攻击力伤害。" },
    { pair:["step","pickup"], name:"步步生莲", desc:"踏云步会吸取全场经验，基础冷却缩至 3 秒。" },
    { pair:["vitality","recovery"], name:"生生不息", desc:"每秒额外恢复最大气血的 1%。" }
  ].concat(Object.values(evolutions));
  function linked(p, bond) { return bond.pair.every(function (id) { return !!p.skills[id]; }); }
  function pairNotes(p,id) {
    const notes=[];
    for(const bond of bonds){
      if(!bond.pair.includes(id) || linked(p,bond))continue;
      const mate=bond.pair.find(key=>key!==id);
      const ready=!!p.skills[mate];
      const action=bond.evolution ? "进化" : "激活";
      notes.push({bond,ready,text:ready ? action+"「"+bond.name+"」"+bond.desc :
        "搭配"+skillName(mate)+" → "+bond.name});
    }
    return notes.sort((a,b)=>Number(b.ready)-Number(a.ready));
  }
  function skillName(id) { return skillPool.find(function(s) { return s.id === id; }).name; }
  function skillLinks(p, activeOnly) {
    var unlocked = bonds.filter(function (b) { return linked(p, b); });
    if (activeOnly && !unlocked.length) return '<p>本局未激活技能联动</p>';
    var title = '技能联动 · 已激活 ' + unlocked.length + ' / ' + bonds.length;
    if (activeOnly) {
      title += '<span class="bond-names">' + unlocked.map(function (b) {
        return '<span>' + b.name + '</span>';
      }).join('') + '</span>';
    }
    var list = (activeOnly ? unlocked : bonds).map(function (b) {
      var active = unlocked.includes(b);
      return '<article><b class="' + (active ? 'bond' : '') + '">' + (active ? '已激活 · ' : '') + (b.evolution?'进化 · ':'') + b.name + '</b><p>' +
        b.pair.map(function (id) { return (p.skills[id] ? '✓ ' : '') + skillName(id); }).join(' ＋ ') + '<br>' + b.desc + '</p></article>';
    }).join('');
    return '<details><summary>' + title + '</summary>' + list + '</details>';
  }
  function guide(page) {
    if (page === "bonds") {
      return bonds.map(function (bond) {
        var pair = bond.pair.map(function (id) {
          return '<span><i aria-hidden="true" class="pixel-icon icon-' + id + '"></i>' + skillName(id) + '</span>';
        }).join(' ＋ ');
        return '<article><b>' + (bond.evolution?'进化 · ':'') + bond.name + '</b><div class="guide-pair">' + pair + '</div><p>' + bond.desc + '</p></article>';
      }).join('');
    }
    if (page === "skills") {
      return skillGroups(skillPool, "guide", function (s) {
        return '<article><i aria-hidden="true" class="pixel-icon icon-' + s.id + '"></i><b>' + s.name + '</b><p>' + s.desc + '</p></article>';
      });
    }
    return '<article><b>闯关要诀</b><p>按住战场任意位置，拖动摇杆走位，松手即停。也可移动鼠标或按方向键，唐僧会自动出招。踏云步沿移动方向闪避，基础冷却 4 秒。首领技能即将命中时按踏云步。若在 1 秒无敌时间内挡下招式，唐僧会自动反击，基础伤害为首领最大气血的 3%。每次闪避最多反击一次。提前离开攻击范围不会触发。</p>' +
      '<p>开门见佛可额外获得一次开局选技。首次降妖自动收取经验并获得一次顿悟。开局 30 秒后，每分钟出现一朵金莲。12 秒内靠近可吸取全场经验，本局攻击力提高 15%。坚持 5 分钟迎战首领，击败首领方可过关。</p></article>' +
      '<article><b>因果金币</b><p>近战和远程小怪各有 27% 的概率掉落 5 金币，未掉落时没有金币。幸运每升一级，掉率增加千分之五，满级为 37%。金币自动飞入右上角，无需拾取。</p><p>可升级的修行首级均为 100 金币。上限 10 级的项目费用逐级翻倍。金刚不坏和福缘深厚最后一级各需 10 万金币，师徒同心最后一级需 100 万金币。回春心经、踏云无踪、慧根深种升满分别共需 15000、30000、10000 金币。特殊修行按标价一次习得。</p><p>每过三章，小怪金币的结算加成提高 10%，最高 50%。首领奖励从 100 金币起，每章增加 10。每章首次通关另得 100～350 金币。战败保留本局所得，主动退出则放弃。</p></article>' +
      '<article><b>远程妖怪与精英</b><p>普通和困难模式从第四关起，近战和远程小怪逐关增强，首领登场前也会刷得更快。天劫沿用各重难度的独立加成。</p><p>开局前 10 秒和前 6 只常规小怪只刷近战。此后远程小怪占比为 30%，到 1 分 40 秒升至 35%，3 分 20 秒起为 40%。场上远程小怪达到上限后改刷近战。</p><p>蓝色血条的妖怪会停下瞄准。金色进度沿红线推进，走满就发射。看到红线后横移，飞弹不会追踪。连续发射两次后，它会靠近唐僧。首领登场后，普通小怪每秒刷新一只。普通模式下，第 2 分钟和第 4 分钟各出现一只精英。首领战满 20 秒后，若场上没有精英，首领可从金色法阵召唤一只，冷却 45 秒。</p><p>金色血条标记精英，每关的精英都有独特外形和招式。看到招式名后，让唐僧的双脚离开红色区域。踏云步能躲避，八戒的击退能打断施法。每招最多命中一次，击败精英可得 10～15 金币。习得点石成金后，有 20% 的概率翻倍。</p></article>' +
      '<article><b>首领狂暴</b><p>普通模式下首领气血降至一半时解锁专属招式。虎力大仙和铁扇公主会提前交棒，各自在本阶段过半时解锁。困难模式在气血降至 70% 时解锁，天劫从登场起解锁。狂暴后，常规招式的冷却时间在普通模式缩短 50%，困难模式缩短 70%，一至五重天劫缩短 85%。蓄力和预警时长不变。</p><p>头顶带「狂」的招式会提前标出危险区域。读条结束时第一击落下，后续各处依次结算，每次施法最多命中一次。踩准时机使用踏云步可以反击。</p></article>' +
      '<article><b>困难模式</b><p>普通通关后在地图挑战困难。每局抽取两项劫难，暂停可查看，重试保留本局词条。第 1 分钟精英登场，第 2 分钟远程增援，第 3 分钟双精英，第 4 分钟出现 20 秒妖潮，最后 30 秒精英统领登场。</p><p>小怪气血提高 20%，精英提高 30%。统领的金币掉落翻倍。首领有 10 万气血，技能范围更大，伤害提高 20%，连招后落下劫印。精英首次召唤等待 12 秒，冷却 28 秒。首领气血降至 70% 时追击加速 15%，降至 35% 时进入绝境并解锁绝技。绝境沿用狂暴的冷却时间。每次转阶段短暂免伤。</p><p>劫印和绝技命中会造成劫伤。前五章的常规招式仅在绝境时附带劫伤，从五庄观起全程附带。受劫伤后 4 秒内无法回血，再受劫伤会额外增加气血上限 10% 的基础伤害，并刷新持续时间。踏云步反击可立即解除。复活不受影响。从白骨岭起，狂暴后首领还会施展双重劫印。先离开内圈，待内圈变青后折返，或直接冲出外圈。困难胜利时，本局总金币额外增加 80%，含章节加成。</p></article>' +
      '<article><b>五重天劫</b><p>困难通关后，点击地图上的「天劫」逐重挑战。每章单独记录最高重数，可随时重玩困难或已通关的重数。每重继承之前的机制。一至五重的首领技能范围均比基础值扩大 '+SKY_BOSS_RANGE_BONUS+'%，全屏招式的安全区相应缩小。天劫额外金币按本重奖励计算，与困难加成不叠加。疾行精英移速提高 30%，雷鸣精英召雷，铁甲精英减伤 30%。劫伤期间也无法通过升级回血。</p><p>一、二重为本章关卡图标添加铜饰、银饰。任意关通过三、四重，永久解锁金莲佛光、流光佛珠。五重通关获得本章降妖称号。十八关全部五重通关后，解锁「旃檀功德佛」称号与法相，另获「渡劫成圣」专属称号。外观自动生效，不改变属性。</p></article>' +
      '<article><b>自动选敌</b><p>首领战中，普攻、追魂、弹射和落印会先打能近身攻击唐僧的小怪。多只贴身时，先打气血最低的。解围后优先锁定射程内的首领，双王同时在射程内时先打较近的一位。首领离开普攻范围后，普攻会优先清理残血小怪。</p></article>' +
      '<article><b>降妖破阵</b><p>五行山普通模式首次通关前，首领战满 1 分钟后，每击杀 12 只小怪，悟空帮你打掉首领 3% 的最大气血。其他正式战斗满 2 分钟后，每击杀 20 只小怪，扣除首领最大气血的 1%。护法和连锁爆炸的击杀也计入，双王共用一条血量，只扣一次。</p></article>';
  }
  function chime(notes, length, volume) {
    const bus = globalThis.TangAudio?.chimeBus;
    if (!bus) return;
    const audio = bus.context;
    notes.forEach(function (note, i) {
      var osc = audio.createOscillator(), gain = audio.createGain(), t = audio.currentTime + i * .075;
      osc.type = "triangle"; osc.frequency.value = note;
      gain.gain.setValueAtTime(.0001, t); gain.gain.exponentialRampToValueAtTime(volume || .05, t + .012);
      gain.gain.exponentialRampToValueAtTime(.0001, t + length);
      osc.connect(gain); gain.connect(bus); osc.start(t); osc.stop(t + length);
    });
  }
  $("campClose").addEventListener("click",function(){ hide($("camp")); globalThis.TangAudio?.play("tap"); });
  var guidePages = ["rules","bonds","skills"];
  function skillGroups(skills, prefix, render, preferred) {
    var active = skills.some(function (s) { return s.category === preferred; }) ? preferred :
      skills.length && !skills.some(function (s) { return s.category === "attack"; }) ? "support" : "attack";
    var buttons = "", lists = "";
    ["attack","support"].forEach(function (category) {
      var group = skills.filter(function (s) { return s.category === category; });
      var label = categoryLabel(category);
      var id = prefix + "-" + category, selected = category === active;
      buttons += '<button data-category="'+category+'" aria-controls="'+id+'" aria-pressed="'+selected+'">'+label+' <span>'+group.length+'</span></button>';
      var empty = skills.length || prefix === "result" ? "本局尚未习得"+label+"。" : "尚未习得技能。击败敌人、拾取经验后顿悟。";
      lists += '<section id="'+id+'" aria-label="'+label+'"'+(selected ? '' : ' class="hidden"')+'>' +
        (group.length ? group.map(render).join("") : '<p class="modal-sub">'+empty+'</p>') + '</section>';
    });
    var intro = prefix === "guide" ? '<p>以下为普通品质的单次收益。每项最高 5 级。</p>' : "";
    return '<div class="skill-categories" role="group" aria-label="修行分类">'+buttons+'</div>' + intro + lists;
  }
  function switchSkillGroup(event) {
    var selected = event.target.closest("button[data-category]");
    if (!selected) return;
    this.querySelectorAll("button[data-category]").forEach(function (button) {
      button.setAttribute("aria-pressed", String(button === selected));
      $(button.getAttribute("aria-controls")).classList.toggle("hidden", button !== selected);
    });
    if (this === $("currentSkillsList")) {
      state.skillCategory = selected.dataset.category;
      var scroll = this.parentElement;
      scroll.scrollTop = Math.min(scroll.scrollTop, this.offsetTop);
    } else if (this === $("resultBuild")) {
      // Both categories share the report's single scrolling surface.
      resultScroll.scrollTop = this.offsetTop;
      updateResultHint();
    } else this.scrollTop = 0;
  }
  $("skillsPage").addEventListener("click", switchSkillGroup);
  $("currentSkillsList").addEventListener("click", switchSkillGroup);
  $("resultBuild").addEventListener("click", switchSkillGroup);

  var resultScroll = $("resultScroll"), resultMore = $("resultMore");
  function resultAtEnd() {
    return resultScroll.scrollTop + resultScroll.clientHeight >= resultScroll.scrollHeight - 2;
  }
  function updateResultHint() {
    if (!resultScroll.clientHeight) return;
    // Include the space freed by hiding the hint, so short reports never
    // get stuck with a button that causes its own overflow.
    var fits = $("resultBody").offsetHeight <= resultScroll.clientHeight + resultMore.offsetHeight + 1;
    resultMore.classList.toggle("hidden", fits);
    if (fits) return;
    var end = resultAtEnd();
    resultMore.classList.toggle("at-end", end);
    var label = end ? "返回顶部" : "上滑或点此查看更多";
    if ($("resultMoreText").textContent !== label) $("resultMoreText").textContent = label;
  }
  resultMore.addEventListener("click", function () {
    // Keep a little overlap so the next page starts with familiar text.
    var jump = Math.max(1, Math.floor(resultScroll.clientHeight * .8));
    var top = resultAtEnd() ? 0 : resultScroll.scrollTop + jump;
    if (resultScroll.scrollTo) resultScroll.scrollTo({top:top, behavior:quietMotion ? "auto" : "smooth"});
    else resultScroll.scrollTop = top;
  });
  resultScroll.addEventListener("scroll", updateResultHint, {passive:true});
  if (typeof ResizeObserver !== "undefined") {
    var resultObserver = new ResizeObserver(function () { requestAnimationFrame(updateResultHint); });
    resultObserver.observe(resultScroll);
    resultObserver.observe($("resultBody"));
  } else {
    $("resultLinks").addEventListener("toggle", updateResultHint, true);
    $("resultArt").addEventListener("load", updateResultHint);
    if (window.addEventListener) window.addEventListener("resize", updateResultHint);
  }
  function selectGuidePage(key) {
    guidePages.forEach(function (name) {
      var active = name === key, tab = $(name+"Tab"), page = $(name+"Page");
      tab.setAttribute("aria-selected", String(active));
      tab.tabIndex = active ? 0 : -1;
      page.classList.toggle("hidden", !active);
      if (active) {
        if (!page.childElementCount) page.innerHTML = guide(name);
        page.scrollTop = 0;
      }
    });
    $(key+"Tab").focus({preventScroll:true});
  }
  guidePages.forEach(function (name, index) {
    var tab = $(name+"Tab");
    tab.addEventListener("click", function () { selectGuidePage(name); });
    tab.addEventListener("keydown", function (event) {
      var count = guidePages.length, next;
      if (event.key === "ArrowRight") next = (index+1)%count;
      else if (event.key === "ArrowLeft") next = (index+count-1)%count;
      else if (event.key === "Home") next = 0;
      else if (event.key === "End") next = count-1;
      else return;
      event.preventDefault();
      selectGuidePage(guidePages[next]);
    });
  });
  function openCamp(key, title) {
    $("campTitle").textContent = title;
    $("camp").classList.toggle("training-open",key === "train" || key === "ally");
    if (trainingUI) trainingUI.open(key);
    $("camp").classList.toggle("guide-open",key === "guide");
    $("camp").classList.toggle("mount-open",key==="mount");
    ["train","ally","guide","memory","mount"].forEach(function (k) { $(k + "Panel").classList.toggle("hidden", k !== key); });
    show($("camp")); $("campClose").closest(".modal-card").scrollTop = 0;
    if (key === "guide") selectGuidePage("rules");
    if (key === "mount") stable.open();
    globalThis.TangAudio?.play("tap");
  }
  ["train","ally","guide","mount"].forEach(function (key, index) {
    $(key + "Btn").addEventListener("click",function(){ openCamp(key, ["修行","护法","西行图鉴","白龙马"][index]); });
  });
  for (var spark = 0; spark < 44; spark++) {
    var mote = document.createElement("i");
    mote.style.cssText = "left:" + (spark*43%100) + "%;top:" + (spark*79%112) + "%;animation-delay:-" + spark*.71 + "s";
    $("embers").appendChild(mote);
  }
  function loadLandmark(image) {
    if (!image.hasAttribute("src")) image.src = image.dataset.src;
  }
  function firstViewImages() {
    const scroll = $("journeyScroll");
    const bounds = scroll.getBoundingClientRect();
    const images = [tangImage, skillSheet, extraSkillSheet];
    for (const image of scroll.querySelectorAll(".chapter-landmark")) {
      const rect = image.parentElement.getBoundingClientRect();
      if (rect.bottom <= bounds.top || rect.top >= bounds.bottom) continue;
      loadLandmark(image);
      images.push(image);
    }
    return images;
  }
  function watchLandmarks() {
    const scroll = $("journeyScroll");
    const remaining = scroll.querySelectorAll(".chapter-landmark:not([src])");
    if (!window.IntersectionObserver) return remaining.forEach(loadLandmark);
    const observer = new IntersectionObserver(entries => {
      for (const entry of entries) {
        if (!entry.isIntersecting) continue;
        loadLandmark(entry.target);
        observer.unobserve(entry.target);
      }
    }, {root:scroll, rootMargin:"50% 0px"});
    remaining.forEach(image => observer.observe(image));
  }
  function journeyImage(chapter) {
    if (!journeyImages.has(chapter)) {
      const image = new Image();
      image.alt = "";
      image.decoding = "async";
      image.src = landscapeURL(chapter);
      journeyImages.set(chapter, image);
    }
    return journeyImages.get(chapter);
  }
  function requestJourneyScene(chapter, scrolling) {
    // Dwell on a chapter, not on a particular scroll offset.
    if (scrolling && journeyRequest?.chapter === chapter) return;
    if (journeyRequest?.timer) clearTimeout(journeyRequest.timer);
    const request = journeyRequest = {chapter};
    if (chapter === journeyChapter) return;
    function load() {
      if (request !== journeyRequest || !$("journeyScroll").clientHeight) return;
      const image = journeyImage(chapter);
      for (const id of journeyImages.keys()) {
        if (Math.abs(id - chapter) > 1) journeyImages.delete(id);
      }
      function ready() {
        if (request !== journeyRequest || !image.naturalWidth) return;
        request.image = image;
        showJourneyScene(request);
        if (window.routeBoot && journeyChapter === chapter) {
          window.routeBoot.finish();
          watchLandmarks();
          globalThis.TangAudio?.prepare?.();
        }
        // Fetch neighbouring panoramas only after the focused scene is visible.
        if (chapter > 1) journeyImage(chapter - 1);
        if (chapter < lastChapter) journeyImage(chapter + 1);
      }
      function failed() {
        if (request === journeyRequest) window.routeBoot?.fail();
        if (journeyImages.get(chapter) === image) journeyImages.delete(chapter);
      }
      if (window.routeBoot) {
        const first = [image, ...firstViewImages()];
        Promise.all(first.map(img => img.decode ? img.decode() : new Promise((resolve, reject) => {
          if (img.complete) return img.naturalWidth ? resolve() : reject();
          img.onload = resolve;
          img.onerror = reject;
        }))).then(ready, failed);
      }
      else if (image.decode) image.decode().then(ready, failed);
      else if (image.complete) ready();
      else { image.onload = ready; image.onerror = failed; }
    }
    if (scrolling) request.timer = setTimeout(load, 200);
    else load();
  }
  function showJourneyScene(request) {
    const {chapter, image} = request;
    if (chapter === journeyChapter || !$("journeyScroll").clientHeight) return;
    const stack = $("journeyScenes");
    const reduced = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (journeyFade && reduced) {
      journeyFade.cancel();
      journeyFade = null;
    }
    if (journeyFade) {
      // Reverse in place, or let the current blend finish before showing
      // the latest destination. Never stack a third scene.
      if (stack.firstElementChild.firstElementChild.src !== image.src &&
          stack.lastElementChild.firstElementChild.src !== image.src) return;
      journeyFade.reverse();
    }
    journeyChapter = chapter;
    // Replays can start from a later chapter's save. Warm the battle tiles
    // while the journey screen still shows the chapter panorama.
    var tiles = tileScenes[chapter];
    if (tiles && !landscapes[chapter] && (!tiles.unlock || meta[tiles.unlock])) prepareScene(chapter);
    var second = chapter >= 7 && chapter < 10;
    $("volumeLabel").textContent = chapter >= 16 ? "第五卷　·　一扇清凉" : chapter >= 13 ? "第四卷　·　斗法西行" : chapter >= 10 ? "第三卷　·　水火照心" : second ? "第二卷　·　照见真身" : "第一卷　·　初踏西行";
    menu.classList.toggle("volume-two",second);
    menu.classList.toggle("volume-three",chapter >= 10 && chapter < 13);
    menu.classList.toggle("volume-four",chapter >= 13 && chapter < 16);
    menu.classList.toggle("volume-five",chapter >= 16);
    if (journeyFade) return;
    const layer = document.createElement("div");
    layer.className = "journey-scene";
    layer.style.setProperty("--landscape", 'url("' + landscapeURL(chapter) + '")');
    layer.appendChild(image);
    if (!stack.childElementCount || reduced || !layer.animate) {
      stack.replaceChildren(layer);
      return;
    }
    const previous = stack.lastElementChild;
    stack.appendChild(layer);
    const fade = journeyFade = layer.animate([{opacity:0},{opacity:1}],
      {duration:600, easing:"ease-in-out", fill:"both"});
    fade.onfinish = function () {
      if (fade !== journeyFade || fade.playState !== "finished") return;
      (fade.playbackRate < 0 ? layer : previous).remove();
      fade.cancel();
      journeyFade = null;
      if (journeyRequest?.image) showJourneyScene(journeyRequest);
    };
  }
  $("journeyScroll").addEventListener("scroll",function(){
    if (!this.clientHeight || !journeyStops.length) return;
    var closest = 1;
    for (var id = 2; id <= lastChapter; id++) {
      if (Math.abs(this.scrollTop - journeyStops[id]) < Math.abs(this.scrollTop - journeyStops[closest])) closest = id;
    }
    requestJourneyScene(closest, true);
  },{passive:true});
  function trailMap(current) {
    var path = '';
    for (var i = 0; i < lastChapter-1; i++) {
      var left = (lastChapter-i) % 2 === 0, x = left ? 26 : 74, y = i * 100;
      var curve = 'M' + x + ' ' + y + ' C' + (left ? 62 : 38) + ' ' + y + ' ' + (100-x) + ' ' + (y+40) + ' ' + (100-x) + ' ' + (y+100);
      path += '<path d="' + curve + '" fill="none" stroke="' + (lastChapter-i <= current ? '#ffcf62' : '#ffe7b4') + '" stroke-width="4" stroke-linecap="round" stroke-dasharray="1 11" vector-effect="non-scaling-stroke"/>';
    }
    $("trail").innerHTML = '<svg viewBox="0 0 100 ' + (lastChapter-1)*100 + '" preserveAspectRatio="none">' + path + '</svg>';
  }

  function updateMenu() {
    $("balance").textContent = meta.coins;
    $("menuCoins").textContent = meta.coins;
    refreshJourneyMap();
    $("menuUnlock").textContent = "唐僧" + (meta.wukong ? " · 悟空" : "") + (meta.whiteDragon ? " · 白龙马" : "") + (meta.bajie ? " · 八戒" : "") + (meta.shaseng ? " · 沙悟净" : "");
    if (trainingUI) trainingUI.render(meta);
    if (stable) stable.refresh();
    $("luckCoinRate").textContent = coinRate(meta.luck) + "%";
    $("luckRates").innerHTML = rarityChances(meta.luck).map(function (rate, i) {
      return '<span class="rarity-' + i + '">' + rarities[i].name + '<b>' + num(rate) + '%</b></span>';
    }).join("");
  }
  var trainingUI = window.TrainingUI && $("camp").querySelector && window.TrainingUI.create(trainings, {
    level:trainingLevel, cost:trainingCost, buy:buyTraining, refund:trainingRefund, reset:resetTraining,
    equip:function(kind){
      if(!meta.wukong || !meta[kind])return;
      meta.companion=kind;
      saveMeta();
      trainingUI.render(meta);
    }
  });
  var stable=window.DragonHorse && $("mountPanel").querySelectorAll && DragonHorse.menu($,meta,tangSheet,function(){
    saveMeta();updateMenu();globalThis.TangAudio?.play("tap");
  });
  creditOldClears();
  updateMenu();

  function chapterName(id) {
    return id <= 3 ? ["","五行山","鹰愁涧","高老庄"][id] : extraChapters[id].name;
  }
  function renderTrial(rank){
    var id=challengeChapter, limit=maxRank(id), key=id+"-"+rank;
    if(!Number.isInteger(rank)||rank<0||rank>limit)return;
    previewRank=rank;
    var config=window.HardMode.configFor(id,rank),skill=window.HardMode.titles[id];
    if(!previews[key])previews[key]=window.HardMode.roll(Math.random,rank);
    $("trialName").textContent=rank ? config.name+" · "+(rank<=meta.sky[id-1]?"已渡":"待渡") : "困难挑战";
    $("skyRanks").innerHTML=["困难"].concat(skyNames.slice(1)).map(function(name,n){
      var done=n===0 ? limit>0 : n<=meta.sky[id-1];
      return '<button data-rank="'+n+'" aria-pressed="'+(n===rank)+'" '+(n>limit?'disabled':'')+'>'+name+
        '<small>'+(n>limit?"未解锁":done?"已通关":"可挑战")+'</small></button>';
    }).join("");
    $("trialHP").textContent=config.hp.toLocaleString("en-US");
    $("trialPrize").textContent="+"+config.bonus+"%";
    $("skyRules").innerHTML=rank ?
      '<p class="sky-scale">小怪气血 +'+config.mob+'%　敌方伤害 +'+config.damage+'%　首领技能范围 +'+SKY_BOSS_RANGE_BONUS+'%</p>'+
      '<details><summary>'+skyRules[rank]+'</summary>'+
      (rank>1?'<p>继承前 '+(rank-1)+' 重机制</p>'+skyRules.slice(1,rank).map(function(t){return '<p>'+t+'</p>';}).join(""):"")+
      '<p>本章首通奖励 · '+skyReward(id,rank)+'</p></details>' :
      '<p>'+(limit ? "已开放天劫，可切换上方重数。" : "本章困难通关后，逐重解锁天劫。")+'</p>';
    $("hardTraits").innerHTML=traitList(previews[key]);
    $("hardSkill").innerHTML=(rank?"出场即狂暴，气血降至 ":"气血降至 70% 时狂暴，")+"35% 时施展<b>「"+skill[0]+"」</b>。"+skill[1]+"。";
    $("woundRule").textContent=(id<6?"劫印、绝技和绝境阶段的技能":"首领技能")+"命中后，"+config.wound+" 秒内无法回血，再受劫伤追加气血上限 "+config.repeat+"% 的基础伤害。踏云步反击可解除。";
    $("confirmHard").textContent="挑战"+(rank?skyNames[rank]:"困难");
  }
  $("skyRanks").addEventListener("click",function(event){
    var btn=event.target.closest("button[data-rank]");
    if(btn && !btn.disabled){
      renderTrial(Number(btn.dataset.rank));
      $("skyRanks").children[previewRank].focus({preventScroll:true});
    }
  });
  function previewHard(id,rank=0) {
    if (!meta[clearKey(id)]) return;
    challengeChapter = id;
    renderTrial(Math.min(rank,maxRank(id)));
    $("hardTitle").textContent = chapterName(id);
    var img = $("chapter"+id+"Node").querySelector("img");
    $("hardIsland").src = img.src || img.dataset.src;
    $("hardIsland").className = img.className;
    $("hardPreview").showModal();
    $("hardPreview").scrollTop=0;
  }
  for (let id=1; id<=lastChapter; id++) {
    $(id === 1 ? "startBtn" : "startChapter"+id+"Btn").addEventListener("click", function(){startRun(id);});
    $("hardChapter"+id+"Btn").addEventListener("click", function(){previewHard(id,maxRank(id));});
  }
  $("cancelHard").addEventListener("click", function(){ $("hardPreview").close(); });
  $("confirmHard").addEventListener("click", function(){
    $("hardPreview").close();
    var key=challengeChapter+"-"+previewRank;
    startRun(challengeChapter,false,true,previews[key],previewRank);
    delete previews[key];
  });
  Object.keys(extraChapters).forEach(function(id) {
    if (!extraChapters[id].relic) return;
    $("relic"+id).addEventListener("click", function(){
      var c = extraChapters[id];
      if (!meta[c.clear]) return;
      $("memoryPanel").innerHTML='<div class="memory memory-'+id+'"></div><h2>'+c.ending+'</h2><p>'+c.story+'</p>';
      openCamp("memory", c.relic);
    });
  });
  $("skillsBtn").addEventListener("click", openSkills);
  $("closeSkillsBtn").addEventListener("click", closeSkills);
  $("pauseBtn").addEventListener("click", togglePause);
  $("resultActions").addEventListener("click", function(e){
    var action=e.target.getAttribute("data-action");
    if (action==="next") {
      if(state.hard) previewHard(state.chapter+1);
      else startRun(state.chapter+1);
    }
    if (action==="ascend") previewHard(state.chapter,state.rank+1);
    if (action==="again") startRun(state.chapter,false,state.hard,state.challenge?.keys,state.rank);
    if (action==="menu") goMenu();
    if (action==="share") shareResult();
  });

  function setMouseTarget(e) {
    if (!fighting() || stick) return;
    var rect = canvas.getBoundingClientRect();
    input.x = (e.clientX - rect.left) * canvas.width / rect.width;
    input.y = (e.clientY - rect.top) * canvas.height / rect.height;
    input.pointer = true;
  }
  // Dragging the guide with a mouse uses the same floating stick as touch.
  canvas.addEventListener("mousedown", function (e) {
    if (!fighting() || stick) return;
    var rect = $("moveGuide").getBoundingClientRect(), radius = rect.width/2;
    if (e.button === 0 && Math.hypot(e.clientX-rect.left-radius,e.clientY-rect.top-radius) <= radius)
      startStick(e,"mouse");
    else setMouseTarget(e);
  });
  canvas.addEventListener("mousemove", function (e) {
    if (stick && stick.id === "mouse") dragStick(e);
    else setMouseTarget(e);
  });
  function endMouse() {
    input.pointer = false;
    if (stick && stick.id === "mouse") releaseStick();
  }
  canvas.addEventListener("mouseup", endMouse);
  canvas.addEventListener("mouseleave", endMouse);
  // Directions are measured in CSS pixels, independent of camera and canvas scale.
  var stick = null, pad = $("movePad"), knob = $("moveKnob");
  // The farthest reversal takes the floating radius plus the center dead zone.
  var stickRadius = 18, stickDeadZone = 3;
  function placePad() {
    pad.style.transform = "translate(" + (stick.x-stick.left) + "px," + (stick.y-stick.top) + "px)";
  }
  function releaseStick() {
    if (!stick) return;
    stick = null;
    pad.hidden = true;
  }
  function movingFinger(e) {
    if (!stick) return;
    for (var i=0; i<e.changedTouches.length; i++) {
      if (e.changedTouches[i].identifier === stick.id) return e.changedTouches[i];
    }
  }
  function startStick(point,id) {
    var bounds = pad.parentElement.getBoundingClientRect();
    input.pointer = false;
    stick = {id:id, x:point.clientX, y:point.clientY, dx:0, dy:0, left:bounds.left, top:bounds.top};
    placePad();
    knob.style.transform = "none";
    pad.hidden = false;
  }
  function dragStick(point) {
    var dx = point.clientX-stick.x, dy = point.clientY-stick.y;
    var distance = Math.hypot(dx,dy);
    // Let the base follow long swipes so reversing never requires retracing the swipe.
    if (distance > stickRadius) {
      dx *= stickRadius/distance;
      dy *= stickRadius/distance;
      stick.x = point.clientX-dx;
      stick.y = point.clientY-dy;
      placePad();
    }
    stick.dx = distance < stickDeadZone ? 0 : dx;
    stick.dy = distance < stickDeadZone ? 0 : dy;
    knob.style.transform = "translate(" + stick.dx + "px," + stick.dy + "px)";
  }
  canvas.addEventListener("touchstart", function (e) {
    e.preventDefault();
    if (!fighting() || stick) return;
    var point = e.changedTouches[0];
    startStick(point,point.identifier);
  }, {passive:false});
  canvas.addEventListener("touchmove", function (e) {
    e.preventDefault();
    var point = movingFinger(e);
    if (point) dragStick(point);
  }, {passive:false});
  function endTouch(e) {
    if (movingFinger(e)) releaseStick();
  }
  canvas.addEventListener("touchend",endTouch);
  canvas.addEventListener("touchcancel",endTouch);
  function resizeField(keepInput) {
    if (!canvas.clientWidth || !canvas.clientHeight) return;
    var aspect = canvas.clientWidth / canvas.clientHeight;
    var width = clamp(830 * Math.sqrt(aspect), 550, 1740);
    var height = Math.min(1500, width / aspect);
    canvas.width = Math.round(height * aspect); canvas.height = Math.round(height);
    if (!keepInput) { input.pointer = false; releaseStick(); }
    if (state) {
      var sceneArt=tileScenes[state.chapter] && tileScenes[state.chapter].art;
      // A full-field scene still uses the chapter's character art and effects.
      state.sceneArt=sceneArt;
      state.framing=sceneArt && sceneArt.framing ? sceneArt.framing(canvas.width,canvas.height) : null;
      state.ridge=sceneArt && sceneArt.ridge ? sceneArt.ridge(canvas.width,canvas.height) : 0;
      followPlayer(); draw();
    }
  }
  function followPlayer() {
    var p = state.player;
    var sky=state.ridge||0, frame=state.framing;
    var side=frame ? frame.side : 0;
    state.camera.x=clamp(p.x-canvas.width*.5,-side,state.world.width-canvas.width+side);
    state.camera.y=clamp(p.y-canvas.height*.52-sky*.34,frame ? -frame.north : -sky,
      state.world.height-canvas.height+(frame ? frame.south : 0));
    if(state.sceneArt && state.sceneArt.props){
      state.camera.x=Math.round(state.camera.x);
      state.camera.y=Math.round(state.camera.y);
    }
  }
  function clearMotion() { input.keys = {}; input.pointer = false; releaseStick(); }
  function fighting() {
    return state && state.running && !state.leveling && !state.paused && !state.inspecting && !state.bossDefeated;
  }
  function moveVector() {
    var p = state.player, keys = input.keys || {};
    var x = +(keys.KeyD || keys.ArrowRight || 0) - (keys.KeyA || keys.ArrowLeft || 0);
    var y = +(keys.KeyS || keys.ArrowDown || 0) - (keys.KeyW || keys.ArrowUp || 0);
    if (!x && !y && stick) {
      x = stick.dx; y = stick.dy;
    } else if (!x && !y && input.pointer) {
      x = input.x + state.camera.x - p.x; y = input.y + state.camera.y - p.y;
      if (Math.hypot(x,y) < 9) return null;
    }
    var length = Math.hypot(x,y);
    return length ? {x:x/length,y:y/length} : null;
  }
  function dash() {
    if (!fighting() || state.dashCD > 0) return;
    var p = state.player, dir = moveVector() || p.heading;
    if (!dir) {
      var target = selectTarget(p,700,{nearestOnly:true});
      var a = target ? Math.atan2(p.y-target.y,p.x-target.x) : -Math.PI/2;
      dir = {x:Math.cos(a), y:Math.sin(a)};
    }
    state.dash = {x:dir.x,y:dir.y,left:.2,guard:1,countered:false};
    state.dashCD = dashInterval(p); state.dashDuration = state.dashCD; state.hudNext=0;
    if (linked(p,bonds[3])) attractAll();
    globalThis.TangAudio?.play("dash");
  }
  function movePlayer(dt) {
    var p = state.player, rush = state.dash, dir = moveVector(), distance = p.speed * 60 * dt;
    if (dir) state.hasSteered = true;
    state.dashCD = state.dashCD <= dt+1e-8 ? 0 : state.dashCD - dt;
    state.echoes = state.echoes.filter(function (e) { e.age += dt; return e.age < .24; });
    if (rush) {
      if (rush.left > 0) {
        dir = rush; distance = 810 * Math.min(rush.left,dt);
        rush.left -= dt;
        if (!state.echoes.length || state.echoes[state.echoes.length-1].age >= .028)
          state.echoes.push({x:p.x,y:p.y,age:0,facing:p.facing,frame:p.frame});
      }
      rush.guard -= dt;
      if (rush.guard <= 0) state.dash = null;
    }
    var x = p.x, y = p.y;
    if (dir) {
      p.x = clamp(p.x + dir.x * distance,40,state.world.width-40);
      p.y = clamp(p.y + dir.y * distance,80,state.world.height-40);
      // Movement and dash input are independent of the direction of the staff.
      p.heading = {x:dir.x,y:dir.y};
    }
    if(state.sceneArt && state.sceneArt.separate)state.sceneArt.separate(p,state);
    state.paths?.slide(p,x,y);
    var moved = Math.hypot(p.x-x,p.y-y);
    p.moving = moved > .01;
    if(state.mount && p.moving)state.bearing=DragonHorse.profile(p.x-x,p.y-y)?(p.x>x?1:3):(p.y>y?0:2);
    followPlayer();
    return Math.min(moved,dt*120);
  }
  function staffFacing(angle) {
    // Match the four poses used by the swinging torso, including diagonal aim.
    var y=Math.sin(angle);
    return y>.68?0:y<-.68?2:Math.cos(angle)<0?3:1;
  }
  function updateMonkGait(distance) {
    var p=state.player, dir=p.heading;
    var age=p.strike ? state.time-p.strike.time : Infinity;
    // Keep the pose through recovery and the gap before the next windup.
    var cast=p.windup || (age<Math.max(.68,p.attackRate+.08) && p.strike);
    if (!state.dash && cast) {
      p.facing=staffFacing(cast.angle);
      p.turnUntil=0;
    } else if (p.moving && dir) {
      var travel=Math.abs(dir.x)>Math.abs(dir.y) ? (dir.x>0?1:3) : (dir.y>0?0:2);
      // If a pursuer is already in reach, start retreating before the first swing.
      var target=!state.dash && (quietMotion || state.attackTimer>=.09) && selectTarget(p,p.range,{basic:true});
      if (target && (target.x-p.x)*dir.x+(target.y-p.y)*dir.y<0) {
        p.facing=staffFacing(Math.atan2(target.y-p.y,target.x-p.x));
        p.turnUntil=0;
      } else if (!state.dash && p.backpedaling && Math.abs(travel-p.facing)===2) {
        // Leave combat through a quarter turn instead of flipping in one frame.
        p.facing=(p.facing+1)%4;
        p.turnUntil=state.time+.08;
      } else if (state.dash || !(p.turnUntil>state.time)) {
        p.facing=travel;
        p.turnUntil=0;
      }
    }
    p.backpedaling=!!(p.moving && dir && [dir.y,dir.x,-dir.y,-dir.x][p.facing]<0);
    if (!p.moving) { p.frame=0; return; }
    var stride=state.sceneArt && state.sceneArt.props ? 13.5 : 27;
    var previous=Math.floor(p.walkDistance/stride);
    p.walkDistance+=distance;
    var steps=Math.floor(p.walkDistance/stride)-previous;
    // Reverse the four walking frames without restarting a step on every hit.
    p.frame=(p.frame+(p.backpedaling?-steps:steps)%4+4)%4;
  }
  function dealDamage(e,amount,formation,pierceArmor=false) {
    if(state.rank && !formation){
      amount=state.challenge.strike(e,amount);
      if(!pierceArmor && e.mutation==="铁甲")amount*=.7;
    }
    if (e.boss && state.challenge) return state.challenge.hit(e,amount);
    if (amount>0 && !e.boss && !e.elite && !e.ranged) e.barUntil=state.time+1.1;
    e.hp-=amount;
    return amount;
  }
  // Keep banter on the battle clock. Warnings and tutorials can preempt it.
  function speak(event,text) {
    if(state.practice || state.bossDefeated || state.spoken?.has(event))return;
    if(!state.spoken)state.spoken=new Set();
    state.spoken.add(event);
    if(state.talk && state.talk.until>state.time && event==="streak")return;
    state.talk={text,until:state.time+(text.includes("\n")?4:3)};
  }
  function battleLine(){
    if(state.lesson)return state.lesson;
    if(!state.talk || state.time>=state.talk.until)return null;
    if(state.bossDefeated || state.bossBannerRemaining>0 || state.parry || state.reviveGuard>0 ||
       state.doomSeal || state.fury?.active || state.eliteCall?.gate || state.skillNotice ||
       state.challenge?.hazards?.length || state.bossEffects?.some(f=>f.warning>0) ||
       state.enemies.some(e=>e.eliteMove || e.cast?.remaining>0 || e.aim) || $("toast").classList.contains?.("show"))return null;
    return state.talk;
  }
  function counterStrike() {
    var boss = state.enemies.find(function(e){return e.boss && !e.dead;});
    if (!boss || !state.dash || !state.dash.countered) return;
    state.dash.countered = false; state.counters++;
    speak("parry","唐僧：施主，这一招贫僧原样奉还。");
    if (state.lesson?.kind==="parry") state.lesson=null;
    if(state.challenge) state.challenge.woundedUntil=0;
    var amount = Math.round(boss.maxHp * .03);
    amount=dealDamage(boss,amount); boss.hit = .25;
    // Capture the two impact points before a lethal hit removes the boss.
    state.parry = {age:0, amount:amount, x:state.player.x, y:state.player.y-33,
      targetX:boss.x, targetY:boss.y-bossHeight(boss)*.48};
    globalThis.TangAudio?.play("parry");
    if (boss.hp <= 0) killEnemy(boss);
  }
  function attractAll() { state.gems.forEach(function(g) { g.drawn = true; }); }
  function updateLotus(dt) {
    var p = state.player;
    if (state.bossSpawned) { state.lotus = null; return; }
    if (state.time >= state.nextLotus) {
      state.nextLotus = 30 + 60 * (1 + Math.floor((state.time-30)/60));
      var angle = rand(0,Math.PI*2), len = Math.min(canvas.width*.32,canvas.height*.3,240);
      var dx = len*Math.cos(angle), dy = len*Math.sin(angle);
      if (p.x+dx<65 || p.x+dx>state.world.width-65) dx *= -1;
      if (p.y+dy<95 || p.y+dy>state.world.height-65) dy *= -1;
      state.lotus = {x:p.x+dx,y:p.y+dy,left:12+dt};
      if (state.sandFerry && state.time<90 && state.paths) {
        // The first flower should never lead a new arrival through a wet bend.
        state.lotus.x=p.x+Math.cos(angle)*Math.min(len,160);
        state.lotus.y=p.y+Math.sin(angle)*Math.min(len,160);
        state.paths.objective(state.lotus,p,null,19);
      } else state.paths?.place(state.lotus,p,Math.min(130,len*.75),{
        left:65,right:state.world.width-65,top:95,bottom:state.world.height-65
      },true);
      if (!state.practice && !meta.lotusSeen) {
        meta.lotusSeen = true;
        state.lesson = {kind:"lotus", text:"靠近金莲，吸取全场经验，攻击 +15%", until:state.time+6};
      }
      globalThis.TangAudio?.play("lotus");
    }
    var flower = state.lotus;
    if (!flower) return;
    flower.left -= dt;
    if (flower.left <= 0) { state.lotus = null; return; }
    if (dist(p,flower) <= 45) {
      if (state.lesson?.kind==="lotus") state.lesson=null;
      state.lotus = null; state.flowers++; p.damage *= 1.15;
      attractAll(); globalThis.TangAudio?.play("unlock");
      popup("金莲 · 攻击 +15%",p.x,p.y-60,"#fff29e");
      for(var j=0;j<20;j++) burstPixel(p.x,p.y,"#ffdd6f",160);
    }
  }
  if (window.addEventListener) {
    window.addEventListener("resize", function () {
      if (state && state.running) resizeField();
      else if (!state) refreshJourneyMap();
    });
    window.addEventListener("blur",clearMotion);
    document.addEventListener("visibilitychange", function () { if (document.hidden && fighting()) togglePause(); });
    window.addEventListener("keyup",function(e){ if (input.keys) delete input.keys[e.code]; });
    window.addEventListener("keydown", function(e) {
      if (e.altKey || e.metaKey || e.ctrlKey) return;
      // Let the dialog handle Escape without also resuming combat.
      if ($("arrival").open || $("leaveDialog").open || $("audioSettings").open) return;
      if (e.code === "Escape" && !e.repeat) {
        if (!state) hide($("camp"));
        else if (state.inspecting) closeSkills();
        else togglePause();
      }
      if (!fighting()) return;
      if (/^(Arrow(Left|Right|Up|Down)|Key[WASD])$/.test(e.code)) {
        e.preventDefault(); input.pointer = false; input.keys[e.code] = true;
      }
      if (e.code === "Space") { e.preventDefault(); if (!e.repeat) dash(); }
      if (e.code === "KeyQ" && !e.repeat) summonWukong();
    });
  }
  function bindBattleAction(button, action) {
    button.addEventListener("click",action);
    // A second finger may not generate a click while the first is dragging.
    button.addEventListener("touchstart",function (e) {
      if (!stick) return;
      e.preventDefault();
      action();
    }, {passive:false});
  }
  bindBattleAction($("dashBtn"),dash);
  bindBattleAction($("summonBtn"),summonWukong);
  $("buildPills").addEventListener("click",openSkills);
  $("resumeBtn").addEventListener("click",togglePause);
  $("leaveBtn").addEventListener("click",function(){
    if (!state || !state.paused) return;
    $("leaveLoss").textContent = state.runCoins > 0 ?
      "本局获得的 " + state.runCoins + " 枚金币不会保留" : "本局进度不会保留";
    $("leaveDialog").showModal();
  });
  $("cancelLeaveBtn").addEventListener("click",function(){ $("leaveDialog").close(); });
  $("confirmLeaveBtn").addEventListener("click",function(){
    $("leaveDialog").close();
    if (state && state.paused) goMenu();
  });

  function applyTraining(run) {
    var p = run.player, t = trainingLevels(meta.training);
    run.training = t;
    t.luck = run.luck; t.summonLevel = meta.summonLevel || 0;
    p.damage += t.power;
    p.attackRate /= 1 + t.haste * .02;
    p.maxHp += t.health * 5; p.hp = p.maxHp;
    p.speed *= 1 + t.stride * .02;
    p.pickup = p.pickup * (1 + t.reach * .1);
    p.xpRate += t.xp * .03;
    p.meritRate += t.merit * .05;
    run.rerolls += t.refresh;
    p.choiceCount = t.four ? 4 : 3;
    run.reviveReady = !!t.revive;
    run.nextHeal = 5;
  }
  function upgradeHealing(){
    if(!state?.challenge)return 1;
    return healingRate() ? state.challenge.upgradeHeal : 0;
  }
  function healingRate(){
    if(!state?.challenge)return 1;
    return state.time < state.challenge.woundedUntil ? 0 : state.challenge.heal;
  }
  function dashInterval(p) {
    return (linked(p,bonds[3]) ? 3 : 4) * (1 - (state.training ? state.training.dash : 0) * .05) + (state.challenge?.has("bind")?1:0);
  }
  function springHeal(p) {
    if (!state.training || !state.training.spring || state.time < state.nextHeal) return;
    var ticks = 1 + Math.floor((state.time - state.nextHeal) / 5);
    state.nextHeal += ticks * 5;
    healTraining(p,state.training.spring * ticks);
  }
  function healTraining(p, amount) {
    if (p.hp <= 0 || p.hp >= p.maxHp || !healingRate()) return;
    var before = p.hp;
    p.hp = Math.min(p.maxHp,p.hp + amount * healingRate());
    popup("+" + Math.round(p.hp-before),p.x,p.y-73,"#8dffb0");
  }
  function trainedHit(damage, skill) {
    var t = state.training;
    if (!t) return {amount:damage,crit:false};
    var crit = t.crit > 0 && Math.random() < t.crit / 100;
    return {amount:damage * (skill ? 1 + t.magic * .02 : 1) * (crit ? 2 : 1),crit:crit};
  }

  function maxRank(id) {
    return meta.hardClears & (1<<(id-1)) ? Math.min(5,meta.sky[id-1]+1) : 0;
  }
  function startRun(chapter, practice, hard, traits, rank=0) {
    chapter = Number(chapter) || 1;
    if (!Number.isInteger(chapter) || chapter < 1 || (chapter === 2 && !meta.wukong) || (chapter === 3 && !meta.whiteDragon) || (chapter >= 4 && (!extraChapters[chapter] || !meta[extraChapters[chapter].prerequisite]))) { say("请先通关前一章。"); return; }
    if (hard && !meta[clearKey(chapter)]) { say("先通关本章普通模式，再挑战困难。"); return; }
    if(!Number.isInteger(rank) || rank<0 || rank>maxRank(chapter) || (rank&&!hard)){
      say("先通关本章上一重挑战。");return;
    }
    clearMotion();
    if(state && state.sceneArt && state.sceneArt.release && state.chapter!==chapter)state.sceneArt.release();
    if(window.MountainArt){
      var theme=tileScenes[chapter] && tileScenes[chapter].theme;
      game.classList.toggle("pilgrimage",!!theme);
      if(theme && game.style.setProperty){
        game.style.setProperty("--scene-dark",theme[0]);
        game.style.setProperty("--scene-mid",theme[1]);
        game.style.setProperty("--scene-rim",theme[2]);
      }
      game.classList.toggle("mountain",!!tileScenes[chapter]);
      game.classList.toggle("wind-ridge",chapter===4);
      game.classList.toggle("village",chapter===3);
      game.classList.toggle("gorge",chapter===2);
      game.classList.remove("duel","practice");
    }
    if (state && state.coinFlight) state.coinFlight.clear();
    hide(menu); hide(result); hide(levelup); hide($("skillsModal")); hide($("pauseOverlay")); hide($("bossBanner")); hide($("bossTrack")); show(game);
    state = { rank:rank, practice:!!practice, chapter: chapter, hard:!!hard, build:[], dash:null, dashCD:0, echoes:[], nextLotus:30, flowers:0, lotus:null, rerolls:2, counters:0, companion: selectedCompanion(meta), running: true, paused: false, inspecting: false, luck: meta.luck || 0, time: 0, stage: 0, spawnTimer: 0, spawnCount: 0, hostileShots: [], nextAim: 0, eliteCall: null, attackTimer: 0, soulTimer: 0, soulSequence: 0, sutraTimer: 0, staffTimer: 0, robeTimer: 0, bossSpawned: false, bossDeaths: [], mobDeaths: [], slamImpacts: [], staffSwipes: [], blastBursts: [], sutraSeals: [], waterSplashes: [], shake: null, bossDefeated: false, bossEffects: [], bossBannerRemaining: 0, hurtTimer: 0, wukongFx: 0, summon: null, summonDuration: summonDuration(meta.summonLevel), runCoins: 0, coins: coinLedger(), kills: 0, world: { width: 2200, height: 1800 }, camera: { x: 740, y: 620 }, particles: [], bullets: [], gems: [], enemies: [], popups: [], player: { facing:0, walkDistance:0, frame:0, x: 1100, y: 900, radius: 20, hp: 100, maxHp: 100, damage: 20, range: 120, speed: 1.8, attackRate: 1, cooldown: 1, pickup: 78, xp: 0, xpNeed: 14, level: 1, xpRate: 1, projectileSpeed: 9, projectiles: 1, spread: 0.12, armor: 0, regen: 0, lifesteal: 0, bounces: 0, focusTarget: null, focusStacks: 0, merit: meta.wukong ? 0 : 0, meritRate: 1, summonReady: meta.wukong, summoned: false, skills: {}, skillPower: {}, skillHistory: {}, pierce: 0 } };
    state.sandFerry = chapter===5 && !hard && !practice;
    state.firstMountain = chapter===1 && !meta.wukong && !hard && !practice;
    state.paths=tileScenes[chapter]?.art?.paths;
    state.wall=tileScenes[chapter]?.art?.wall;
    state.honor=Math.max.apply(null,meta.sky);
    state.buddha=skyComplete();
    if (hard) state.challenge=window.HardMode.create(state, traits || window.HardMode.roll(Math.random,rank), {
      notice:say, chime:chime, slam:triggerSlamImpact, hurt:damagePlayer, face:faceBoss, spawn:spawnEnemy, popup:popup
    });
    $("phaseTicks").classList.toggle("hidden",!hard);
    $("pauseTraits").classList.toggle("hidden",!hard);
    if(rank) $("pauseOverlay").querySelector?.(".modal-card")?.scrollTo(0,0);
    $("phaseTicks").classList.toggle("awakened",rank>0);
    if(hard){
      var rules=state.challenge.config;
      var detail=rank ? '<details><summary>'+rules.name+' · 查看机制</summary><p>'+skyRules.slice(1,rank+1).join("<br>")+
        '<br>劫伤持续 '+rules.wound+' 秒，重复中招追加 '+rules.repeat+'% 基础伤害。踏云步反击可解除。</p></details>' : '';
      $("pauseTraits").innerHTML=detail+traitList(state.challenge.keys);
    }
    if (!practice) applyTraining(state);
    if (!practice && window.DragonHorse) {
      DragonHorse.saddle(state,meta);
      if(state.tryRide)saveMeta();
    }
    if(rank){
      if(state.challenge.has("exile"))state.summonDuration*=.7;
      if(state.challenge.has("mortal"))state.reviveReady=false;
      if(state.challenge.has("silence"))state.player.cooldown*=1.25;
    }
    if (window.CoinArt && canvas.clientWidth && !quietMotion) state.coinFlight = CoinArt.create(game, canvas, $("runCoins"), () => globalThis.TangAudio?.play("coin"));
    if (chapter >= 7) state.volume = (chapter >= 16 ? FifthVolume : chapter >= 13 ? FourthVolume : chapter >= 10 ? ThirdVolume : SecondVolume).create(state, {
      ctx:ctx, canvas:canvas, quiet:quietMotion, popup:popup, chime:chime, burst:burstPixel, hurt:damagePlayer,
      health:drawPixelHealthBar, scale:depthScale, face:faceBoss, recovery:bossRecovery,
      bossMusic: phase => globalThis.TangAudio?.setScene("boss" + phase, chapter)
    });
    globalThis.TangAudio?.setScene("fight", chapter);
    globalThis.TangAudio?.play("sweep");
    if (canvas.clientWidth) { prepareScene(chapter); resizeField(); }
    if (!canvas.clientWidth || !canvas.clientHeight) {
      state.camera.x=clamp(state.player.x-canvas.width*.5,0,state.world.width-canvas.width);
      state.camera.y=clamp(state.player.y-canvas.height*.52,0,state.world.height-canvas.height);
    }
    spawnEnemy(); state.spawnTimer = spawnInterval(0);
    if (chapter===9) chime([988,1319],.42,.025);
    updateStage(); updateHUD();
    lastTime = performance.now(); cancelAnimationFrame(raf); raf = requestAnimationFrame(loop);
    state.introduction = chapter >= 4 ? extraChapters[chapter].opening : chapter === 3 ? "高老庄妖风四起，先守住庄院，再会一会猪刚鬣。" : chapter === 2 ? "鹰愁涧水急，沿石道绕过深潭，寻找白龙的踪迹。" : (meta.wukong ? "悟空已归队，别让他等太久。" : "首次降妖即可顿悟，踏云步能闪避攻击。");
    if(state.tryRide)state.introduction="本局试骑 · "+state.mount.name+"　"+state.introduction;
    if (state.training && state.training.opening) {
      state.leveling = true; clearMotion(); $("toast").classList.remove("show");
      if (canvas.clientWidth) draw();
      offerSkills([]);
      return;
    }
    say(state.introduction);
  }
  function togglePause() {
    if (!state || !state.running || state.bossDefeated || state.leveling || state.inspecting) return;
    clearMotion(); state.paused = !state.paused;
    globalThis.TangAudio?.play("tap");
    $("pauseStats").textContent = formatTime(state.time) + " · 降妖 " + state.kills + " · 金莲 " + state.flowers + " · 闪避反击 " + state.counters;
    if (state.mount) $("pauseStats").textContent += " · "+state.mount.name+(state.tryRide?"（本局试骑 · 移速 +10%）":"（移速 +10%）");
    $("pauseOverlay").classList.toggle("hidden",!state.paused);
    lastTime = performance.now(); updateHUD();
  }
  function goMenu() { globalThis.TangAudio?.setScene("road"); if (state && state.coinFlight) state.coinFlight.clear(); $("toast").classList.remove("show"); journeyNeedsFocus = true; hide(game); hide(result); hide(levelup); hide($("skillsModal")); show(menu); updateMenu(); state = null; cancelAnimationFrame(raf); }

  function loop(now) {
    if (!state || !state.running) return;
    var dt = Math.max(0, Math.min((now - lastTime) / 1000, 0.04)); lastTime = now;
    if (!state.paused && !state.inspecting && !state.leveling) { update(dt); if(!state || !state.running)return; draw(); }
    raf = requestAnimationFrame(loop);
  }

  function update(dt) {
    dt = Number.isFinite(dt) ? Math.max(0, dt) : 0;
    if (state.paused || state.leveling || state.inspecting) { updateHUD(); return; }
    if (state.parry) {
      state.parry.age += dt;
      if (state.parry.age >= 1) state.parry = null;
    }
    if (state.coinFlight) state.coinFlight.update(dt);
    if (state.bossDefeated) {
      updateParticles(dt); updatePopups(dt); updateBossDeaths(dt); updateMobDeaths(dt); updateSlamImpacts(dt); updateWaterVisuals(dt); updateStaffSwipes(dt); updateBlastBursts(dt); updateSutraSeals(dt);
      if (!(state.bossDeaths || []).length) endRun(true);
      updateHUD(); return;
    }
    updateSummon(dt);
    if(state.bossDefeated)return;
    var p = state.player, previousTime = state.time;
    state.time += dt;
    if (previousTime < STAGE_DURATION / 2 && state.time >= STAGE_DURATION / 2 && state.time < STAGE_DURATION && !state.bossSpawned) {
      globalThis.TangAudio?.setScene("rush", state.chapter);
    }
    if (state.skillNotice && state.time-state.skillNotice.time >= 1.9) state.skillNotice = null;
    if (state.lesson && state.time >= state.lesson.until) state.lesson = null;
    state.hurtTimer = Math.max(0, (state.hurtTimer || 0) - dt);
    if (state.reviveGuard) state.reviveGuard = Math.max(0, state.reviveGuard - dt);
    if (state.bossBannerRemaining > 0) {
      state.bossBannerRemaining = Math.max(0, state.bossBannerRemaining - dt);
      if (!state.bossBannerRemaining) hide($("bossBanner"));
    }
    if (state.firstMountain && state.formation && previousTime < state.formation.start+state.formation.delay &&
        state.time >= state.formation.start+state.formation.delay) {
      state.lesson = {kind:"seal",text:"悟空：师父，每清 12 只，俺来破阵！",until:state.time+3.5};
    }
    if (state.time >= STAGE_DURATION && !state.bossSpawned) { $("toast").classList.remove("show"); spawnBoss();}
    var previousStage = state.stage;
    state.stage = state.time < STAGE_DURATION / 3 ? 0 : (state.time < STAGE_DURATION * 2 / 3 ? 1 : (state.time < STAGE_DURATION ? 2 : 3));
    if (previousStage !== state.stage) {
      updateStage();
      var current = extraChapters[state.chapter];
      if (current && current.beats && state.stage<3) say(current.beats[state.stage-1]);
      else if (!state.bossSpawned && !state.lotus) say($("stageLabel").textContent);
    }
    var walked=movePlayer(dt); updateLotus(dt);
    if (!state.hard && !state.bossSpawned) {
      for (const at of [120,240]) {
        if (previousTime < at && state.time >= at) {
          spawnEnemy("elite");
          say("精英来袭");
        }
      }
    }
    // Give a queued rage spell a turn before the recurring double seal
    // claims the same short gap in every two-move cycle.
    state.fury?.tick(dt);
    if (state.challenge && !state.bossDefeated) {
      state.challenge.tick(dt);
      if(p.hp<=0){endRun(false);return;}
    }
    state.spawnTimer -= dt; if (state.spawnTimer <= 0) { spawnEnemy(); state.spawnTimer = spawnInterval(state.time); }
    state.attackTimer -= dt; if (state.attackTimer <= 0) { state.attackTimer = !autoAttack(dt) ? .06 : p.attackRate * (p.hp < p.maxHp * .5 && p.skills.rage ? (100 - rageReduction(potency(p, "rage"))) / 100 : 1); }
    // A preview pose never commits an attack. Check range again on the firing tick.
    p.windup=null;
    if(!quietMotion && !state.dash && state.attackTimer<.09 && (!p.strike || state.time-p.strike.time>=p.strike.duration)){
      var aim=selectTarget(p,p.range,{basic:true});
      if(aim)p.windup=staffCast(p,aim,state.time+state.attackTimer,0);
    }
    updateMonkGait(walked);
    updateEvolutions();
    updateSoulBeads(dt);
    state.sutraTimer -= dt; if (p.skills.sutra && state.sutraTimer <= 0) state.sutraTimer = areaStrike() ? 7 * p.cooldown : .1;
    springHeal(p);
    p.hp = Math.min(p.maxHp, p.hp + (p.regen + (linked(p,bonds[4]) ? .01 * p.maxHp : 0)) * dt * healingRate());
    updateMobDeaths(dt); moveEnemies(dt); updateBossEffects(dt);
    if(!state.bossDefeated){
      updateHostileShots(dt);
      if (state.doomSeal) updateDoomSeal(dt);
      updateEliteCall(dt);
    }
    counterStrike(); releaseWard(); updateSlamImpacts(dt); updateWaterVisuals(dt); updateStaffSwipes(dt); updateBlastBursts(dt); updateSutraSeals(dt); updateAuras(dt); moveBullets(dt); collectGems(dt); updateParticles(dt); updatePopups(dt);
    if (p.hp <= 0) endRun(false); else if (state.bossSpawned && !state.enemies.some(function (e) { return e.boss; }) && state.time >= STAGE_DURATION && !(state.bossDeaths || []).length) endRun(true);
    if (!state.hudNext || state.time >= state.hudNext || state.leveling || state.bossDefeated || p.hp<=0) {
      updateHUD(); state.hudNext = state.time + .075;
    }
  }

  function updateStage() {
    var chapter = state ? state.chapter : 1, newer = extraChapters[chapter];
    var labels = newer ? newer.stages : chapter === 3 ? ["高老庄口", "金穗麦场", "云栈山路", "云栈洞·猪刚鬣"] : chapter === 2 ? ["鹰愁涧入口", "白龙潭", "水府裂隙", "水府龙宫·妖将"] : ["山脚土路", "压龙石林", "封印裂隙", "五行山洞·镇山金刚"];
    $("stageLabel").textContent = labels[state ? state.stage : 0];
    $("chapterLabel").textContent = state && state.hard ? (state.rank?skyNames[state.rank]:"困难")+"·"+chapterName(chapter) : newer ? "第" + ["", "一", "二", "三", "四", "五", "六", "七", "八", "九", "十", "十一", "十二", "十三", "十四", "十五", "十六", "十七", "十八"][chapter] + "章·" + newer.name : chapter === 3 ? "第三章·高老庄" : chapter === 2 ? "第二章·鹰愁涧" : "第一章·五行山";
  }

  function spawnInterval(time) {
    var interval = state.bossSpawned ? 1 : 2 - 1.55 * clamp(time / STAGE_DURATION, 0, 1);
    if (!state.bossSpawned) interval /= 1 + .08 * chapterGrowth();
    if (!state.challenge) return interval;
    return interval / state.challenge.frequency / (time>=240 && time<260 ? 2 : 1);
  }
  // 天劫 already scales enemies by rank. Don't compound that with chapter growth.
  function chapterGrowth() {
    return state.rank ? 0 : clamp((state.chapter - 3) / 15, 0, 1);
  }
  function nextSpawnIsRanged() {
    if (state.time < 10 || state.spawnCount < 7) return false;
    const late = state.bossSpawned || state.time >= 200;
    const rate = late ? 40 : state.time >= 100 ? 35 : 30;
    const cap = state.bossSpawned ? 4 : late ? 6 : state.time >= 100 ? 4 : 3;
    // Start at 80 to retain the opening 0, 3, 7 pattern. Carry the remainder
    // across phases, but spend capped slots so a kill never releases a backlog.
    state.rangedProgress = (state.rangedProgress ?? 80) + rate;
    if (state.rangedProgress < 100) return false;
    state.rangedProgress -= 100;
    return state.enemies.filter(e => e.ranged && !e.dead).length < cap;
  }
  var rangedTypes=[null,"飞石鼠师","吐珠鱼妖","麦田弩灵","黄风隼","流沙蚌精","掷果木灵",
    "青火骨灵","摘星鸮","赤葫芦精","玉狮符灵","吐焰童子","墨翅鳐","飞符纸鹤","冰晶妖","金环甲虫",
    "飞花仙灵","毒针蜂妖","熔岩火蝠"];
  function addMinion(x,y,role) {
    var id=state.chapter, chapter=id>=4 ? extraChapters[id] : null;
    var ranged=role==="ranged",elite=role==="elite";
    var type=chapter ? chapter.mob : ["","山鼠妖","水鬼","巡庄野猪妖"][id];
    var age=Math.min(STAGE_DURATION,state.time);
    var hp=chapter ? chapter.mobHp : [0,58,72,90][id];
    var speed=chapter ? chapter.mobSpeed : [0,.58,.62,.64][id];
    var damage=elite?18:ranged?8+Math.floor((id-1)/6):id<3?8+id:11;
    const growth=elite ? 0 : chapterGrowth();
    if (growth) {
      // Keep local HP differences while progressing from 高老庄 to 火焰山.
      hp=Math.round(.35*hp + .65*(90+75*growth));
      // Keep room to dodge on the narrow paths around 落胎泉.
      if (chapter.key!=="spring") speed*=1+.06*growth;
      damage+=Math.round((ranged?1:2)*growth);
    }
    hp+=age*.4;
    speed+=age*.002;
    if(ranged){hp=Math.round(hp*.72);speed*=1.1;type=rangedTypes[id];}
    if(elite){hp=Math.round(hp*6);speed*=1.15;}
    if(state.challenge) hp=Math.round(hp*(elite?1.3:1.2*(state.challenge.has("vitality")?1.4:1)));
    if(state.rank)hp=Math.round(hp*(1+state.challenge.config.mob/100));
    // Keep type and atlasKind for the local melee costume, including death poses.
    var enemy={x:x,y:y,hp:hp,maxHp:hp,speed:speed,radius:elite?25:ranged?19:id<3?15+id:18,
      damage:damage,value:elite?8:2,
      type:type,atlasKind:chapter?chapter.key+"-mob":null,chapter:id,elite:elite,ranged:ranged,
      hit:0,attack:(ranged||elite) ? .9 : 0,animSeed:Math.random()*20,facing:0,moving:false,walkDistance:0,
      action:null,actionDuration:0,actionRemaining:0,hurtCooldown:0};
    if(elite){enemy.art=eliteArts[id];enemy.skillCD=1.1;enemy.eliteRight=x<state.player.x;faceBoss(enemy,state.player.x-x,state.player.y-y);}
    if(elite && state.rank)state.challenge.mutate(enemy);
    if(ranged){enemy.shots=0;enemy.approach=0;}
    state.paths?.place(enemy,state.player);
    state.enemies.push(enemy);
    return enemy;
  }
  function makeEnemyRoom(){
    if(state.enemies.length<110)return;
    var far=null;
    state.enemies.forEach(function(e){
      if(!e.boss && !e.elite && (!far || dist(e,state.player)>dist(far,state.player)))far=e;
    });
    if(far)state.enemies.splice(state.enemies.indexOf(far),1);
  }
  function spawnEnemy(role) {
    makeEnemyRoom();
    var p = state.player, camera = state.camera;
    var left = Math.max(30, camera.x + 45), right = Math.min(state.world.width - 30, camera.x + canvas.width - 45);
    var top = Math.max(80, camera.y + (state.ridge||0) + 65), bottom = Math.min(state.world.height - 30, camera.y + canvas.height - 65);
    var x, y;
    if (state.time < 10) {
      var angle = rand(0, Math.PI * 2), radius = rand(220, 280);
      x = clamp(p.x + Math.cos(angle) * radius, left, right);
      y = clamp(p.y + Math.sin(angle) * radius, top, bottom);
    } else {
      var edge = Math.floor(Math.random() * 4);
      x = edge === 0 ? left : edge === 1 ? right : rand(left, right);
      y = edge === 2 ? top : edge === 3 ? bottom : rand(top, bottom);
    }
    // The opening wave must also respect the safe radius at map corners.
    if (dist({ x: x, y: y }, p) < 180) {
      x = p.x < (left + right) / 2 ? right : left;
      y = p.y < (top + bottom) / 2 ? bottom : top;
    }
    if(state.paths){
      const spot={x,y};
      state.paths.place(spot,p,180,{left,right,top,bottom});
      x=spot.x;y=spot.y;
    }
    // Scripted reinforcements keep their own composition and timing.
    if(role)return addMinion(x,y,role);
    state.spawnCount=(state.spawnCount||0)+1;
    return addMinion(x,y,nextSpawnIsRanged()?"ranged":"melee");
  }

  const rangedWindup=.65, rangedSpeedFactor=1.25;
  function moveShooter(e,dt,dx,dy,d) {
    var p=state.player;
    e.attack-=dt;
    e.approach=Math.max(0,e.approach-dt);
    var visible=screenX(e.x)>14 && screenX(e.x)<canvas.width-14 &&
      screenY(e.y)>(state.ridge||0)+53 && screenY(e.y)<canvas.height-8;
    if(e.aim && !visible){e.aim=null;e.attack=.65;}
    if(e.aim){
      var aim=e.aim;
      // One clock drives the ground track, the shooter's pose and the release.
      aim.progress=Math.min(1,aim.progress+dt/rangedWindup);
      if(aim.progress>=1-1e-9){
        for(const offset of aim.offsets || [0]) {
          state.hostileShots.push({x:aim.x,y:aim.y,angle:aim.angle+offset,damage:e.damage,
            speed:(174+state.chapter*2)*rangedSpeedFactor,remaining:460});
        }
        globalThis.TangAudio?.play("shot");
        e.firedPath=aim;e.aim=null;e.attack=3.2;e.release=.22;
        // Advance into basic bead range regularly, even with no range upgrades.
        if(++e.shots%2===0)e.approach=3.2;
      }
      return;
    }
    if(e.release>0){e.release-=dt;if(e.release<=.16)e.firedPath=null;return;}
    // A covered target is a reason to flank, not to wait at firing range.
    var clear=visible && !state.wall?.blocks(e,p,5);
    var stop=clear?(e.approach>0?94:218):0;
    if(d>stop){
      var step=Math.min(d-stop,e.speed*60*dt);
      pursue(e,dx,dy,d,step);
    }else faceBoss(e,dx,dy);
    if(clear && d<=stop+1 && e.attack<=0 && state.time>=state.nextAim){
      var angle=Math.atan2(p.y-e.y,p.x-e.x);
      e.aim={x:e.x,y:e.y,angle:angle,range:d,progress:0,offsets:state.challenge?.has("arrows")?[0,.23]:[0]};
      // The shooter stays on the telegraphed bearing until release.
      e.moving=false;
      faceBoss(e,Math.cos(angle),Math.sin(angle));
      state.nextAim=state.time+.52;
    }
  }
  function updateHostileShots(dt) {
    var p=state.player;
    state.hostileShots=state.hostileShots.filter(function(b){
      var step=Math.min(b.remaining,dt*b.speed),u=Math.cos(b.angle),v=Math.sin(b.angle);
      const travel=state.wall ? state.wall.reach(b,u*step,v*step,5) : 1;
      step*=travel;
      var along=clamp((p.x-b.x)*u+(p.y-b.y)*v,0,step);
      var hit=Math.hypot(p.x-b.x-u*along,p.y-b.y-v*along)<=p.radius+5;
      if(hit && !state.wall?.blocks(b,p)){
        // A minion shot can be dodged but must never trigger a boss counter.
        damagePlayer(b.damage,false,false,false,{name:"远程妖弹",group:"shot"});
        return false;
      }
      b.x+=u*step;b.y+=v*step;b.remaining-=step;
      if(travel<1){
        windBurst(b.x,b.y-28,7);
        return false;
      }
      return b.remaining>0 && b.x>=0 && b.y>=0 && b.x<=state.world.width && b.y<=state.world.height;
    });
  }

  // Each hit area describes both the ground warning and its damage check.
  const eliteArts = [null,
    ["穿山鼠将","破岩飞扑","#ffac57"], ["碧波夜叉","潮汐回涌","#56eaff"],
    ["獠牙先锋","獠牙冲阵","#ff904a"], ["飞沙貂将","三叠风刃","#ffe883"],
    ["沉沙校尉","流沙连涌","#ffce74"], ["古木卫","盘根锁阵","#95ed62"],
    ["白骨灯使","引魂灯阵","#76ffc7"], ["奎星狼将","坠星踏月","#9caaff"],
    ["镇山铃使","摄魂双响","#ffc34f"], ["石狮禁卫","镇殿狮吼","#4deac4"],
    ["赤炭先锋","火莲炸裂","#ff7842"], ["黑水都尉","逆浪回冲","#67beff"],
    ["黄符道将","十字落雷","#ffe74f"], ["寒甲虾将","冰棱夹击","#90faff"],
    ["铁壁牛将","撼山盾击","#ffcc64"], ["绛桃花使","飞花旋舞","#ff90ce"],
    ["紫尾蝎将","毒尾三刺","#c990ff"], ["熔岩力士","地火裂谷","#ff662e"]
  ].map(row=>row && ({title:row[0],name:row[1],color:row[2]}));

  function beginEliteMove(e) {
    const p=state.player, x=p.x, y=p.y, angle=Math.atan2(y-e.y,x-e.x);
    const dx=Math.cos(angle),dy=Math.sin(angle), hits=[];
    function disc(x,y,r,at,inner=0) {
      hits.push({kind:"disc",x,y,r,at,inner});
    }
    function line(x,y,a,length,r,at) {
      if(state.wall)length=state.wall.length({x,y},a,length,r);
      const hit={kind:"line",x,y,bx:x+length*Math.cos(a),by:y+length*Math.sin(a),r,at};
      hits.push(hit);
      return hit;
    }
    function rush(extra,r){
      let length=dist(e,p)+extra;
      // End on the map even if the monk is standing against a wall.
      if(dx)length=Math.min(length,((dx>0?state.world.width-20:20)-e.x)/dx);
      if(dy)length=Math.min(length,((dy>0?state.world.height-15:55)-e.y)/dy);
      if(state.paths)length*=state.paths.reach(e,{x:e.x+dx*length,y:e.y+dy*length});
      const h=line(e.x,e.y,angle,length,r,1);
      h.travel=.36;
      return h;
    }
    function petals(count,range,r,at,delay) {
      for(let i=0;i<count;i++){
        const a=angle+i*2*Math.PI/count;
        disc(x+range*Math.cos(a),y+range*Math.sin(a),r,at+i*delay);
      }
    }
    switch(e.chapter){
      case 1: case 8:
        hits.push({kind:"leap",x,y,r:e.chapter===1?58:48,at:1.05,fromX:e.x,fromY:e.y});
        if(e.chapter===8)disc(x,y,113,1.68,74);
        break;
      case 2:
        disc(x,y,126,1,72);disc(x,y,54,1.7);
        break;
      case 3: rush(84,35);break;
      case 4:
        for(let i=-1;i<=1;i++)line(e.x,e.y,angle+i*.57,315,16,1.14);
        break;
      case 5:
        for(let i=-1;i<=2;i++)disc(x+i*dx*66,y+i*dy*66,40,1.22+i*.23);
        break;
      case 6:
        petals(4,89,35,.96,0);disc(x,y,47,1.48);
        break;
      case 7:
        for(let i=-1;i<=1;i++)disc(x+i*dy*77,y-i*dx*77,42,i===0?1:1.52);
        break;
      case 9:
        disc(e.x,e.y,dist(e,p)+29,1.05,Math.max(0,dist(e,p)-29));
        disc(e.x,e.y,dist(e,p)+104,1.65,dist(e,p)+56);
        break;
      case 10:
        hits.push({kind:"fan",x:e.x,y:e.y,r:dist(e,p)+44,angle,half:.48,at:1.28});
        break;
      case 11:
        disc(x,y,48,1);petals(6,91,34,1.61,0);
        break;
      case 12: {
        const h=rush(64,26);
        hits.push({kind:"line",x:h.bx,y:h.by,bx:e.x,by:e.y,r:26,at:2.24,travel:.36});
        break;
      }
      case 13:
        line(x-165,y,0,330,23,1.12);
        line(x,y-165,Math.PI/2,330,23,1.12);
        break;
      case 14:
        for(let i=-1;i<=1;i++)line(x-140*dx-74*i*dy,y-140*dy+74*i*dx,angle,280,21,i===0?1.58:.98);
        break;
      case 15: {
        const h=rush(16,30);
        disc(h.bx,h.by,77,2.12);
        break;
      }
      case 16:
        disc(x,y,41,.95);petals(5,79,36,1.23,.18);
        break;
      case 17:
        disc(x,y,36,.88);
        for(const lock of [.58,1.16])hits.push({kind:"disc",lock,at:lock+.88,r:36,inner:0});
        break;
      case 18:
        disc(x,y,51,1.03);
        for(let i=0;i<3;i++)line(x,y,angle+i*Math.PI*2/3,163,24,1.81);
        break;
    }
    const end=Math.max(...hits.map(h=>h.at+(h.travel||0)))+.46;
    e.eliteMove={age:0,hits,end,spent:false,lift:0};
    e.action="attack";e.actionDuration=end;e.actionRemaining=end;
    faceBoss(e,x-e.x,y-e.y);
    globalThis.TangAudio?.play("elite");
  }

  function finishEliteMove(e,interrupted) {
    e.eliteMove=null;e.actionRemaining=0;e.action=null;
    e.skillCD=interrupted?4:6;
    e.attack=.65;
  }
  function eliteContact(h,p) {
    if(h.kind==="line")return segmentDistance(p,h.x,h.y,h.bx,h.by)<=h.r;
    const d=dist(h,p);
    if(d>h.r || d<(h.inner||0))return false;
    if(h.kind!=="fan" || !d)return true;
    return (p.x-h.x)*Math.cos(h.angle)+(p.y-h.y)*Math.sin(h.angle)>=d*Math.cos(h.half);
  }

  function updateEliteMove(e,dt,d) {
    const p=state.player;
    if(!e.eliteMove){
      e.skillCD-=dt;
      if(e.skillCD>0 || d>260 || (e.action==="attack" && e.actionRemaining>0))return false;
      if(screenX(e.x)<16 || screenX(e.x)>canvas.width-16 ||
         screenY(e.y)<(state.ridge||0)+85 || screenY(e.y)>canvas.height-8)return false;
      if(state.bossEffects.some(f=>f.warning>0 && f.warning<.7))return false;
      // Reposition before telegraphing a leap or a charge across a channel.
      if(state.wall?.blocks(e,p) || ((e.chapter===8 || e.chapter===12) && state.paths && state.paths.reach(e,p)<1))return false;
      beginEliteMove(e);
      return true;
    }
    const move=e.eliteMove;
    move.age+=dt;
    for(const h of move.hits){
      if(h.done || move.age<(h.lock||0))continue;
      // The scorpion marks a fresh location for each stab and never tracks after marking.
      if(h.x===undefined){h.x=p.x;h.y=p.y;}
      const t=move.age-h.at;
      if(h.kind==="leap"){
        const u=clamp(1+t/.45,0,1);
        e.x=h.fromX+(h.x-h.fromX)*u;e.y=h.fromY+(h.y-h.fromY)*u;
        move.lift=4*u*(1-u)*69;
      }
      if(t<0)continue;
      let contact;
      if(h.travel){
        const u=Math.min(1,t/h.travel),x=e.x,y=e.y;
        e.x=h.x+(h.bx-h.x)*u;e.y=h.y+(h.by-h.y)*u;
        faceBoss(e,h.bx-h.x,h.by-h.y);
        contact=segmentDistance(p,x,y,e.x,e.y)<=h.r;
        h.done=u>=1;
      }else{
        contact=eliteContact(h,p);
        h.done=true;
      }
      if(contact && !move.spent && !state.wall?.blocks(h,p)){
        move.spent=true;
        // One hit per cast, including multi-stage moves. Only bosses trigger a dash counter.
        damagePlayer(20,false,false,false,{name:e.art.name,group:"elite"});
      }
    }
    // Markers can overlap. Keep the active strike facing its own locked
    // point through impact, then wind up toward the next stab or return rush.
    if(e.chapter===17 || e.chapter===12){
      const h=move.hits.find(h=>h.x!==undefined && move.age<h.at+(h.travel||0)+.24);
      if(h){
        if(h.travel)faceBoss(e,h.bx-h.x,h.by-h.y);
        else faceBoss(e,h.x-e.x,h.y-e.y);
      }
    }
    if(move.age>=move.end)finishEliteMove(e,false);
    return true;
  }

  function updateEliteCall(dt) {
    var call=state.eliteCall;
    if(!call || state.bossDefeated)return;
    var boss=call.owner;
    if(call.gate){
      var gate=call.gate;
      gate.left-=dt;
      if(gate.left>0)return;
      makeEnemyRoom();
      var guard=addMinion(gate.x,gate.y,"elite");
      popup("精英 · "+guard.art.title,gate.x,gate.y-118,"#ffd061");
      chime([196,294,392],.35);
      call.gate=null;call.cooldown=state.hard?28:45;state.hudNext=0;
      return;
    }
    call.cooldown-=dt;
    // A ready spell must not starve the gate once the seal has landed.
    if(call.cooldown>0 || state.doomSeal || boss.cast)return;
    const ready=state.challenge?.phase && boss.skillTimer<=0;
    if(!ready && (boss.skillTimer<(state.hard ? .3 : 1) || (boss.action==="attack" && boss.actionRemaining>0)))return;
    if(state.bossEffects.some(function(f){return f.kind==="charge" || f.kind==="sleeve";}))return;
    if(state.enemies.some(e=>!e.dead && e.boss && e.cast))return;
    var guardLimit=state.challenge?.has("guards")?2:1;
    if(state.enemies.filter(e=>!e.dead && e.elite).length>=guardLimit)return;
    if(state.volume && state.volume.stunned && state.volume.stunned())return;
    // Choose a visible spot away from both the monk and the boss. One shared
    // clock survives the twin kings and all mid-fight changes of form.
    var p=state.player, best=-Infinity;
    var left=Math.max(50,state.camera.x+52),right=Math.min(state.world.width-50,state.camera.x+canvas.width-52);
    var top=Math.max(115,state.camera.y+(state.ridge||0)+118),bottom=Math.min(state.world.height-42,state.camera.y+canvas.height-48);
    for(var i=0;i<12;i++){
      var a=Math.atan2(boss.y-p.y,boss.x-p.x)+i*Math.PI/6;
      var q={x:clamp(p.x+Math.cos(a)*202,left,right),y:clamp(p.y+Math.sin(a)*202,top,bottom),left:1.4};
      state.paths?.place(q,p,150,{left,right,top,bottom});
      // Allow room for tall bosses (including Silver) and nearby casters.
      var clearance=150;
      state.enemies.forEach(function(e){
        if(!e.dead)clearance=Math.min(clearance,Math.hypot(q.x-e.x,q.y-e.y+(e.boss?40:0))-(e.boss?65:0));
      });
      var score=dist(q,p)*2+clearance;
      if(score>best){best=score;call.gate=q;}
    }
    state.hudNext=0;
    chime([196,247,330],.3);
  }
  function spawnBoss() {
    var p = state.player, water = state.chapter === 2, pig = state.chapter === 3, newer = state.chapter >= 4 ? extraChapters[state.chapter] : null;
    var offsetX = state.camera ? Math.min(270,canvas.width*.32) : 270;
    var offsetY = state.camera ? Math.min(280,canvas.height*.18) : 280;
    var bossHP = state.hard ? state.challenge.config.hp : 50000;
    const chaseFactor = 1.10;
    const baseSpeed = newer ? newer.bossSpeed : pig ? 1.11 : water ? .72 : 1.18;
    const intro=state.firstMountain;
    state.formation = { start:state.time, count:0, hits:0, lastHit:null,
      delay:intro ? 60 : BREAK_DELAY, every:intro ? 12 : BREAK_EVERY, fraction:intro ? .03 : BREAK_FRACTION };
    globalThis.TangAudio?.setScene("boss", state.chapter);
    globalThis.TangAudio?.play("boss");
    // Scale the attack footprint, leaving cast timing, movement and contact damage alone.
    state.bossScale = state.rank ? 1 + SKY_BOSS_RANGE_BONUS / 100 : state.hard ? 1.2 : 1.1;
    state.bossSpawned = true; state.hudNext = 0; state.bossEffects = []; state.bossBannerRemaining = 2.35;
    state.enemies.push({
      x: clamp(p.x + (p.x < state.world.width / 2 ? offsetX : -offsetX), 100, state.world.width - 100),
      y: clamp(p.y + (p.y < 350 ? offsetY : -offsetY), 100, state.world.height - 100),
      hp: bossHP, maxHp: bossHP, speed: baseSpeed * chaseFactor, chaseFactor, radius: 64, damage: 24, value: 50,
      type: newer ? newer.boss : pig ? "猪刚鬣" : water ? "水府妖将" : "镇山金刚", chapter: state.chapter, boss: true,
      hit: 0, attack: 2, animSeed: Math.random() * 20, skillTimer: 3, skillIndex: 0, cast: null, facing: 0, moving: false, walkDistance: 0, action: null, actionRemaining: 0, hurtCooldown: 0
    });
    var leader=state.enemies[state.enemies.length-1];
    state.paths?.place(leader,p,210,{left:100,right:state.world.width-100,top:100,bottom:state.world.height-100});
    state.spawnTimer=Math.max(state.spawnTimer||0,1);
    state.eliteCall={owner:leader,cooldown:state.hard?12:20,gate:null};
    if (state.volume) state.volume.spawn(leader);
    if (state.challenge) state.challenge.bind(leader);
    state.fury=globalThis.BossFury?.create(state,leader,faceBoss,damagePlayer);
    $("bossBanner").innerHTML = newer ? (newer.openingBoss || newer.boss) + (state.chapter === 6 ? "邀战" : "现身") + "<br><small>" + newer.warning + "</small>" : pig ? "猪刚鬣现身<br><small>绕开钉耙横扫 · 侧闪三道飞耙</small>" : water ? "水府妖将降临<br><small>躲避水弹 · 离开涡流预警</small>" : "镇山金刚降临<br><small>远离砸地区域 · 避开冲锋路径</small>";
    if (intro && !meta.parrySeen) {
      $("bossBanner").innerHTML="镇山金刚降临<br><small>踏云步无敌 1 秒，挡下撼地可反击</small>";
    }
    show($("bossBanner"));
  }
  function damageText(amount, minus = "-") {
    var rounded = Math.round(amount);
    return rounded ? minus + rounded : "0";
  }
  function damagePlayer(amount, skill, seal, bossContact, source) {
    if (state.dash) {
      if (skill && !state.dash.used) { state.dash.countered = true; state.dash.used = true; }
      return;
    }
    if (state.bossDefeated || state.reviveGuard > 0 || (state.hurtTimer || 0) > 0 || state.player.hp <= 0) return;
    if (state.challenge && skill) {
      amount=Math.round(amount*1.2);
      // The early continuous attacks only inflict wounds in the final phase.
      if(seal || state.chapter>=6 || state.challenge.phase===2){
        if(state.time < state.challenge.woundedUntil) amount+=Math.round(state.player.maxHp*state.challenge.config.repeat/100);
        state.challenge.woundedUntil=state.time+state.challenge.config.wound;
      }
    }
    if(state.rank){
      var growth=state.challenge.has("growth") && state.formation && (skill||bossContact)
        ? Math.min(5,Math.floor(bossElapsed()/60)) : 0;
      amount*= (1+state.challenge.config.damage/100)*(1+growth*.1);
    }
    var protectedBySha = state.summon && state.summon.companion === "shaseng";
    var p = state.player, t = state.training;
    var reduction = t ? (1 - t.guard * .01) * (state.summon ? 1 - t.allyGuard * .03 : 1) : 1;
    var damage = Math.max(1, (amount - p.armor) * reduction * (protectedBySha ? .5 : 1));
    globalThis.TangAudio?.play("hurt");
    // Log actual health lost, excluding overkill and blocked hits.
    const name=source?.name || (seal?"劫印":skill?"首领招式":bossContact?"首领近身":"小怪近身");
    const recent=state.recentHits || (state.recentHits=[]);
    while(recent.length && recent[0].at<state.time-8)recent.shift();
    recent.push({at:state.time,name,hint:source?.hint,group:source?.group || (skill?"spell":"melee"),
      loss:Math.min(p.hp,damage),damage});
    state.player.hp -= damage; state.hurtTimer = .45; state.hudNext = 0;
    if (p.hp>0 && p.skills && linked(p,evolutions.ward) && state.time>=(state.wardAt||0)){
      state.wardAt=state.time+3;
      state.ward={x:p.x,y:p.y};
    }
    popup(damageText(damage), p.x, p.y - (state.sceneArt?89:30), "#ef5b42");
    if (p.hp <= 0 && state.reviveReady) {
      state.reviveReady = false;
      p.hp = p.maxHp * .3;
      recent.length=0;
      state.hurtTimer = 0; state.reviveGuard = 1;
      say("起死回生 · 恢复 30% 气血");
      globalThis.TangAudio?.play("unlock");
      if (!quietMotion) for (var i=0;i<24;i++) burstPixel(p.x,p.y-32,"#fff098",155);
    }
  }
  // Round the base cooldown only. Enraged bosses can recover in under a second.
  function bossRecovery(boss, normal) {
    const enraged = state.fury?.enraged() ?? (state.hard ? state.challenge.phase > 0 : boss.hp <= boss.maxHp / 2);
    const scale = !enraged ? 1 : state.rank ? .15 : state.hard ? .30 : .50;
    const seal = state.hard && boss.skillIndex % 2 === 0;
    const base = state.hard ? (seal ? 2 : 1) : Math.max(1, Math.floor(normal));
    if (seal && !state.wall?.blocks(boss,state.player)) {
      state.doomSeal = { x:state.player.x, y:state.player.y, radius:80*state.bossScale, warning:1.35, warningTotal:1.35 };
      state.hudNext = 0;
      chime([330,247],.18);
    }
    return base * scale;
  }
  function updateDoomSeal(dt) {
    var seal = state.doomSeal;
    seal.warning -= dt;
    if (seal.warning > 0) return;
    state.doomSeal = null;
    state.lastGroundHit = {x:seal.x,y:seal.y,radius:seal.radius,time:state.time};
    if (dist(state.player,seal) <= seal.radius && !state.wall?.blocks(seal,state.player)) damagePlayer(20,true,true,false,{name:"劫印",hint:"劫印锁定后立刻走出红圈，别沿圈边停留"});
    if (!quietMotion) for (var i=0;i<24;i++) {
      var a = i*Math.PI/12;
      burstPixel(seal.x+Math.cos(a)*seal.radius,seal.y+Math.sin(a)*seal.radius,i%2?"#ffba74":"#f14366",115);
    }
    state.hudNext = 0;
  }
  // A volley's pre-cast tracks and released projectiles share the same origins,
  // spread, speed and lifetime. Only water bolts launch from the live caster.
  const volleys={
    waterbolt:{kind:"bolt",speed:210,life:3,radius:10,damage:14,spread:.21,count:7},
    rakeCast:{kind:"earthWave",speed:280,life:1.5,radius:17,damage:22,spread:.30,count:3},
    windLanes:{kind:"windBlade",speed:260,life:2.1,radius:20,damage:18,spread:0}
  };
  function eachShot(fx,visit){
    const spec=volleys[fx.kind],origin=fx.kind==="waterbolt"?fx.owner:fx;
    const half=Math.floor((fx.lanes||spec.count)/2);
    for(let i=-half;i<=half;i++){
      const side=fx.kind==="windLanes"?i*110:0;
      const x=origin.x-Math.sin(fx.angle)*side,y=origin.y+Math.cos(fx.angle)*side,angle=fx.angle+i*spec.spread;
      // An offset lane must not materialize beyond the opposite rock face.
      if(state.wall?.blocks(origin,{x,y}))continue;
      const len=state.wall ? state.wall.length({x,y},angle,spec.speed*spec.life,fx.width/2) : spec.speed*spec.life;
      if(len>0)visit(spec,x,y,angle,len);
    }
  }
  var castNames = {slam:"撼地 · 拉开距离",charge:"冲锋 · 侧闪",waterbolt:"水弹 · 穿过间隙",whirlpool:"涡流 · 离开水圈",
    rakeSweep:"横扫 · 绕后",rakeCast:"飞耙 · 侧闪",windLanes:"风刃 · 避开风道",tornado:"龙卷 · 持续走位",
    sandSweep:"横扫 · 绕后",sandPool:"流沙 · 离开沙圈",sleeve:"袖里乾坤 · 远离",roots:"地根 · 躲开地刺"};
  // Reserve a walkable lane perpendicular to the two outer pools. Lock it
  // with the cast, never rotate the warning in response to later movement.
  function riverExit(p,boss) {
    let best=null,score=-Infinity;
    for (let i=0;i<16;i++) {
      const a=i*Math.PI/8;
      const q={x:p.x+120*Math.cos(a),y:p.y+120*Math.sin(a)};
      if (q.x<40 || q.x>state.world.width-40 || q.y<80 || q.y>state.world.height-40 ||
          state.paths.reach(p,q)<1) continue;
      let room=dist(q,boss);
      for (const mob of state.enemies) if (!mob.dead && mob!==boss) room=Math.min(room,dist(q,mob)+55);
      if (room>score) {score=room;best=q;}
    }
    return best;
  }
  function beginBossSkill(e) {
    if(state.wall?.blocks(e,state.player))return;
    globalThis.TangAudio?.play("warning");
    var p = state.player, water = e.chapter === 2, pig = e.chapter === 3;
    var phase = e.skillIndex % 2;
    var kind = e.chapter === 4 ? (phase ? "tornado" : "windLanes") : e.chapter === 5 ? (phase ? "sandPool" : "sandSweep") : e.chapter === 6 ? (phase ? "roots" : "sleeve") : pig ? (e.skillIndex % 2 ? "rakeCast" : "rakeSweep") : water ? (e.skillIndex % 2 ? "whirlpool" : "waterbolt") : (e.skillIndex % 2 ? "charge" : "slam");
    e.skillIndex += 1;
    var angle = Math.atan2(p.y - e.y, p.x - e.x);
    var duration = kind === "sleeve" || kind === "roots" || kind === "whirlpool" ? 1.3 : kind === "rakeSweep" || kind === "sandSweep" || kind === "windLanes" ? 1.1 : 1;
    if (state.sandFerry && (kind==="sandSweep" || kind==="sandPool")) duration=1.35;
    faceBoss(e, Math.cos(angle), Math.sin(angle));
    e.cast = { kind: kind, name:castNames[kind].split(" · ")[0], remaining: duration, duration: duration, angle: angle };
    var effect = { owner: e, kind: kind, warning: e.cast.remaining, warningTotal: e.cast.remaining, duration: .3, age: 0, tick: 0, hit: false };
    if (kind === "windLanes") { effect.x = e.x; effect.y = e.y; effect.angle = angle; effect.length = volleys[kind].speed*volleys[kind].life; effect.lanes = e.hp < e.maxHp / 2 ? 5 : 3; }
    if (kind === "tornado") { effect.x = clamp(p.x - 145, 80, state.world.width - 80); effect.y = clamp(p.y - 110, 100, state.world.height - 80); effect.radius = 48; effect.duration = 5; effect.damage = 12; }
    if (kind === "sandSweep") { effect.x = e.x; effect.y = e.y; effect.angle = angle; effect.arc = Math.PI * (state.sandFerry ? .72 : .85); effect.radius = 185; effect.duration = .55; effect.damage = 25; }
    if (kind === "sandPool") {
      effect.x=p.x; effect.y=p.y; effect.radius=state.sandFerry ? 64 : 74;
      effect.duration=state.sandFerry ? 3 : 4; effect.damage=10;
      if (state.sandFerry && state.paths) effect.exit=riverExit(p,e);
    }
    if (kind === "sleeve") { effect.x = e.x; effect.y = e.y; effect.angle = angle; effect.arc = Math.PI * .65; effect.radius = 260; effect.duration = 2; effect.damage = 28; }
    if (kind === "roots") { effect.x = p.x - 180; effect.y = p.y - 45; effect.radius = 32; effect.duration = .6; effect.damage = 22; }
    if (kind === "rakeSweep") { effect.x = e.x; effect.y = e.y; effect.angle = angle; effect.radius = 190; effect.arc = Math.PI * .85; effect.duration = .55; effect.damage = 30; }
    if (kind === "rakeCast") { effect.x = e.x; effect.y = e.y; effect.angle = angle; effect.length = 420; effect.duration = .1; }
    if (kind==="slam" && state.firstMountain && !meta.parrySeen && !state.dashCD && !state.counters) {
      meta.parrySeen=true;
      state.lesson={kind:"parry",text:"撼地将落！用踏云步迎击，挡下可反击",until:state.time+duration};
    }
    if (kind === "slam") { effect.x = e.x; effect.y = e.y; effect.radius = 150; effect.damage = 28; }
    if (kind === "charge") {
      effect.x = e.x; effect.y = e.y; effect.dx = Math.cos(angle); effect.dy = Math.sin(angle);
      effect.radius = e.radius; effect.duration = .7; effect.damage = 24;
    }
    if (kind === "waterbolt") { effect.x = e.x; effect.y = e.y; effect.angle = angle; }
    if (kind === "whirlpool") {
      effect.x = p.x; effect.y = p.y; effect.radius = 72; effect.damage = 10; effect.duration = 3;
    }
    if (volleys[kind]) {
      effect.width = 2 * volleys[kind].radius * state.bossScale;
    } else {
      effect.radius *= state.bossScale;
    }
    if(kind==="charge" && state.wall){
      const range=460*effect.duration;
      effect.duration*=state.wall.reach(effect,effect.dx*range,effect.dy*range,effect.radius);
    }
    if(kind==="tornado")state.wall?.pushOut(effect,effect.radius);
    state.bossEffects.push(effect);
    if (kind === "whirlpool") {
      [-1, 1].forEach(function (side) {
        state.bossEffects.push({ owner: e, kind: kind, warning: 1.3, warningTotal: 1.3, duration: 3, age: 0, tick: 0,
          x: clamp(p.x + side * 125, 75, state.world.width - 75), y: clamp(p.y + side * 70, 75, state.world.height - 75), radius: effect.radius, damage: 10 });
      });
    }
    if (kind === "tornado") {
      const other={...effect,x:clamp(p.x+145,80,state.world.width-80),
        y:clamp(p.y+110,100,state.world.height-80),reverse:true};
      state.wall?.pushOut(other,other.radius);
      state.bossEffects.push(other);
    }
    if (kind === "sandPool" && e.hp < e.maxHp / 2) {
      const dx=effect.exit ? (effect.exit.y-p.y)*1.25 : 150;
      const dy=effect.exit ? (p.x-effect.exit.x)*1.25 : 70;
      for(const side of [-1,1]){
        const wait=duration+.3;
        const outer={owner:e,kind,warning:wait,warningTotal:wait,duration:effect.duration,age:0,tick:0,
          x:clamp(p.x+side*dx,80,state.world.width-80),y:clamp(p.y+side*dy,100,state.world.height-80),
          radius:effect.radius,damage:12};
        if (!effect.exit || dist(outer,effect.exit)>outer.radius+p.radius) state.bossEffects.push(outer);
      }
    }
    if (kind === "roots") for (var root = 1; root < 5; root++) { var wait = duration + root * .18; state.bossEffects.push({ owner: e, kind: kind, warning: wait, warningTotal: wait, duration: .6, age: 0, tick: 0, hit: false, x: clamp(p.x - 180 + root * 90, 45, state.world.width - 45), y: clamp(p.y + (root % 2 ? 45 : -45), 90, state.world.height - 45), radius: effect.radius, damage: 22 }); }
    state.hudNext = 0;
  }
  function updateBossEffects(dt) {
    if (state.volume) { if(!state.challenge?.special) state.volume.update(dt); return; }
    var effects = state.bossEffects || [], spawned = [];
    effects.forEach(function (fx) {
      if (fx.owner.dead || fx.owner.hp <= 0) { fx.dead = true; return; }
      var activeTime = dt;
      function hurt(){
        const kind=fx.source || fx.kind;
        const [name,hint]=(castNames[kind] || "首领招式").split(" · ");
        damagePlayer(fx.damage,true,false,false,{name,hint,group:kind});
      }
      if (fx.warning > 0) {
        var warningBefore = fx.warning; fx.warning = Math.max(0, warningBefore - dt);
        if (fx.warning > 0) return;
        activeTime = Math.max(0, dt - warningBefore);
        if (fx.kind !== "slam") globalThis.TangAudio?.play("sweep");
        setBossAction(fx.owner, "attack", fx.kind === "charge" ? .7 : .65);
        if (fx.kind === "tornado") windBurst(fx.x,fx.y,18);
        if (volleys[fx.kind]) {
          if(fx.kind==="windLanes")windBurst(fx.x,fx.y,22);
          if(fx.kind==="waterbolt")triggerWaterBurst(fx.owner.x,fx.owner.y,.65,false);
          if(fx.kind==="rakeCast"){
            triggerSlamImpact(fx.owner.x,fx.owner.y,55);
            if(state.shake)state.shake.strength=5;
          }
          eachShot(fx,(spec,x,y,angle,len)=>{
            const shot={kind:spec.kind,source:fx.kind,owner:fx.owner,x,y,warning:0,age:0,
              vx:Math.cos(angle)*spec.speed,vy:Math.sin(angle)*spec.speed,
              duration:len/spec.speed,radius:fx.width/2,damage:spec.damage};
            if(spec.kind==="bolt")shot.trail=[];
            else shot.angle=angle;
            spawned.push(shot);
          });
          fx.dead=true;return;
        }
      }
      // A frame can straddle the end of a shortened lane. Never test the
      // distance beyond the endpoint that was shown during the warning.
      if(fx.vx!=null || fx.kind==="charge")activeTime=Math.min(activeTime,Math.max(0,fx.duration-fx.age));
      fx.age += activeTime;
      if ((fx.kind === "rakeSweep" || fx.kind === "sandSweep") && !fx.hit) {
        if (insideRakeSweep(state.player, fx)) hurt();
        if (fx.kind === "rakeSweep") {
          for (var tooth=0;tooth<9;tooth++) {
            var a=fx.angle+fx.arc*(tooth/8-.5);
            for (var j=0;j<3;j++) burstPixel(fx.x+Math.cos(a)*(fx.radius-12),fx.y+Math.sin(a)*(fx.radius-12),j?"#d99553":"#ffed9c",125);
          }
        }
        fx.hit = true;
      } else if (fx.kind === "windBlade") {
        var oldWindX = fx.x, oldWindY = fx.y;
        fx.x += fx.vx * activeTime; fx.y += fx.vy * activeTime;
        if (segmentDistance(state.player, oldWindX, oldWindY, fx.x, fx.y) < fx.radius + state.player.radius &&
            !state.wall?.blocks(fx,state.player)) {
          hurt(); fx.dead = true;
          windBurst(fx.x,fx.y,16);
        }
      } else if (fx.kind === "tornado" || fx.kind === "sandPool") {
        if (fx.kind === "tornado") {
          var vx = state.player.x - fx.x, vy = state.player.y - fx.y, length = Math.hypot(vx, vy) || 1;
          if(state.wall){
            const t=state.wall.reach(fx,vx/length*42*activeTime,vy/length*42*activeTime,fx.radius);
            activeTime*=t;
            if(t<1)fx.age=fx.duration;
          }
          fx.x = clamp(fx.x + vx / length * 42 * activeTime, fx.radius, state.world.width - fx.radius); fx.y = clamp(fx.y + vy / length * 42 * activeTime, 80, state.world.height - fx.radius);
        }
        fx.tick -= activeTime;
        if (fx.tick <= 0) {
          if (dist(state.player, fx) < fx.radius + state.player.radius && !state.wall?.blocks(fx,state.player)) {
            hurt();
            if (fx.kind === "tornado") windBurst(state.player.x,state.player.y,10);
          }
          fx.tick = .7;
        }
      } else if (fx.kind === "sleeve") {
        if (fx.age >= fx.duration) {
          state.lastGroundHit = {x:fx.x,y:fx.y,radius:fx.radius,angle:fx.angle,half:fx.arc/2,time:state.time};
        }
        if (fx.age >= fx.duration && !quietMotion && state.particles.length<220) {
          state.particles.push({x:fx.x+62*Math.cos(fx.angle),y:fx.y+62*Math.sin(fx.angle)-48,life:.32,seal:true});
        }
        if (insideRakeSweep(state.player, fx)) {
          var pullX = fx.x - state.player.x, pullY = fx.y - state.player.y, pullLength = Math.hypot(pullX, pullY) || 1, pull = Math.min(pullLength, 55 * activeTime);
          const beforeX=state.player.x,beforeY=state.player.y;
          state.player.x = clamp(state.player.x + pullX / pullLength * pull, 40, state.world.width - 40); state.player.y = clamp(state.player.y + pullY / pullLength * pull, 80, state.world.height - 40);
          state.paths?.slide(state.player,beforeX,beforeY);
          if (fx.age >= fx.duration && !fx.hit) { hurt(); fx.hit = true; }
        }
      } else if (fx.kind === "roots" && !fx.hit) {
        if (dist(state.player, fx) < fx.radius + state.player.radius && !state.wall?.blocks(fx,state.player)) hurt();
        fx.hit = true;
        state.particles = state.particles || [];
        for (var leaf = 0; leaf < 8; leaf++) state.particles.push({x:fx.x + rand(-25,25), y:fx.y + rand(-15,15), life:.5, color:"#c6d594", r:3});
      } else if (fx.kind === "earthWave") {
        var previousX = fx.x, previousY = fx.y;
        fx.x += fx.vx * activeTime; fx.y += fx.vy * activeTime;
        if (segmentDistance(state.player, previousX, previousY, fx.x, fx.y) < fx.radius + state.player.radius && !state.wall?.blocks(fx,state.player)) { hurt(); fx.dead = true; }
        if (fx.dead || fx.age >= fx.duration) {
          for (var spark=0;spark<14;spark++) burstPixel(fx.x,fx.y,spark%2?"#ffce76":"#8b5133",150);
        }
      } else if (fx.kind === "charge") {
        var e = fx.owner, startX = e.x, startY = e.y;
        e.x = clamp(e.x + fx.dx * 460 * activeTime, 64, state.world.width - 64);
        e.y = clamp(e.y + fx.dy * 460 * activeTime, 80, state.world.height - 64);
        faceBoss(e, fx.dx, fx.dy); e.moving = true;
        e.walkDistance = (e.walkDistance || 0) + Math.hypot(e.x - startX, e.y - startY);
        if (segmentDistance(state.player, startX, startY, e.x, e.y) < fx.radius + state.player.radius && !state.wall?.blocks(e,state.player)) hurt();
      } else if (fx.kind === "bolt") {
        var oldX = fx.x, oldY = fx.y;
        fx.trail = fx.trail || []; fx.trail.push({ x: oldX, y: oldY }); if (fx.trail.length > 9) fx.trail.shift();
        fx.x += fx.vx * activeTime; fx.y += fx.vy * activeTime;
        if (segmentDistance(state.player, oldX, oldY, fx.x, fx.y) < fx.radius + state.player.radius && !state.wall?.blocks(fx,state.player)) {
          var hpBefore = state.player.hp; hurt();
          triggerWaterBurst(fx.x, fx.y, .65, state.player.hp < hpBefore); fx.dead = true;
        }
      } else if (fx.kind === "slam" && !fx.hit) {
        triggerSlamImpact(fx.x, fx.y, fx.radius);
        if (dist(state.player, fx) < fx.radius + state.player.radius && !state.wall?.blocks(fx,state.player)) hurt();
        fx.hit = true;
      } else if (fx.kind === "whirlpool") {
        if (!fx.waterStarted) { triggerWaterBurst(fx.x, fx.y, 1, true); fx.waterStarted = true; }
        fx.tick -= activeTime;
        if (fx.tick <= 0) { if (dist(state.player, fx) < fx.radius + state.player.radius && !state.wall?.blocks(fx,state.player)) hurt(); fx.tick = .65; }
      }
      if (fx.age >= fx.duration) {
        if (fx.kind === "tornado") windBurst(fx.x,fx.y,12);
        if (fx.kind === "windBlade" && !fx.dead) windBurst(fx.x,fx.y,6);
        if (fx.kind === "bolt" && !fx.dead) triggerWaterBurst(fx.x, fx.y, .35, false);
        if (fx.kind === "whirlpool" && !fx.dead) triggerWaterBurst(fx.x, fx.y, .5, false);
        fx.dead = true;
      }
    });
    state.bossEffects = effects.filter(function (fx) { return !fx.dead; }).concat(spawned);
  }
  function insideRakeSweep(point, fx) {
    if(state?.wall?.blocks(fx,point))return false;
    var difference = Math.atan2(Math.sin(Math.atan2(point.y - fx.y, point.x - fx.x) - fx.angle), Math.cos(Math.atan2(point.y - fx.y, point.x - fx.x) - fx.angle));
    var distance = dist(point, fx);
    return distance <= point.radius || (distance < fx.radius + point.radius && Math.abs(difference) < fx.arc / 2 + Math.asin(Math.min(1, point.radius / distance)));
  }
  function segmentDistance(point, ax, ay, bx, by) {
    var dx = bx - ax, dy = by - ay, length = dx * dx + dy * dy;
    var t = length ? clamp(((point.x - ax) * dx + (point.y - ay) * dy) / length, 0, 1) : 0;
    return dist(point, { x: ax + dx * t, y: ay + dy * t });
  }

  function triggerSlamImpact(x, y, radius) {
    globalThis.TangAudio?.play("slam");
    state.slamImpacts = state.slamImpacts || [];
    var impact = { x: x, y: y, radius: radius, age: 0, duration: 2.4, debris: [] };
    for (var i = 0; i < 42; i++) {
      var angle = Math.PI * 2 * i / 42 + Math.random() * .15;
      var rock = i % 3 === 0, speed = rock ? 100 + Math.random() * 95 : 45 + Math.random() * 85;
      impact.debris.push({ x: x + Math.cos(angle) * 12, y: y + Math.sin(angle) * 9,
        vx: Math.cos(angle) * speed, vy: Math.sin(angle) * speed * .65,
        z: 0, vz: rock ? 115 + Math.random() * 75 : 18 + Math.random() * 20,
        rock: rock, landed: false, life: rock ? 1.25 : 1.6, maxLife: rock ? 1.25 : 1.6,
        size: rock ? 4 + Math.floor(Math.random() * 4) : 9 + Math.floor(Math.random() * 12) });
    }
    state.slamImpacts.push(impact);
    if (state.slamImpacts.length > 4) state.slamImpacts.shift();
    state.shake = { remaining: .45, duration: .45, strength: 10, x: 0, y: 0 };
  }
  function updateSlamImpacts(dt) {
    (state.slamImpacts || []).forEach(function (impact) {
      impact.age += dt;
      impact.debris.forEach(function (p) {
        p.life -= dt; p.x += p.vx * dt; p.y += p.vy * dt;
        if (p.rock) {
          p.vz -= 430 * dt; p.z += p.vz * dt;
          if (p.z < 0) { p.z = 0; if (!p.landed) { p.vz = Math.abs(p.vz) * .22; p.landed = true; } else p.vz = 0; }
        } else { p.z += p.vz * dt; p.vx *= Math.exp(-1.3 * dt); p.vy *= Math.exp(-1.3 * dt); }
      });
      impact.debris = impact.debris.filter(function (p) { return p.life > 0; });
    });
    state.slamImpacts = (state.slamImpacts || []).filter(function (impact) { return impact.age < impact.duration; });
    if (state.shake) {
      var shake = state.shake; shake.remaining = Math.max(0, shake.remaining - dt);
      var elapsed = shake.duration - shake.remaining, strength = shake.strength * Math.pow(shake.remaining / shake.duration, 2);
      shake.x = Math.round(Math.sin(elapsed * 91) * strength);
      shake.y = Math.round(Math.cos(elapsed * 73) * strength * .65);
      if (!shake.remaining) state.shake = null;
    }
  }
  function triggerWaterBurst(x, y, size, shake) {
    state.waterSplashes = state.waterSplashes || [];
    var burst = { x: x, y: y, age: 0, duration: .9, size: size, drops: [] };
    for (var i = 0; i < 16; i++) {
      var angle = i * Math.PI / 8, speed = (60 + Math.random() * 80) * size;
      burst.drops.push({ x: x, y: y, vx: Math.cos(angle) * speed, vy: Math.sin(angle) * speed * .55,
        z: 0, vz: (80 + Math.random() * 90) * size, life: .5 + Math.random() * .35, size: 3 + Math.floor(Math.random() * 3) });
    }
    state.waterSplashes.push(burst); if (state.waterSplashes.length > 20) state.waterSplashes.shift();
    if (shake && (!state.shake || state.shake.strength < 4)) state.shake = { remaining: .2, duration: .2, strength: 4, x: 0, y: 0 };
  }
  function updateWaterVisuals(dt) {
    (state.waterSplashes || []).forEach(function (burst) {
      burst.age += dt;
      burst.drops.forEach(function (p) {
        p.life -= dt; p.x += p.vx * dt; p.y += p.vy * dt; p.vz -= 380 * dt; p.z = Math.max(0, p.z + p.vz * dt);
      });
      burst.drops = burst.drops.filter(function (p) { return p.life > 0; });
    });
    state.waterSplashes = (state.waterSplashes || []).filter(function (burst) { return burst.age < burst.duration; });
  }
  function inMeleeRange(enemy, player, distance) {
    return !enemy.ranged && distance < enemy.radius + player.radius + 5 && !state.wall?.blocks(enemy,player);
  }
  function selectTarget(origin, range, options) {
    var basic = options && options.basic;
    var nearestOnly = options && options.nearestOnly;
    var exclude = options && options.exclude;
    var best = null, bestDistance = Infinity, bestPriority = -1;
    for (var i = 0; i < state.enemies.length; i++) {
      var e = state.enemies[i];
      if (e.dead || e.hp <= 0 || (exclude && exclude.indexOf(e) >= 0)) continue;
      var d = dist(origin, e);
      // Only basic attacks measure reach to the edge of the enemy.
      if (d >= range + (basic ? e.radius : 0)) continue;
      var priority = 0;
      if (!nearestOnly) {
        // Ricochets start at the previous hit, but the threat is relative to the monk.
        if (e.boss) priority = 1;
        else if (state.bossSpawned && inMeleeRange(e, state.player, origin === state.player ? d : dist(state.player, e))) priority = 2;
      }
      if (priority < bestPriority) continue;
      if (priority === bestPriority) {
        var finishMob = priority === 2 || (basic && state.bossSpawned && !e.boss);
        if (finishMob && e.hp !== best.hp) {
          if (e.hp > best.hp) continue;
        } else if (d >= bestDistance) continue;
      }
      best = e;
      bestDistance = d;
      bestPriority = priority;
    }
    return best;
  }
  function staffCast(p,target,time,step){
    var duration=Math.min(.36,p.attackRate*.78,3.24/p.projectileSpeed);
    return {angle:Math.atan2(target.y-p.y,target.x-p.x),time:time,y:p.y,step:step,duration:duration,riding:!!state.mount};
  }
  function evolvedBurst(kind,point,radius,factor) {
    if(state.bossDefeated)return;
    const effects=state.evolutionFx || (state.evolutionFx=[]);
    effects.push({kind,x:point.x,y:point.y,radius,time:state.time});
    if(effects.length>12)effects.shift();
    globalThis.TangAudio?.play(kind==="fist"?"slam":kind==="ward"?"seal":"blast");
    areaStrikeAt(point.x,point.y,radius,state.player.damage*factor);
  }
  function updateEvolutions() {
    const p=state.player;
    if(state.evolutionFx?.length)state.evolutionFx=state.evolutionFx.filter(f=>state.time-f.time<.4);
    if(!linked(p,evolutions.halo) || state.time<(state.haloAt||0))return;
    const target=selectTarget(p,360);
    if(!target)return;
    state.haloAt=state.time+5;
    globalThis.TangAudio?.play("bead");
    const start=Math.atan2(target.y-p.y,target.x-p.x);
    for(let i=0;i<8;i++){
      const a=start+i*Math.PI/4;
      state.bullets.push({x:p.x,y:p.y,vx:Math.cos(a),vy:Math.sin(a),remaining:420,life:2,
        hitEnemies:[],speed:p.projectileSpeed,damage:p.damage*.8,halo:true,trail:[],pierce:0,bounces:0});
    }
  }
  // Resolve retaliation outside hazard and enemy iteration, after the hit is final.
  function releaseWard() {
    const point=state.ward;
    if(!point)return;
    state.ward=null;
    if(state.player.hp>0)evolvedBurst("ward",point,140,1.5);
  }
  function raging(p) {return p.hp<p.maxHp*.5 && linked(p,evolutions.wrath);}
  function autoAttack(dt) {
    var p = state.player, target = selectTarget(p,p.range,{basic:true});
    if (!target) return;
    var base = Math.atan2(target.y - p.y, target.x - p.x), count = Math.max(1, p.projectiles || 1);
    globalThis.TangAudio?.play("cast");
    p.strike=staffCast(p,target,state.time,dt||0);
    const wrath=raging(p);
    for (var i = 0; i < count; i++) {
      // Keep one shot aimed at the target even in a wide, even-sized volley.
      var offset = (i - (count - 1) / 2) * p.spread;
      if (count%2 === 0 && i === count/2 && Math.sin(offset)*dist(p,target) >= target.radius+8) offset=0;
      var angle = base + offset;
      state.bullets.push({ x: p.x, y: p.y, vx: Math.cos(angle), vy: Math.sin(angle), remaining: Math.max(520,p.range+80), life: 3, hitEnemies: [], speed: p.projectileSpeed, damage: p.damage*(wrath?1.3:1), wrath,
        trail: [], pierce: p.pierce, bounces: p.bounces, homing: false, cast:state.dash?null:p.strike, target: target });
    }
    if(linked(p,evolutions.fist)){
      state.fistCount=(state.fistCount||0)+1;
      if(state.fistCount===4){
        state.fistCount=0;
        evolvedBurst("fist",target,105,1.8);
      }
    }
    return true;
  }
  function soulBeadStats(p) {
    var power = potency(p, "beads");
    return { interval: 2 * p.cooldown, damage: p.damage * (100 + totalBonus(p,"beads",30)) / 100, range: 360 + totalBonus(p,"beads",40), turnRate: 5 + .7 * power };
  }
  function updateSoulBeads(dt) {
    var p = state.player;
    if (!p.skills.beads) return;
    state.soulTimer = Math.max(0, (state.soulTimer || 0) - dt);
    if (state.soulTimer > 0) return;
    var spec = soulBeadStats(p), target = selectTarget(p,spec.range);
    if (!target) return;
    var side = (state.soulSequence || 0) % 2 ? -1 : 1;
    state.soulSequence = (state.soulSequence || 0) + 1;
    globalThis.TangAudio?.play("bead");
    emitSoul(p,spec,target,side);
    if (linked(p,bonds[0])) emitSoul(p,spec,target,-side);
    state.soulTimer = spec.interval;
  }
  function emitSoul(p,spec,target,side) {
    var x = p.x + side * 14, y = p.y - 20, angle = Math.atan2(target.y - y, target.x - x) + side * .85;
    state.bullets.push({ x: x, y: y, vx: Math.cos(angle), vy: Math.sin(angle), remaining: 1000, life: 4, hitEnemies: [], speed: p.projectileSpeed * .65,
      damage: spec.damage, trail: [], turnRate: spec.turnRate * Math.max(1,p.projectileSpeed/9), pierce: 0, bounces: p.bounces, homing: true, soul: true, target: target });
  }

  function moveBullets(dt) {
    state.bullets.forEach(function (b) {
      b.life -= dt;
      if (b.life <= 0 || b.remaining <= 0) { b.dead = true; return; }
      if (b.homing) {
        if (!b.target || b.target.dead || state.enemies.indexOf(b.target) < 0 || b.hitEnemies.indexOf(b.target) >= 0) b.target = selectTarget(b,520,{exclude:b.hitEnemies});
        if (b.target) {
          var desired = Math.atan2(b.target.y - b.y, b.target.x - b.x);
          var current = Math.atan2(b.vy, b.vx);
          var delta = Math.atan2(Math.sin(desired - current), Math.cos(desired - current));
          // Close targets must not fall inside the bead's turning circle.
          var turnLimit = Math.max(b.turnRate, 90 * b.speed / Math.max(1,dist(b,b.target)));
          current += clamp(delta, -turnLimit * dt, turnLimit * dt);
          b.vx = Math.cos(current); b.vy = Math.sin(current);
        }
      }
      var step = Math.min(b.speed * 60 * dt, b.remaining);
      if (b.homing) { b.trail.push({ x: b.x, y: b.y }); if (b.trail.length > 10) b.trail.shift(); }
      var oldX = b.x, oldY = b.y;
      b.x += b.vx * step; b.y += b.vy * step; b.remaining -= step;
      var contacts = [];
      state.enemies.forEach(function (e) {
        if (e.dead || b.hitEnemies.indexOf(e) >= 0) return;
        var dx = b.x - oldX, dy = b.y - oldY;
        var lengthSq = dx * dx + dy * dy;
        var t = lengthSq ? clamp(((e.x - oldX) * dx + (e.y - oldY) * dy) / lengthSq, 0, 1) : 0;
        if (dist({ x: oldX + dx * t, y: oldY + dy * t }, e) < e.radius + 9) contacts.push({ enemy: e, t: t });
      });
      contacts.sort(function (a, c) { return a.t - c.t; });
      var redirected = false;
      contacts.forEach(function (contact) {
        if (b.dead || redirected) return;
        var hit = contact.enemy;
        if (hit.dead) return;
        b.hitEnemies.push(hit);
        if (hit.twin) b.hitEnemies.push(hit.twin);
        var amount = b.damage;
        // Ricochets neither switch focus nor carry the direct target's bonus.
        let pierceArmor=false;
        if (!b.ricocheted && !b.halo) {
          var p = state.player;
          if (p.focusTarget === hit || (hit.twin && p.focusTarget === hit.twin)) p.focusStacks = Math.min(5, p.focusStacks + 1);
          else { p.focusTarget = hit; p.focusStacks = 0; }
          amount *= 1 + totalBonus(p,"focus",10) * p.focusStacks / 100;
          if(p.focusStacks>=2 && linked(p,evolutions.sight)){
            pierceArmor=true;
            amount*=1.25;
            if(p.focusStacks===2)popup("破甲",hit.x,hit.y-hit.radius-65,"#7dffef");
          }
        }
        var strike = trainedHit(amount, b.soul || b.halo);
        var damage = dealDamage(hit,strike.amount,false,pierceArmor);
        if (damage > 0) globalThis.TangAudio?.play(strike.crit ? "crit" : "hit");
        hit.hit = .15; if(state.sceneArt)hit.flash=state.time; reactBossHit(hit);
        var color = strike.crit ? "#ffac4c" : b.soul ? "#95fff2" : "#ffe689";
        for (var spark=0;spark<4;spark++) burstPixel(hit.x,hit.y-hit.radius,color,102);
        damagePopup(hit,damage,strike.crit,color);
        if (hit.hp <= 0) killEnemy(hit);
        if (b.ricocheted && !b.thunder && linked(state.player,evolutions.thunder)){
          b.thunder=true;
          evolvedBurst("thunder",hit,72,.6);
        }
        var next = b.bounces > 0 ? selectTarget(hit,180,{exclude:b.hitEnemies}) : null;
        if (next) {
          b.ricocheted = true;
          b.bounces -= 1; b.damage *= .8; b.target = next; b.x = hit.x; b.y = hit.y;
          var angle = Math.atan2(next.y - b.y, next.x - b.x);
          b.vx = Math.cos(angle); b.vy = Math.sin(angle); redirected = true;
        } else if (b.pierce > 0) b.pierce -= 1; else b.dead = true;
      });
      if (b.remaining <= 0 || b.x < 0 || b.y < 0 || b.x > state.world.width || b.y > state.world.height) b.dead = true;
    });
    state.bullets = state.bullets.filter(function (b) { return !b.dead; });
  }

  function bossElapsed() {
    return state.time - (state.formation ? state.formation.start : STAGE_DURATION) + 1e-7;
  }
  function countForFormation() {
    var f = state.formation;
    if (!f || state.bossDefeated || bossElapsed() < f.delay) return;
    state.hudNext = 0;
    if (++f.count < f.every) return;
    f.count = 0;
    // Both kings expose the same HP pool. Apply the hit to just one body.
    var boss = state.enemies.find(function (e) { return e.boss && !e.dead && e.hp > 0; });
    if (!boss) return;
    var damage = boss.maxHp * f.fraction;
    damage=dealDamage(boss,damage,true);
    boss.hp=Math.max(0,boss.hp);
    f.hits++;
    f.lastHit = {time:state.time, x:boss.x, y:boss.y-boss.radius, damage:damage};
    popup(damage ? (state.firstMountain ? "悟空破阵 " : "降妖破阵 ") + damageText(damage,"−") : "破阵 · 护身",boss.x,boss.y-125,"#a1ffde");
    chime([659,988,1318],.32);
    if (boss.hp <= 0) killEnemy(boss);
  }
  function killEnemy(e) { if (e.dead) return; e.dead = true;
    if(e.eliteMove)finishEliteMove(e,false);
    if (!e.boss && (e.ranged || e.elite || e.atlasKind || e.type === "山鼠妖" || e.type === "水鬼")) {
      state.mobDeaths = state.mobDeaths || [];
      state.mobDeaths.push({ ranged:e.ranged, elite:e.elite, eliteRight:e.eliteRight, animSeed:e.animSeed, x: e.x, y: e.y, type: e.type, atlasKind: e.atlasKind, chapter: e.chapter, radius: e.radius, facing: e.facing || 0, mobDeath: true, deathTime: 0, deathDuration: .6 });
      if (state.mobDeaths.length > 32) state.mobDeaths.shift();
    }
    if (e.boss) {
      state.bossDeaths = state.bossDeaths || [];
      if (state.volume) state.volume.defeat();
      (e.twin ? [e,e.twin] : [e]).forEach(function(body){
        body.dead=true;
        state.bossDeaths.push({ x:body.x, y:body.y, chapter:body.chapter, role:body.role, boss:true, bossDeath:true, radius:body.radius, facing:body.facing||0, deathTime:0, deathDuration:1.4, speed:0, animSeed:0, hit:0 });
      });
      state.eliteCall=null; state.doomSeal=null; state.fury=null; state.hostileShots=[];
      if (state.challenge) {state.challenge.hazards=[];state.challenge.special=null;}
      state.enemies.forEach(function(m){if(m.ranged){m.aim=null;m.firedPath=null;}if(m.eliteMove)finishEliteMove(m,false);});
      globalThis.TangAudio?.setScene(null);
      globalThis.TangAudio?.play("slam");
      clearMotion();
      state.bossDefeated = true; state.bossEffects = []; hide($("bossBanner"));
    }
    var p = state.player;
    state.kills++;
    if (e.elite) speak("elite","唐僧：阿弥陀佛，施主走得很安详。");
    if (!e.boss && !state.practice && !state.spoken?.has("streak")) {
      const streak=state.streak || (state.streak=[]);
      streak.push(state.time);
      while(streak[0]<state.time-3)streak.shift();
      if(streak.length>=8)speak("streak","唐僧：贫僧赶时间，各位一起上吧！");
    }
    if (!e.boss) countForFormation();
    p.merit = Math.min(100, p.merit + e.value * .8 * p.meritRate);
    if (e.elite && state.training && state.training.blessing) healTraining(p,p.maxHp * (state.challenge?.has("famine") ? .04 : .1));
    if (p.hp > 0 && p.lifesteal) p.hp = Math.min(p.maxHp,p.hp+p.lifesteal*p.damage*(raging(p)?2:1)*healingRate()*(state.challenge?.has("famine") ? .4 : 1));
    dropCoins(e);
    var gem={x:e.x,y:e.y,value:e.value*7,drawn:state.kills===1};
    state.paths?.place(gem,p);
    state.gems.push(gem);
    if (p.skills.blast && Math.random()<.25) {
      triggerBlastBurst(e.x,e.y,52);
      areaStrikeAt(e.x,e.y,52,p.damage * totalBonus(p,"blast",70) / 100);
    }
  }
  function triggerBlastBurst(x, y, radius, redLotus = false) {
    globalThis.TangAudio?.play("blast");
    state.blastBursts = state.blastBursts || [];
    var burst = { x: x, y: y, radius: radius, age: 0, duration: .65, redLotus, sparks: [] };
    for (var i = 0; i < 18; i++) {
      var angle = i * Math.PI * 2 / 18, speed = 60 + Math.random() * 65;
      burst.sparks.push({ vx: Math.cos(angle) * speed, vy: Math.sin(angle) * speed, size: i % 3 ? 3 : 5 });
    }
    state.blastBursts.push(burst);
    if (state.blastBursts.length > 24) state.blastBursts.shift();
  }
  function updateBlastBursts(dt) {
    (state.blastBursts || []).forEach(function (fx) { fx.age += dt; });
    state.blastBursts = (state.blastBursts || []).filter(function (fx) { return fx.age < fx.duration; });
  }
  function faceBoss(e, dx, dy) {
    if (Math.abs(dx) + Math.abs(dy) < .01) return;
    if(e.elite){
      // Pick the dominant axis and keep it near a diagonal to prevent flicker.
      const ax=Math.abs(dx),ay=Math.abs(dy);
      const horizontal=e.moving && Math.abs(ax-ay)<.12*Math.max(ax,ay)
        ? (e.facing%2===1) : ax>ay;
      e.facing=horizontal?(dx>0?1:3):(dy>0?0:2);
      if(horizontal || ax>4)e.eliteRight=dx>0;
      return;
    }
    // Keep the planted leg on the same side near a diagonal.
    if ((e.boss || e.chapter) && e.moving && Math.abs(Math.abs(dx)-Math.abs(dy)) < .09*Math.hypot(dx,dy)) {
      if (e.facing % 2) dy = 0;
      else dx = 0;
    }
    e.facing = Math.abs(dx) > Math.abs(dy) ? (dx >= 0 ? 1 : 3) : (dy >= 0 ? 0 : 2);
  }
  function setBossAction(e, action, duration) {
    if (!e.boss || e.dead) return;
    e.action = action; e.actionDuration = duration; e.actionRemaining = duration;
  }
  function reactBossHit(e) {
    // A boss hit only flashes. Never replace its current gait, cast or swing.
    if (e.boss || e.dead || e.hp <= 0 || e.hurtCooldown > 0 || (e.action === "attack" && e.actionRemaining > 0)) return;
    e.action = "hurt"; e.actionDuration = .24; e.actionRemaining = .24; e.hurtCooldown = .5;
  }
  function updateBossDeaths(dt) {
    (state.bossDeaths || []).forEach(function (e) { e.deathTime += dt; });
    state.bossDeaths = (state.bossDeaths || []).filter(function (e) { return e.deathTime < e.deathDuration; });
  }
  function updateMobDeaths(dt) {
    (state.mobDeaths || []).forEach(function (e) { e.deathTime += dt; });
    state.mobDeaths = (state.mobDeaths || []).filter(function (e) { return e.deathTime < e.deathDuration; });
  }
  // Pathfinding changes walking direction only. Shots and melee still aim at Tang.
  function pursue(e,dx,dy,d,step){
    if(state.paths){
      const target=state.paths.toward(e,state.player);
      dx=target.x-e.x;dy=target.y-e.y;d=Math.hypot(dx,dy);
      step=Math.min(step,d);
      if(!step)return;
    }
    e.x+=dx/d*step;e.y+=dy/d*step;
    e.walkDistance=(e.walkDistance||0)+step;e.moving=step>0;
    faceBoss(e,dx,dy);
  }
  function moveEnemies(dt) {
    var p = state.player, paths=state.paths, px=p.x, py=p.y;
    state.enemies.forEach(function (e) {
      if (e.dead) return;
      if(paths || e.boss){e.fromX=e.x;e.fromY=e.y;}
      if(e.boss)e.beforeStep=e.walkDistance||0;
      e.hit = Math.max(0, e.hit - dt);
      e.actionRemaining = Math.max(0, (e.actionRemaining || 0) - dt);
      e.hurtCooldown = Math.max(0, (e.hurtCooldown || 0) - dt);
      e.moving = false;
      e.meleeReady=false;
      if (e.boss && (state.fury?.active || state.challenge?.special || state.eliteCall?.gate)) return;
      var holdingSleeve = e.boss && (state.bossEffects || []).some(function (fx) { return fx.owner === e && fx.kind === "sleeve" && !fx.dead; });
      var charging = e.boss && (state.bossEffects || []).some(function (fx) { return fx.owner === e && fx.kind === "charge" && !fx.dead; });
      if (e.boss && state.volume) {
        if (state.volume.control(e,dt)) return;
      } else if (e.boss) {
        if (e.cast) {
          e.cast.remaining -= dt;
          if (e.cast.remaining <= 0) {
            e.cast = null; e.skillTimer = bossRecovery(e, 4.2);
          }
        } else {
          e.skillTimer -= dt;
          // The cooldown runs during the seal and forced movement. Finish
          // those actions before accepting another cast from the same boss.
          if (e.skillTimer <= 0 && !state.doomSeal && !charging && !holdingSleeve) beginBossSkill(e);
        }
      }
      var dx = p.x - e.x, dy = p.y - e.y, d = Math.sqrt(dx * dx + dy * dy) || 1;
      if (e.repel && e.repel.remaining>0) {
        if(e.eliteMove){finishEliteMove(e,true);popup("打断",e.x,e.y-124,"#ffde7d");}
        if(e.aim){e.aim=null;e.attack=.65;}
        if(e.firedPath)e.firedPath=null;
        var shove = Math.min(e.repel.remaining,dt)*340;
        e.x += e.repel.x*shove; e.y += e.repel.y*shove; e.repel.remaining -= dt;
        return;
      }
      if(e.elite && state.rank)state.challenge.eliteTick(e,dt);
      if(e.elite && updateEliteMove(e,dt,d))return;
      if(e.ranged){moveShooter(e,dt,dx,dy,d);return;}
      if (!e.cast && !charging && !holdingSleeve && !(e.actionRemaining > 0 && e.action === "attack")) {
        var boost = e.boss && state.challenge ? (state.challenge.phase ? 1.15 : 1)*(state.challenge.has("haste")?1.2:1) : 1;
        // Ease the initial crush at the ferry, without delaying spawns or experience.
        if (state.sandFerry && state.time<90 && !e.elite && !e.boss) boost*=.8+.2*state.time/90;
        var movement = Math.min(d,e.speed * boost * 60 * dt);
        pursue(e,dx,dy,d,movement);
      }
      e.attack -= dt;
      // A visual anticipation only. Still check range and dodge on the hit tick.
      if(e.boss && !e.cast && !charging && !holdingSleeve && !state.dash &&
          e.attack<.19 && d<e.radius+p.radius+5+e.speed*60*.16 && !state.wall?.blocks(e,p)){
        e.meleeReady=true;
      }
      // Anticipate contact without moving the damage tick or delaying a dodge.
      if (!e.boss && !e.elite && !state.dash && e.attack<.18 &&
          d < e.radius+p.radius+5+e.speed*60*.18 && !state.wall?.blocks(e,p)) e.meleeReady=true;
      if (!state.dash && inMeleeRange(e,p,d) && e.attack <= 0) {
        e.meleeReady=false;
        damagePlayer(e.damage,false,false,e.boss,{name:(e.art?.title || e.type)+"近身",group:e.boss?"boss":"melee"});
        if (e.boss && !e.cast) {
          if(!charging && !holdingSleeve && !(e.action==="attack" && e.actionRemaining>0))faceBoss(e,dx,dy);
          setBossAction(e, "attack", .55);
        }
        if (!e.boss) { faceBoss(e, dx, dy); e.action = "attack"; e.actionDuration = .48; e.actionRemaining = .48; e.moving = false; }
        e.attack = e.boss ? 1.5 : 1.1;
        p.x = clamp(p.x - dx / d * 10, 40, state.world.width - 40);
        p.y = clamp(p.y - dy / d * 10, 80, state.world.height - 40);
      }
    });
    state.enemies = state.enemies.filter(function (e) { return !e.dead; });
    separateMobs(dt);
    if(state.sceneArt && state.sceneArt.separate){
      state.enemies.forEach(state.sceneArt.separate);
      state.sceneArt.separate(p,state);
    }
    if(paths){
      // Apply the same shoreline to crowd separation and knockback.
      for(const e of state.enemies)paths.slide(e,e.fromX,e.fromY);
      paths.slide(p,px,py);
    }
    // Measure after collision resolution, including the twins' formation.
    // Knockback, teleports and forced spell movement do not drive the gait.
    for(const e of state.enemies){
      if(!e.boss || !e.moving || e.cast || e.beforeStep==null)continue;
      const x=e.x-e.fromX,y=e.y-e.fromY,travel=Math.hypot(x,y);
      e.walkDistance=e.beforeStep+travel;
      if(travel<.0001){e.moving=false;continue;}
      e.walkX=x/travel;e.walkY=y/travel;
    }
    if(state.sceneArt?.separate)followPlayer();
  }
  function separateMobs(dt) {
    // Adjacent cells suffice for the 32-unit personal space of a minion.
    var buckets = new Map();
    state.enemies.forEach(function(e) {
      if (e.boss) return;
      var x = Math.floor(e.x/40), y = Math.floor(e.y/40);
      for (var row=y-1;row<=y+1;row++) for (var col=x-1;col<=x+1;col++) {
        var group = buckets.get(row*64+col);
        if (!group) continue;
        for (var i=0;i<group.length;i++) {
          var other = group[i], dx=e.x-other.x, dy=e.y-other.y, d2=dx*dx+dy*dy;
          if (d2>=1024) continue;
          if (!d2) {dx=1;d2=1;}
          var distance = Math.sqrt(d2), push = (32-distance)*Math.min(.45,dt*7)/distance;
          // A telegraphed shot stays anchored to its caster.
          if(!other.aim && !other.eliteMove){other.x -= dx*push; other.y -= dy*push;}
          if(!e.aim && !e.eliteMove){e.x += dx*push; e.y += dy*push;}
        }
      }
      var key = y*64+x;
      if (!buckets.has(key)) buckets.set(key,[]);
      buckets.get(key).push(e);
    });
    state.enemies.forEach(function(e) {
      if (!e.boss) {
        e.x = clamp(e.x,20,state.world.width-20); e.y = clamp(e.y,55,state.world.height-15);
      }
    });
  }

  function collectGems(dt) {
    var p = state.player;
    state.gems.forEach(function(g) {
      var d = dist(p,g);
      if (d < p.pickup || g.drawn) {
        var pull = 1 - Math.exp(-dt * (g.drawn ? 7 : 10));
        g.x += (p.x-g.x)*pull; g.y += (p.y-g.y)*pull;
        // Finish an airborne pickup even if Tang dashes out of range over a bend.
        if(state.paths && !state.paths.dry(g.x,g.y))g.drawn=true;
      }
      if (d < p.radius+12) {
        p.xp += g.value*p.xpRate; g.dead = true;
        if (!state.nextChime || state.time > state.nextChime) {
          globalThis.TangAudio?.play("xp"); state.nextChime = state.time+.12;
        }
      }
    });
    state.gems = state.gems.filter(function(g){return !g.dead;});
    if (p.xp >= p.xpNeed) levelUp();
  }
  function levelUp() {
    if (state.leveling || state.bossDefeated || state.player.hp <= 0) return;
    state.leveling = true; clearMotion(); $("toast").classList.remove("show");
    var p = state.player;
    p.xp -= p.xpNeed; p.xpNeed = p.level === 1 ? 35 : Math.round(p.xpNeed * 1.24 + 7); p.level += 1;
    globalThis.TangAudio?.play("level");
    offerSkills([]);
  }
  $("reroll").addEventListener("click",function(){
    if (!state || !state.leveling || !state.rerolls || availableSkills(state.player).length <= state.offer.length) return;
    state.rerolls--; offerSkills(state.offer); globalThis.TangAudio?.play("tap");
  });
  // A preview adds the offered upgrade. The learned-skill panel uses the same totals.
  function attackText(p,id,m) {
    switch (id) {
      case "beads":
        return "每 "+intervalText(2*p.cooldown)+" 放出 "+(p.skills.fan?2:1)+" 枚追魂珠，自动转弯。每枚造成 "+(100+totalBonus(p,id,30,m))+"% 攻击力伤害，索敌范围 "+(360+totalBonus(p,id,40,m))+"。";
      case "staff":
        return "每 "+intervalText(2*p.cooldown)+" 横扫周围 "+(60+totalBonus(p,id,15,m)+(p.skills.robe?40:0))+" 范围，造成 "+((40+totalBonus(p,id,20,m))*(p.skills.robe?2:1))+"% 攻击力伤害。";
      case "rage":
        return "气血低于一半时，普攻间隔缩短 "+rageReduction(potency(p,id)+m)+"%（上限 70%）。";
      case "sutra":
        return "每 "+intervalText(7*p.cooldown)+" 落印，对目标周围 80 范围造成 "+totalBonus(p,id,180,m)+"% 攻击力伤害。";
      case "blast":
        return "击杀时有 25% 概率引爆周围敌人，造成 "+totalBonus(p,id,70,m)+"% 攻击力伤害。";
      case "robe":
        return "每 "+intervalText(p.cooldown)+" 对近身敌人造成 "+totalBonus(p,id,15,m)+"% 攻击力伤害。袈裟不减伤。";
    }
  }
  function cardEffect(p,skill,m) {
    if (skill.id === "volley") return "每次普攻发射 "+p.projectiles+" → "+(p.projectiles+Math.round(m))+" 枚佛珠，每枚造成完整伤害。";
    if (skill.id === "fan") return "每枚佛珠弹射 "+p.bounces+" → "+(p.bounces+Math.round(m))+" 次，每次伤害衰减 20%，范围 180。";
    return attackText(p,skill.id,m) || upgradeText(skill.id,m);
  }
  function offerSkills(exclude) {
    var p = state.player, picks = pickUpgradeSkills(p,exclude);
    var offer = state.offer = picks.slice();
    setLabel("upgradeHealing", (upgradeHealing()===0 ? "本次升级无法回血。" : upgradeHealing()<1 ? "恢复已损气血的 "+Math.round(upgradeHealing()*100)+"%。" : "习得后回满气血。")+"技能配对自动生效。");
    $("insightTitle").textContent = p.level === 1 ? "开门见佛 · 起始修行" : "唐僧顿悟";
    $("reroll").textContent = "换一批 · 余 " + state.rerolls;
    $("reroll").disabled = !state.rerolls || availableSkills(p).length <= offer.length;
    if (!picks.length) picks.push(restSkill);
    choices.innerHTML = "";
    picks.forEach(function(skill){
      var rarity = rollRarity(state.luck), quality = rarities[rarity], lv = p.skills[skill.id] || 0;
      const notes=pairNotes(p,skill.id), unlocked=notes.filter(n=>n.ready);
      const unlock=unlocked.length>0;
      var btn = document.createElement("button");
      btn.className = "choice-card"; btn.style.cssText = "--quality:" + quality.color;
      btn.innerHTML = '<i class="choice-icon pixel-icon icon-' + (skill.id === "rest" ? "guard" : skill.id) + '"></i><span><strong>' +
        skill.name + ' · ' + (lv ? 'Lv.'+lv+' → ' : '新习 ') + (lv+1) + '/' + skill.max +
        '<em class="choice-category" data-category="' + skill.category + '">' + categoryLabel(skill.category) + '</em></strong><span class="quality-label">' +
        quality.name + ' · 强化倍率 ' + Math.round(quality.multiplier * 100) + '%' + '</span><span>' + cardEffect(p,skill,quality.multiplier) + '</span>' +
        notes.map(n=>'<small class="'+(n.ready?'pair-ready':'pair-hint')+'">'+n.text+'</small>').join('') + '</span>';
      btn.addEventListener("click",function(){
        if (!state || !state.leveling || state.offer !== offer || p !== state.player || !chooseSkill(p,skill,rarity)) return;
        state.build = [skill.id].concat(state.build.filter(function(id){return id !== skill.id;}));
        state.leveling = false; hide(levelup); state.hudNext = 0;
        if (p.level === 1 && state.training && state.training.opening) say(state.introduction);
        else if (unlock) say((unlocked.some(n=>n.bond.evolution) ? "技能进化 · " : "联动 · ")+unlocked.map(n=>n.bond.name).join("、"));
        else {
          var toast = $("toast");
          toast.classList.remove("show");
          toast.textContent = quality.name + " · " + skill.name + " Lv." + p.skills[skill.id];
          state.skillNotice = {time:state.time,id:skill.id,name:skill.name,level:p.skills[skill.id],color:quality.color};
        }
        if (unlock) globalThis.TangAudio?.play("unlock"); else chime([659,988],.28);
      });
      choices.appendChild(btn);
    });
    show(levelup);
    if (choices.parentElement) choices.parentElement.scrollTop = 0;
  }

  function learnedSkillGroups(player, prefix, preferred) {
    var learned = skillPool.concat(restSkill).filter(function (skill) { return player.skills[skill.id]; });
    if (prefix === "result" && !learned.length) return '<p class="modal-sub">本局未习得技能</p>';
    return skillGroups(learned, prefix, function (skill) {
      var icon = skill.id === "rest" ? "guard" : skill.id;
      var history = (player.skillHistory && player.skillHistory[skill.id]) || [];
      var badges = history.map(function (rarity, index) {
        return '<span class="rarity-' + rarity + '">Lv.' + (index + 1) + ' ' + rarities[rarity].name + '</span>';
      });
      return '<article class="owned-skill"><i aria-hidden="true" class="pixel-icon icon-' + icon + '"></i>' +
        '<strong>' + skill.name + ' · Lv.' + player.skills[skill.id] + '/' + skill.max + '</strong>' +
        '<p>' + skillSummary(player, skill.id) + '</p><div class="upgrade-history">' + badges.join(" ") + '</div></article>';
    }, preferred);
  }
  function openSkills() {
    if (!state || !state.running || state.leveling || state.bossDefeated) return;
    state.inspecting = true; clearMotion();
    globalThis.TangAudio?.play("tap");
    var p = state.player;
    $("links").innerHTML = skillLinks(p, false);
    var passives = state.training ? trainings.filter(function(item) {
      return state.training[item.id];
    }).map(function(item) {
      if (item.id === "revive") return item.name + (state.reviveReady ? "（可用）" : state.challenge?.has("mortal") ? "（封印）" : "（已用）");
      return item.name + (item.price ? "" : " Lv." + state.training[item.id]);
    }) : [];
    $("permanentSkills").innerHTML = passives.length ? "<summary>永久修行 · "+passives.length+" 项</summary><p>"+passives.join("　")+"</p>" : "";
    $("permanentSkills").classList.toggle("hidden", !passives.length);
    $("skillsSummary").textContent = "已暂停 · 攻击力 " + Math.round(p.damage) + " · 金莲 " + state.flowers + " · 降妖 " + state.kills + " · 普攻每次 " + p.projectiles + " 枚 · 幸运 " + state.luck;
    $("currentSkillsList").innerHTML = learnedSkillGroups(p, "learned", state.skillCategory);
    show($("skillsModal"));
    if ($("currentSkillsList").parentElement) $("currentSkillsList").parentElement.scrollTop=0;
  }
  function closeSkills() { globalThis.TangAudio?.play("tap"); hide($("skillsModal")); if (state) state.inspecting = false; input.pointer = false; }

  var companionMoves = {
    wukong:{offset:74,radius:180,interval:1,lead:.18,recovery:.21,weapon:"gold",base:12,ratio:.8,height:72},
    bajie:{offset:78,radius:210,interval:1,lead:.32,recovery:.32,weapon:"rake",base:18,ratio:1.1,height:76},
    shaseng:{offset:82,radius:130,interval:1,lead:.17,recovery:.19,weapon:"crescent",base:16,ratio:.9,height:76}
  };
  function summonWukong() {
    if (!fighting()) return;
    if (!meta.wukong) { say("悟空尚在五行山下。先完成本章。"); return; }
    if (state.wukongFx > 0) { say("护法正在助战。"); return; }
    if (state.player.merit < 100) { say("功德未满，再坚持一会儿。"); return; }
    state.player.merit = 0; state.player.summoned = true;
    state.wukongFx = state.summonDuration || 5;
    var kind=state.companion || "wukong", move=companionMoves[kind];
    var side=state.player.x+move.offset>state.world.width-38 ? -1 : 1;
    state.summon = { companion:kind, side:side, x:state.player.x+side*move.offset, y:state.player.y+8,
      facing:state.player.facing || 0, moving:false, walkDistance:0,
      attackTimer:0, lead:move.lead, recovery:move.recovery, swing:0, windup:false };
    state.paths?.place(state.summon,state.player);
    updateSummon(0); globalThis.TangAudio?.play("summon");
    const lines={
      wukong:"唐僧：悟空，为师不便动手。\n悟空：师父，您倒是先把拳头松开呀！",
      bajie:"唐僧：八戒，前头有斋饭。\n八戒：师父，借过！俺老猪来开路！",
      shaseng:"唐僧：悟净，行李放稳了。\n悟净：师父放心，您也站我身后。"
    };
    speak("summon",lines[kind]);
  }
  function aimCompanion(ally, radius) {
    var target=null, best=Infinity;
    state.enemies.forEach(function(e){
      if(e.dead || e.hp<=0)return;
      var d=dist(ally,e);
      if(d>=radius+e.radius)return;
      // Wukong's boss bonus makes the boss his visual focus in a crowd.
      var score=d-(ally.companion==="wukong" && e.boss ? radius+e.radius : 0);
      if(score<best){best=score;target=e;}
    });
    if(!target)return false;
    var dx=target.x-ally.x,dy=target.y-ally.y;
    // Lock the whole swing to the same bearing, independently of following the monk.
    if(Math.abs(dx)+Math.abs(dy)<.01)faceCompanionForward(ally);
    else {
      ally.strikeFacing=Math.abs(dx)>Math.abs(dy) ? (dx>0?1:3) : (dy>0?0:2);
      ally.strikeAngle=Math.atan2(dy,dx);
    }
    return true;
  }
  function faceCompanionForward(ally) {
    ally.strikeFacing=ally.facing;
    ally.strikeAngle=[Math.PI/2,0,-Math.PI/2,Math.PI][ally.facing];
  }
  function updateSummon(dt) {
    if (!state.summon || state.wukongFx <= 0) return;
    state.wukongFx = Math.max(0, state.wukongFx - dt);
    if (!state.wukongFx) { state.summon = null; return; }
    var ally=state.summon, p=state.player, move=companionMoves[ally.companion];
    var blend=1-Math.exp(-dt*9);
    // Switch shoulders only at a wall. Keep that side when turning around.
    var flank=p.x+ally.side*move.offset;
    if(flank<38 || flank>state.world.width-38)ally.side*=-1;
    var dx=(p.x+ally.side*move.offset-ally.x)*blend;
    var dy=(clamp(p.y+8,20,state.world.height-20)-ally.y)*blend;
    if(state.paths){
      const x=ally.x,y=ally.y;
      const waypoint=state.paths.toward(ally,p);
      if(waypoint!==p || !state.paths.dry(p.x+ally.side*move.offset,p.y+8)){
        dx=(waypoint.x-x)*blend;dy=(waypoint.y-y)*blend;
      }
      ally.x+=dx;ally.y+=dy;
      state.paths.slide(ally,x,y);
      dx=ally.x-x;dy=ally.y-y;
    }else{ally.x+=dx;ally.y+=dy;}
    var travel=Math.hypot(dx,dy);
    ally.moving=travel>dt*14;
    if(ally.moving){
      ally.walkDistance+=travel;
      // Keep the last axis when moving close to a diagonal.
      var horizontal=Math.abs(dx)>Math.abs(dy)*(ally.facing % 2 ? .85 : 1.15);
      ally.facing=horizontal ? (dx>0?1:3) : (dy>0?0:2);
    }
    ally.attackTimer-=dt;
    ally.swing=Math.max(0,ally.swing-dt);
    if(ally.attackTimer>move.lead)return;
    if(!ally.windup)ally.windup=aimCompanion(ally,move.radius);
    if(ally.attackTimer>0)return;
    // The arrival strike is immediate. Subsequent attacks wind up only
    // near an enemy, so an empty road shows the complete walk cycle.
    var strike=ally.windup || !ally.arrived;
    ally.arrived=true;
    ally.attackTimer=move.interval;
    if(!strike)return;
    if(!ally.windup)faceCompanionForward(ally);
    if(!ally.moving)ally.facing=ally.strikeFacing;
    ally.windup=false;
    ally.swing=move.recovery;
    var hits=[];
    globalThis.TangAudio?.play("sweep");
    areaStrikeAt(ally.x,ally.y,move.radius,move.base+p.damage*move.ratio,ally.companion,hits);
    if (hits.length) globalThis.TangAudio?.play(ally.companion === "wukong" ? "staff" : "hit");
    state.staffSwipes=state.staffSwipes||[];
    state.staffSwipes.push({x:ally.x,y:ally.y,radius:move.radius,age:0,duration:move.weapon==="gold" ? .46 : .36,
      hits:hits,weapon:move.weapon,angle:ally.strikeAngle,facing:ally.strikeFacing,owner:ally});
  }

  function updateAuras(dt) {
    var p = state.player;
    state.staffTimer -= dt; state.robeTimer -= dt;
    if (p.skills.staff && state.staffTimer <= 0) {
      var enhanced = linked(p,bonds[1]);
      var radius = 60 + totalBonus(p,"staff",15) + (enhanced ? 40 : 0);
      state.staffSwipes = state.staffSwipes || [];
      var hits = state.enemies.filter(function (e) { return !e.dead && dist(p, e) < radius + e.radius; }).map(function (e) { return { x: e.x, y: e.y }; });
      globalThis.TangAudio?.play("sweep");
      if (hits.length) globalThis.TangAudio?.play("staff");
      state.staffSwipes.push({ x: p.x, y: p.y, radius: radius, age: 0, duration: .5, hits: hits });
      if (state.staffSwipes.length > 4) state.staffSwipes.shift();
      areaStrikeAt(p.x, p.y, radius, p.damage * (40 + totalBonus(p,"staff",20)) / 100 * (enhanced ? 2 : 1));
      state.staffTimer = 2 * p.cooldown;
    }
    if (p.skills.robe && state.robeTimer <= 0) {
      areaStrikeAt(p.x, p.y, 60, p.damage * totalBonus(p,"robe",15) / 100);
      state.robeTimer = p.cooldown;
    }
  }
  function updateStaffSwipes(dt) {
    (state.staffSwipes || []).forEach(function (fx) { fx.age += dt; });
    state.staffSwipes = (state.staffSwipes || []).filter(function (fx) { return fx.age < fx.duration; });
  }
  function areaStrike() {
    var target = selectTarget(state.player,360);
    if (target) {
      state.sutraSeals = state.sutraSeals || [];
      state.sutraSeals.push({ x: target.x, y: target.y, radius: 80, damage: state.player.damage * totalBonus(state.player,"sutra",180) / 100, age: 0, impactAt: .22, duration: .95, landed: false });
      return true;
    }
  }

  function updateSutraSeals(dt) {
    (state.sutraSeals || []).forEach(function (fx) {
      fx.age += dt;
      if (!fx.landed && fx.age >= fx.impactAt) {
        fx.landed = true;
        globalThis.TangAudio?.play("seal");
        areaStrikeAt(fx.x, fx.y, fx.radius, fx.damage);
        if (linked(state.player,bonds[2])) {
          fx.redLotus = true;
          triggerBlastBurst(fx.x,fx.y,105,true);
          areaStrikeAt(fx.x,fx.y,105,state.player.damage*2);
        }
      }
    });
    state.sutraSeals = (state.sutraSeals || []).filter(function (fx) { return fx.age < fx.duration; });
  }
  function areaStrikeAt(x,y,radius,damage,ally,hits) {
    var sharedHit = false;
    state.enemies.forEach(function(e) {
      if (e.dead || dist({x:x,y:y},e) >= radius + e.radius) return;
      if (e.twin && sharedHit) return;
      if (e.twin) sharedHit = true;
      if(hits)hits.push({x:e.x,y:e.y,boss:!!e.boss});
      var strike = ally ? null : trainedHit(damage,true);
      var dealt = ally ? damage * (state.training ? 1 + state.training.allyPower * .05 : 1) *
        (e.boss && ally === "wukong" ? 3 : 1) : strike.amount;
      dealt=dealDamage(e,dealt);
      damagePopup(e,dealt,strike && strike.crit,ally ? "#ffe276" : "#ffe689");
      e.hit = .3; reactBossHit(e);
      if (ally === "bajie" && !e.boss && e.hp > 0) {
        var a = Math.atan2(e.y-y,e.x-x);
        e.repel = {x:Math.cos(a),y:Math.sin(a),remaining:.24};
      }
      for (var i=0;i<4;i++) burstPixel(e.x,e.y-18,"#ffd993",120);
      if (e.hp <= 0) killEnemy(e);
    });
  }
  function damageWidth(text, crit) { return crit ? 16 * text.length + 20 : 60; }
  function damagePopup(e, amount, crit, color) {
    if (!(amount > 0)) return;
    var text = crit ? "暴击 " + damageText(amount,"−") : damageText(amount);
    var top = state.camera ? state.camera.y + 60 : -Infinity;
    var base = Math.max(top, e.y - (state.sceneArt ? (e.boss ? 165 : 76) : e.radius + 8));
    // Keep the full hit log. Compact only overlapping non-critical mob labels at draw time.
    const groupable=!crit && !e.boss && !e.elite;
    function showDamage(x,y) {
      const label=popup(text,x,y,color,crit);
      if(groupable)label.hit={x:e.x,y:base,amount};
    }
    // Stack hits above the same target before using space to either side.
    var gap = damageWidth(text,crit);
    var step = crit ? 34 : 25;
    if (base - top >= 2 * step) step = -step;
    var left = state.camera && canvas.width ? state.camera.x + gap/2 : -Infinity;
    var right = state.camera && canvas.width ? state.camera.x + canvas.width - gap/2 : Infinity;
    if (crit) color = "#ff4545";
    for (var offset of [0, -gap, gap]) {
      var x = clamp(e.x + offset,left,right);
      for (var row = 0; row < 3; row++) {
        var y = base + step * row;
        if (!state.popups.some(function (p) {
          return Math.abs(p.y-y) < (crit || p.crit ? 32 : 24) &&
            Math.abs(p.x-x) < (gap + damageWidth(p.text,p.crit)) / 2;
        })) return showDamage(x,y);
      }
    }
    showDamage(clamp(e.x,left,right),base);
  }
  function popup(text, x, y, color, crit) {
    // updatePopups expires each hit independently, even during large area attacks.
    const label={text:text,x:x,y:y,life:.7,color:color,crit:!!crit};
    state.popups.push(label);
    return label;
  }
  function windBurst(x,y,count) {
    if (quietMotion) return;
    if (count>=10 && state.particles.length<220) {
      state.particles.push({x:x,y:y,life:.32,windRadius:count*3});
    }
    var colors=["#6f3028","#ffad34","#fff8b7","#e57324"];
    for (var n=0;n<count;n++) burstPixel(x,y,colors[n%4],190);
  }
  function burstPixel(x,y,color,speed) {
    if (!state.particles || state.particles.length>=220) return;
    var a = rand(0,Math.PI*2), v = rand(.5,1)*speed;
    state.particles.push({x:x,y:y,vx:Math.cos(a)*v,vy:Math.sin(a)*v-40,life:.32,color:color,r:rand(3,6)});
  }
  function updateParticles(dt) {
    state.particles.forEach(function(p){
      p.life -= dt;
      if (p.vx !== undefined) {p.x += p.vx*dt; p.y += p.vy*dt; p.vy += 245*dt;}
      else p.y -= 15*dt;
    });
    state.particles = state.particles.filter(function (p) {return p.life>0;});
  }
  function updatePopups(dt) { state.popups.forEach(function (p) { p.life -= dt; p.y -= 50 * dt; }); state.popups = state.popups.filter(function (p) { return p.life > 0; }); }

  function setLabel(id,value) {
    var el = $(id);
    if (el.textContent !== String(value)) el.textContent = String(value);
  }
  function updateHUD() {
    if (!state) return;
    var p = state.player;
    const lesson=battleLine();
    $("battleLesson").classList.toggle("banter",!!lesson && lesson===state.talk);
    setLabel("battleLesson",lesson ? lesson.text : "");
    $("battleLesson").classList.toggle("low",!!lesson && lesson.kind!=="lotus");
    $("dashBtn").classList.toggle("parry-now",lesson?.kind==="parry" && !state.dashCD);
    setLabel("pauseBtn",state.paused ? "继续" : "暂停");
    setLabel("timerLabel",state.bossSpawned ? "首领战 " + formatTime(bossElapsed()) : formatTime(state.time) + " / 05:00");
    $("stageProgress").style.width = Math.min(100,state.time/STAGE_DURATION*100)+"%";
    setLabel("runCoins",state.runCoins - (state.coinFlight ? state.coinFlight.pending : 0)); setLabel("kills",state.kills || 0);
    $("hpBar").style.width = Math.max(0,p.hp/p.maxHp*100)+"%";
    var wound=state.challenge && state.challenge.woundedUntil-state.time;
    setLabel("hpText",(wound>0 ? "劫伤"+Math.ceil(wound)+"s " : "")+Math.max(0,Math.ceil(p.hp))+"/"+p.maxHp);
    $("hpText").classList.toggle("wounded",wound>0);
    $("xpBar").style.width = Math.min(100,p.xp/p.xpNeed*100)+"%";
    setLabel("levelText","Lv."+p.level);
    $("meritBar").style.width = meta.wukong ? p.merit+"%" : "0%";
    setLabel("meritText",meta.wukong ? Math.floor(p.merit)+"/100" : "封印中");
    var ready = meta.wukong && p.merit >= 100 && !state.summon;
    $("summonBtn").className = "summon-btn " + (ready ? "ready" : meta.wukong ? "" : "locked");
    setLabel("summonIcon",meta.wukong ? (state.companion === "shaseng" ? "沙悟净" : state.companion === "bajie" ? "猪八戒" : "孙悟空") : "护法");
    setLabel("summonText",state.wukongFx > 0 ? "助战 "+state.wukongFx.toFixed(1)+"s" : ready ? "召唤 "+roundedSeconds(state.summonDuration)+"s" : meta.wukong ? "功德充能" : "过首关解锁");
    $("dashBtn").classList.toggle("ready", !state.dashCD);
    setLabel("dashText",state.dashCD ? (Math.ceil(state.dashCD*10)/10).toFixed(1)+"s" : "闪避");
    var signature = (state.build || []).join(",") + ":" + p.level;
    if (signature !== state.hudBuild) {
      $("buildPills").innerHTML = buildIcons(6) || "尚未习得";
      state.hudBuild = signature;
    }
    if(state.sceneArt){
      var actions=$("summonBtn");
      if(actions.setAttribute)actions.setAttribute("data-ally",meta.wukong?state.companion:"sealed");
    }
    if(state.sceneArt && $("dashBtn").style.setProperty) $("dashBtn").style.setProperty("--charge",Math.round(100*(1-state.dashCD/(state.dashDuration || dashInterval(p))))+"%");
    game.classList.toggle("skill-notice",!!state.skillNotice);
    game.classList.toggle("steered",!!state.hasSteered);
    $("eventLine").classList.toggle("hidden",!state.lotus);
    if (state.lotus) setLabel("eventLine","靠近金莲吸取全场经验，攻击 +15%，剩余 "+Math.ceil(state.lotus.left)+" 秒");
    var boss = state.bossSpawned && state.enemies.find(function(e){return e.boss && !e.dead;});
    if(state.sceneArt) game.classList.toggle("practice",!!state.practice);
    if (state.showBossTrack !== !!boss) {
      state.showBossTrack = !!boss;
      if(state.sceneArt)game.classList.toggle("duel",!!boss);
      $("bossTrack").classList.toggle("hidden",!boss);
      if (canvas.clientWidth) resizeField(true);
    }
    if (boss) {
      var f = state.formation;
      if (f) {
        var wait = Math.ceil(f.delay - bossElapsed());
        var flash = f.lastHit && state.time-f.lastHit.time < 1.25;
        setLabel("formationCount",wait>0 ? formatTime(wait)+" 后开启" : f.count+" / "+f.every);
        setLabel("formationInfo",flash ? "破阵 "+damageText(f.lastHit.damage,"−") : "每 "+f.every+" 只 −"+num(f.fraction*100)+"%");
        $("formationTrack").classList.toggle("waiting",wait>0);
        $("formationTrack").classList.toggle("struck",!!flash);
        $("formationFill").style.width = (f.count/f.every*100)+"%";
      }
      var challenge=state.challenge, gate=state.eliteCall?.gate;
      var name=boss.type, status=challenge?.label();
      if(state.sceneArt){
        var tiles=tileScenes[state.chapter];
        setLabel("stageLabel", state.practice?"首领演练":tiles.arena);
        if(!challenge && tiles.phases) name+=" · "+tiles.phases[MountainArt.phase(boss)];
        if(state.practice)setLabel("levelText","演练");
      }
      if(challenge) name+=" · "+["常态","狂暴","绝境"][challenge.phase];
      const fury=state.fury?.active;
      if(fury) status=fury.spec.name+" · "+fury.spec.hint;
      if(!status){
        if(state.doomSeal) status="劫印 · 离开红圈 "+Math.ceil(state.doomSeal.warning*10)/10+"s";
        else if(gate) status="召唤精英 "+gate.left.toFixed(1)+"s";
        else if(state.volume) status=state.volume.label();
        else if(boss.cast) status=castNames[boss.cast.kind]+" "+(Math.ceil(boss.cast.remaining*10)/10).toFixed(1);
        else if(!challenge && boss.hp < boss.maxHp/2) status="狂暴";
        if(!status && !challenge && state.fury?.enraged())status="狂暴";
        if(challenge && status==="狂暴")status="";
      }
      setLabel("bossName",name);
      setLabel("bossHp",Math.ceil(boss.hp)+(challenge?.shield>0?" +盾"+Math.ceil(challenge.shield):" / "+boss.maxHp));
      setLabel("bossCast",status||"");
      $("bossFill").style.width = Math.max(0,boss.hp/boss.maxHp*100)+"%";
    }
  }
  function buildIcons(limit) {
    return (state.build || []).slice(0,limit).reverse().map(function(id){
      var name = id === "rest" ? "静心养息" : skillName(id);
      return '<i title="'+name+'" class="pixel-icon icon-'+id+'"><b>'+state.player.skills[id]+'</b></i>';
    }).join("");
  }
  function formatTime(t) { var s = Math.floor(t); return String(Math.floor(s/60)).padStart(2,"0")+":"+String(s%60).padStart(2,"0"); }

  function depthScale(y) { if(state.sceneArt && state.sceneArt.props)return 1; return 0.90 + clamp((y - 140) / (state.world.height - 180), 0, 1) * 0.24; }
  function screenX(x) { return x - state.camera.x; }
  function screenY(y) { return y - state.camera.y; }
  function draw() {
    var w = canvas.width, h = canvas.height;
    ctx.imageSmoothingEnabled = false; ctx.clearRect(0, 0, w, h); ctx.fillStyle = "#1c1721"; ctx.fillRect(0, 0, w, h);
    ctx.save();
    if (state.shake && !quietMotion) ctx.translate(state.shake.x, state.shake.y);
    drawTerrain(w, h);
    if(state.ridge){
      ctx.save();ctx.beginPath();ctx.rect(-16,state.ridge,w+32,h);ctx.clip();
    }
    SkillCues.beginEdges(ctx);
    if (state.volume) state.volume.shadow(); drawSlamGround(); drawBossEffects(); drawStaffSwipes(true); drawBlastBursts(true); drawSutraSeals(true); state.gems.forEach(drawGem); if(state.ridge)ctx.restore();
    if(state.challenge && !state.bossDefeated) window.HardMode.draw(state,ctx,quietMotion,drawRakeHead);
    if(state.doomSeal) drawDoomSeal(state.doomSeal);
    if(window.EnemyArt)EnemyArt.warnings(state,ctx,quietMotion);
    state.fury?.draw(ctx,quietMotion);
    var actors = state.enemies.filter(function (e) { return !e.dead; }).concat(state.bossDeaths || [], state.mobDeaths || []);
    var map=state.sceneArt && state.sceneArt.props ? state.sceneArt : null;
    // Keep the hero visible behind large bosses and scripted attacks.
    var bossInFront=map && actors.some(e=>e.boss && e.y>=state.player.y &&
      e.y-state.player.y<230 && Math.abs(e.x-state.player.x)<125);
    var aboveEffects=bossInFront || (state.volume && (!map || state.bossEffects.length>0));
    if(map){map.props(state,ctx,actors);if(!aboveEffects)actors.push(state.player);}
    actors.sort(function (a, b) { return a.y - b.y; });
    actors.forEach(function(e){
      if(map && e===state.player){drawPlayer();return;}
      if(map && e.sprite){map.drawProp(state,ctx,e,quietMotion);return;}
      if(state.sceneArt && screenY(e.y)<state.ridge){
        if(e.boss && !e.bossDeath){
          // Keep the pursuing guardian identifiable even just outside the north edge.
          ctx.save();ctx.translate(clamp(screenX(e.x),20,canvas.width-20),state.ridge+7);
          ctx.fillStyle="#fe5d40";ctx.beginPath();ctx.moveTo(-12,5);ctx.lineTo(0,-8);ctx.lineTo(12,5);ctx.lineTo(0,1);ctx.closePath();ctx.fill();
          ctx.lineWidth=2;ctx.strokeStyle="#501226";ctx.stroke();ctx.restore();
        }
        return;
      }
      drawEnemy(e);
      if(state.sceneArt && !quietMotion && e.flash!=null && !state.bossDefeated)MountainArt.hit(ctx,state,e);
    });
    state.bullets.forEach(drawBullet); drawFlyingRakes(); drawWindAir(); drawBossAir();
    if (state.wukongFx > 0) drawWukongFx();
    if (!state.volume && (!map || aboveEffects)) drawPlayer();
    drawStaffSwipes(false); drawBlastBursts(false); drawSutraSeals(false); drawSlamDebris(); drawWaterSplashes(); state.particles.forEach(drawParticle);
    if (state.volume) {
      state.volume.draw();
      if(aboveEffects)drawPlayer();
    }
    if(window.EnemyArt)EnemyArt.shots(state,ctx,quietMotion,depthScale);
    if (state.evolutionFx?.length) BattleUI.evolutions(ctx,state,quietMotion);
    drawFormationHit();
    if (state.reviveGuard > 0) {
      var px = screenX(state.player.x), py = screenY(state.player.y) - 34;
      ctx.save();
      ctx.globalAlpha = Math.min(1,state.reviveGuard * 3);
      for (var halo=0;halo<20;halo++) {
        var angle = halo*Math.PI/10 + (quietMotion ? 0 : state.reviveGuard * 1.7);
        var size = halo%5 ? 3 : 6;
        ctx.fillStyle = halo%5 ? "#ffc661" : "#fff6bc";
        ctx.fillRect(Math.round(px+42*Math.cos(angle)-size/2),Math.round(py+50*Math.sin(angle)-size/2),size,size);
      }
      ctx.restore();
    }
    SkillCues.drawEdges(ctx);
    if (state.sandFerry) for (const fx of state.bossEffects) {
      if (fx.exit && fx.warning>0) BattleUI.escape(ctx,state,fx);
    }
    BattleUI.foot(ctx,state);
    drawPopups();
    if (state.bossSpawned && !state.bossDefeated) {
      for (const e of state.enemies) {
        if (e.boss && !e.dead) BattleUI.bossCast(ctx,state,e,bossHeight(e)*BossDirections.castHeight(e));
      }
    }
    if (state.parry) BattleUI.parry(ctx,state,quietMotion);
    ctx.restore();
    if (state.lotus) BattleUI.lotus(ctx,state,quietMotion);
    if (state.skillNotice) BattleUI.skill(ctx,state,skillSheet,quietMotion,extraSkillSheet);
    if (state.hurtTimer > .18 && !quietMotion) {
      ctx.fillStyle = "rgba(238,53,33," + (state.hurtTimer-.18) + ")";
      ctx.fillRect(0,0,w,7); ctx.fillRect(0,h-7,w,7);ctx.fillRect(0,0,7,h);ctx.fillRect(w-7,0,7,h);
    }
  }
  function drawSutraSeals(ground) {
    (state.sutraSeals || []).forEach(function (fx) {
      if (fx.redLotus) return; // The bloom takes over once the seal lands.
      var falling = fx.age < fx.impactAt, descent = Math.min(1, fx.age / fx.impactAt);
      var after = Math.max(0, fx.age - fx.impactAt), fade = falling ? 1 : Math.min(1, (fx.duration - fx.age) / .35);
      ctx.save(); ctx.translate(Math.round(screenX(fx.x)), Math.round(screenY(fx.y)));
      if (ground) {
        var radius = falling ? 30 + descent * 15 : 45 + Math.min(1, after / .25) * (fx.radius - 45);
        ctx.globalAlpha = fade * (falling ? .35 : .8); ctx.fillStyle = "#f4ce73";
        for (var i = 0; i < 48; i++) {
          var angle = i * Math.PI / 24;
          ctx.fillRect(Math.round(Math.cos(angle) * radius / 3) * 3 - 2, Math.round(Math.sin(angle) * radius / 3) * 3 - 2, 4, 4);
        }
      } else {
        var y = falling ? -130 * Math.pow(1 - descent, 2) : 0;
        ctx.translate(0, Math.round(y / 3) * 3);
        // An upright Buddhist 卐 seal, drawn as a pixel mask without font dependencies.
        var mask = ["1001111", "1001000", "1001000", "1111111", "0001001", "0001001", "1111001"];
        var pixel = falling ? 6 : 7;
        if (!falling && after < .15) {
          ctx.globalAlpha = (1 - after / .15) * .65; ctx.fillStyle = "#fff4c5";
          ctx.fillRect(-42, -42, 84, 84);
        }
        for (var pass = 0; pass < 2; pass++) {
          ctx.globalAlpha = fade * (pass ? 1 : .38); ctx.fillStyle = pass ? "#ffe49a" : "#d69236";
          mask.forEach(function (row, r) { for (var c = 0; c < row.length; c++) if (row[c] === "1") {
            var extra = pass ? 0 : 3;
            ctx.fillRect((c - 3.5) * pixel - extra, (r - 3.5) * pixel - extra, pixel + extra * 2, pixel + extra * 2);
          } });
        }
        if (!falling) for (var j = 0; j < 12; j++) {
          var a = j * Math.PI / 6, length = 30 + after * 65;
          ctx.globalAlpha = fade; ctx.fillStyle = "#fff0b4";
          ctx.fillRect(Math.round(Math.cos(a) * length / 3) * 3, Math.round((Math.sin(a) * length - after * 30) / 3) * 3, 3, 6);
        }
      }
      ctx.restore();
    });
  }
  function drawRedLotus(fx, ground) {
    const t = fx.age, r = fx.radius, fade = Math.min(1, (fx.duration-t)/.27);
    const open = quietMotion ? 1 : 1 - Math.pow(1-Math.min(1,t/.16),3);
    const beat = quietMotion ? 0 : Math.floor(t*16);
    ctx.save();
    ctx.translate(Math.round(screenX(fx.x)), Math.round(screenY(fx.y)));
    if (ground) {
      // Mark the full hit on contact. The inner row opens between the tips.
      for (let row=0; row<2; row++) {
        const reach = row ? r*(.29+.39*open) : r;
        ctx.globalAlpha = fade*(row ? .8 : .54);
        for (let i=0; i<8; i++) {
          ctx.save(); ctx.rotate((i+row*.5)*Math.PI/4);
          BossPixels.draw(ctx,"petal",0,-reach/2,reach);
          ctx.restore();
        }
      }
    } else {
      if (!quietMotion) {
        // The flash is confined to the first few frames of the hit.
        if (t < .14) {
          const u = t/.14;
          ctx.globalAlpha = 1-u;
          for (let i=0; i<12; i++) {
            const a = (i+.5)*Math.PI/6;
            for (let j=0; j<4; j++) {
              const d = 18+53*u+j*6;
              ctx.fillStyle = j<2 ? "#fffbd3" : "#ffbf32";
              ctx.fillRect(3*Math.round(Math.cos(a)*d/3)-3,3*Math.round(Math.sin(a)*d/3)-3,7-j,7-j);
            }
          }
        }
        // Break the rim into separate tongues, leaving the target visible.
        const flame = Math.sin(Math.PI*Math.min(1,(t+.095)/.57));
        for (let i=0; i<8; i++) {
          const a = i*Math.PI/4, d = r*(.83+.12*open);
          const h = Math.round(flame*((i%2 ? 45 : 32)+6*Math.sin(beat*2+i)));
          ctx.globalAlpha = .94*fade;
          BossPixels.draw(ctx,"fire",Math.cos(a)*d,Math.sin(a)*d-h*.44,h,!!((i+beat)%2));
        }
        fx.sparks.forEach((spark,i)=>{
          const x = Math.round(spark.vx*(.4+t)*.95/3)*3;
          const y = Math.round((spark.vy*(.34+t*.46)-t*(65+i%5*24))/3)*3;
          ctx.globalAlpha = fade;
          ctx.fillStyle = i%2 ? "#db192e" : "#ff6726";
          ctx.fillRect(x-2,y,5,9);
          ctx.fillStyle = i%3 ? "#ffcd4f" : "#fff6b7";
          ctx.fillRect(x-2,y-2,5,5);
        });
      }
      ctx.globalAlpha = fade;
      const height = quietMotion ? 46 : Math.round((28+29*open)*(1-.36*(1-fade)));
      BossPixels.draw(ctx,"redLotus",0,Math.round(29-height*.32),height);
    }
    ctx.restore();
  }
  function drawBlastBursts(ground) {
    (state.blastBursts || []).forEach(function (fx) {
      if (fx.redLotus) return drawRedLotus(fx,ground);
      var t = fx.age, progress = t / fx.duration, fade = 1 - progress;
      ctx.save(); ctx.translate(Math.round(screenX(fx.x)), Math.round(screenY(fx.y)));
      if (ground) {
        // The ring reaches the actual damage radius; sparks carry the visual outward.
        var ring = fx.radius * Math.min(1, t / .2);
        ctx.globalAlpha = fade * .85; ctx.fillStyle = "#ffcc68";
        for (var i = 0; i < 40; i++) {
          var angle = i * Math.PI * 2 / 40;
          ctx.fillRect(Math.round(Math.cos(angle) * ring / 3) * 3 - 2, Math.round(Math.sin(angle) * ring / 3) * 3 - 2, 5, 5);
        }
      } else {
        // Layered square embers keep the explosion in the game's pixel style.
        if (t < .28) {
          var size = 12 + Math.sin(Math.min(1, t / .28) * Math.PI) * 23;
          ctx.globalAlpha = 1 - t / .28; ctx.fillStyle = "#ee713c";
          ctx.fillRect(-size, -size * .6, size * 2, size * 1.2); ctx.fillRect(-size * .6, -size, size * 1.2, size * 2);
          ctx.fillStyle = "#ffd36e"; ctx.fillRect(-size * .65, -size * .65, size * 1.3, size * 1.3);
          ctx.fillStyle = "#fff5cb"; ctx.fillRect(-size * .3, -size * .3, size * .6, size * .6);
        }
        fx.sparks.forEach(function (spark, i) {
          var x = Math.round(spark.vx * t / 3) * 3, y = Math.round((spark.vy * t - 28 * t * t) / 3) * 3;
          ctx.globalAlpha = fade; ctx.fillStyle = i % 3 ? "#ffcb68" : "#fff0bc";
          ctx.fillRect(x - spark.size / 2, y - spark.size / 2, spark.size, spark.size);
        });
      }
      ctx.restore();
    });
  }
  // Each end of the enlarged staff sweeps half a turn. Keep the wake under
  // the actors and the hit flash above them, at the original contact points.
  function goldSweep(fx,ground,t) {
    const r=fx.radius,fade=1-t*t,turn=1-(1-t)**4;
    ctx.save();
    if(ground){
      ctx.translate(Math.round(screenX(fx.x)),Math.round(screenY(fx.y)));
      ctx.globalAlpha=fade*(quietMotion ? .53:.76);
      rakeArc(r-3,0,Math.PI*2,"#ffdd74",5);
      if(!quietMotion){
        const sign=fx.facing===3?-1:1,angle=fx.angle+sign*(-.27+turn*3.5);
        // Pivot at the grip. Both tips stop on the ground disc, so the
        // upper and lower ends need different lengths at an incline.
        const grip=23,offset=grip*Math.cos(angle),half=Math.sqrt(r*r-offset*offset);
        // Taper both the width and the length of the two flame tails.
        const tail=(start,span,outer,width,color,alpha)=>{
          ctx.globalAlpha=alpha*fade;
          ctx.fillStyle=color;
          ctx.beginPath();
          ctx.arc(0,0,outer,-start,-start-span,true);
          for(let i=15;i>=0;i--){
            const u=i/16,a=-start-span*u,d=outer-width*(1-u)*(1-u);
            ctx.lineTo(d*Math.cos(a),d*Math.sin(a));
          }
          ctx.fill();
        };
        const span=(2.55+.58*turn)*(1-.38*t*t),power=1-t**3;
        for(const side of [1,-1]){
          const facing=angle+(side<0?Math.PI:0);
          ctx.save();
          ctx.rotate(facing-Math.asin(side*offset/r));
          ctx.scale(1,sign);
          tail(0,span,r,136*power,"#f84209",.46);
          tail(0,span,r-3,94*power,"#ff7416",.92);
          tail(0,span*.96,r-4,63*power,"#ffce31",1);
          tail(0,span*.86,r-10,35*power,"#fffed1",1);
          tail(.13,span*.8,r-63,49*power,"#ffa627",.8);
          tail(.19,span*.65,r-69,22*power,"#fff587",.94);
          tail(.48,span*.74,r-29,8*power,"#fffbd5",.85);
          for(let i=0;i<16;i++){
            const a=-i*.19,d=r-11-(i*37%92)*(1-turn*.6);
            ctx.globalAlpha=fade*(i%3 ? .85:.55);
            rakeArc(d,a-.05-(i%4)*.04,a,i%3?"#fff695":"#ff9b14",2+i%4);
          }
          ctx.restore();
          if(t>=.55)continue;
          ctx.save();
          ctx.translate(0,-grip);
          ctx.rotate(facing);
          ctx.scale((half+side*grip*Math.sin(angle))/r,1);
          ctx.globalAlpha=.94*(1-(t/.55)**3);
          // The spectral shaft dissolves near the sprite's own short staff.
          const band=(color,y,h)=>{
            const light=ctx.createLinearGradient(0,0,r,0);
            light.addColorStop(.07,color+"00");light.addColorStop(.55,color);
            ctx.fillStyle=light;ctx.fillRect(0,y,r-5,h);
          };
          band("#ffbe27",-10,20);band("#ae3013",-7,14);
          band("#ff5911",-6,8);band("#ffef96",-5,3);
          for(const x of [r-61,r-49,r-35,r-13]){
            const w=x===r-35?21:7;
            ctx.fillStyle="#ffcd39";ctx.fillRect(x,-9,w,18);
            ctx.fillStyle="#fffad2";ctx.fillRect(x,-8,w,9);
          }
          sparkle(r-10,0,27*fade,"#ffffd2");
          ctx.restore();
        }
      }
    }else{
      const crowd=Math.max(.48,1/Math.sqrt(1+fx.hits.length*.12));
      for(const h of fx.hits){
        ctx.save();
        ctx.translate(Math.round(screenX(h.x)),Math.round(screenY(h.y))-(h.boss?56:21));
        const size=h.boss?1.65:crowd;
        ctx.scale(size,size);
        if(!quietMotion){
          ctx.rotate(Math.atan2(h.y-fx.y,h.x-fx.x));
          const flash=Math.max(0,1-(t/.62)**2);
          ctx.globalAlpha=flash;
          for(let i=0;flash>0 && i<4;i++){
            ctx.rotate(Math.PI/4);
            const w=(i%2?39:26)*flash;
            shard(ctx,0,0,w,9*flash,"#ff7619");
            shard(ctx,0,0,w*.89,5*flash,"#fff59c");
          }
          const rays=h.boss?9:fx.hits.length>10?4:7;
          for(let i=0;i<rays;i++){
            ctx.rotate(Math.PI*2/rays);
            const x=8+turn*(i%2?29:48);
            ctx.globalAlpha=fade;
            shard(ctx,x,0,17*fade,4*fade,"#ffaf19");
            shard(ctx,x-3,0,12*fade,2*fade,"#fffbbb");
            ctx.fillStyle="#ffdc45";ctx.fillRect(x*.7,6,4*fade,4*fade);
          }
        }
        ctx.globalAlpha=fade;
        sparkle(0,0,(quietMotion?10:23)*(1-t),"#ffffed");
        ctx.restore();
      }
    }
    ctx.restore();
  }
  function drawCompanionStrike(fx, ground) {
    var t=fx.age/fx.duration, fade=1-t, reach=1-(1-t)*(1-t);
    var rake=fx.weapon==="rake", moon=fx.weapon==="crescent";
    var color=moon?"#65defa":rake?"#ff9044":"#ffba32";
    var shine=moon?"#e7ffff":"#fff3a4";
    // The wave stays at contact. The glint follows the ally as it moves.
    if(fx.weapon==="gold")goldSweep(fx,ground,t);
    else if(ground && !quietMotion){
      ctx.save();
      ctx.translate(Math.round(screenX(fx.x)),Math.round(screenY(fx.y)));
      ctx.rotate(fx.angle);
      ctx.globalAlpha=fade*.28;
      rakeArc(fx.radius,0,Math.PI*2,color,3);
      var tip=fx.radius*(.29+.71*reach);
      if(rake){
        for(var tooth=-4;tooth<=4;tooth++){
          var y=tooth*10,x=tip-tooth*tooth*.65;
          ctx.globalAlpha=fade*.6;
          rakeStroke(x-40,y,x,y,"#6b2b1f",5);
          rakeStroke(x-29,y,x,y,color,3);
          ctx.fillStyle=shine;ctx.fillRect(x-6,y-2,7,4);
        }
      }else{
        ctx.globalAlpha=fade*.58;
        rakeArc(tip,-1.2,1.2,color,12);
        ctx.globalAlpha=fade;
        rakeArc(tip+5,-.93,.93,shine,3);
        if(moon)rakeArc(tip-12,-.72,.72,shine,2);
      }
      ctx.restore();
    }
    // Upward strokes pass behind the body. Downward strokes cross the foreground.
    if(!quietMotion && t<.54 && state.summon===fx.owner && ground===(fx.facing===2)){
      ctx.save();
      ctx.translate(Math.round(screenX(fx.owner.x)),Math.round(screenY(fx.owner.y)));
      var scale=depthScale(fx.owner.y);
      ctx.scale(fx.facing===3?-scale:scale,scale);
      ctx.translate(0,rake?-29:-34);
      if(fx.facing%2===0){
        ctx.scale(1,.57);
        ctx.rotate(fx.facing===2?-Math.PI/2:Math.PI/2);
      }
      ctx.globalAlpha=1-t/.54;
      var end=rake ? .5+t*.8 : moon ? .15+t : .04+t*.56;
      var r=(rake?56:moon?43:58)+t*28;
      for(var i=0;i<(rake?9:3);i++){
        var edge=r-i*(rake?3:5);
        ctx.globalAlpha=(1-t/.54)*(1-i*.08);
        rakeArc(edge,end-(1.35-t*2)*(1-i*.05),end,i===0?shine:color,i===0?3:2);
      }
      sparkle(r*Math.cos(end),r*Math.sin(end),8,shine);
      ctx.restore();
    }
    if(!ground && fx.weapon!=="gold" && t<.52){
      ctx.save();ctx.globalAlpha=1-t/.52;
      fx.hits.forEach(function(hit){
        sparkle(Math.round(screenX(hit.x)),Math.round(screenY(hit.y)-17),quietMotion?5:11-t*12,shine);
      });
      ctx.restore();
    }
  }
  function drawStaffSwipes(ground) {
    (state.staffSwipes || []).forEach(function (fx) {
      if(fx.weapon)return drawCompanionStrike(fx,ground);
      var progress = fx.age / fx.duration, angle = -Math.PI / 2 + progress * Math.PI * 2;
      var fade = Math.min(1, (1 - progress) * 4), radius = fx.radius;
      ctx.save(); ctx.translate(Math.round(screenX(fx.x)), Math.round(screenY(fx.y)));
      if (ground) {
        // The radius is in world units, exactly the same as the damage check.
        for (var layer = 0; layer < 4; layer++) {
          var trailingAngle = angle - layer * .22;
          ctx.globalAlpha = fade * (.18 - layer * .035); ctx.fillStyle = "#efb44e";
          ctx.beginPath(); ctx.moveTo(0, 0); ctx.arc(0, 0, radius, trailingAngle - .8, trailingAngle); ctx.closePath(); ctx.fill();
        }
        for (var a = angle - 1.05; a <= angle; a += .045) {
          ctx.globalAlpha = fade * Math.max(.1, 1 - (angle - a)); ctx.fillStyle = "#ffe6a1";
          ctx.fillRect(Math.round(Math.cos(a) * radius / 3) * 3 - 2, Math.round(Math.sin(a) * radius / 3) * 3 - 2, 5, 5);
        }
      } else {
        ctx.globalAlpha = fade; ctx.rotate(angle);
        // Red shaft, gold binding and nine rings form a visible revolving monk's staff.
        ctx.fillStyle = "#70383a"; ctx.fillRect(5, -3, radius - 17, 6);
        ctx.fillStyle = "#eeb954"; ctx.fillRect(5, -3, 8, 6); ctx.fillRect(radius - 26, -4, 8, 8);
        ctx.fillRect(radius - 17, -2, 17, 4); ctx.fillRect(radius - 15, -11, 4, 22);
        for (var i = 0; i < 9; i++) {
          var ringAngle = i * Math.PI * 2 / 9, rx = radius - 12 + Math.cos(ringAngle) * 8, ry = Math.sin(ringAngle) * 11;
          ctx.fillStyle = "#ffe5a4"; ctx.fillRect(Math.round(rx) - 2, Math.round(ry) - 2, 4, 4);
          ctx.fillStyle = "#8d592d"; ctx.fillRect(Math.round(rx) - 1, Math.round(ry) - 1, 2, 2);
        }
      }
      ctx.restore();
      if (!ground && fx.age < .22) {
        fx.hits.forEach(function (hit) {
          ctx.save(); ctx.globalAlpha = 1 - fx.age / .22; ctx.fillStyle = "#fff4cb";
          var x = Math.round(screenX(hit.x)), y = Math.round(screenY(hit.y) - 12), arm = 8 + fx.age * 28;
          ctx.fillRect(x - arm, y - 2, arm * 2, 4); ctx.fillRect(x - 2, y - arm, 4, arm * 2);
          ctx.restore();
        });
      }
    });
  }
  // Shared telegraphs and small, reusable pixel-art frames. Only gameplay
  // timers drive these effects, so inspecting skills freezes every layer.
  var bossArt = Object.create(null);
  function bossSprite(key, frame, width, height, paint) {
    var frames=bossArt[key] || (bossArt[key]=[]);
    if (!frames[frame]) {
      var sprite=document.createElement("canvas");
      sprite.width=width; sprite.height=height;
      var g=sprite.getContext("2d");
      g.translate(width/2,height/2);
      paint(g,frame);
      frames[frame]=sprite;
    }
    return frames[frame];
  }
  function oval(g,x,y,rx,ry,ink) {
    g.fillStyle=ink; g.beginPath();g.ellipse(x,y,rx,ry,0,0,Math.PI*2);g.fill();
  }
  function shard(g,x,y,w,h,color) {
    g.fillStyle=color;g.beginPath();g.moveTo(x-w,y);g.lineTo(x,y-h);
    g.lineTo(x+w,y);g.lineTo(x,y+h);g.closePath();g.fill();
  }
  function sparkle(x,y,r,color) {
    ctx.fillStyle=color;
    ctx.fillRect(Math.round(x)-1,Math.round(y-r),2,Math.ceil(r*2));
    ctx.fillRect(Math.round(x-r),Math.round(y)-1,Math.ceil(r*2),2);
    shard(ctx,x,y,r*.46,r*.55,color);
  }
  function drawDoomSeal(fx) {
    ctx.save();
    ctx.translate(Math.round(screenX(fx.x)),Math.round(screenY(fx.y)));
    SkillCues(ctx,quietMotion).area({x:0,y:0},fx.radius,-fx.warning,fx.warningTotal);
    ctx.globalAlpha=.95;
    var progress=1-fx.warning/fx.warningTotal;
    for (var i=0;i<8;i++) {
      ctx.rotate(Math.PI/4);
      var x=fx.radius+(quietMotion?11:22-progress*12);
      for (var side of [-1,1]) {
        rakeStroke(x+8,side*7,x,0,"#4d092c",7);
        rakeStroke(x+8,side*7,x,0,"#ffbd84",3);
      }
      rakeArc(fx.radius-8,.07,.65,"#ff555d",3);
    }
    ctx.restore();
  }
  function drawStoneSkill(fx) {
    var cue=SkillCues(ctx,quietMotion,.44);
    ctx.save();ctx.translate(-state.camera.x,-state.camera.y);
    if(fx.kind==="slam"){
      cue.area(fx,fx.radius,fx.warning>0?-fx.warning:fx.age,fx.warningTotal);
    }else if(fx.warning>0){
      // Charging into a wall clamps each axis independently.
      cue.track(u=>({
        x:clamp(fx.x+fx.dx*460*fx.duration*u,64,state.world.width-64),
        y:clamp(fx.y+fx.dy*460*fx.duration*u,80,state.world.height-64)
      }),fx.radius,1-fx.warning/fx.warningTotal,32);
    }else{
        var d=Math.hypot(fx.owner.x-fx.x,fx.owner.y-fx.y);
        ctx.translate(fx.owner.x,fx.owner.y);ctx.rotate(Math.atan2(fx.dy,fx.dx));
        for (var side=-1;side<=1;side+=2) {
          var y=side*32;
          for (var chip=0;chip<d;chip+=12) {
            var width=5+Math.cos(chip)*3;
            var lane=y+Math.sin(chip*7)*8;
            ctx.globalAlpha=.3+.5*chip/d;
            shard(ctx,chip-d,lane,width,4,"#6b2a24");
            shard(ctx,chip-d,lane-2,width*.8,2,"#fbbc6a");
          }
          for (var j=0;j<8;j++) {
            var t=((quietMotion?0:fx.age*2)+j/8)%1;
            ctx.globalAlpha=(1-t)*.68;
            oval(ctx,-Math.min(d,t*145),side*(34+t*31),9+t*19,6+t*13,j%2?"#fbcd82":"#b96334");
          }
          ctx.globalAlpha=1;
        }
    }
    ctx.restore();
  }
  function drawSlamGround() {
    (state.slamImpacts || []).forEach(function (impact) {
      ctx.save();ctx.translate(Math.round(screenX(impact.x)), Math.round(screenY(impact.y)));
      var fade=Math.min(1,(impact.duration-impact.age)/.6), heat=Math.max(0,1-impact.age/1.25);
      var radius=impact.radius;
      ctx.globalAlpha=fade*.42;oval(ctx,0,0,radius*.73,radius*.5,"#451924");
      for(var i=0;i<11;i++) {
        ctx.save();ctx.rotate(i*2.39996);
        var len=radius*(.64+.3*Math.sin(i*4.1)), bend=len*.12;
        ctx.beginPath();ctx.moveTo(0,0);ctx.lineTo(len*.44,bend);ctx.lineTo(len*.59,-bend*.1);
        ctx.lineTo(len*.75,bend*.7);ctx.lineTo(len,0);
        ctx.moveTo(len*.59,-bend*.1);ctx.lineTo(len*.65,-bend*1.1);ctx.lineTo(len*.88,-bend*1.6);
        ctx.globalAlpha=fade;ctx.strokeStyle="#41182a";ctx.lineWidth=6;ctx.stroke();
        ctx.globalAlpha=heat;ctx.strokeStyle="#ff7120";ctx.lineWidth=4;ctx.stroke();
        ctx.strokeStyle="#ffed8a";ctx.lineWidth=1.5;ctx.stroke();ctx.restore();
      }
      if (impact.age<.55) {
        var p=impact.age/.55, r=radius*(1-Math.pow(1-p,3));
        ctx.globalAlpha=(1-p)*.4;oval(ctx,0,0,r,r,"#ffb632");
        ctx.globalAlpha=1-p;
        rakeArc(r,0,Math.PI*2,"#ff6320",14);
        rakeArc(r+4,0,Math.PI*2,"#fff3b0",5);
        for(var k=0;k<15;k++) {
          ctx.rotate(Math.PI*2/15);
          shard(ctx,r,0,5+14*(1-p),4,"#fff2aa");
        }
      }
      ctx.restore();
    });
  }
  function drawSlamDebris() {
    (state.slamImpacts || []).forEach(function (impact) {
      impact.debris.forEach(function (p) {
        ctx.save();
        var x=Math.round(screenX(p.x)), y=Math.round(screenY(p.y)), size=p.size;
        if (p.rock) {
          ctx.globalAlpha=.42*Math.min(1,p.life/.4);
          oval(ctx,x,y,size,3,"#311720");
          ctx.globalAlpha=Math.min(1,p.life/.4);ctx.translate(x,y-Math.round(p.z));
          ctx.rotate((quietMotion?0:impact.age)*p.vx*.06);
          shard(ctx,0,0,size+1,size+2,"#381c28");
          shard(ctx,0,0,size,size,"#925138");
          shard(ctx,-1,-size*.42,size*.68,size*.46,"#ffc377");
        } else {
          ctx.globalAlpha=.32*Math.min(1,p.life/.7);
          size*=.7+(1-p.life/p.maxLife)*.68;
          oval(ctx,x,y-p.z,size,size*.62,"#b06840");
          oval(ctx,x-size*.25,y-p.z-size*.32,size*.74,size*.5,"#ffcf8a");
        }
        ctx.restore();
      });
    });
  }

  // Source horizon (fraction of image height) and chapter particle colors.
  var scenery = [
    null, [.65,"#ffb455","#bc3e2b"], [.66,"#bff5ff","#54ddff"], [.42,"#ffd66b","#ee9c36"],
    [.40,"#ffdc85","#d58d42"], [.35,"#eace8c","#dca26f"], [.43,"#bee984","#689544"],
    [.47,"#a1fff4","#7cb6da"], [.47,"#fff1a1","#cf9df9"], [.47,"#ffc75d","#f39046"],
    [.41,"#abfff7","#ffe299"], [.4,"#ffca59","#ff6c3a"], [.40,"#a5fcff","#67a9e0"],
    [.48,"#ffe7b6","#e89244"], [.44,"#effaff","#b0deff"], [.51,"#ffe068","#e7aa2f"],
    [.44,"#ffe6ed","#ff9ac5"], [.45,"#82ffbe","#bb6df5"], [.45,"#ffdf7b","#ff733f"]
  ];
  var quietMotion = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  function landscapeRect(scene, w, h, horizon, world, camera) {
    // Fit the whole painting at one scale. Leave room for scrolling and impact shake.
    var pad = 16, panX = Math.min(w * .32, Math.max(0, world.width - w) * .35);
    var panY = Math.min(h * .16, Math.max(0, world.height - h) * .35);
    var iw = scene.naturalWidth, ih = scene.naturalHeight;
    var scale = Math.max((w + panX + 2 * pad) / iw, (h + panY + 2 * pad) / ih,
      (h * .54 + pad) / (ih * (1 - horizon)));
    var width = iw * scale, height = ih * scale;
    var centerY = clamp(height * horizon - h * .32, pad + panY / 2, height - h - pad - panY / 2);
    var u = clamp(camera.x / Math.max(1, world.width - w), 0, 1);
    var v = clamp(camera.y / Math.max(1, world.height - h), 0, 1);
    return {
      x: (w - width) / 2 - (u - .5) * panX,
      y: -centerY - (v - .5) * panY,
      width: width, height: height
    };
  }
  function drawTerrain(w,h) {
    var scene = landscapes[state.chapter];
    var palette = scenery[state.chapter], camera = state.camera;
    if (state.sceneArt) {
      state.sceneArt.terrain(state,ctx,scene,quietMotion);
      // Later volumes retain their weather, including the final rain sequence.
      if(state.volume){ctx.save();state.volume.scenery();ctx.restore();}
      return;
    }
    if (scene && scene.complete && scene.naturalWidth && scene.naturalHeight) {
      var rect = landscapeRect(scene,w,h,palette[0],state.world,camera);
      // Parallax often advances less than a pixel per frame. Interpolate only
      // the landscape so slow pans stay continuous and sprites stay crisp.
      ctx.save();
      ctx.imageSmoothingEnabled = true;
      if(state.chapter===9){
        // Keep Lotus Cave in the portrait crop without changing zoom or pan speed.
        var spare=rect.width-w-32-Math.min(w*.32,Math.max(0,state.world.width-w)*.35);
        rect.x-=Math.min(Math.max(0,spare*.49),rect.width*.276);
      }
      ctx.drawImage(scene,rect.x,rect.y,rect.width,rect.height);
      if(state.volume) state.volume.scenery(rect);
      ctx.restore();
    }
    ctx.save();
    ctx.fillStyle = state.stage===3 ? "#280f334a" : "#27142722"; ctx.fillRect(-12,-12,w+24,h+24);
    ctx.restore();
  }
  // The artwork isn't centered in its 320px cells. Align the torso, not
  // the staff or the swinging foot, with the shadow and the aura.
  var monkRows = [
    {x:[196,180,161,143], top:0,   height:320, y:-69},
    {x:[165,147,131,115], top:325, height:300, y:-65},
    {x:[181,164,147,133], top:628, height:320, y:-68},
    {x:[201,189,172,156], top:952, height:300, y:-63}
  ];
  function monkFrame(p,legsOnly) {
    if (tangSheet.complete && tangSheet.naturalWidth) {
      var row = monkRows[p.facing || 0], frame = p.frame || 0;
      var center = frame*320 + row.x[frame];
      ctx.drawImage(tangSheet,center-120,row.top,240,row.height,-30,row.y,60,row.height*84/320);
      if(!legsOnly && p.facing===1 && window.StaffArt)StaffArt.walkSleeve(ctx,frame);
    } else if (tangImage.complete && tangImage.naturalWidth) ctx.drawImage(tangImage,-40,-65,80,80);
  }
  // Cosmetic layers never change collision or combat clocks.
  function lotusGlory(){
    var full=state.buddha, time=quietMotion ? 0 : state.time;
    ctx.save();ctx.translate(0,-42);
    var radius=full?36:24;
    ctx.fillStyle=full?"#ffda5b60":"#ffd85c42";ctx.strokeStyle="#ffeda9";ctx.lineWidth=1.5;
    ctx.beginPath();ctx.arc(0,0,radius,0,Math.PI*2);ctx.fill();ctx.stroke();
    ctx.rotate(time*.28);
    for(var i=0;i<12;i++){
      ctx.rotate(Math.PI/6);
      ctx.fillStyle=i%2?"#f79c427a":"#fff18f88";
      ctx.beginPath();ctx.moveTo(-4,-radius+6);ctx.lineTo(0,-radius-(full?13:7));
      ctx.lineTo(4,-radius+6);ctx.closePath();ctx.fill();
      if(full)ctx.stroke();
      ctx.fillStyle="#fffbc1";ctx.fillRect(-1,-radius-2,3,3);
    }
    ctx.restore();
    if(!full)return;
    ctx.save();ctx.translate(0,9);ctx.scale(1,.45);
    for(var j=-4;j<=4;j++){
      ctx.save();ctx.rotate(j*.37);ctx.fillStyle=j%2?"#e87870":"#fff3b3";
      ctx.strokeStyle="#ab592f";ctx.lineWidth=2;
      ctx.beginPath();ctx.moveTo(0,4);ctx.quadraticCurveTo(-14,0,0,-30);
      ctx.quadraticCurveTo(14,0,0,4);ctx.fill();ctx.stroke();ctx.restore();
    }
    ctx.restore();
  }
  function drawPlayer() {
    var p = state.player, sc = depthScale(p.y)*(state.sceneArt?1.12:1);
    if (!quietMotion && !state.mount) state.echoes.forEach(function(e){
      ctx.save(); ctx.translate(Math.round(screenX(e.x)),Math.round(screenY(e.y))); ctx.scale(sc,sc);
      ctx.globalAlpha = .45*(1-e.age/.24); if(state.sceneArt && state.sceneArt.props)ctx.translate(0,-11); monkFrame(e);
      ctx.fillStyle = "#86fff1"; ctx.fillRect(-15,-15,30,4); ctx.restore();
    });
    ctx.save(); ctx.translate(Math.round(screenX(p.x)),Math.round(screenY(p.y))); ctx.scale(sc,sc);
    if(state.mount){
      if(p.moving && state.sceneArt?.wet?.(p))GorgeArt.ripple(ctx,state.time,quietMotion);
    }else if(state.sceneArt && state.sceneArt.props){
      ctx.fillStyle="#35112755";ctx.fillRect(-19,-3,42,6);ctx.fillRect(-15,-5,32,2);ctx.fillRect(-15,3,33,2);
      ctx.fillStyle="#210f2088";ctx.fillRect(-11,-2,25,4);
      ctx.translate(0,-11);
    }else{
      ctx.fillStyle="#1a11245c";ctx.beginPath();ctx.ellipse(0,11,27,6,0,0,Math.PI*2);ctx.fill();
    }
    if(state.honor>=3)lotusGlory();
    if (state.hurtTimer>.22 && !quietMotion) ctx.globalAlpha = .68;
    if (state.mount) DragonHorse.draw(ctx,state,tangSheet,quietMotion);
    else if (state.sceneArt) MountainArt.monk(state,ctx,monkFrame,quietMotion,tangSheet);
    else if (!StaffArt.draw(state,ctx,tangSheet,quietMotion,monkFrame)) monkFrame(p);
    ctx.globalAlpha=1;
    if (p.skills.robe || state.dash || (state.summon && state.summon.companion==="shaseng")) {
      var dashActive = !!state.dash, time = quietMotion ? 0 : state.time;
      ctx.fillStyle = dashActive ? "#a3ffeb" : state.summon && state.summon.companion==="shaseng" ? "#8edcff" : "#ffe890";
      for (var i=0;i<48;i++) {
        var a = time*1.5+i*Math.PI/24, size = i%6 ? 3 : 7;
        var dx = Math.round(Math.cos(a)*(state.mount?59:46)), dy = Math.round((state.mount?-40:-27)+Math.sin(a)*57);
        ctx.globalAlpha = i%6 ? .72 : 1;
        var half = Math.floor(size/2);
        ctx.fillRect(dx-half,dy-half,size,size);
        if (!(i%6)) {ctx.fillRect(dx-1,dy-6,3,13);ctx.fillRect(dx-6,dy-1,13,3);}
      }
    }
    ctx.restore();
  }
  function drawWukongFx() {
    var ally=state.summon;
    if(!ally)return;
    var sc=depthScale(ally.y), move=companionMoves[ally.companion];
    ctx.save();
    ctx.translate(Math.round(screenX(ally.x)),Math.round(screenY(ally.y)));
    ctx.scale(sc,sc);
    ctx.globalAlpha=Math.min(1,state.wukongFx*2);
    ctx.fillStyle="rgba(20,12,16,.32)";
    ctx.beginPath();ctx.ellipse(0,1,ally.companion==="bajie"?25:20,5,0,0,Math.PI*2);ctx.fill();
    var drawn=typeof BossAnimation!=="undefined" && BossAnimation.draw(ally,ctx,move.height);
    if(!drawn && ally.companion==="wukong" && wukongImage.complete && wukongImage.naturalWidth)
      ctx.drawImage(wukongImage,-39,-69,78,71);
    ctx.restore();
  }

  // Both pools are drawn inside their collision discs. Water curls into a
  // foamy eye, while sand collapses in terraced rings with sinking stones.
  function paintPool(g,frame,sand) {
    var phase=frame*Math.PI/12;
    oval(g,0,0,36,36,sand?"#442034":"#10284b");
    var colors=sand?["#ffcb66","#bf713d","#8b4735","#623033","#331e31"]:
      ["#aeffff","#22c8dc","#1276b9","#174579","#101b46"];
    for (var i=0;i<5;i++) {
      var radius=35-i*6;
      oval(g,0,0,radius,radius,colors[i]);
    }
    if (sand) {
      for(var j=0;j<7;j++){
        var fall=((j+phase/Math.PI)%7)/7;
        var r=34-30*fall;
        var a=phase+j*1.8;
        windCurl(g,0,0,r,r*.96,0,a,4.7,2.8,"#582434");
        windCurl(g,0,0,r,r*.96,0,a+.4,3.7,1.3,"#ffc465");
        var x=Math.round(Math.cos(a)*r),y=Math.round(Math.sin(a)*r);
        shard(g,x,y,4-3*fall,3-2*fall,"#421e28");
        shard(g,x-1,y-1,3-2*fall,2-fall,"#cf8851");
      }
      for(var n=0;n<52;n++) {
        var turn=n*2.4-phase, size=32-((n*.71+phase*4/Math.PI)%8)*3.45;
        g.fillStyle=n%3?"#ffd882":"#4b2430";
        g.fillRect(Math.round(Math.cos(turn)*size),Math.round(Math.sin(turn)*size),1,1);
      }
    } else {
      for (var arm=0;arm<3;arm++) {
        var start=phase+arm*2*Math.PI/3;
        for(var layer=0;layer<4;layer++) {
          g.beginPath();
          for (var k=0;k<=40;k++) {
            var t=k/40, angle=start+t*4.5, reach=(32-layer*1.8)*(1-t)+3;
            g.lineTo(Math.cos(angle)*reach,Math.sin(angle)*reach);
          }
          g.strokeStyle=["#114287","#46e9ff","#17abc7","#e3ffff"][layer];
          g.lineWidth=[5,4,3,1.3][layer];g.stroke();
        }
        windCurl(g,0,0,34,34,0,start-.3,1.45,2.5,"#edffff");
        for(var f=0;f<9;f++){
          var a=start+f*.16, r=28+3*Math.sin(f*13+phase*3);
          oval(g,Math.cos(a)*r,Math.sin(a)*r,f%3===0?1.7:1,1.2,"#efffff");
        }
      }
    }
    oval(g,0,0,5,4,sand?"#29182a":"#0b1b45");
  }
  function drawPool(fx,sand) {
    if (fx.warning>0) {
      SkillCues(ctx,quietMotion).area({x:0,y:0},fx.radius,-fx.warning,fx.warningTotal);
      var progress=1-fx.warning/fx.warningTotal;
      for (var i=0;i<3;i++) {
        var r=fx.radius*.58;
        windCurl(ctx,0,0,r,r,0,i*2.094+(quietMotion?0:progress*4),1.9,6,sand?"#ffd988":"#ff9474");
      }
      return;
    }
    var time=quietMotion?0:fx.age, frame=Math.floor(time*20)%24;
    var disc=bossSprite(sand?"sand":"water",frame,72,72,function(g,f){paintPool(g,f,sand);});
    var radius=fx.radius;
    ctx.globalAlpha=.94;ctx.drawImage(disc,-radius,-radius,radius*2,radius*2);
    SkillCues(ctx,quietMotion,.28).area({x:0,y:0},radius,fx.age,fx.warningTotal);
    var pulse=Math.max(0,1-fx.tick/(sand ? .7 : .65));
    ctx.globalAlpha=.62+.38*pulse;
    rakeArc(radius,0,Math.PI*2,sand?"#ffc461":"#bbffff",2+2*pulse);
    for (var n=0;n<8;n++) {
      var a=n*Math.PI/4+time*1.6, lift=(n*.38+time*1.8)%1;
      var x=Math.cos(a)*(radius-5), y=Math.sin(a)*(radius-5)-Math.sin(lift*Math.PI)*17;
      if(sand) shard(ctx,x,y,3,4,n%2?"#ffce71":"#713528");
      else oval(ctx,x,y,2,3,"#e3ffff");
    }
  }
  function paintPearl(g) {
    oval(g,0,0,7,7,"#10254c");oval(g,0,0,6,6,"#1078ca");
    oval(g,1,-1,5,5,"#31e5fc");oval(g,2,-2,3,3,"#f1ffff");
    windCurl(g,0,0,6,6,0,.15,2.5,1.7,"#d6ffff");
    windCurl(g,-6,0,15,8,0,.36,2.54,2,"#7afaff");
    windCurl(g,-6,0,15,8,0,3.7,2.36,2,"#e7ffff");
  }
  function drawWaterSkill(fx) {
    ctx.save();ctx.translate(Math.round(screenX(fx.x)),Math.round(screenY(fx.y)));
    if (fx.kind==="bolt") {
      ctx.rotate(Math.atan2(fx.vy,fx.vx));
      var length=Math.min(fx.age*210,50);
      if(length>0){
        for (var i=0;i<3;i++) {
          var offset=quietMotion?0:Math.sin(fx.age*13+i)*3;
          windCurl(ctx,-length*.55,offset,length*.55,7+i*2,0,i%2?Math.PI:0,Math.PI,4,
            ["#1353a4be","#4afaffaa","#deffffa8"][i]);
        }
      }
      ctx.drawImage(bossSprite("pearl",0,64,24,paintPearl),-64,-24,128,48);
    } else if (fx.kind==="whirlpool") drawPool(fx,false);
    ctx.restore();
  }
  function drawWaterSplashes() {
    (state.waterSplashes || []).forEach(function (burst) {
      ctx.save(); ctx.translate(Math.round(screenX(burst.x)), Math.round(screenY(burst.y)));
      var t=burst.age/burst.duration,r=(15+burst.age*85)*burst.size;
      ctx.globalAlpha=(1-t)*.87;
      for(var arm=0;arm<4;arm++) {
        var a=arm*Math.PI/2+t;
        windCurl(ctx,0,0,r,r*.64,0,a,1.68,5,"#91efff");
        windCurl(ctx,0,-2,r,r*.64,0,a,1.44,2,"#eeffff");
      }
      ctx.restore();
      burst.drops.forEach(function (p) {
        ctx.save();ctx.globalAlpha=Math.min(1,p.life/.25);
        var x=Math.round(screenX(p.x)), y=Math.round(screenY(p.y)-p.z);
        oval(ctx,x,y,p.size*.75,p.size*1.2,"#2995d4");
        oval(ctx,x,y-1,p.size*.64,p.size*.9,"#77efff");
        oval(ctx,x-1,y-2,1.3,2,"#efffff");ctx.restore();
      });
    });
  }
  // One sprite for the flying rake heads and boss sweep. Local +Y points towards the hooks.
  var rakeSprite;
  function rakeHead() {
    if (rakeSprite) return rakeSprite;
    var image = document.createElement("canvas");
    image.width=64; image.height=40;
    var g=image.getContext("2d");
    function rect(x,y,w,h,ink) { g.fillStyle=ink; g.fillRect(x,y,w,h); }
    var edge="#1a141a", dark="#35313a", steel="#68636a", light="#afa9a1", shine="#fff4d8";
    // Nine individually tapered, curved tines with a dark gap between them.
    for (var n=-4;n<=4;n++) {
      var root=32+n*7, rise=Math.floor(n*n/4);
      for (var j=0;j<21;j++) {
        var bend=Math.floor(j*j/88), width=j<8?6:j<14?5:j<17?4:j<19?3:2;
        var x=root-3+bend, y=14+rise+j;
        rect(x,y,width,1,edge);
        if (width>2) rect(x+1,y,width-2,1,j<6?dark:steel);
        if (width>3) rect(x+1,y,1,1,j<8?steel:light);
        if (j===9 || j===10) rect(x+1,y,2,1,shine);
      }
    }
    // Arched iron back, beveled lip, bands and brass fastening studs.
    for (var i=1;i<63;i++) {
      var h=Math.round(Math.pow((i-32)/30,2)*5);
      rect(i,8+h,1,11,edge);rect(i,9+h,1,8,dark);rect(i,10+h,1,5,steel);
      rect(i,10+h,1,2,light);rect(i,10+h,1,1,shine);
    }
    for (var post=0;post<3;post++) {
      var px=post*24+8, py=post===1?13:16;
      rect(px-2,py-2,5,5,edge);rect(px-1,py-1,3,3,"#b4814c");rect(px-1,py-1,2,1,shine);
    }
    rect(26,0,13,9,edge);rect(28,0,9,9,dark);rect(29,0,3,8,light);
    rect(25,2,15,5,edge);rect(26,3,13,3,"#865132");rect(27,3,11,1,"#ffce70");
    rakeSprite=image;
    return image;
  }
  function drawRakeHead(x,width) {
    ctx.save(); ctx.translate(x,0); ctx.rotate(-Math.PI/2);
    ctx.drawImage(rakeHead(),-width/2,-width*20/64,width,width*40/64);
    ctx.restore();
  }
  function rakeStroke(x1,y1,x2,y2,ink,width) {
    ctx.strokeStyle=ink; ctx.lineWidth=width;
    ctx.beginPath();ctx.moveTo(x1,y1);ctx.lineTo(x2,y2);ctx.stroke();
  }
  function rakeArc(radius,start,end,ink,width) {
    ctx.strokeStyle=ink; ctx.lineWidth=width;
    ctx.beginPath();ctx.arc(0,0,radius,start,end);ctx.stroke();
  }
  function drawRakeSkill(fx) {
    ctx.save(); ctx.translate(Math.round(screenX(fx.x)), Math.round(screenY(fx.y)));
    if (fx.kind==="rakeSweep") {
      var start=fx.angle-fx.arc/2, end=fx.angle+fx.arc/2;
      SkillCues(ctx,quietMotion,.5).area({x:0,y:0},fx.radius,fx.warning>0?-fx.warning:fx.age,fx.warningTotal,0,fx.angle,fx.arc/2);
      if (!fx.warning) {
        // The entire sector flashes on the damage tick. The receding furrows
        // are cosmetic and never inflict a second hit.
        var fade=Math.min(1,(fx.duration-fx.age)/.24);
        // The combat sprite already holds the weapon. Trace its nine teeth
        // along the ground, leaving a brief flash at each moving tip.
        var swing=start+fx.arc*Math.min(1,fx.age/.32);
        if (swing>start) {
          ctx.globalAlpha=fade*.42;
          rakeArc(fx.radius-39,Math.max(start,swing-.9),swing,"#ff8330",70);
          for (var j=0;j<9;j++) {
            var r=fx.radius-7-j*8;
            var tip=Math.max(start,swing-.007*(j-4)*(j-4));
            if (tip===start) continue;
            ctx.globalAlpha=fade*.86;
            rakeArc(r,start,tip,"#592627",4);
            rakeArc(r+2,start,tip,"#efaa54",1.5);
            ctx.globalAlpha=fade;
            rakeArc(r,Math.max(start,tip-1.25+j*.07),tip,"#fe9a31",3);
            rakeArc(r,Math.max(start,tip-.5+j*.03),tip,"#fff5bb",j%2?2:4);
            ctx.save();ctx.rotate(tip);
            ctx.fillStyle="#fffce2";ctx.fillRect(r-2,-8,4,13);
            ctx.fillStyle="#ffbd52";ctx.fillRect(r+3,7+j%3*4,2,6);
            ctx.restore();
          }
          rakeArc(fx.radius-2,Math.max(start,swing-1.2),swing,"#fff4bf",4);
          if (!quietMotion) {
            for(var dust=0;dust<15;dust++){
              var a=swing-dust*.07;
              if(a<start) break;
              var dist=fx.radius-11-(dust*19)%61;
              ctx.globalAlpha=.65*fade*(1-dust/15);
              oval(ctx,dist*Math.cos(a),dist*Math.sin(a)-dust,5+dust*.5,4+dust*.4,"#ffc585");
            }
            ctx.globalAlpha=fade;
            sparkle((fx.radius-5)*Math.cos(swing),(fx.radius-5)*Math.sin(swing),11,"#fff6bb");
          }
        }
      }
    } else {
      // Keep the shadow under the iron head, clear of the fading trail.
      ctx.rotate(fx.angle);
      ctx.globalAlpha=.36;
      ctx.fillStyle="#351d27";ctx.beginPath();ctx.ellipse(0,0,10,23,0,0,Math.PI*2);ctx.fill();
    }
    ctx.restore();
  }
  function drawFlyingRakes() {
    state.bossEffects.forEach(function(fx){
      if (fx.kind!=="earthWave" || fx.dead) return;
      // Keep the leading edge of the teeth at the actual collision radius.
      ctx.save();ctx.translate(Math.round(screenX(fx.x)),Math.round(screenY(fx.y))-5);
      ctx.rotate(fx.angle);
      // Short, tapered wisps. Leave the brightest highlights on the steel.
      var length=Math.min(48,fx.age*280);
      ctx.fillStyle="#ffcf78";
      for (var n=-2;n<=2;n++) {
        var y=n*10, tail=length*(1-Math.abs(n)*.16);
        for (var d=0;d<tail;d+=4) {
          var fade=1-d/tail;
          ctx.globalAlpha=.38*fade*fade;
          ctx.fillRect(-12-d,y-1,4,Math.ceil(3*fade));
        }
      }
      ctx.globalAlpha=1;
      drawRakeHead(0,56);
      if(!quietMotion) sparkle(-7,19*Math.sin(fx.age*10),5,"#fffce4");
      ctx.restore();
    });
  }
  // 黄风岭 · Draw at half resolution and reuse the same pixel frames for every lane.
  var windFrames = {blade:[], funnel:[]};
  function windFrame(kind, time) {
    var index = quietMotion ? 0 : Math.floor(time*24)%24;
    var frames = windFrames[kind];
    if (!frames[index]) {
      var sprite=document.createElement("canvas");
      sprite.width=88; sprite.height=kind==="blade"?40:88;
      var g=sprite.getContext("2d"), phase=index*Math.PI/12;
      if (kind==="blade") {
        g.translate(72,20);
        paintWindBlade(g,phase);
      } else {
        g.translate(44,75);
        paintFunnel(g,phase);
      }
      frames[index]=sprite;
    }
    return frames[index];
  }
  // A tapered curl with a bright cutting edge and a shaded underside.
  function windCurl(g,x,y,rx,ry,tilt,start,span,width,ink) {
    g.beginPath();
    for (var i=0;i<=40;i++) {
      var t=i/40, a=start+t*span, dx=Math.cos(a)*rx;
      var dy=Math.sin(a)*ry+dx*tilt;
      if (!i) g.moveTo(x+dx,y+dy);
      else g.lineTo(x+dx,y+dy);
    }
    for (var j=39;j>0;j--) {
      var u=j/40, b=start+u*span, offset=Math.sin(u*Math.PI)*width;
      var sx=Math.cos(b)*(rx-offset);
      g.lineTo(x+sx,y+Math.sin(b)*(ry-offset)+sx*tilt);
    }
    g.fillStyle=ink;g.fill();
  }
  function paintWindBlade(g,phase) {
    var flutter=Math.sin(phase*2);
    // Wisps curve away from the blade and break into grains of sand.
    for (var i=0;i<3;i++) {
      var tilt=(i-1)*.12, tail=-31-6*Math.sin(phase+i);
      windCurl(g,tail,(i-1)*4,31,8,tilt,.25,2.7,3,"#84362c88");
      windCurl(g,tail,(i-1)*4,31,8,tilt,.1,2.56,1.5,"#ffe484ce");
    }
    for (var j=0;j<16;j++) {
      var t=(j*.618+phase/Math.PI)%1;
      g.globalAlpha=(1-t)*.9;
      g.fillStyle=j%3?"#fff6be":"#7c3022";
      g.fillRect(-Math.round(6+t*62),Math.round(Math.sin(j*4+t*4)*(5+t*10)),j%3?2:4,1);
    }
    g.globalAlpha=1;
    // The edge stays perpendicular to travel. Only the trailing tips flutter.
    function crescent(x,y,w,ink) {
      g.beginPath();g.moveTo(-21,y-16);
      g.bezierCurveTo(-4,y-14,x-2,-8,x,0);
      g.bezierCurveTo(x-2,8,-4,14+y,-21,16+y);
      g.bezierCurveTo(-11,13+y,x-w,6,x-w,0);
      g.bezierCurveTo(x-w,-6,-11,y-13,-21,y-16);
      g.fillStyle=ink;g.fill();
    }
    crescent(11,flutter,17,"#552132");
    crescent(9,flutter,13,"#c64a20");
    crescent(8,flutter,9,"#ffac23");
    crescent(8,flutter,4,"#ffffd8");
    windCurl(g,-13,0,12,9,0,-1.7,3.4,3,"#ffe990");
    windCurl(g,-13,0,9,6,0,-1.8,3.7,2,"#ff8925");
    g.fillStyle="#fffdeb";g.fillRect(6,-4,1,9);g.fillRect(3,0,8,1);
  }
  function paintFunnel(g,phase) {
    // S-shaped core, pinned at ground level. Sand streams climb around it.
    function axis(t) {return 5*Math.sin(t*6+phase)*Math.min(1,t*4)+2*t*Math.cos(phase*2);}
    function radius(t) {return 3+22*t*t+1.3*Math.sin(t*16-phase*2);}
    for (var h=0;h<=60;h++) {
      var t=h/60,x=Math.round(axis(t)),r=Math.round(radius(t));
      g.fillStyle="#5d2932";g.fillRect(x-r,-h,2*r+1,1);
      g.fillStyle="#ab5029";g.fillRect(x-r+1,-h,Math.max(1,2*r-2),1);
      g.fillStyle="#e58228";g.fillRect(x-Math.floor(r*.8),-h,Math.ceil(r*1.15),1);
      g.fillStyle="#ffbc42";g.fillRect(x-Math.floor(r*.65),-h,Math.ceil(r*.45),1);
    }
    // The tilted ribbons have different radii and wind speeds at each height.
    for (var i=0;i<8;i++) {
      var level=((i+phase/Math.PI)%8)/8;
      level+=.024*Math.sin(level*14+phase*2);
      var cx=axis(level), cy=-level*60, width=radius(level)+4;
      var skew=-.28+.1*Math.sin(phase+level*8);
      var sweep=.65*Math.cos(level*14+phase*2);
      var weight=clamp(Math.min(level,1-level)*14,0,1);
      g.globalAlpha=weight;
      windCurl(g,cx,cy,width,width*.33,skew,-.45,4.15,6,"#733129");
      windCurl(g,cx,cy-1,width,width*.33,skew,-.6,4.25,5,"#e87520");
      windCurl(g,cx,cy-2,width,width*.33,skew,sweep,3.25,3.6,"#ffc13d");
      windCurl(g,cx,cy-2,width,width*.33,skew,.8+sweep,2.8,1.6,"#fff6ac");
      windCurl(g,cx,cy-2,width+5,width*.37,skew,-1+sweep,2.4,1.2,"#ffe778");
    }
    g.globalAlpha=1;
    var top=axis(1), slope=-.14+.08*Math.sin(phase);
    g.save();g.translate(top,-60);g.transform(1,slope,0,1,0,0);
    function eye(rx,ry,y,color) {
      g.fillStyle=color;g.beginPath();g.ellipse(0,y,rx,ry,0,0,Math.PI*2);g.fill();
    }
    eye(27,9,1,"#672738"); eye(26,8,0,"#ed7724"); eye(24,7,-1,"#ffd452");
    eye(20,5,-1,"#a04223");eye(15,4,0,"#592337");
    windCurl(g,0,0,24,7,0,phase*3,4.8,2.5,"#fff5a7");
    windCurl(g,0,0,15,4,0,-phase*2,4.8,1.6,"#ffa42e");
    g.restore();
    for (var k=0;k<3;k++) {
      var a=phase*2+k*2.094;
      windCurl(g,top,-60,31,10,slope,a,1.8,2,"#fff8c9");
    }
    // Flecks and larger, faceted rocks spiral up and out of the vortex.
    for (var n=0;n<38;n++) {
      var lift=(n*.618+phase/(Math.PI*2))%1, turn=lift*13+n*5;
      var reach=radius(lift)+7+n%9;
      if (Math.sin(turn)<0 && Math.abs(Math.cos(turn))<.72) continue;
      var sx=Math.round(axis(lift)+Math.cos(turn)*reach);
      var sy=Math.round(-lift*60+Math.sin(turn)*reach*.22);
      g.globalAlpha=Math.min(1,lift*10,(1-lift)*10);
      if (n%4) {
        g.fillStyle=n%2?"#fff5ae":"#933f22";g.fillRect(sx,sy,2,1);
      } else {
        g.fillStyle="#4c2330";g.fillRect(sx-2,sy-1,5,3);g.fillRect(sx-1,sy-2,3,5);
        g.fillStyle="#b25a30";g.fillRect(sx-1,sy-1,3,2);
        g.fillStyle="#ffc261";g.fillRect(sx-1,sy-1,2,1);
      }
    }
  }
  function drawWindGround(fx) {
    var t=quietMotion?0:fx.age;
    ctx.save();ctx.translate(Math.round(screenX(fx.x)),Math.round(screenY(fx.y)));
    SkillCues(ctx,quietMotion).area({x:0,y:0},fx.radius,fx.warning>0?-fx.warning:fx.age,fx.warningTotal);
    if(!fx.warning){
      var radius=fx.radius;
      ctx.globalAlpha=.34;
      ctx.fillStyle="#91212e";ctx.beginPath();ctx.arc(0,0,radius,0,Math.PI*2);ctx.fill();
      ctx.globalAlpha=.92;
      ctx.lineWidth=5;ctx.strokeStyle="#762633";ctx.stroke();
      ctx.lineWidth=2;ctx.strokeStyle="#ffab39";ctx.stroke();
      for(var arm=0;arm<3;arm++) {
        var a=arm*2*Math.PI/3+t*3;
        ctx.beginPath();ctx.arc(0,0,radius,a,a+1.94);
        ctx.strokeStyle="#fff1a4";ctx.lineWidth=3;ctx.stroke();
      }
      ctx.fillStyle="#54243399";ctx.beginPath();ctx.ellipse(0,1,32,10,0,0,Math.PI*2);ctx.fill();
    }
    ctx.restore();
  }
  function drawWindAir() {
    state.bossEffects.forEach(function(fx){
      if (fx.kind!=="windBlade" && fx.kind!=="tornado" && fx.kind!=="windLanes") return;
      ctx.save();ctx.translate(Math.round(screenX(fx.x)),Math.round(screenY(fx.y)));
      if (fx.warning>0) {
        var progress=1-fx.warning/fx.warningTotal;
        var turn=quietMotion?0:progress*8;
        if (fx.kind==="windLanes") ctx.rotate(fx.angle);
        var reach=fx.kind==="windLanes"?70:fx.radius;
        if (!quietMotion) {
          for (var j=0;j<20;j++) {
            var life=(progress*1.5+j*.618)%1, angle=turn+j*2.4;
            var dist=reach*(1.6-1.4*life);
            ctx.globalAlpha=Math.sin(life*Math.PI);
            ctx.fillStyle=j%2?"#fff4a3":"#77331e";
            ctx.fillRect(Math.round(Math.cos(angle)*dist),Math.round(Math.sin(angle)*dist*.55),4,3);
          }
        }
        ctx.globalAlpha=.42+.5*progress;
        for(var i=0;i<3;i++){
          var r=reach*(1-.64*((progress+i/3)%1));
          windCurl(ctx,0,0,r,r*.46,-.18,turn+i*2.1,3.6,4,"#ffda58");
          windCurl(ctx,0,-2,r,r*.46,-.18,turn+i*2.1,3,2,"#fff9c6");
        }
      } else if (fx.kind==="windBlade") {
        ctx.rotate(fx.angle);
        ctx.drawImage(windFrame("blade",fx.age),-144,-40,176,80);
        if(!quietMotion) {
          var glint=fx.age*11;
          sparkle(11-7*Math.abs(Math.sin(glint)),12*Math.sin(glint),7,"#fffde5");
        }
      } else {
        var growth=quietMotion?1:Math.min(1,.25+fx.age*5,.25+(fx.duration-fx.age)*3);
        var t=quietMotion?0:fx.age+(fx.reverse ? .375 : 0);
        if (fx.reverse) ctx.scale(-1,1);
        for(var puff=0;puff<12;puff++) {
          var step=(t*1.7+puff*.618)%1;
          var a=puff*2.4+t*4;
          var x=Math.cos(a)*(14+step*32), y=Math.sin(a)*12-step*12;
          ctx.globalAlpha=.86*(1-step);
          ctx.fillStyle=puff%2?"#ffca61":"#ad5428";
          ctx.beginPath();ctx.ellipse(x,y,7+step*12,6+step*7,0,0,Math.PI*2);ctx.fill();
        }
        ctx.save();
        ctx.globalAlpha=.95;
        ctx.scale(1,growth);
        ctx.drawImage(windFrame("funnel",t),-88,-150,176,176);
        ctx.restore();
        for (var swirl=0;swirl<3;swirl++) {
          var spin=swirl*2.1+t*6;
          ctx.globalAlpha=.85;
          windCurl(ctx,0,-3,36,12,-.18,spin,2.6,6,"#bc5720");
          windCurl(ctx,0,-5,36,12,-.18,spin,2.3,3,"#fff0a0");
        }
      }
      ctx.restore();
    });
  }
  function paintRoots(g) {
    // Tapered, twisted trunks with lit bark and jade leaves.
    function branch(x,y,lean,height,w) {
      var count=Math.ceil(height);
      for(var j=0;j<count;j++){
        var p=j/count, width=Math.max(1,Math.round(w*(1-p)));
        var mid=Math.round(x+lean*p*p+Math.sin(p*7+x)*w*.46);
        g.fillStyle="#29172b";g.fillRect(mid-width,y-j,2*width+1,1);
        g.fillStyle="#82432b";g.fillRect(mid-width+1,y-j,2*width-1,1);
        if(width>1){
          g.fillStyle="#d88b42";g.fillRect(mid-width+1,y-j,Math.ceil(width*.65),1);
          g.fillStyle="#532736";g.fillRect(mid+Math.round(Math.sin(p*13)*width*.5),y-j,1,1);
        }
      }
    }
    function leaf(x,y,sign) {
      g.save();g.translate(x,y);g.scale(sign,1);g.rotate(-.58);
      shard(g,4,0,7,4,"#162b34");shard(g,4,0,6,3,"#299059");
      shard(g,5,-1,5,1.5,"#d6fb7a");g.restore();
    }
    branch(-4,22,-12,32,5);branch(5,22,12,39,5);
    branch(1,22,-4,55,8);branch(-3,0,12,24,4);
    branch(5,23,-14,40,5);branch(-5,22,12,29,4);
    leaf(-10,-5,-1);leaf(14,-11,1);leaf(3,-12,1);leaf(-4,-21,-1);
    leaf(-6,12,-1);leaf(8,8,1);
    for(var i=-2;i<=2;i++){
      shard(g,i*6,22,6,4,"#39202b");shard(g,i*6,21,5,2,"#b76533");
    }
  }
  function drawRoots(fx) {
    var grow=quietMotion?1:Math.min(1,fx.age/.14,(fx.duration-fx.age)/.14);
    var lift=1-(1-grow)*(1-grow);
    oval(ctx,0,0,fx.radius,13,"#321527be");
    ctx.save();ctx.scale(1,lift);
    ctx.drawImage(bossSprite("roots",0,52,72,paintRoots),-52,-116,104,144);ctx.restore();
    if(quietMotion)return;
    for (var k=0;k<10;k++) {
      var t=fx.age/fx.duration, x=(k%2?1:-1)*(8+t*(22+k*4));
      var y=-Math.sin(t*Math.PI)*(35+k*7);
      ctx.save();ctx.translate(x,y);ctx.rotate(k+t*7);
      ctx.globalAlpha=Math.min(1,(1-t)*5);
      shard(ctx,0,0,7,4,"#225736");shard(ctx,0,-1,6,2,"#ceff7c");
      ctx.restore();
    }
  }
  function drawRiverSweep(fx,begin,end) {
    var t=fx.age/fx.duration,r=fx.radius, fade=Math.min(1,(1-t)*3);
    var tip=quietMotion?end:begin+fx.arc*(1-Math.pow(1-Math.min(1,t*1.22),2));
    ctx.globalAlpha=.36*fade;
    rakeArc(r-28,begin,end,"#16bfc2",51);
    for(var i=0;i<4;i++){
      var a=Math.max(begin,tip-1.8+i*.31), b=Math.max(begin,tip-i*.055);
      if (b<=a) continue;
      ctx.globalAlpha=fade;
      var radius=r-10-i*11;
      windCurl(ctx,0,0,radius+7,radius+7,0,a,b-a,14,"#103456");
      windCurl(ctx,0,0,radius+6,radius+6,0,a,b-a,11,i%2?"#119aaf":"#38e8da");
      windCurl(ctx,0,0,radius+6,radius+6,0,a,b-a,4,"#e0fffa");
      for (var j=0;j<7;j++) {
        var turn=b-(b-a)*j/7;
        ctx.save();ctx.rotate(turn);
        shard(ctx,radius+6+Math.sin(j*3+turn)*4,0,3,6,"#eaffff");ctx.restore();
      }
    }
    ctx.save();ctx.rotate(tip);ctx.globalAlpha=fade;
    windCurl(ctx,r-40,0,37,38,0,-1.4,2.8,17,"#14324c");
    windCurl(ctx,r-40,0,35,36,0,-1.4,2.8,13,"#97e5cf");
    windCurl(ctx,r-40,0,34,36,0,-1.36,2.72,6,"#ffffff");
    sparkle(r-4,0,12,"#fffecf");ctx.restore();
  }
  function drawSleeve(fx,begin,end) {
    var t=fx.age/fx.duration, r=fx.radius;
    ctx.globalAlpha=.26+t*.15;ctx.fillStyle="#442471";
    ctx.beginPath();ctx.moveTo(0,0);ctx.arc(0,0,r,begin,end);ctx.fill();
    for(var i=0;i<7;i++){
      var lane=begin+fx.arc*(i+.5)/7;
      ctx.save();ctx.rotate(lane);
      var originX=62*Math.cos(fx.angle-lane)-48*Math.sin(lane);
      var originY=62*Math.sin(fx.angle-lane)-48*Math.cos(lane);
      // Silk folds flow towards the caster, never out of the cone.
      for(var layer=0;layer<3;layer++) {
        ctx.beginPath();
        for(var j=0;j<=32;j++){
          var s=j/32, wave=Math.sin(s*6+i*2+(quietMotion?0:t*9));
          ctx.lineTo(originX*(1-s)+s*(r-7),originY*(1-s)+wave*15*s);
        }
        ctx.lineWidth=[14,7,2][layer];ctx.strokeStyle=["#4c1f67","#aa5bda","#f6bfff"][layer];
        ctx.globalAlpha=[.68,.8,1][layer];ctx.stroke();
      }
      for(var n=0;n<3;n++) {
        var f=1-((n/3+i*.18+(quietMotion?0:t*2.4))%1);
        var x=originX*(1-f)+f*(r-7), y=originY*(1-f)+Math.sin(f*6+i*2+(quietMotion?0:t*9))*15*f;
        ctx.globalAlpha=Math.min(1,5*f,(1-f)*7);
        shard(ctx,x,y,13,6,"#80346e");shard(ctx,x,y,10,4,"#ffd27e");
        shard(ctx,x-3,y,5,2,"#fff9de");
      }
      ctx.restore();
    }
    ctx.globalAlpha=1;
    rakeArc(r-5,begin,begin+fx.arc*t,"#fff3b1",4);
    if (t>.83) {
      ctx.globalAlpha=(t-.83)*3;
      rakeArc(r*(1-t)/.17,begin,end,"#fff0a9",12);
    }
  }
  function drawCampaignSkill(fx) {
    ctx.save();ctx.translate(Math.round(screenX(fx.x)),Math.round(screenY(fx.y)));
    if (fx.kind==="sandPool") drawPool(fx,true);
    else {
      var sleeve=fx.kind==="sleeve",begin=fx.angle-fx.arc/2,end=fx.angle+fx.arc/2;
      var cue=SkillCues(ctx,quietMotion,.46);
      var t=fx.warning>0?-fx.warning:fx.age;
      if(fx.kind==="roots")cue.area({x:0,y:0},fx.radius,t,fx.warningTotal);
      else {
        if(t>=0){
          if(sleeve)drawSleeve(fx,begin,end);
          else drawRiverSweep(fx,begin,end);
        }
        // The sleeve pulls first, then deals damage at the end of the pull.
        if(sleeve)t-=fx.duration;
        cue.area({x:0,y:0},fx.radius,t,fx.warningTotal+(sleeve?fx.duration:0),0,fx.angle,fx.arc/2);
      }
    }
    ctx.restore();
  }
  function drawBossEffects() {
    // These casts are removed on the damage tick. Keep only their visual afterglow.
    const hit=state.lastGroundHit;
    if(hit && !state.bossDefeated && state.time-hit.time<.31){
      SkillCues(ctx,quietMotion).area({x:screenX(hit.x),y:screenY(hit.y)},hit.radius,state.time-hit.time,1,0,hit.angle,hit.half);
    }
    (state.bossEffects || []).forEach(function(fx){
      switch(fx.kind) {
        case "waterbolt": case "rakeCast": case "windLanes": {
          const cue=SkillCues(ctx,quietMotion),u=1-fx.warning/fx.warningTotal;
          eachShot(fx,(spec,x,y,angle,len)=>{
            cue.flight({x:screenX(x),y:screenY(y)},angle,len,fx.width/2,u);
          });
          break;
        }
        case "tornado": drawWindGround(fx);break;
        case "sandSweep": case "sandPool": case "sleeve": case "roots": drawCampaignSkill(fx);break;
        case "rakeSweep": case "earthWave": drawRakeSkill(fx);break;
        case "whirlpool": drawWaterSkill(fx);break;
        case "charge": case "slam": drawStoneSkill(fx);break;
      }
    });
  }

  // Draw airborne attacks above the mob pack but always behind Tang Seng.
  function drawBossAir() {
    state.bossEffects.forEach(function(fx) {
      if (fx.kind==="bolt") {drawWaterSkill(fx);return;}
      if (fx.kind!=="charge" && fx.kind!=="roots" && fx.kind!=="sleeve" &&
          fx.kind!=="waterbolt" && fx.kind!=="windLanes" && fx.kind!=="rakeCast") return;
      ctx.save();
      ctx.translate(Math.round(screenX(fx.x)),Math.round(screenY(fx.y)));
      var t=quietMotion?0:state.time;
      if(fx.kind==="charge" && !fx.warning) {
        ctx.translate(fx.owner.x-fx.x,fx.owner.y-fx.y-44);
        ctx.rotate(Math.atan2(fx.dy,fx.dx));
        for(var sign=-1;sign<=1;sign+=2) {
          for(var j=0;j<5;j++){
            var x=20-(t*310+j*22)%100, y=sign*(31+j*7);
            ctx.globalAlpha=.84;
            shard(ctx,x,y,23+j*3,2,j%2?"#ff8226":"#fff9a9");
          }
        }
        windCurl(ctx,0,0,72,74,0,-1.4,2.8,13,"#fc6d22");
        windCurl(ctx,2,0,72,74,0,-1.42,2.84,6,"#fffaca");
      } else if (fx.kind==="roots" && !fx.warning) {
        drawRoots(fx);
      } else if (fx.kind==="sleeve" && !fx.warning) {
        ctx.translate(62*Math.cos(fx.angle),62*Math.sin(fx.angle)-48);
        var turn=fx.age/fx.duration;
        var r=32+12*turn;
        oval(ctx,0,0,r,r,"#311244");
        for(var spiral=0;spiral<3;spiral++){
          ctx.beginPath();
          for(var k=0;k<=30;k++){
            var angle=t*5+spiral*2*Math.PI/3+k*.18,rad=4+k*r/43;
            ctx.lineTo(Math.cos(angle)*rad,Math.sin(angle)*rad);
          }
          ctx.strokeStyle="#ad68df";ctx.lineWidth=3;ctx.stroke();
        }
        for(var ring=0;ring<4;ring++) {
          var spin=t*6+ring*Math.PI*.5;
          windCurl(ctx,0,0,r,r,0,spin,2.1,8,"#de94ff");
          windCurl(ctx,0,0,r-9,r-9,0,spin-.6,2,5,"#9044b8");
          windCurl(ctx,0,0,r+3,r+3,0,spin,1.3,3,"#ffe379");
          shard(ctx,r*Math.cos(spin),r*Math.sin(spin),4,5,"#fff2a1");
        }
        if(turn>.82) {
          ctx.globalAlpha=(turn-.82)*5;
          sparkle(0,0,28,"#fff9cd");
        }
      } else if(fx.kind==="waterbolt" || fx.kind==="windLanes" || fx.kind==="rakeCast") {
        var progress=1-fx.warning/fx.warningTotal;
        var water=fx.kind==="waterbolt",wind=fx.kind==="windLanes";
        var ink=water?"#7ceeff":wind?"#ffdc67":"#ffb660";
        ctx.translate(0,-55);
        for(var i=0;i<3;i++){
          var a=t*6+i*2*Math.PI/3;
          windCurl(ctx,0,0,74,25,-.19,a,1.85,5,ink);
          windCurl(ctx,0,-2,74,25,-.19,a,1.5,2,"#fffde2");
        }
        for (var n=0;n<14;n++) {
          var angle=n*2.4+t*2,reach=82-((t*48+n*13)%54);
          ctx.globalAlpha=(.4+.6*progress)*(.5+.5*Math.cos(angle));
          shard(ctx,reach*Math.cos(angle),reach*.73*Math.sin(angle),3,6,ink);
        }
      }
      ctx.restore();
    });
  }

  function drawPixelHealthBar(x, y, width, ratio, color, mob) {
    if (mob && (ratio>=1 || (ratio>.3 && !(state.time<mob.barUntil)))) return;
    var segments = 8, gap = 1, padding = 2;
    // Keep two pixels per segment even for distant enemies, then distribute all remainder pixels.
    var outerWidth = Math.max(27, Math.round(width)), innerWidth = outerWidth - padding * 2;
    var coloredWidth = innerWidth - gap * (segments - 1);
    var left = Math.round(x - outerWidth / 2), top = Math.round(y - 4);
    ratio = Number.isFinite(ratio) ? clamp(ratio, 0, 1) : 0;
    var filled = ratio === 0 ? 0 : Math.ceil(ratio * segments);
    ctx.save(); ctx.fillStyle = "#17131b"; ctx.fillRect(left, top, outerWidth, 9);
    for (var i = 0; i < segments; i++) {
      var start = Math.floor(i * coloredWidth / segments);
      var end = Math.floor((i + 1) * coloredWidth / segments);
      ctx.fillStyle = i < filled ? color : "#3a2d3b";
      ctx.fillRect(left + padding + start + i * gap, top + 2, end - start, 5);
    }
    ctx.restore();
  }

  function drawAnimatedBoss(e) {
    var sx = Math.round(screenX(e.x)), sy = Math.round(screenY(e.y)), scale = depthScale(e.y);
    if (sx < -286 || sx > canvas.width + 286 || sy < -80 || sy > canvas.height + 312) return true;
    ctx.save(); ctx.translate(sx, sy); ctx.scale(scale, scale);
    ctx.fillStyle = "rgba(15,10,18,.35)";
    ctx.beginPath(); ctx.ellipse(0, 1, 47, 12, 0, 0, Math.PI * 2); ctx.fill();
    if(state.sceneArt) (state.sceneArt.guardian || MountainArt.vajra)(ctx,state,e,quietMotion);
    var drawn = BossAnimation.draw(e, ctx, guardianHeight, quietMotion, bossZoom);
    ctx.restore();

    return drawn;
  }
  function drawDetailedMob(e) {
    if (typeof BossAnimation === "undefined") return false;
    var sx = Math.round(screenX(e.x)), sy = Math.round(screenY(e.y)), scale = depthScale(e.y);
    if (sx < -110 || sx > canvas.width + 110 || sy < -20 || sy > canvas.height + 120) return true;
    var height = e.type === "水鬼" ? (state.sceneArt?71:64) : e.atlasKind ? 62 : 58;
    ctx.save(); ctx.translate(sx, sy); ctx.scale(scale, scale);
    ctx.globalAlpha = e.mobDeath ? Math.min(1, (e.deathDuration - e.deathTime) / .2) : 1;
    ctx.fillStyle = e.type === "水鬼" ? "rgba(12,37,48,.35)" : "rgba(20,12,16,.32)";
    ctx.beginPath(); ctx.ellipse(0, 1, e.type === "水鬼" ? 20 : 18, 5, 0, 0, Math.PI * 2); ctx.fill();
    ctx.globalAlpha = 1;
    if(e.type==="水鬼" && !e.mobDeath && state.sceneArt && state.sceneArt.wet(e))GorgeArt.ripple(ctx,state.time+e.animSeed,quietMotion);
    // A thin sunlit edge separates brown fur from the ochre paving.
    if (state.chapter!==2 && state.sceneArt && !e.mobDeath) {
      ctx.shadowColor="#ffcc80aa";ctx.shadowOffsetX=-1;ctx.shadowOffsetY=-1;
    }
    var drawn = BossAnimation.draw(e, ctx, height, quietMotion); ctx.restore();
    if (drawn && !e.mobDeath) drawPixelHealthBar(sx, sy - (height + 5) * scale, 34 * scale, e.hp / e.maxHp, "#75d3a5", e);
    return drawn;
  }
  function drawVillageMob(e) {
    if (typeof BossAnimation === "undefined") return false;
    var sx = Math.round(screenX(e.x)), sy = Math.round(screenY(e.y)), scale = depthScale(e.y);
    ctx.save(); ctx.translate(sx, sy); ctx.scale(scale, scale);
    ctx.fillStyle = "rgba(20,12,16,.32)"; ctx.beginPath(); ctx.ellipse(0, 2, 20, 5, 0, 0, Math.PI * 2); ctx.fill();
    var drawn = BossAnimation.draw(e, ctx, 56, quietMotion); ctx.restore();
    if (drawn && !e.mobDeath) drawPixelHealthBar(sx, sy - 62 * scale, 34 * scale, e.hp / e.maxHp, "#75d3a5", e);
    return drawn;
  }
  function drawEnemy(e) {
    var call=state.eliteCall;
    if(e.boss && call && call.gate && call.owner===e){
      // Reuse each boss's windup pose without starting its normal attack.
      const summoner=Object.assign({},e,{moving:false,cast:{kind:"summon",duration:1.4,remaining:call.gate.left}});
      faceBoss(summoner,call.gate.x-e.x,call.gate.y-e.y);
      drawLocalEnemy(summoner);
      return;
    }
    if(e.ranged && window.EnemyArt){
      EnemyArt.shooter(state,ctx,e,depthScale(e.y),drawPixelHealthBar,quietMotion);
      return;
    }
    if(e.elite && window.EnemyArt){
      EnemyArt.elite(state,ctx,e,depthScale(e.y),drawPixelHealthBar,quietMotion);
      return;
    }
    drawLocalEnemy(e);
  }
  const bossZoom = 1.30, guardianHeight = 165;
  function bossHeight(e) {
    return (state.volume ? state.volume.bossHeight() : guardianHeight) * depthScale(e.y) * bossZoom;
  }
  function drawLocalEnemy(e) {
    if (!e.boss) return drawEnemyBody(e);
    // All chapter renderers use the same foot pivot. Keep hazards in world units.
    const x = Math.round(screenX(e.x)), y = Math.round(screenY(e.y));
    ctx.save();
    ctx.translate(x,y);
    ctx.scale(bossZoom,bossZoom);
    ctx.translate(-x,-y);
    drawEnemyBody(e);
    ctx.restore();
  }
  function drawEnemyBody(e) {
    if (state.volume) return state.volume.actor(e);
    if (!e.boss && (e.atlasKind || e.type === "山鼠妖" || e.type === "水鬼") && drawDetailedMob(e)) return;
    if (e.type === "巡庄野猪妖" && drawVillageMob(e)) return;
    if (e.boss && typeof BossAnimation !== "undefined" && drawAnimatedBoss(e)) return;
    var sx = screenX(e.x), sy = screenY(e.y), sc = depthScale(e.y), walk = Math.floor(state.time * (3.5 + e.speed * 2) + e.animSeed) % 2, bob = e.boss ? walk * .8 : walk * 1.2; if (sx < -120 || sx > canvas.width + 120 || sy < -140 || sy > canvas.height + 140) return; ctx.save(); ctx.translate(sx, sy - bob); ctx.scale(sc * (walk ? .97 : 1.02), sc); ctx.globalAlpha = e.hit > 0 ? .55 : 1; ctx.fillStyle = "rgba(15,10,18,.35)"; ctx.save(); ctx.scale(walk ? .97 : 1.01, 1); ctx.beginPath(); ctx.ellipse(0, e.radius * .82 + bob, e.radius * 1.15, e.radius * .32, 0, 0, Math.PI * 2); ctx.fill(); ctx.restore(); var imageSize = e.boss ? 170 : (e.type === "石甲力士" ? 74 : 60); var monsterImage = e.boss ? (e.chapter === 2 ? waterBossImage : vajraImage) : (e.type === "水鬼" ? waterGhostImage : ratImage); if (monsterImage.complete && monsterImage.naturalWidth) { ctx.drawImage(monsterImage, -imageSize * .5, -imageSize * .68, imageSize, imageSize); } else { ctx.fillStyle = e.boss ? "#9f5c4f" : (e.type === "山鼠妖" ? "#a66e55" : "#4e8d6b"); ctx.beginPath(); ctx.arc(0, 0, e.radius, 0, Math.PI * 2); ctx.fill(); } ctx.restore(); drawPixelHealthBar(sx, sy - imageSize * .68 * sc - 8, e.boss ? 64 : 30 * sc, Math.max(0, e.hp / e.maxHp), e.boss ? "#ef5b42" : "#75d3a5", e.boss ? null : e); }

  function drawBullet(b) {
    if(state.ridge && screenY(b.y)<state.ridge)return;
    if (b.soul) {
      ctx.save();
      (b.trail || []).forEach(function (point, i) {
        ctx.globalAlpha = (i + 1) / 14; ctx.fillStyle = i % 2 ? "#55cbe5" : "#a3f9ed";
        var size = i > 6 ? 5 : 3;
        ctx.fillRect(Math.round(screenX(point.x)) - size / 2, Math.round(screenY(point.y)) - size / 2, size, size);
      });
      var x = Math.round(screenX(b.x)), y = Math.round(screenY(b.y));
      ctx.globalAlpha = .25; ctx.fillStyle = "#60e8dc"; ctx.fillRect(x - 11, y - 7, 22, 14); ctx.fillRect(x - 7, y - 11, 14, 22);
      ctx.globalAlpha = 1; ctx.fillStyle = "#176779"; ctx.fillRect(x - 8, y - 5, 16, 10); ctx.fillRect(x - 5, y - 8, 10, 16);
      ctx.fillStyle = "#68f1df"; ctx.fillRect(x - 6, y - 4, 12, 8); ctx.fillRect(x - 4, y - 6, 8, 12);
      ctx.fillStyle = "#f0ffdd"; ctx.fillRect(x - 2, y - 5, 4, 10); ctx.fillRect(x - 5, y - 2, 10, 4);
      ctx.restore(); return;
    }
    var bx = Math.round(screenX(b.x)), by = Math.round(screenY(b.y));
    var scale = depthScale(b.cast ? b.cast.y : b.y) * (state.sceneArt ? 1.12 : 1);
    if(b.halo || b.wrath){
      BattleUI.orb(ctx,bx,by,b,scale);
      return;
    }
    if(state.honor>=4){
      ctx.save();ctx.translate(bx,by);ctx.scale(scale,scale);
      ctx.rotate(quietMotion ? .7 : state.time*4);
      for(var i=0;i<4;i++){
        ctx.rotate(Math.PI/2);ctx.fillStyle=i%2?"#ffbf52":"#fff6c0";
        ctx.fillRect(-1,7,2,6);ctx.fillRect(-2,8,4,2);
      }
      ctx.restore();
    }
    StaffArt.bead(ctx,bx,by,b,quietMotion,state.time,scale);
  }

  function drawGem(g) {
    var x = Math.round(screenX(g.x)), y = Math.round(screenY(g.y));
    if (x < -15 || y < -15 || x > canvas.width+15 || y > canvas.height+15) return;
    ctx.fillStyle="#10365680"; ctx.fillRect(x-6,y+4,12,3);
    if (!quietMotion) y += Math.round(2*Math.sin(g.x+state.time*4));
    ctx.fillStyle="#255485";ctx.fillRect(x-7,y-9,14,8);ctx.fillRect(x-4,y-13,8,16);
    ctx.fillStyle="#62dcff";ctx.fillRect(x-5,y-8,10,6);ctx.fillRect(x-3,y-11,6,12);
    ctx.fillStyle="#edffff";ctx.fillRect(x-3,y-9,4,5);
  }
  function drawParticle(p) {
    if (p.seal) {
      var fade=p.life/.32;
      ctx.save();ctx.translate(screenX(p.x),screenY(p.y));
      ctx.globalAlpha=fade;ctx.rotate(fade);
      rakeArc(64*(1-fade),0,2*Math.PI,"#ebacff",5);
      for(var n=0;n<8;n++) {
        ctx.rotate(Math.PI/4);shard(ctx,65*(1-fade),0,15*fade,4,"#fff1ab");
      }
      sparkle(0,0,32*fade,"#ffffff");ctx.restore();return;
    }
    if (p.windRadius) {
      var t=1-p.life/.32, r=6+p.windRadius*t*(2-t);
      ctx.save();ctx.translate(Math.round(screenX(p.x)),Math.round(screenY(p.y)));
      for (var i=0;i<3;i++) {
        var a=i*2*Math.PI/3+t*2.5;
        ctx.globalAlpha=1-t;
        windCurl(ctx,0,0,r,r*.7,-.18,a,2.6,7,"#d96922");
        windCurl(ctx,0,-3,r,r*.7,-.18,a,2.4,4,"#fff6b6");
      }
      ctx.restore();
      return;
    }
    ctx.globalAlpha = Math.min(1,Math.max(0,p.life*3)); ctx.fillStyle = p.color;
    ctx.fillRect(Math.round(screenX(p.x)),Math.round(screenY(p.y)),Math.ceil(p.r),Math.ceil(p.r)); ctx.globalAlpha=1;
  }
  function drawFormationHit() {
    var hit = state.formation && state.formation.lastHit;
    if (!hit || quietMotion) return;
    var deathAge = state.bossDefeated && state.bossDeaths[0] ? state.bossDeaths[0].deathTime : 0;
    var t = (state.time + deathAge - hit.time) / .56;
    if (t >= 1) return;
    ctx.save();
    ctx.translate(Math.round(screenX(hit.x)),Math.round(screenY(hit.y)));
    ctx.globalAlpha = 1-t*t;
    if (state.firstMountain) {
      ctx.save();
      ctx.rotate(-.48);
      ctx.translate(0,-Math.round(60*Math.max(0,1-t*6)));
      ctx.fillStyle="#411732";ctx.fillRect(-9,-115,18,124);
      ctx.fillStyle="#cc3425";ctx.fillRect(-6,-112,12,118);
      ctx.fillStyle="#ff8a46";ctx.fillRect(-4,-112,3,118);
      for (const y of [-112,-18]) {
        ctx.fillStyle="#ffae28";ctx.fillRect(-8,y,16,24);
        ctx.fillStyle="#fff4a6";ctx.fillRect(-5,y,4,24);
        ctx.fillStyle="#9b4221";ctx.fillRect(-8,y+11,16,3);
      }
      ctx.restore();
    }
    for (var j=0; j<12; j++) {
      var a = j*Math.PI/6 + t*.45, r = 28+82*t;
      sparkle(Math.cos(a)*r,Math.sin(a)*r,j%3 ? 6 : 13,j%3 ? "#78ffe3" : "#ffedaa");
    }
    ctx.restore();
  }
  function drawPopups() {
    const crowded=state.popups.length>=8;
    const groups=[];
    for(const p of state.popups){
      if(!p.hit)continue;
      if(!crowded){drawPopup(p);continue;}
      const h=p.hit;
      const group=groups.find(g=>Math.abs(g.hit.x-h.x)<76 && Math.abs(g.hit.y-h.y)<48 && Math.abs(g.life-p.life)<.18);
      if(!group)groups.push({...p,total:h.amount});
      else {
        group.total+=h.amount;
        group.text="合计 "+damageText(group.total);
      }
    }
    groups.forEach(drawPopup);
    for(const p of state.popups)if(!p.hit && p.color!=="#ef5b42")drawPopup(p);
    for(const p of state.popups)if(p.color==="#ef5b42")drawPopup(p);
  }
  function drawPopup(p) {
    var x = Math.round(screenX(p.x)), y = Math.round(screenY(p.y));
    ctx.save(); ctx.globalAlpha = Math.min(1,Math.max(0,p.life*3));
    var size = state.sceneArt ? 21 : 18;
    if (p.crit || p.color==="#ef5b42") size = Math.round(size * 4 / 3);
    ctx.font="bold " + size + "px " +'"PingFang SC","Microsoft YaHei","Heiti SC","Songti SC",sans-serif'; ctx.textAlign="center";
    if(state.sceneArt){ctx.lineWidth=4;ctx.strokeStyle="#381524";ctx.strokeText(p.text,x,y);}
    ctx.fillStyle="#28172b"; ctx.fillText(p.text,x+1,y+2); ctx.fillStyle=p.color; ctx.fillText(p.text,x,y); ctx.restore();
  }

  const recruits={
    wukong:["孙悟空","金箍横扫","每秒横扫一圈，对首领造成三倍伤害。","功德满 100 点时，点击「召唤」助战。","#b54223"],
    whiteDragon:["白龙马","踏云疾行","第三章起可骑乘，移动速度提高 10%。","在首页「坐骑」中切换骑乘或步行。","#187871"],
    bajie:["猪八戒","九齿耙击","每秒抡起钉耙，击退身边的小怪。","在首页「护法」中选择八戒出战。","#a55526"],
    shaseng:["沙悟净","护身杖阵","每秒挥杖，助战期间师父受到的伤害减半。","在首页「护法」中选择悟净出战。","#385688"]
  };
  function joinScene(c,ink) {
    const light=c.createRadialGradient(160,98,21,160,98,173);
    light.addColorStop(0,"#ffe39a");light.addColorStop(.48,ink);light.addColorStop(1,"#291826");
    c.fillStyle=light;c.fillRect(0,0,320,194);
    c.save();c.translate(160,94);
    for(let i=0;i<32;i++){
      c.rotate(Math.PI/16);
      c.fillStyle=i%2?"#ffdc781a":"#ffed9b10";
      c.beginPath();c.moveTo(0,0);c.lineTo(184,-10);c.lineTo(184,10);c.fill();
    }
    for(const r of [78,83]){
      c.beginPath();c.arc(0,0,r,0,Math.PI*2);
      c.strokeStyle=r===78?"#fff2af":"#ffdd8866";c.lineWidth=r===78?2:1;c.stroke();
    }
    for(let i=0;i<24;i++){
      c.rotate(Math.PI/12);
      shard(c,83,0,i%3?3:7,i%3?2:4,"#ffe593");
    }
    c.restore();
    // Distant stepped peaks, low wisps and a gold-edged cloud beneath the feet.
    for(let i=0;i<3;i++){
      c.fillStyle=["#48203c4d","#32182c80","#281725"][i];
      for(let x=0;x<320;x+=4){
        const y=2*Math.round(65+i*13-Math.abs(x-160)*.16+6*Math.sin(x*.08+i)+3*Math.sin(x*.21));
        c.fillRect(x,y,4,194-y);
      }
    }
    for(let i=0;i<25;i++){
      const x=(i*137)%310,y=(i*59)%115+20;
      if(Math.abs(x-160)<62)continue;
      shard(c,x,y,2,i%3?3:7,"#ffedaa");
      if(i%3===0)shard(c,x,y,6,2,"#fff7cd");
    }
    for(let i=0;i<2;i++){
      c.save();if(i){c.translate(320,0);c.scale(-1,1);}
      for(let j=0;j<3;j++){
        c.save();c.translate(j*22-14,108+j*33+i*7);
        c.fillStyle="#ffd58391";
        c.fillRect(0,0,61,3);c.fillRect(36,-6,42,2);c.fillRect(14,6,31,2);
        c.restore();
      }
      c.restore();
    }
    oval(c,160,165,93,15,"#ffc05d");oval(c,160,164,91,14,"#873c27");
    oval(c,160,164,79,10,"#ffcf74");oval(c,160,164,74,9,"#ffad48");
    oval(c,160,164,49,6,"#6a2b2d");
  }
  function welcome(key) {
    const box=$("arrival"),horse=key==="whiteDragon";
    const [name,skill,gift,how,ink]=recruits[key];
    $("joinKind").textContent=horse?"坐骑解锁":"护法入队";
    $("joinName").textContent=name;
    $("joinSkill").textContent=skill;
    $("joinGift").textContent=gift;
    $("joinHow").textContent=how;
    if(!box.showModal)return;
    box.showModal();
    const c=$("joinArt").getContext("2d");
    if(!c?.createRadialGradient)return;
    const active=()=>box.open && $("joinName").textContent===name;
    // Keep the 320×194 stage in logical units, with two pixels per unit for the portrait.
    c.setTransform(2,0,0,2,0,0);
    joinScene(c,ink);
    c.imageSmoothingEnabled=false;
    if(horse){
      const card=document.createElement("canvas");
      card.width=132;card.height=78;
      DragonHorse.passPortrait(card,0,()=>active()&&c.drawImage(card,36,22,264,156));
    }else{
      const data=BOSS_ATLAS_DATA["ally-"+key];
      // Web sheets are full size. The mini tool packs the same poses separately
      // before shrinking battle frames, so faces and weapons retain their detail.
      function paint(src,f){
        const image=new Image();
        image.onload=()=>{
          if(!active())return;
          const w=Math.round(137*f.w/f.h);
          c.drawImage(image,f.x,f.y,f.w,f.h,160-w/2,27,w,137);
        };
        if(src!==data.src)image.onerror=()=>{if(active())paint(data.src,data.frames[0])};
        image.src=src;
      }
      if(data.portrait)paint(data.portrait.src,data.portrait);
      else paint(data.src,data.frames[0]);
    }
  }
  $("joinContinue").addEventListener("click",()=>$("arrival").close());
  $("arrival").addEventListener("close",()=>$("resultScroll").focus?.({preventScroll:true}));

  function defeatReport() {
    const hits=state.recentHits;
    if(!hits?.length)return "";
    const last=hits[hits.length-1], totals=new Map();
    let top=last.name;
    for(const hit of hits){
      totals.set(hit.name,(totals.get(hit.name)||0)+hit.loss);
      if(totals.get(hit.name)>(totals.get(top)||0))top=hit.name;
    }
    const tactics={
      shot:"看到蓝色瞄准线，横移一步避开妖弹，再靠近蓝血条射手。",
      melee:state.sandFerry?"过桥前先清桥头，贴岸受围时沿桥面踏云脱身。":"别等小怪合围，朝空地踏云，再回头清掉追兵。",
      boss:"首领抬手时向侧面拉开，别停在它脚下。",
      elite:"金色血条的精英蓄力时，横向离开预警，等最后一段落下再回来。",
      slam:"撼地落下前用踏云步挡住冲击，成功可反击。",
      charge:"等冲锋路线锁定后向两侧踏云，别顺着冲锋方向跑。",
      waterbolt:"迎着水弹间的空隙走，贴近首领时用踏云步穿过弹幕。",
      whirlpool:"离开脚下的水圈，等涡流消散再折返。",
      rakeCast:"飞耙出手后横移，别沿着红线后退。",
      rakeSweep:"先贴近猪刚鬣，再向他身后踏云，避开正面横扫。",
      windLanes:"移到两条风道之间，等风刃飞过去再追击。",
      tornado:"两股龙卷会追人。沿场地外侧走，别绕回原位。",
      sandPool:state.sandFerry?"沿桥撤出沙圈，看到青色箭头就顺着走，别急着折返。":"沙圈锁定后沿桥撤出，等涡池消散再折返。",
      sleeve:"趁吸力还弱，向扇形侧面踏云，避开最后一击。",
      roots:"地刺会依次冒出。垂直于地刺连线移动，别沿线跑。",
      sandSweep:"横扫锁定后向沙悟净身后踏云，避开正面扇形。"
    };
    const advice=tactics[last.group] || (last.hint ? last.hint+"。" : "看准预警落下的时机，用踏云步避开伤害。");
    const priorities=last.group==="melee"?["guard","power","health"]:last.group==="shot"?["stride","reach","health"]:["dash","stride","health"];
    let training="";
    for(const id of priorities){
      const item=trainings.find(t=>t.id===id),level=trainingLevel(item);
      if(level>=item.max)continue;
      const cost=trainingCost(item,level);
      if(cost<=meta.coins){training="可修行 · "+item.name+" Lv."+(level+1)+"（"+cost+" 金币）";break;}
    }
    return '<strong>致命一击 · '+last.name+'　−'+Math.round(last.damage)+'</strong>'+
      (hits.length>1?'<span>最后 8 秒内受击 '+hits.length+' 次，'+top+' 造成的气血损失最多（'+Math.round(totals.get(top))+'）</span>':'')+
      '<p>'+advice+'</p>'+(training?'<small>'+training+'</small>':'');
  }
  function endRun(win) {
    if (!state || !state.running) return;
    clearMotion();
    if (state.coinFlight) state.coinFlight.clear();
    $("toast").classList.remove("show"); state.running = false; cancelAnimationFrame(raf);
    const key=clearKey(state.chapter);
    const joined=win && !state.hard && !state.practice && recruits[key] && !meta[key];
    settleCoins(win);
    const ownedBefore=win && window.DragonHorse && DragonHorse.skins.map(s=>DragonHorse.owns(meta,s.id));
    var newer = extraChapters[state.chapter];
    var firstSky=win && state.rank>meta.sky[state.chapter-1];
    if(win && state.rank)meta.sky[state.chapter-1]=Math.max(state.rank,meta.sky[state.chapter-1]);
    if (win && state.hard) meta.hardClears |= 1 << (state.chapter-1);
    else if (win) meta[clearKey(state.chapter)] = true;
    journeyNeedsFocus = true; saveMeta(); hide(game); show(result);
    if (state.chapter>=7) result.style.background = "linear-gradient(#130f27a1,#130f27a1),url(./assets/pixel/"+newer.key+"-bg.webp) center / cover no-repeat";
    else result.style.background = "";
    $("resultStamp").textContent = win ? (state.chapter === 6 ? "化解误会" : "功德圆满") : "暂退一步";
    $("resultTitle").textContent = win ? (newer ? newer.ending : state.chapter === 3 ? "猪八戒，归队。" : state.chapter === 2 ? "白龙出水，加入取经。" : "孙悟空，归队。") : (newer ? newer.name : state.chapter === 3 ? "高老庄" : state.chapter === 2 ? "鹰愁涧" : "五行山") + "还没打穿。";
    $("resultCopy").textContent = win ? (newer ? newer.story : state.chapter === 3 ? "猪刚鬣收起九齿钉耙，拜入唐僧门下。猪八戒已解锁，可在首页选择助战护法。" : state.chapter === 2 ? "水府妖将败退，白龙现出真身，化作白龙马随唐僧西行。高老庄已开放。" : "唐僧揭下金字，悟空从山中一跃而出。悟空说：‘师父，您这拳脚比经文先到。’") : "别急着念经，先把气血和技能构筑再练一轮。";
    const report=win || state.practice ? "" : defeatReport();
    $("defeatReport").innerHTML=report;
    $("defeatReport").hidden=!report;
    if (report) $("resultCopy").textContent="本局金币已保留。";
    if (!report && !win && state.firstMountain) {
      if (state.time>=30 && state.flowers<2)
        $("resultCopy").textContent="下次追着金莲走，靠近就能收全场经验，每朵还加 15% 攻击。";
      else if (state.bossSpawned && !state.counters)
        $("resultCopy").textContent="撼地落下前向圈内踏云，无敌时挡下这一击，可反击 1500 点。";
      else if (state.bossSpawned)
        $("resultCopy").textContent="首领战满 1 分钟后，试着边躲边清怪。每降伏 12 只，悟空就帮你破阵一次。";
      else $("resultCopy").textContent="别等鼠群合围。朝空地用踏云步冲出去，能避开 1 秒伤害。";
    }
    var landmark = $("chapter"+state.chapter+"Node");
    if (landmark.querySelector) {
      const icon = landmark.querySelector("img");
      $("resultArt").src = icon.src || icon.dataset.src;
      $("resultArt").className = state.chapter >= 10 ? "isle-" + state.chapter : "";
    }
    if(state.chapter===1 && win && window.MountainArt){
      $("resultArt").src="./assets/pixel/runtime/sun-wukong.webp";
      $("resultArt").className="rescued";
    }
    if (win && newer && newer.relic) $("resultCopy").textContent += "　已收藏 · "+newer.relic;
    if (state.hard) {
      $("resultTitle").textContent = chapterName(state.chapter) + (win ? " · 困难通关" : " · 挑战未成");
      $("resultCopy").textContent = win ? "首领已降伏，额外获得 "+state.coins.hard+" 枚因果金币。" : "本局所得金币已保留。通关困难可额外获得 80% 金币。";
      if(state.rank){
        var mode=state.challenge.config;
        $("resultTitle").textContent=chapterName(state.chapter)+" · "+mode.name;
        $("resultStamp").textContent=win?"渡劫成功":"渡劫未成";
        $("resultCopy").textContent=win?"天劫奖励 +"+state.coins.hard+" 金币。":"本局金币已保留，重试保留劫难。";
        if(firstSky)$("resultCopy").textContent+=" 获得"+skyReward(state.chapter,state.rank)+"。"+(skyComplete()?"十八关圆满，解锁旃檀功德佛，获得专属称号「渡劫成圣」！":"");
      }
      $("resultCopy").textContent += "　本局劫难 · "+state.challenge.names;
    } else if (win) $("resultCopy").textContent += "　本章困难模式已开放。";
    if(state.tryRide)$("resultCopy").textContent+="　"+state.mount.name+"试骑结束，已恢复原出战设置。";
    if(ownedBefore) for(const s of DragonHorse.skins){
      if(!ownedBefore[s.id] && DragonHorse.owns(meta,s.id))
        $("resultCopy").textContent+="　解锁坐骑 · "+s.name+(s.id===0?"，第三关起骑乘，移速 +10%。":"，可在首页「坐骑」中装备。");
    }
    $("resultChapter").textContent = state.rank ? "十八关圆满进度 · "+meta.sky.filter(function(n){return n===5;}).length+" / 18" : $("chapterLabel").textContent;
    $("summary").textContent = formatTime(state.time)+" · Lv."+state.player.level+" · 降妖 "+state.kills+" · 金莲 "+state.flowers+" · 反击 "+state.counters+
      (state.formation && state.formation.hits ? " · 破阵 "+state.formation.hits+" 次" : "");
    $("resultLinks").innerHTML = skillLinks(state.player, true);
    $("resultBuild").innerHTML = learnedSkillGroups(state.player, "result");
    globalThis.TangAudio?.setScene(null);
    globalThis.TangAudio?.play(win ? "win" : "loss");
    $("resultCoins").textContent = state.runCoins; $("resultTotalCoins").textContent = meta.coins;
    var hasNext = win && !state.rank && state.chapter<lastChapter && (!state.hard || meta[clearKey(state.chapter+1)]);
    var ascend=win && state.hard && state.rank<5 ? '<button class="primary-btn" data-action="ascend">挑战'+skyNames[state.rank+1]+'天劫</button>' : '';
    $("resultActions").innerHTML = ascend + (hasNext ? '<button class="primary-btn" data-action="next">' + (state.hard ? "下一章·困难" : "前往下一章") + '</button>' : '') + '<button class="primary-btn" data-action="again">' + (win ? "重游本章" : "再闯一次") + '</button><button class="ghost-btn" data-action="menu">返回首页</button><button class="ghost-btn" data-action="share">分享战绩</button>';
    resultScroll.scrollTop = 0;
    updateResultHint();
    if(joined)welcome(key);
  }

  function shareResult() {
    var text = "我在《西游·唐武僧》" + $("chapterLabel").textContent + "，" + $("summary").textContent + "。"+$("resultStamp").textContent+"！";
    var api = window.xhs && window.xhs.miniTool;
    if (api && typeof api.share === "function") api.share({type:"card"});
    else if (navigator.share) navigator.share({text:text}).catch(function(e){if(e.name!=="AbortError") alert(text);});
    else alert(text);
  }
})();
