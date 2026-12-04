/* Большая анимация на заднем фоне всех страниц. У каждого раздела своя сцена.
   Рисует на отдельном <canvas>, клики не перехватывает. Остальные скрипты не трогает. */
(function () {
  "use strict";

  const canvas = document.createElement("canvas");
  canvas.id = "fx";
  canvas.setAttribute("aria-hidden", "true");
  document.body.insertBefore(canvas, document.body.firstChild);
  const ctx = canvas.getContext("2d");
  const still = window.matchMedia && matchMedia("(prefers-reduced-motion:reduce)").matches;

  let W = 0, H = 0, light = false, scene = null, name = "", frame = 0, last = 0, time = 0;
  let items = [], extra = [];
  const mouse = { x: -999, y: -999 };

  function rnd(a, b) { return a + Math.random() * (b - a); }
  function pick(a) { return a[Math.floor(Math.random() * a.length)]; }
  function many(n, make) { return Array.from({ length: Math.round(n * Math.max(0.45, Math.min(1.4, W / 1200))) }, make); }
  function color(hue, alpha) { return "hsla(" + hue + ",95%," + (light ? 48 : 66) + "%," + alpha + ")"; }

  function glow(x, y, r, hue, alpha) {
    const g = ctx.createRadialGradient(x, y, 0, x, y, r);
    g.addColorStop(0, color(hue, alpha));
    g.addColorStop(1, color(hue, 0));
    ctx.fillStyle = g;
    ctx.fillRect(x - r, y - r, r * 2, r * 2);
  }

  function streak(x1, y1, x2, y2, hue, width) {
    const g = ctx.createLinearGradient(x1, y1, x2, y2);
    g.addColorStop(0, color(hue, 0));
    g.addColorStop(1, color(hue, 0.9));
    ctx.strokeStyle = g;
    ctx.lineWidth = width;
    ctx.lineCap = "round";
    ctx.beginPath(); ctx.moveTo(x1, y1); ctx.lineTo(x2, y2); ctx.stroke();
  }

  /* ---------- сцены: init создаёт частицы, draw рисует кадр (d — сколько кадров прошло) ---------- */

  /* Падающие кометы и мерцающие звёзды */
  function comets(hue) {
    function comet() { return { x: rnd(0, W * 1.4), y: rnd(-H, 0), v: rnd(5, 11), l: rnd(90, 220), h: hue + rnd(-30, 60) }; }
    return {
      init: function () { items = many(9, comet); extra = many(110, function () { return { x: rnd(0, W), y: rnd(0, H), r: rnd(0.5, 1.8), p: rnd(0, 6) }; }); },
      draw: function (d) {
        extra.forEach(function (s) {
          ctx.fillStyle = color(hue, 0.25 + 0.55 * Math.abs(Math.sin(time * 0.03 + s.p)));
          ctx.beginPath(); ctx.arc(s.x, s.y, s.r, 0, 6.2832); ctx.fill();
        });
        items.forEach(function (c, i) {
          c.x -= c.v * 0.7 * d; c.y += c.v * 0.7 * d;
          streak(c.x + c.l * 0.7, c.y - c.l * 0.7, c.x, c.y, c.h, 2.4);
          glow(c.x, c.y, 18, c.h, 0.8);
          if (c.y > H + 200 || c.x < -200) items[i] = comet();
        });
      }
    };
  }

  /* Полёт сквозь звёзды из центра экрана */
  function warp(hue) {
    function star() { return { a: rnd(0, 6.2832), r: rnd(5, Math.max(W, H) * 0.7), v: rnd(0.008, 0.024), h: hue + rnd(-40, 70) }; }
    return {
      init: function () { items = many(170, star); },
      draw: function (d) {
        glow(W / 2, H / 2, Math.min(W, H) * 0.45, hue, 0.2);
        items.forEach(function (s, i) {
          const old = s.r;
          s.r += s.r * s.v * d + 0.3;
          const cx = Math.cos(s.a), cy = Math.sin(s.a);
          streak(W / 2 + cx * old * 0.88, H / 2 + cy * old * 0.88, W / 2 + cx * s.r, H / 2 + cy * s.r, s.h, Math.min(3, 0.5 + s.r / 320));
          if (s.r > Math.max(W, H) * 0.8) { items[i] = star(); items[i].r = rnd(5, 60); }
        });
      }
    };
  }

  /* Дождь из символов раздела */
  function rain(words, hue) {
    function drop() { return { x: rnd(0, W), y: rnd(-H, H), v: rnd(1.2, 4), s: rnd(12, 22), t: Array.from({ length: 7 }, function () { return pick(words); }) }; }
    return {
      init: function () { items = many(42, drop); },
      draw: function (d) {
        items.forEach(function (p, i) {
          p.y += p.v * d;
          if (Math.random() < 0.02) p.t[Math.floor(rnd(0, 7))] = pick(words);
          ctx.font = "700 " + p.s + "px Consolas,monospace";
          p.t.forEach(function (word, k) {
            ctx.fillStyle = color(hue + k * 7, (1 - k / 7) * 0.7);
            ctx.fillText(word, p.x, p.y - k * p.s * 1.25);
          });
          if (p.y - 9 * p.s > H) { items[i] = drop(); items[i].y = rnd(-200, 0); }
        });
      }
    };
  }

  /* Северное сияние: переливающиеся ленты */
  function aurora(hue) {
    return {
      init: function () { items = [0, 1, 2, 3, 4]; extra = many(60, function () { return { x: rnd(0, W), y: rnd(0, H), v: rnd(0.2, 0.9) }; }); },
      draw: function (d) {
        items.forEach(function (k) {
          const h = hue + k * 38 + Math.sin(time * 0.006) * 40, base = H * (0.22 + k * 0.16);
          ctx.beginPath();
          ctx.moveTo(0, H);
          for (let x = 0; x <= W + 24; x += 24) {
            ctx.lineTo(x, base + Math.sin(x * 0.004 + time * 0.018 + k) * 70 + Math.sin(x * 0.011 - time * 0.011 + k * 2) * 34);
          }
          ctx.lineTo(W, H);
          const g = ctx.createLinearGradient(0, base - 100, 0, base + 220);
          g.addColorStop(0, color(h, 0.27)); g.addColorStop(1, color(h, 0));
          ctx.fillStyle = g; ctx.fill();
          ctx.strokeStyle = color(h, 0.35); ctx.lineWidth = 1.5; ctx.stroke();
        });
        extra.forEach(function (s) {
          s.y -= s.v * d; if (s.y < 0) s.y = H;
          ctx.fillStyle = color(hue + 60, 0.6); ctx.fillRect(s.x, s.y, 2, 2);
        });
      }
    };
  }

  /* Салюты */
  function fireworks() {
    let wait = 0;
    function boom(x, y) {
      const h = rnd(0, 360);
      for (let i = 0; i < 70; i++) {
        const a = rnd(0, 6.2832), v = rnd(0.6, 5);
        items.push({ x: x, y: y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, life: 1, h: h + rnd(-20, 20) });
      }
    }
    return {
      init: function () { items = []; boom(W * 0.2, H * 0.3); boom(W * 0.8, H * 0.4); },
      draw: function (d) {
        wait -= d;
        if (wait <= 0) { boom(rnd(W * 0.05, W * 0.95), rnd(H * 0.08, H * 0.7)); wait = rnd(30, 70); }
        items = items.filter(function (p) {
          p.vx *= 0.975; p.vy = p.vy * 0.975 + 0.04 * d;
          p.x += p.vx * d; p.y += p.vy * d; p.life -= 0.011 * d;
          if (p.life <= 0) return false;
          streak(p.x - p.vx * 5, p.y - p.vy * 5, p.x, p.y, p.h, 2.2 * p.life);
          return true;
        });
      }
    };
  }

  /* Светящиеся шары или искры, плывущие вверх; от курсора разлетаются */
  function orbs(hueFrom, hueTo, size) {
    return {
      init: function () { items = many(size > 30 ? 28 : 100, function () { return { x: rnd(0, W), y: rnd(0, H), r: rnd(size * 0.35, size), v: rnd(0.3, 1.4), p: rnd(0, 6), h: rnd(hueFrom, hueTo) }; }); },
      draw: function (d) {
        items.forEach(function (o) {
          o.y -= o.v * d; o.x += Math.sin(time * 0.02 + o.p) * 0.8;
          const dx = o.x - mouse.x, dy = o.y - mouse.y, far = Math.hypot(dx, dy);
          if (far < 140 && far > 0) { o.x += dx / far * 4; o.y += dy / far * 4; }
          if (o.y < -o.r * 3) { o.y = H + o.r * 3; o.x = rnd(0, W); }
          glow(o.x, o.y, o.r * 2.4, o.h, 0.42 + 0.25 * Math.sin(time * 0.05 + o.p));
          ctx.fillStyle = color(o.h, 0.7);
          ctx.beginPath(); ctx.arc(o.x, o.y, o.r * 0.22, 0, 6.2832); ctx.fill();
        });
      }
    };
  }

  /* Крутящиеся значки, летящие навстречу */
  function flying(words, hue) {
    function one() { return { x: rnd(-1, 1), y: rnd(-1, 1), z: rnd(0.15, 1), t: pick(words), a: rnd(0, 6), s: rnd(-0.02, 0.02), h: hue + rnd(-50, 60) }; }
    return {
      init: function () { items = many(55, one); },
      draw: function (d) {
        glow(W / 2, H / 2, Math.min(W, H) * 0.5, hue, 0.16);
        items.sort(function (a, b) { return b.z - a.z; });
        items.forEach(function (p, i) {
          p.z -= 0.0028 * d; p.a += p.s * d;
          const x = W / 2 + p.x / p.z * W * 0.3, y = H / 2 + p.y / p.z * H * 0.3;
          if (p.z < 0.1 || x < -80 || x > W + 80 || y < -80 || y > H + 80) { items[i] = one(); items[i].z = 1; return; }
          ctx.save();
          ctx.translate(x, y); ctx.rotate(p.a);
          ctx.font = "700 " + Math.min(70, 11 / p.z) + "px Consolas,monospace";
          ctx.textAlign = "center"; ctx.textBaseline = "middle";
          ctx.shadowColor = color(p.h, 0.9); ctx.shadowBlur = 14;
          ctx.fillStyle = color(p.h, Math.min(0.75, (1 - p.z) * 1.2));
          ctx.fillText(p.t, 0, 0);
          ctx.restore();
        });
      }
    };
  }

  /* ---------- какая сцена на какой странице ---------- */
  const SCENES = {
    home: comets(225),
    figma: orbs(255, 340, 60),
    html: rain(["<div>", "</>", "<a>", "<p>", "<ul>", "<h1>"], 22),
    css: aurora(190),
    scss: flying(["$", "&", "@mixin", "{ }", "#{ }"], 325),
    layout: flying(["▦", "▤", "◫", "▣", "⊞"], 205),
    js: rain(["{ }", "=>", "let", "()", "[ ]", "&&", ";"], 50),
    jquery: warp(200),
    libs: orbs(100, 185, 14),
    tools: flying(["⚙", "git", "npm", ">_", "⌘"], 40),
    practice: fireworks(),
    tests: warp(270),
    tasks: fireworks(),
    glossary: flying(["А", "Б", "Я", "Ж", "Ф", "A", "Z"], 170),
    mistakes: orbs(0, 38, 12)
  };

  /* "css3" -> css, "test-js" -> tests, "tasks" и "tasks-css" -> tasks, "task-css-1" -> warp */
  function sceneName() {
    const view = document.querySelector(".view:not([hidden])");
    const id = view ? view.dataset.view : "home";
    if (id === "task") return "tests";
    if (/^tasks/.test(id)) return "tasks";
    if (/^test/.test(id)) return "tests";
    const key = id.replace(/\d+$/, "");
    return SCENES[key] ? key : "home";
  }

  function paint(d) {
    light = document.documentElement.getAttribute("data-theme") === "light";
    ctx.clearRect(0, 0, W, H);
    ctx.globalCompositeOperation = light ? "source-over" : "lighter";
    scene.draw(d);
  }

  function loop(now) {
    const d = Math.min(3, (now - last) / 16.7 || 1);
    last = now; time += d;
    paint(d);
    frame = requestAnimationFrame(loop);
  }

  function start() {
    cancelAnimationFrame(frame);
    if (still) { paint(1); return; }             // в системе отключены анимации: один неподвижный кадр
    last = performance.now();
    frame = requestAnimationFrame(loop);
  }

  function change(force) {
    const next = sceneName();
    if (next === name && !force) return;
    name = next; scene = SCENES[name]; items = []; extra = [];
    scene.init();
    canvas.classList.remove("on");
    void canvas.offsetWidth;                     // перезапуск плавного появления
    canvas.classList.add("on");
    start();
  }

  function resize() {
    const ratio = Math.min(window.devicePixelRatio || 1, 1.5);
    W = window.innerWidth; H = window.innerHeight;
    canvas.width = W * ratio; canvas.height = H * ratio;
    ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
    change(true);
  }

  window.addEventListener("resize", resize);
  window.addEventListener("hashchange", function () { change(false); });
  window.addEventListener("pointermove", function (e) { mouse.x = e.clientX; mouse.y = e.clientY; });
  document.addEventListener("visibilitychange", function () {
    if (document.hidden) cancelAnimationFrame(frame); else start();
  });
  document.getElementById("themeBtn").addEventListener("click", function () { if (still) paint(1); });
  resize();
})();
