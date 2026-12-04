/* Фоновая анимация главной страницы: точки, линии между близкими точками и линии к курсору.
   Только рисует на <canvas id="bgc">. Включается и выключается через Background.set(true/false). */
(function () {
  "use strict";

  const canvas = document.getElementById("bgc");
  const ctx = canvas.getContext("2d");
  const reduceMotion = window.matchMedia && matchMedia("(prefers-reduced-motion:reduce)").matches;

  let running = false;   // идёт ли анимация сейчас
  let frame = 0;         // id requestAnimationFrame
  let width = 0, height = 0;
  const points = [];
  const mouse = { x: -999, y: -999 };

  /* Подгоняем canvas под окно и добавляем/убираем точки */
  function resize() {
    const ratio = Math.min(window.devicePixelRatio || 1, 2);
    width = window.innerWidth;
    height = window.innerHeight;
    canvas.width = width * ratio;
    canvas.height = height * ratio;
    ctx.setTransform(ratio, 0, 0, ratio, 0, 0);

    const wanted = Math.round(Math.min(70, width * height / 15000));
    while (points.length < wanted) {
      points.push({
        x: Math.random() * width,
        y: Math.random() * height,
        vx: (Math.random() - 0.5) * 0.4,
        vy: (Math.random() - 0.5) * 0.4,
        r: Math.random() * 1.6 + 0.8
      });
    }
    points.length = wanted;
  }

  function line(x1, y1, x2, y2, color, alpha, lineWidth) {
    ctx.strokeStyle = "rgba(" + color + "," + alpha.toFixed(3) + ")";
    ctx.lineWidth = lineWidth;
    ctx.beginPath();
    ctx.moveTo(x1, y1);
    ctx.lineTo(x2, y2);
    ctx.stroke();
  }

  function draw() {
    const light = document.documentElement.getAttribute("data-theme") === "light";
    const colorLines = light ? "37,99,235" : "125,160,255";
    const colorDots = light ? "124,58,237" : "192,132,252";

    ctx.clearRect(0, 0, width, height);

    for (let i = 0; i < points.length; i++) {
      const p = points[i];

      if (!reduceMotion) {
        p.x += p.vx;
        p.y += p.vy;
        if (p.x < -10) p.x = width + 10; else if (p.x > width + 10) p.x = -10;
        if (p.y < -10) p.y = height + 10; else if (p.y > height + 10) p.y = -10;
      }

      // линии к соседним точкам
      for (let j = i + 1; j < points.length; j++) {
        const q = points[j];
        const dist = Math.hypot(p.x - q.x, p.y - q.y);
        if (dist < 130) line(p.x, p.y, q.x, q.y, colorLines, (1 - dist / 130) * 0.3, 1);
      }

      // линия к курсору
      const dm = Math.hypot(p.x - mouse.x, p.y - mouse.y);
      if (dm < 170) line(p.x, p.y, mouse.x, mouse.y, colorDots, (1 - dm / 170) * 0.55, 1.2);

      // сама точка
      ctx.fillStyle = "rgba(" + colorDots + ",.75)";
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.r, 0, 6.2832);
      ctx.fill();
    }

    if (running && !reduceMotion) frame = requestAnimationFrame(draw);
  }

  /* Включить или выключить фон. Заодно ставит body.is-home — CSS по нему показывает .bg-fx */
  function set(on) {
    document.body.classList.toggle("is-home", on);
    if (on && !running) {
      running = true;
      resize();
      draw();
    } else if (!on && running) {
      running = false;
      cancelAnimationFrame(frame);
    }
  }

  window.addEventListener("resize", function () {
    if (running) { resize(); if (reduceMotion) draw(); }
  });
  window.addEventListener("pointermove", function (e) { mouse.x = e.clientX; mouse.y = e.clientY; });
  document.addEventListener("pointerleave", function () { mouse.x = mouse.y = -999; });
  document.addEventListener("visibilitychange", function () {
    cancelAnimationFrame(frame);
    if (!document.hidden && running && !reduceMotion) draw();
  });

  window.Background = { set: set };
})();
