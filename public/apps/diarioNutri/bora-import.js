/* Aditivo: recebe o pedido da Calculadora de macros e pergunta se o usuário quer
   aplicar as metas. Usa as funções do app.js (saveLocalState, refreshDashboard,
   showToast) e o objeto METAS_DIARIAS sem alterá-los. */
(function () {
  var KEY = "baianol:pending-metas";
  var NOMES = { perda: "perda de peso", manutencao: "manutenção de peso", ganho: "ganho de peso" };
  var fmt = function (n) { return new Intl.NumberFormat("pt-BR", { maximumFractionDigits: 1 }).format(n); };

  function read() {
    try {
      var v = JSON.parse(localStorage.getItem(KEY));
      var ok = v && [v.proteina_g, v.carboidrato_g, v.gordura_g].every(function (n) { return isFinite(n) && n > 0 && n < 1500; });
      return ok && Date.now() - v.ts < 864e5 ? v : null;
    } catch (e) { return null; }
  }
  function clear() { try { localStorage.removeItem(KEY); } catch (e) {} }

  document.addEventListener("DOMContentLoaded", function () {
    var p = read();
    if (!p) { clear(); return; }
    var kcal = Math.round(p.proteina_g * 4 + p.carboidrato_g * 4 + p.gordura_g * 9);
    var novas = { calorias_target: kcal, proteina_g: Math.round(p.proteina_g), carboidrato_g: Math.round(p.carboidrato_g), gordura_g: Math.round(p.gordura_g) };
    var itens = [["Calorias", "calorias_target", " kcal"], ["Proteína", "proteina_g", " g"], ["Carboidrato", "carboidrato_g", " g"], ["Gordura", "gordura_g", " g"]];

    var card = document.createElement("section");
    card.className = "import-card";
    card.setAttribute("role", "region");
    card.setAttribute("aria-label", "Metas sugeridas pela calculadora");
    var h = document.createElement("h2");
    h.textContent = "A calculadora sugeriu novas metas";
    var sub = document.createElement("p");
    sub.textContent = (NOMES[p.objetivo] ? "Plano para " + NOMES[p.objetivo] + ". " : "") + "Quer aplicar no seu diário?";
    var grid = document.createElement("dl");
    itens.forEach(function (it) {
      var d = document.createElement("div"), dt = document.createElement("dt"), dd = document.createElement("dd"), at = document.createElement("small");
      dt.textContent = it[0];
      dd.textContent = fmt(novas[it[1]]) + it[2];
      at.textContent = "hoje: " + fmt(METAS_DIARIAS[it[1]]) + it[2];
      d.append(dt, dd, at); grid.append(d);
    });
    var nota = document.createElement("p");
    nota.className = "import-note";
    nota.textContent = "As calorias são calculadas a partir dos macros." + (p.agua_l ? " Meta de água sugerida: " + fmt(p.agua_l) + " L (o Bora Fit não registra água)." : "");
    var acoes = document.createElement("div");
    acoes.className = "import-actions";
    var no = document.createElement("button"); no.type = "button"; no.textContent = "Agora não";
    var yes = document.createElement("button"); yes.type = "button"; yes.className = "btn-primary"; yes.textContent = "Aplicar metas";
    acoes.append(no, yes);
    card.append(h, sub, grid, nota, acoes);

    function close() {
      clear(); card.classList.add("leaving");
      setTimeout(function () { card.remove(); }, 260);
    }
    no.addEventListener("click", close);
    yes.addEventListener("click", function () {
      Object.keys(novas).forEach(function (k) { METAS_DIARIAS[k] = novas[k]; });
      var saved = saveLocalState();
      refreshDashboard();
      showToast(saved ? "Metas da calculadora aplicadas. Bora!" : "Metas aplicadas nesta sessão, mas não foi possível salvar no navegador.", saved ? "success" : "error");
      document.querySelector(".dashboard-grid").classList.add("metas-atualizadas");
      setTimeout(function () { document.querySelector(".dashboard-grid").classList.remove("metas-atualizadas"); }, 1200);
      close();
    });

    var anchor = document.getElementById("alertContainer");
    anchor.after(card);
    yes.focus({ preventScroll: true });
  });
})();
