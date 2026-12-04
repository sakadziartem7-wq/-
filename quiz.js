/* Тесты (#test-html, #test-css ...). Вопросы, варианты и правильные ответы лежат в index.html:
   у каждого вопроса <div class="qz" data-q="css0" data-correct="0">, где data-correct — номер верного варианта.
   Скрипт только отмечает выбранное, проверяет ответ и считает результат. */
(function () {
  "use strict";

  let best = {};                              // лучший результат по каждой теме
  try { best = JSON.parse(localStorage.getItem("as-best") || "{}"); } catch (e) {}

  const picked = {};                          // выбранный вариант: { css0: 1 }
  const checked = {};                         // вопрос уже проверен: { css0: true }

  /* Рисует один вопрос по текущему состоянию */
  function paintQuestion(card) {
    const key = card.dataset.q;
    const correct = +card.dataset.correct;
    const choice = picked[key];
    const isChecked = !!checked[key];

    card.querySelectorAll(".opt").forEach(function (btn, i) {
      btn.className = "opt";
      btn.disabled = isChecked;
      if (isChecked) {
        if (i === correct) btn.classList.add("ok");
        else if (i === choice) btn.classList.add("bad");
      } else if (i === choice) {
        btn.classList.add("sel");
      }
    });

    const checkBtn = card.querySelector("[data-chk]");
    checkBtn.hidden = isChecked;
    checkBtn.disabled = choice == null;

    const fb = card.querySelector(".fb");
    fb.hidden = !isChecked;
    if (isChecked) {
      const good = choice === correct;
      fb.className = "fb " + (good ? "ok" : "bad");
      fb.querySelector("[data-f=verdict]").textContent = good ? "Верно! " : "Неверно. ";
      fb.querySelector("a").hidden = good;    // ссылка «Повторить урок» только при ошибке
    }
  }

  /* Считает «Отвечено / правильно» и показывает итог, когда ответили на всё */
  function updateTest(view) {
    const cards = Array.from(view.querySelectorAll(".qz"));
    const answered = cards.filter(function (c) { return checked[c.dataset.q]; });
    const right = answered.filter(function (c) { return picked[c.dataset.q] === +c.dataset.correct; }).length;

    view.querySelectorAll("[data-f=answered]").forEach(function (el) { el.textContent = answered.length; });
    view.querySelectorAll("[data-f=right]").forEach(function (el) { el.textContent = right; });
    view.querySelector("[data-f=result]").hidden = answered.length !== cards.length;

    const topic = view.dataset.test;
    if (answered.length === cards.length && right > (best[topic] || 0)) {
      best[topic] = right;
      try { localStorage.setItem("as-best", JSON.stringify(best)); } catch (e) {}
    }
  }

  document.addEventListener("click", function (e) {
    const option = e.target.closest(".qz[data-q] [data-o]");
    if (option) {                                                   // выбрали вариант
      const card = option.closest(".qz");
      picked[card.dataset.q] = +option.dataset.o;
      paintQuestion(card);
      return;
    }

    const check = e.target.closest("[data-chk]");
    if (check) {                                                    // нажали «Ответить»
      const card = check.closest(".qz");
      checked[card.dataset.q] = true;
      paintQuestion(card);
      updateTest(card.closest(".view"));
      return;
    }

    const reset = e.target.closest("[data-rall]");
    if (reset) {                                                    // «Сбросить все ответы»
      const view = reset.closest(".view");
      view.querySelectorAll(".qz").forEach(function (card) {
        delete picked[card.dataset.q];
        delete checked[card.dataset.q];
        paintQuestion(card);
      });
      updateTest(view);
    }
  });
})();
