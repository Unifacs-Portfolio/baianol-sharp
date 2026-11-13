/* Aditivo: anima os números do resultado (contagem). Se este arquivo for
   removido, a calculadora continua funcionando — só perde a animação. */
(function () {
  var reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;
  ["protein-value", "carb-value", "fat-value", "water-value"].forEach(function (id) {
    var el = document.getElementById(id);
    if (!el || reduce) return;
    var token = 0;
    var obs = new MutationObserver(function () {
      var m = el.textContent.match(/^([\d.,]+)\s*(\S+)$/);
      if (!m) return;
      var final = el.textContent, to = parseFloat(m[1].replace(",", ".")), unit = m[2];
      el.dataset.final = final;
      var dec = (m[1].split(/[.,]/)[1] || "").length, t0 = performance.now(), mine = ++token;
      function write(s) { el.textContent = s; obs.takeRecords(); }
      (function frame(t) {
        if (mine !== token) return;
        var p = Math.min(1, (t - t0) / 800), e = 1 - Math.pow(1 - p, 3);
        write(p < 1 ? (to * e).toFixed(dec) + " " + unit : final);
        if (p < 1) requestAnimationFrame(frame);
      })(t0);
    });
    obs.observe(el, { childList: true, characterData: true, subtree: true });
  });
})();
