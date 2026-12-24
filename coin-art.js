// Only the HUD display waits for the animation. The run already owns the drop.
window.CoinArt = (function () {
  "use strict";
  function create(game, canvas, counter, chime) {
    var layer = document.createElement("div");
    layer.className = "coin-flight";
    layer.setAttribute("aria-hidden", "true");
    game.appendChild(layer);
    var flights = [], pending = 0, soundDelay = 0, flash = 0;
    var icon = counter.previousElementSibling;

    function drop(x, y, amount, kind) {
      var count = kind === "boss" ? 20 : kind === "elite" ? 6 : 1;
      var start = canvas.getBoundingClientRect(), box = layer.getBoundingClientRect();
      if (!box.width || !start.width) return;
      var left = start.left - box.left + start.width * x / canvas.width;
      var top = start.top - box.top + start.height * y / canvas.height;
      // Offscreen chain kills enter from the closest edge.
      left = Math.max(10, Math.min(box.width - 10, left));
      top = Math.max(start.top - box.top + 20, Math.min(start.bottom - box.top - 10, top));
      while (flights.length + count > 48) {
        var old = flights.shift();
        old.el.remove();
        pending -= old.value;
      }
      for (var i = 0; i < count; i++) {
        var el = document.createElement("i");
        el.className = "coin-icon";
        layer.appendChild(el);
        var fan = count === 1 ? 0 : (i / (count - 1) - .5) * 2;
        var energy = 1 - .45 * Math.abs(fan) - .12 * (i % 3);
        var value = Math.floor(amount / count) + (i < amount % count ? 1 : 0);
        flights.push({ el:el, value:value, x:left / box.width, y:top / box.height,
          age:0, spread:fan * (kind === "boss" ? 86 : 35),
          lift:energy * (kind === "boss" ? 92 : 36),
          rise: .22 + (i % 5) * .048, duration: .46 + (i % 4) * .04 });
        el.style.transform = "translate(" + left + "px," + top + "px)";
      }
      pending += amount;
    }
    function update(dt) {
      soundDelay -= dt;
      if (flash > 0) {
        flash -= dt;
        if (flash <= 0) counter.style.textShadow = "";
      }
      if (!flights.length) return;
      var box = layer.getBoundingClientRect(), target = icon.getBoundingClientRect();
      if (!target.width) target = counter.getBoundingClientRect();
      var endX = target.left - box.left + target.width / 2;
      var endY = target.top - box.top + target.height / 2;
      for (var i = flights.length - 1; i >= 0; i--) {
        var f = flights[i];
        f.age += dt;
        var rise = Math.min(1, f.age / f.rise);
        var t = Math.max(0, (f.age - f.rise) / f.duration);
        if (t >= 1) {
          f.el.remove();
          flights.splice(i, 1);
          pending -= f.value;
          if (soundDelay <= 0) {
            chime([1175,1568], .105, .023);
            soundDelay = .15;
          }
          flash = .15;
          counter.style.textShadow = "0 0 8px #fff6a3, 0 0 3px #ffb126";
          continue;
        }
        var x = f.x * box.width + f.spread * rise;
        var y = f.y * box.height - f.lift * rise * (2.45 - 1.45 * rise);
        var progress = t * t;
        x += (endX - x) * progress + Math.sin(Math.PI * t) * (x < endX ? -22 : 22);
        y += (endY - y) * progress - 35 * t * (1 - t);
        var size = 1.12 - .4 * progress, spin = .28 + .72 * Math.abs(Math.cos(f.age * 13));
        f.el.style.transform = "translate(" + x + "px," + y + "px) scale(" + size * spin + "," + size + ")";
      }
    }
    function clear() {
      layer.remove();
      flights.length = pending = 0;
      counter.style.textShadow = "";
    }
    return { drop:drop, update:update, clear:clear, get pending() { return pending; } };
  }
  return { create:create };
})();
