/* Aditivo: sincroniza as cores dos gráficos (Chart.js) com o tema claro/escuro.
   app.js continua intacto; aqui só ajustamos as opções da instância já criada. */
(function () {
  function apply() {
    if (typeof Chart !== "function") return;
    var c = Chart.getChart("macrosChart");
    if (!c) return;
    var d = document.documentElement.getAttribute("data-theme") === "dark";
    c.data.datasets[1].backgroundColor = d ? "#23454d" : "#dbe5e4";
    c.options.scales.x.ticks.color = d ? "#97b1b5" : "#4a6269";
    c.options.scales.y.ticks.color = d ? "#e7f0ef" : "#10282e";
    c.options.scales.x.grid.color = d ? "rgba(151,177,181,.16)" : "rgba(16,40,46,.08)";
    c.update("none");
  }
  document.addEventListener("DOMContentLoaded", apply);
  new MutationObserver(apply).observe(document.documentElement, { attributes: true, attributeFilter: ["data-theme"] });
})();
