/* Baianol DS — tema claro/escuro, feedback de clique e transição de página.
   Carregado no <head> (síncrono) para aplicar o tema antes da primeira pintura.
   Não toca nos scripts das aplicações. */
(function () {
  var KEY = "baianol:theme";
  var root = document.documentElement;
  var dark = matchMedia("(prefers-color-scheme: dark)");

  function stored() { try { return localStorage.getItem(KEY); } catch (e) { return null; } }
  function apply(t) { root.setAttribute("data-theme", t); }

  apply(stored() === "dark" || stored() === "light" ? stored() : (dark.matches ? "dark" : "light"));
  if (!("CSSViewTransitionRule" in window)) root.classList.add("no-vt");

  // Sem escolha manual, acompanha o sistema operacional
  dark.addEventListener && dark.addEventListener("change", function (e) { if (!stored()) apply(e.matches ? "dark" : "light"); });

  document.addEventListener("DOMContentLoaded", function () {
    var toggle = document.querySelector("[data-theme-toggle]");
    function sync() {
      if (!toggle) return;
      var isDark = root.getAttribute("data-theme") === "dark";
      toggle.setAttribute("aria-pressed", String(isDark));
      toggle.setAttribute("aria-label", isDark ? "Mudar para o tema claro" : "Mudar para o tema escuro");
    }
    sync();
    if (toggle) toggle.addEventListener("click", function () {
      var next = root.getAttribute("data-theme") === "dark" ? "light" : "dark";
      root.classList.add("theme-anim");
      apply(next);
      try { localStorage.setItem(KEY, next); } catch (e) {}
      sync();
      setTimeout(function () { root.classList.remove("theme-anim"); }, 400);
    });
  });

  // Ripple em qualquer botão (inclusive os criados dinamicamente pelas apps)
  document.addEventListener("pointerdown", function (e) {
    var b = e.target.closest && e.target.closest("button");
    if (!b || b.disabled) return;
    var r = b.getBoundingClientRect(), d = Math.max(r.width, r.height) * 2;
    var s = document.createElement("span");
    s.className = "ripple";
    s.style.cssText = "width:" + d + "px;height:" + d + "px;left:" + (e.clientX - r.left - d / 2) + "px;top:" + (e.clientY - r.top - d / 2) + "px";
    b.appendChild(s);
    setTimeout(function () { s.remove(); }, 650);
  });

  // Fallback de saída suave quando o navegador não tem View Transitions
  document.addEventListener("click", function (e) {
    if (!root.classList.contains("no-vt") || e.defaultPrevented || e.button || e.metaKey || e.ctrlKey || e.shiftKey) return;
    var a = e.target.closest && e.target.closest("a[href]");
    if (!a || a.target || a.origin !== location.origin || a.pathname === location.pathname) return;
    e.preventDefault();
    root.classList.add("is-leaving");
    setTimeout(function () { location.href = a.href; }, 200);
  });
  window.addEventListener("pageshow", function () { root.classList.remove("is-leaving"); });
})();
