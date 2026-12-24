// All levels and prices come from the game. Keep the same buttons when upgrading
// so the scroll position and keyboard focus stay on the selected row.
window.TrainingUI = (function () {
  "use strict";
  var art = {
    power:"fist",haste:"beads",crit:"rage",magic:"sutra",
    health:"robe",guard:"guard",stride:"step",spring:"blast",dash:"cool",
    reach:"pickup",xp:"sutra",merit:"blast",refresh:"cool",luck:"beads",
    revive:"blast",opening:"sutra",four:"guard",double:"beads",blessing:"robe",
    summonLevel:"cool",allyPower:"staff",allyGuard:"guard"
  };
  var specials = {
    revive:"每局首次受到致命伤时，恢复 30% 最大气血，无敌 1.5 秒。",
    opening:"每局开场额外选一次技能，不消耗修为。",
    four:"升级时从 3 选 1 变为 4 选 1。",
    double:"击败精英时，20% 概率获得双倍金币。",
    blessing:"每击败一只精英，恢复 10% 最大气血。"
  };
  function benefit(item,n) {
    function change(label,base,step,unit) {
      function format(level) { return Number((base + level * step).toFixed(2)) + (unit || ""); }
      return label + " " + format(n) + (n < item.max ? " → <em>" + format(n+1) + "</em>" : "");
    }
    switch(item.id) {
      case "power":return change("初始攻击力",20,1);
      case "haste":return change("普攻速度加成",0,2,"%");
      case "crit":return change("双倍伤害概率",0,1,"%");
      case "magic":return change("技能伤害加成",0,2,"%");
      case "health":return change("初始气血",100,5);
      case "guard":return change("受到伤害降低",0,1,"%");
      case "stride":return change("移速加成",0,2,"%");
      case "spring":return change("每 5 秒恢复",0,1," 气血");
      case "dash":return change("踏云步冷却",4,-.2," 秒");
      case "reach":return change("拾取范围加成",0,10,"%");
      case "xp":return change("修为加成",0,3,"%");
      case "merit":return change("功德加成",0,5,"%");
      case "refresh":return change("每局刷新",2,1," 次");
      case "luck":return change("幸运",0,1)+" · 提升品质与掉率";
      case "summonLevel":return change("助战时长",5,.5," 秒");
      case "allyPower":return change("护法伤害加成",0,5,"%");
      case "allyGuard":return change("助战时唐僧减伤",0,3,"%");
      default:return specials[item.id];
    }
  }
  function create(items, shop) {
    function el(id){ return document.getElementById(id); }
    var tabs = el("trainingTabs"), list = el("trainingList"), reset = el("trainingReset");
    var school = "attack", quote = 0;
    var info = {
      attack:"唐僧普攻和技能暴击时伤害翻倍",
      survival:"减伤效果按剩余伤害依次计算",
      support:"幸运同时影响技能品质和金币掉率",
      special:"每项只需购买一次"
    };
    function row(item) {
      var id = item.id, special = !!item.price;
      var buttonId = id === "luck" ? "luckUpgradeBtn" : id === "summonLevel" ? "summonUpgradeBtn" : "buy-"+id;
      var levelId = id === "luck" ? "luckLevel" : id === "summonLevel" ? "summonTrainingLevel" : "level-"+id;
      var labelId = id === "summonLevel" ? "summonDurationInfo" : "effect-"+id;
      return '<article class="training-row" data-item="'+id+'">' +
        '<i class="pixel-icon icon-'+art[id]+'" aria-hidden="true"></i>' +
        '<div class="training-copy"><strong>'+item.name+'</strong><small id="'+levelId+'"></small>' +
        '<div id="'+labelId+'"></div>' +
        (special ? "" : '<div class="rank-track"><i></i></div>')+'</div>' +
        '<button class="training-buy" id="'+buttonId+'" data-buy="'+id+'"></button></article>';
    }
    function group(key) {
      return items.filter(function (item){return item.group===key;}).map(row).join("");
    }
    var keys = Object.keys(info);
    list.innerHTML = keys.map(function(key){
      var luck = key==="support" ? '<aside class="training-rates"><div id="luckRates" class="luck-rates"></div>' +
        '<p class="coin-rate"><i class="coin-icon"></i> 小怪掉落 5 金币的概率 <b id="luckCoinRate"></b></p></aside>' : "";
      return '<section data-list="'+key+'">'+group(key)+luck+'</section>';
    }).join("");
    el("allyTraining").innerHTML=group("ally");
    var rows = items.map(function (item){
      var node = el("camp").querySelector('[data-item="'+item.id+'"]');
      return {item:item,button:node.querySelector("button"),level:node.querySelector("small"),
        text:node.querySelector(".training-copy>div"),bar:node.querySelector(".rank-track i")};
    });
    function select(key) {
      school = key;
      tabs.querySelectorAll("button").forEach(function(b){
        b.setAttribute("aria-pressed",String(b.dataset.school===key));
      });
      list.querySelectorAll("section").forEach(function(section){
        section.classList.toggle("hidden",section.dataset.list!==key);
      });
      el("trainingHint").textContent=info[key];
      list.scrollTop=0;
    }
    tabs.addEventListener("click",function(e){
      var button=e.target.closest("[data-school]");
      if(button)select(button.dataset.school);
    });
    // Keep the choices inside the scrolling panel, including at browser zoom.
    const picker=el("companionPicker"), trigger=el("companionSelect"), listbox=el("companionOptions");
    const options=Array.from(listbox.children), panel=el("allyPanel");
    let beforeOpen=0,afterOpen=0;
    function collapse(refocus){
      const restore=refocus && !listbox.hidden && panel.scrollTop===afterOpen;
      listbox.hidden=true;
      trigger.setAttribute("aria-expanded","false");
      if(restore)panel.scrollTop=beforeOpen;
      if(refocus)trigger.focus({preventScroll:true});
    }
    function expand(){
      if(trigger.disabled)return;
      beforeOpen=panel.scrollTop;
      listbox.hidden=false;
      trigger.setAttribute("aria-expanded","true");
      const box=panel.getBoundingClientRect(),bounds=picker.getBoundingClientRect();
      if(bounds.bottom>box.bottom || bounds.top<box.top){
        const room=Math.max(0,box.height-bounds.height);
        panel.scrollTop+=bounds.top-box.top-Math.max(0,room-72);
      }
      afterOpen=panel.scrollTop;
      listbox.querySelector('[aria-selected=true]').focus({preventScroll:true});
    }
    trigger.addEventListener("click",()=>listbox.hidden?expand():collapse(true));
    listbox.addEventListener("click",function(e){
      const item=e.target.closest('[role=option]');
      if(!item || item.hidden)return;
      collapse(true);
      shop.equip(item.dataset.hero);
    });
    picker.addEventListener("keydown",function(e){
      if(e.key==="Escape" && !listbox.hidden){
        e.preventDefault();e.stopPropagation();collapse(true);return;
      }
      if(!["ArrowDown","ArrowUp","Home","End"].includes(e.key))return;
      e.preventDefault();
      if(listbox.hidden){expand();return;}
      const choices=options.filter(b=>!b.hidden), i=choices.indexOf(document.activeElement);
      const n=e.key==="Home"?0:e.key==="End"?choices.length-1:i+(e.key==="ArrowDown"?1:-1);
      choices[(n+choices.length)%choices.length].focus();
    });
    document.addEventListener("click",function(e){
      if(!listbox.hidden && !picker.contains(e.target))collapse(false);
    });
    picker.addEventListener("focusout",function(e){
      if(e.relatedTarget && !picker.contains(e.relatedTarget))collapse(false);
    });
    function render(meta) {
      const coins=meta.coins;
      const kind=meta.companion || "wukong";
      for(const b of options){
        b.hidden=!meta.wukong || !meta[b.dataset.hero];
        b.setAttribute("aria-selected",String(!b.hidden && b.dataset.hero===kind));
      }
      const choice=listbox.querySelector('[aria-selected=true]');
      trigger.textContent=choice?choice.textContent:"通关五行山解锁";
      trigger.disabled=!choice;
      el("companionPortrait").dataset.hero=choice?kind:"wukong";
      rows.forEach(function(r){
        var item=r.item, n=shop.level(item), full=n===item.max, price=full?0:shop.cost(item,n);
        r.level.textContent=item.price ? (full?"已习得":"永久") : n+" / "+item.max;
        r.text.innerHTML=benefit(item,n);
        if(r.bar) {
          r.bar.style.width=(100*n/item.max)+"%";
          r.bar.parentElement.style.setProperty("--ranks",Math.min(20,item.max));
        }
        var label=item.price?"习得":"升级";
        var status=item.price?"已习得":"已满级";
        r.button.disabled=full || coins<price;
        r.button.classList.toggle("complete",full);
        r.button.innerHTML=full?status:'<i class="coin-icon" aria-hidden="true"></i>'+price;
        r.button.setAttribute("aria-label", item.name+" · "+(full?status:label+"需 "+price+" 金币"));
        r.button.title=full?status:coins<price?"还差 "+(price-coins)+" 金币":label+item.name;
      });
      el("resetBtn").disabled=!shop.refund().spent;
    }
    el("camp").addEventListener("click",function(e){
      var button=e.target.closest("button[data-buy]");
      if(button && !button.disabled && shop.buy(button.dataset.buy)){
        if(button.animate && !window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
          button.closest("article").animate([{backgroundColor:"#935832"},{backgroundColor:"transparent"}],{duration:380});
        }
      }
    });
    el("resetBtn").addEventListener("click",function(){
      var result=shop.refund();
      if (!result.spent) return;
      quote=result.spent;
      el("resetSpent").textContent=quote+" 金币";
      el("resetFee").textContent="−"+result.fee;
      el("resetRefund").textContent="+"+result.refund+" 金币";
      reset.showModal();
    });
    el("cancelReset").addEventListener("click",function(){reset.close();});
    el("confirmReset").addEventListener("click",function(){
      if (!reset.open) return;
      reset.close();
      shop.reset(quote);
      quote=0;
    });
    return {render:render,open:function(key){
      if(key==="train")select(school);
      if(key==="ally"){collapse(false);el("allyPanel").scrollTop=0;}
    }};
  }
  return {create:create};
})();
