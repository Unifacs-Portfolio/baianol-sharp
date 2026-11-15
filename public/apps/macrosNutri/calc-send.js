/* Aditivo: envia o resultado da calculadora como "pedido pendente" para o Bora Fit
   (localStorage compartilhado). O Bora Fit pergunta se o usuário quer aplicar. */
(function () {
  var KEY = "baianol:pending-metas";
  var btn = document.getElementById("send-btn");
  if (!btn) return;
  var status = document.getElementById("send-status");
  var reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;

  function num(id) {
    var el = document.getElementById(id), t = (el && (el.dataset.final || el.textContent)) || "";
    var m = t.match(/[\d.,]+/);
    return m ? parseFloat(m[0].replace(",", ".")) : NaN;
  }

  btn.addEventListener("click", function () {
    var p = num("protein-value"), c = num("carb-value"), g = num("fat-value"), a = num("water-value");
    if (![p, c, g].every(function (n) { return isFinite(n) && n > 0; })) {
      status.textContent = "Calcule seu plano antes de enviar.";
      return;
    }
    var pedido = {
      proteina_g: p, carboidrato_g: c, gordura_g: g, agua_l: isFinite(a) ? a : null,
      objetivo: document.getElementById("goal").value, ts: Date.now()
    };
    try { localStorage.setItem(KEY, JSON.stringify(pedido)); }
    catch (e) { status.textContent = "Não foi possível guardar o pedido neste navegador."; return; }

    btn.disabled = true;
    btn.classList.add("is-sent");
    btn.querySelector("span").textContent = "Enviado! Abrindo o Bora Fit…";
    document.getElementById("result").classList.add("sending");
    setTimeout(function () { location.href = "../diarioNutri/index.html"; }, reduce ? 0 : 800);
  });
})();