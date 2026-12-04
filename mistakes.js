/* Раздел «Типичные ошибки» (#mistakes). Все карточки уже лежат в index.html
   как <details class="mk" data-topic="css">. Скрипт только фильтрует их по кнопкам-«чипам». */
(function () {
  "use strict";

  document.addEventListener("click", function (e) {
    const chip = e.target.closest("[data-mkf]");
    if (!chip) return;

    const topic = chip.dataset.mkf;                         // all, html, css, js или tools
    const view = chip.closest(".view");

    view.querySelectorAll(".mk-chip").forEach(function (c) {
      c.classList.toggle("on", c === chip);
    });
    view.querySelectorAll(".mk").forEach(function (card) {
      card.hidden = topic !== "all" && card.dataset.topic !== topic;
      card.open = false;                                    // при смене фильтра все карточки закрыты
    });
  });
})();
