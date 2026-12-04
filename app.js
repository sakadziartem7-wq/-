/* Главный скрипт. Вся разметка лежит в index.html, здесь только поведение:
   1) показывает ту «страницу» (<section class="view">), которая указана в адресе после #;
   2) хранит прогресс «освоено» и отмечает пункты и кнопки;
   3) показывает всплывающие советы;
   4) переключает тему. */
(function () {
  "use strict";

  const scroller = document.getElementById("scroll");
  const views = Array.from(document.querySelectorAll(".view"));
  const viewById = {};                       // "css" -> <section id="view-css">
  views.forEach(function (v) { viewById[v.dataset.view] = v; });

  /* ---------- 1. Переключение страниц ---------- */

  /* Адрес #css0 -> страница #view-css0. Неизвестный адрес -> главная. */
  function findView(route) {
    if (route !== "task" && viewById[route]) return viewById[route];
    if (window.TaskUI && TaskUI.open(route)) return viewById.task;   // страницы заданий собирает tasks.js
    return viewById.home;
  }

  function render() {
    const view = findView(location.hash.slice(1));
    views.forEach(function (v) { v.hidden = v !== view; });
    scroller.scrollTop = 0;
    Background.set(view === viewById.home);   // анимация фона только на главной
    refreshProgress();
    if (window.TaskUI) TaskUI.refreshStats();
  }

  /* ---------- 2. Прогресс ---------- */

  let progress = {};                         // { css0: true, html3: true, ... }
  try { progress = JSON.parse(localStorage.getItem("as-progress") || "{}"); } catch (e) {}

  function saveProgress() {
    try { localStorage.setItem("as-progress", JSON.stringify(progress)); } catch (e) {}
  }

  /* Приводит экран в соответствие с данными: галочки, полоски, счётчики, кнопки */
  function refreshProgress() {
    document.querySelectorAll(".item").forEach(function (item) {
      const done = !!progress[item.dataset.k];
      item.classList.toggle("done", done);
      item.querySelector(".chk").textContent = done ? "✓" : "";
    });

    document.querySelectorAll("[data-section]").forEach(function (view) {
      const items = Array.from(view.querySelectorAll(".item"));
      const done = items.filter(function (i) { return progress[i.dataset.k]; }).length;
      view.querySelector("[data-progress]").style.width = Math.round(done / items.length * 100) + "%";
      view.querySelector("[data-progress-text]").textContent = done + " из " + items.length;
    });

    document.querySelectorAll("[data-mark]").forEach(function (btn) {
      btn.textContent = progress[btn.dataset.mark] ? "✓ Освоено" : "Отметить как освоенное";
    });
  }

  function toggle(key) {
    progress[key] = !progress[key];
    saveProgress();
    refreshProgress();
  }

  document.addEventListener("click", function (e) {
    if (e.target.closest(".learn")) return;                       // «Изучить →» просто ссылка
    const mark = e.target.closest("[data-mark]");                 // кнопка «Отметить как освоенное»
    if (mark) return toggle(mark.dataset.mark);
    const item = e.target.closest(".item");                       // клик по пункту раздела
    if (item) toggle(item.dataset.k);
  });

  /* ---------- 3. Всплывающие советы ---------- */

  const toast = document.getElementById("toast");
  const toastTitle = document.getElementById("toast-title");
  const toastText = document.getElementById("toast-text");
  let lastTip = "";

  /* Из каких разделов брать совет: из текущего, а на остальных страницах из любого (кроме «Практики») */
  function tipSections() {
    let id = location.hash.slice(1);
    const m = id.match(/^([a-z]+)\d+$/);                          // css3 -> css
    if (m) id = m[1];
    const current = viewById[id];
    if (current && current.hasAttribute("data-section")) {
      return current.dataset.section === "practice" ? [] : [current];
    }
    return Array.from(document.querySelectorAll("[data-section]")).filter(function (v) {
      return v.dataset.section !== "practice";
    });
  }

  function hideToast() { toast.classList.remove("show"); }

  function showToast() {
    const sections = tipSections();
    if (!sections.length) { setTimeout(showToast, 10000); return; }

    const section = sections[Math.floor(Math.random() * sections.length)];
    const tips = Array.from(section.querySelectorAll(".tips li")).map(function (li) { return li.textContent; });
    let tip;
    do { tip = tips[Math.floor(Math.random() * tips.length)]; } while (tip === lastTip && tips.length > 1);
    lastTip = tip;

    toastTitle.textContent = "Совет · " + section.querySelector("h1").textContent;
    toastText.textContent = tip;
    toast.classList.add("show");
    setTimeout(hideToast, 10000);
    setTimeout(showToast, 20000);
  }

  document.getElementById("toast-close").addEventListener("click", hideToast);
  setTimeout(showToast, 10000);

  /* ---------- 4. Тема ---------- */

  const themeBtn = document.getElementById("themeBtn");
  let theme = "dark";
  try { theme = localStorage.getItem("as-theme") || "dark"; } catch (e) {}

  function setTheme(t) {
    theme = t;
    document.documentElement.setAttribute("data-theme", t);
    themeBtn.textContent = t === "dark" ? "☀️" : "🌙";
    try { localStorage.setItem("as-theme", t); } catch (e) {}
  }

  themeBtn.addEventListener("click", function () { setTheme(theme === "dark" ? "light" : "dark"); });

  /* ---------- Запуск ---------- */
  window.addEventListener("hashchange", render);
  setTheme(theme);
  render();
})();
