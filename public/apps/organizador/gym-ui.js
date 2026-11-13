/* Aditivo: expõe o estado dos botões de dia (selecionado / concluído) como
   atributos, para o CSS poder estilizá-los. script.js só escreve texto neles. */
(function () {
  var box = document.getElementById("dias");
  if (!box) return;
  function mark() {
    box.querySelectorAll("button").forEach(function (b) {
      var t = b.textContent, sel = t.indexOf("▶") === 0;
      b.setAttribute("aria-pressed", String(sel));
      b.toggleAttribute("data-sel", sel);
      b.toggleAttribute("data-done", t.indexOf("✅") > -1);
    });
  }
  new MutationObserver(mark).observe(box, { childList: true });
  mark();
})();
