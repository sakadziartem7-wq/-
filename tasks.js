/* Страница заданий (#task-css-0 и т. д.).
   Сами задания придумывает tasks-gen.js, а вид карточек берётся из <template> в index.html:
   #tpl-task (карточка), #tpl-task-option (вариант ответа), #tpl-task-multi (строка «верно / неверно»).
   Скрипт копирует шаблон и подставляет в него текст. */
(function () {
  "use strict";

  const gens = TASKS.gens, build = TASKS.build, norm = TASKS.norm;
  const scroller = document.getElementById("scroll");
  const view = document.getElementById("view-task");
  const list = document.getElementById("task-list");
  const tplTask = document.getElementById("tpl-task");
  const tplOption = document.getElementById("tpl-task-option");
  const tplMulti = document.getElementById("tpl-task-multi");

  const LABELS = {
    num: "введи число",
    text: "введи ответ",
    pick: "выбери вариант",
    multi: "отметь каждое утверждение"
  };

  const sets = {};                 // наборы заданий этой сессии: { css0: {...} }
  let current = null;              // { t: "css", i: 0, key: "css0" }
  let stats = {};                  // сколько раз решено верно, хранится в браузере
  try { stats = JSON.parse(localStorage.getItem("as-task-stats") || "{}"); } catch (e) {}

  function saveStats() {
    try { localStorage.setItem("as-task-stats", JSON.stringify(stats)); } catch (e) {}
  }

  function seed() { return (Date.now() ^ Math.floor(Math.random() * 1e9)) >>> 0; }

  const SIZE = 12;                 // заданий в одном наборе
  let seen = {};                   // что уже показывали в каждой теме, хранится в браузере
  try { seen = JSON.parse(localStorage.getItem("as-task-seen") || "{}"); } catch (e) {}

  function saveSeen() {
    try { localStorage.setItem("as-task-seen", JSON.stringify(seen)); } catch (e) {}
  }

  function fresh(t, i) {           // сколько ещё не показанных заданий в теме
    const used = seen[t + i] || {};
    return gens(t, i).filter(function (x) { return used[x[0]] !== 1; }).length;
  }

  function take(t, i, n) {
    const used = seen[t + i] = seen[t + i] || {};
    const tasks = build(t, i, n, seed(), used);
    saveSeen();
    return tasks;
  }

  function newSet(t, i) {
    if (!fresh(t, i)) seen[t + i] = {};          // показали всю тему: начинаем новый круг
    return { t: t, i: i, tasks: take(t, i, SIZE), ans: {}, done: {}, ok: {} };
  }

  /* ---------- проверка ответа ---------- */
  function check(q, a) {
    if (q.k === "num") {
      const v = parseFloat(String(a).replace(",", ".").replace(/[^\d.\-]/g, ""));
      return Math.abs(v - q.a) < 0.011;
    }
    if (q.k === "text") {
      const n = norm(a);
      return q.a.some(function (x) { return norm(x) === n; });
    }
    if (q.k === "pick") return a === q.a;
    return q.v.every(function (v, x) { return (a || {})[x] === v; });     // multi
  }

  /* ---------- сборка карточки из шаблона ---------- */
  function clone(tpl) { return tpl.content.firstElementChild.cloneNode(true); }
  function field(root, name) { return root.querySelector('[data-f="' + name + '"]'); }
  function fill(root, name, value) {
    root.querySelectorAll('[data-f="' + name + '"]').forEach(function (el) { el.textContent = value; });
  }

  /* Класс кнопки-варианта: ok / bad после проверки, sel пока просто выбрано */
  function optionClass(done, isRight, isPicked) {
    if (done) return isRight ? "opt ok" : isPicked ? "opt bad" : "opt";
    return isPicked ? "opt sel" : "opt";
  }

  function feedback(q) {
    if (q.k === "num") return ["Правильный ответ: " + q.a + ". " + (q.e || "")];
    if (q.k === "text") return ["Правильный ответ: " + q.a[0] + ". " + (q.e || "")];
    if (q.k === "pick") return ["Правильный ответ: " + q.o[q.a] + ". " + (q.e || "")];
    return q.s.map(function (_, x) { return (x + 1) + ") " + (q.v[x] ? "верно" : "неверно") + " — " + q.x[x]; });
  }

  function buildCard(S, q, j, n) {
    const card = clone(tplTask);
    const done = !!S.done[j];
    const a = S.ans[j];
    card.dataset.j = j;

    fill(card, "num", j + 1);
    fill(card, "total", n);
    fill(card, "label", LABELS[q.k]);
    card.querySelector(".tq").textContent = q.q;

    if (q.code) {
      const pre = field(card, "code");
      pre.textContent = q.code;
      pre.hidden = false;
    }

    if (q.k === "num" || q.k === "text") {
      const input = field(card, "input");
      input.hidden = false;
      input.value = a == null ? "" : a;
      input.disabled = done;
    }

    if (q.k === "pick") {
      const box = field(card, "options");
      box.hidden = false;
      q.o.forEach(function (text, x) {
        const btn = clone(tplOption);
        btn.textContent = text;
        btn.dataset.tsel = x;
        btn.className = optionClass(done, x === q.a, x === a);
        btn.disabled = done;
        box.appendChild(btn);
      });
    }

    if (q.k === "multi") {
      const box = field(card, "multi");
      box.hidden = false;
      q.s.forEach(function (text, x) {
        const row = clone(tplMulti);
        const mine = (a || {})[x];
        row.querySelector("span").textContent = (x + 1) + ") " + text;
        row.querySelectorAll("[data-tm]").forEach(function (btn) {
          const val = btn.dataset.tv === "1";
          btn.dataset.tm = x;
          btn.className = optionClass(done, val === q.v[x], mine === val);
          btn.disabled = done;
        });
        box.appendChild(row);
      });
    }

    const ready = q.k === "multi"
      ? Object.keys(a || {}).length === q.s.length
      : a != null && String(a).trim() !== "";
    const checkBtn = card.querySelector("[data-tchk]");
    checkBtn.hidden = done;
    checkBtn.disabled = !ready;

    if (done) {
      const good = S.ok[j];
      const fb = field(card, "fb");
      fb.hidden = false;
      fb.classList.add(good ? "ok" : "bad");
      field(card, "verdict").textContent = good ? "Верно! " : "Неверно. ";
      const target = field(card, "fbtext");
      feedback(q).forEach(function (line, k) {
        if (k) target.appendChild(document.createElement("br"));
        target.appendChild(document.createTextNode(line));
      });
      card.querySelector("[data-trst]").hidden = false;
    }
    return card;
  }

  /* ---------- вывод всей страницы ---------- */
  function paint() {
    const y = scroller.scrollTop;
    const S = sets[current.key], n = S.tasks.length;
    let done = 0, right = 0;
    S.tasks.forEach(function (_, j) {
      if (S.done[j]) done++;
      if (S.ok[j]) right++;
    });

    const stat = view.querySelector(".tstat");
    fill(stat, "done", done);
    fill(stat, "total", n);
    fill(stat, "ok", right);

    const result = field(view, "result");
    result.hidden = !(done === n && n);
    fill(result, "total", n);
    fill(result, "ok", right);

    const left = fresh(current.t, current.i);
    const more = view.querySelector("[data-tmore]");
    more.disabled = !left;
    more.textContent = left ? "Ещё задания: +" + Math.min(5, left) : "Все задания темы показаны";

    list.replaceChildren();
    S.tasks.forEach(function (q, j) { list.appendChild(buildCard(S, q, j, n)); });
    scroller.scrollTop = y;
  }

  /* ---------- статистика на страницах со списком заданий ---------- */
  function refreshStats() {
    document.querySelectorAll("[data-stat]").forEach(function (el) {
      const s = stats[el.dataset.stat];
      el.textContent = s ? " · решено верно " + s.ok + " из " + s.n : "";
    });
  }

  function addStat(good) {
    const s = stats[current.key] = stats[current.key] || { n: 0, ok: 0 };
    s.n++;
    if (good) s.ok++;
    saveStats();
  }

  /* ---------- вход: app.js вызывает при адресе вида #task-css-0 ---------- */
  function open(route) {
    const m = route.match(/^task-([a-z]+)-(\d+)$/);
    if (!m) return false;
    const t = m[1], i = +m[2];
    if (!gens(t, i).length) return false;

    const link = document.querySelector('#view-tasks-' + t + ' a[href="#task-' + t + '-' + i + '"] b');
    const section = document.querySelector("#view-tasks-" + t + " h1");
    if (!link || !section) return false;

    current = { t: t, i: i, key: t + i };
    if (!sets[current.key]) sets[current.key] = newSet(t, i);

    const back = document.getElementById("task-back");
    back.href = "#tasks-" + t;
    back.textContent = "← " + section.textContent;
    document.getElementById("task-title").textContent = link.textContent;
    document.getElementById("task-sub").textContent = section.textContent + " · пункт " + (i + 1);
    paint();
    return true;
  }

  /* ---------- события ---------- */
  document.addEventListener("input", function (e) {
    const input = e.target.closest(".tin");
    if (!input || !current) return;
    const card = input.closest(".qz");
    sets[current.key].ans[+card.dataset.j] = input.value;
    card.querySelector("[data-tchk]").disabled = input.value.trim() === "";
  });

  document.addEventListener("click", function (e) {
    if (!current || !view.contains(e.target)) return;
    const btn = e.target.closest("[data-tnew],[data-tmore],[data-tsel],[data-tm],[data-tchk],[data-trst]");
    if (!btn) return;
    const S = sets[current.key];

    if (btn.hasAttribute("data-tnew")) {                      // «Новый набор»
      sets[current.key] = newSet(current.t, current.i);
      paint();
      scroller.scrollTop = 0;
      return;
    }
    if (btn.hasAttribute("data-tmore")) {                     // «+5 заданий»
      S.tasks = S.tasks.concat(take(current.t, current.i, 5));
      paint();
      return;
    }

    const j = +btn.closest(".qz").dataset.j;
    const q = S.tasks[j];
    if (btn.hasAttribute("data-tsel")) {                      // выбрали вариант
      S.ans[j] = +btn.dataset.tsel;
    } else if (btn.hasAttribute("data-tm")) {                 // «Верно / Неверно» у утверждения
      S.ans[j] = S.ans[j] || {};
      S.ans[j][+btn.dataset.tm] = btn.dataset.tv === "1";
    } else if (btn.hasAttribute("data-tchk")) {               // «Проверить»
      S.done[j] = true;
      S.ok[j] = check(q, S.ans[j]);
      addStat(S.ok[j]);
    } else {                                                  // «Ответить заново»
      delete S.done[j];
      delete S.ok[j];
      delete S.ans[j];
    }
    paint();
  });

  window.TaskUI = { open: open, refreshStats: refreshStats };
})();
