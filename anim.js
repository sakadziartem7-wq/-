/* Мини-анимации рядом с заголовком каждой страницы. Значок зависит от раздела,
   а действие — от самой страницы, поэтому соседние страницы двигаются по-разному.
   Вид движений описан в конце style.css (.mini--...). */
(function () {
  "use strict";

  const ICONS = {
    figma: "🎨", html: "🏷️", css: "🖌️", scss: "🧁", layout: "🧩", js: "⚡", jquery: "💧",
    libs: "📦", tools: "🔧", practice: "🎯", glossary: "📖", mistakes: "🐞", tests: "✅", tasks: "✏️"
  };
  const MOVES = ["swing", "jump", "spin", "pulse", "flip", "shake", "float", "roll", "pop", "slide", "tilt", "beat"];
  const ORDER = Object.keys(ICONS);

  /* "css3", "test-css", "tasks-css", "task-css-3" -> раздел и номер действия */
  function describe(id) {
    let m, section = id, shift = 0;
    if ((m = id.match(/^task-([a-z]+)-(\d+)$/))) { section = m[1]; shift = +m[2] + 7; }
    else if ((m = id.match(/^tasks-([a-z]+)$/))) { section = m[1]; shift = 5; }
    else if ((m = id.match(/^test-([a-z]+)$/))) { section = m[1]; shift = 3; }
    else if ((m = id.match(/^([a-z]+)(\d+)$/))) { section = m[1]; shift = +m[2] + 1; }
    if (!ICONS[section]) return null;
    const icon = /^tasks?-/.test(id) ? "✏️" : /^test-/.test(id) ? "✅" : ICONS[section];
    return { icon: icon, move: MOVES[(ORDER.indexOf(section) + shift) % MOVES.length] };
  }

  const mini = document.createElement("div");
  mini.setAttribute("aria-hidden", "true");
  const icon = document.createElement("span");
  mini.appendChild(icon);

  function show() {
    const view = document.querySelector(".view:not([hidden])");
    const info = view && describe(view.dataset.view === "task" ? location.hash.slice(1) : view.dataset.view);
    if (!info) { mini.remove(); return; }
    icon.textContent = info.icon;
    mini.className = "mini mini--" + info.move;
    const title = view.querySelector("h1");        // значок ставим перед заголовком, не внутрь него
    title.parentNode.insertBefore(mini, title);
  }

  window.addEventListener("hashchange", show);
  show();
})();
