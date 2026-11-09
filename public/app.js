const STORAGE_GOALS_KEY = "bora-fit:metas:v1";
const STORAGE_FOODS_KEY = "bora-fit:alimentos:v1";
const PREEXISTING_FOOD_KEYS = new Set(Object.keys(ALIMENTOS_BASE));
const todayKey = (() => {
  const now = new Date();
  return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}-${String(now.getDate()).padStart(2, "0")}`;
})();
const STORAGE_CONSUMPTION_KEY = `bora-fit:consumo:${todayKey}:v1`;
const goalFields = [
  ["calorias_target", "inputMetaCal"],
  ["proteina_g", "inputMetaProt"],
  ["carboidrato_g", "inputMetaCarb"],
  ["gordura_g", "inputMetaGord"],
];
let caloriesChartInstance = null;
let macrosChartInstance = null;
let toastTimeout = null;

function readLocalValue(key) {
  try {
    const value = localStorage.getItem(key);
    return value ? JSON.parse(value) : null;
  } catch {
    return null;
  }
}

function saveLocalState() {
  try {
    localStorage.setItem(STORAGE_GOALS_KEY, JSON.stringify(METAS_DIARIAS));
    const customFoods = {};
    Object.keys(ALIMENTOS_BASE).forEach((slug) => {
      if (!PREEXISTING_FOOD_KEYS.has(slug)) customFoods[slug] = ALIMENTOS_BASE[slug];
    });
    localStorage.setItem(STORAGE_FOODS_KEY, JSON.stringify(customFoods));
    localStorage.setItem(STORAGE_CONSUMPTION_KEY, JSON.stringify(consumoDiario));
    return true;
  } catch {
    return false;
  }
}

function loadLocalState() {
  const savedGoals = readLocalValue(STORAGE_GOALS_KEY);
  if (savedGoals && typeof savedGoals === "object") {
    goalFields.forEach(([key]) => {
      const value = Number(savedGoals[key]);
      if (Number.isFinite(value) && value > 0) METAS_DIARIAS[key] = value;
    });
  }

  const savedFoods = readLocalValue(STORAGE_FOODS_KEY);
  if (savedFoods && typeof savedFoods === "object" && !Array.isArray(savedFoods)) {
    Object.entries(savedFoods).forEach(([slug, food]) => {
      if (
        /^[\p{L}\p{N}_-]+$/u.test(slug) &&
        food &&
        Number(food.porcao_base_g) > 0 &&
        ["calorias", "proteina", "carboidrato", "gordura"].every(
          (key) => Number.isFinite(Number(food[key])) && Number(food[key]) >= 0,
        )
      ) {
        ALIMENTOS_BASE[slug] = {
          porcao_base_g: Number(food.porcao_base_g),
          calorias: Number(food.calorias),
          proteina: Number(food.proteina),
          carboidrato: Number(food.carboidrato),
          gordura: Number(food.gordura),
        };
      }
    });
  }

  const savedConsumption = readLocalValue(STORAGE_CONSUMPTION_KEY);
  const restoredIds = new Set();
  if (Array.isArray(savedConsumption)) {
    savedConsumption.forEach((item) => {
      if (
        item &&
        typeof item.alimento === "string" &&
        Number.isFinite(Number(item.quantidade_g)) &&
        Number(item.quantidade_g) > 0 &&
        item.dados_base &&
        Number(item.dados_base.porcao_base_g) > 0 &&
        ["calorias", "proteina", "carboidrato", "gordura"].every(
          (key) => Number.isFinite(Number(item.dados_base[key])) && Number(item.dados_base[key]) >= 0,
        )
      ) {
        let id = Number.isFinite(Number(item.id)) ? Number(item.id) : Date.now() + Math.random();
        while (restoredIds.has(id)) id = Date.now() + Math.random();
        restoredIds.add(id);
        consumoDiario.push({
          id,
          alimento: item.alimento,
          quantidade_g: Number(item.quantidade_g),
          dados_base: {
            porcao_base_g: Number(item.dados_base.porcao_base_g),
            calorias: Number(item.dados_base.calorias),
            proteina: Number(item.dados_base.proteina),
            carboidrato: Number(item.dados_base.carboidrato),
            gordura: Number(item.dados_base.gordura),
          },
        });
      }
    });
  }
}

function formatNumber(value, maximumFractionDigits = 1) {
  return new Intl.NumberFormat("pt-BR", { maximumFractionDigits }).format(Number(value) || 0);
}

function populateFoodSelect(selectedSlug = "") {
  const select = document.getElementById("selectAlimento");
  const currentSlug = selectedSlug || select.value;
  select.replaceChildren();
  Object.keys(ALIMENTOS_BASE)
    .sort((a, b) => formatarNome(a).localeCompare(formatarNome(b), "pt-BR"))
    .forEach((slug) => {
      const option = document.createElement("option");
      option.value = slug;
      option.textContent = `${formatarNome(slug)} · ${formatNumber(ALIMENTOS_BASE[slug].calorias, 0)} kcal/100g`;
      select.append(option);
    });
  if (currentSlug && ALIMENTOS_BASE[currentSlug]) select.value = currentSlug;
}

function setProgress(id, value, goal) {
  const element = document.getElementById(id);
  const percentage = goal > 0 ? (value / goal) * 100 : 0;
  element.style.width = `${Math.min(100, Math.max(0, percentage))}%`;
  element.classList.toggle("is-over", percentage > 100);
  if (id === "barCal") {
    element.parentElement.setAttribute("aria-valuenow", String(Math.round(Math.min(100, Math.max(0, percentage)))));
  }
}

function updateMacro(suffix, consumed, goal, remaining, barId) {
  document.getElementById(`txtConsumido${suffix}`).textContent = `${formatNumber(consumed)}g`;
  document.getElementById(`txtMeta${suffix}`).textContent = formatNumber(goal);
  document.getElementById(`txtRestante${suffix}`).textContent = remaining >= 0
    ? `Faltam ${formatNumber(remaining)}g`
    : `Passou da meta em ${formatNumber(Math.abs(remaining))}g`;
  setProgress(barId, consumed, goal);
}

function refreshCharts(consumed, goals) {
  const remainingCalories = Math.max(0, goals.calorias_target - consumed.calorias);
  if (caloriesChartInstance) {
    caloriesChartInstance.data.datasets[0].data = [consumed.calorias, remainingCalories];
    caloriesChartInstance.data.datasets[0].backgroundColor = [
      consumed.calorias > goals.calorias_target ? "#e6a84b" : "#f1ae48",
      "rgba(255, 249, 231, .19)",
    ];
    caloriesChartInstance.update("none");
  }

  if (macrosChartInstance) {
    macrosChartInstance.data.datasets[0].data = [consumed.proteina, consumed.carboidrato, consumed.gordura];
    macrosChartInstance.data.datasets[1].data = [goals.proteina_g, goals.carboidrato_g, goals.gordura_g];
    macrosChartInstance.update("none");
  }
}

function refreshDashboard() {
  const { consumido, metas, saldo } = calcularTotaisERelatorio(consumoDiario, METAS_DIARIAS);
  document.getElementById("txtConsumidoCal").textContent = formatNumber(consumido.calorias, 0);
  document.getElementById("txtMetaCal").textContent = formatNumber(metas.calorias_target, 0);
  const calorieBalance = document.getElementById("txtSaldoCal");
  calorieBalance.textContent = saldo.calorias >= 0
    ? `${formatNumber(saldo.calorias, 0)} kcal`
    : `Excesso de ${formatNumber(Math.abs(saldo.calorias), 0)} kcal`;
  calorieBalance.classList.toggle("is-over", saldo.calorias < 0);
  setProgress("barCal", consumido.calorias, metas.calorias_target);
  document.getElementById("caloriasPct").textContent = `${Math.round((consumido.calorias / metas.calorias_target) * 100)}%`;

  updateMacro("Prot", consumido.proteina, metas.proteina_g, saldo.proteina, "barProt");
  updateMacro("Carb", consumido.carboidrato, metas.carboidrato_g, saldo.carboidrato, "barCarb");
  updateMacro("Gord", consumido.gordura, metas.gordura_g, saldo.gordura, "barGord");
  refreshCharts(consumido, metas);
  renderConsumptionList();
}

function createNutrient(label, value, unit = "g") {
  const item = document.createElement("span");
  const strong = document.createElement("strong");
  strong.textContent = `${label} ${formatNumber(value)}${unit}`;
  item.append(strong);
  return item;
}

function renderConsumptionList() {
  const container = document.getElementById("listaConsumo");
  const count = consumoDiario.length;
  document.getElementById("badgeCount").textContent = `${count} ${count === 1 ? "item" : "itens"}`;
  container.replaceChildren();

  if (count === 0) {
    const empty = document.createElement("div");
    empty.className = "empty-state";
    empty.innerHTML = '<span class="empty-bowl" aria-hidden="true"><svg viewBox="0 0 24 24"><path d="M4 11h16l-1.4 6.3a2 2 0 0 1-2 1.6H7.4a2 2 0 0 1-2-1.6L4 11Z"/><path d="M3 11c0-4 4-7 9-7s9 3 9 7M9 8l1.5-2M14.5 8 16 6"/></svg></span><strong>Seu prato tá esperando</strong><p>Registre uma refeição ali em cima e ela aparece aqui.</p>';
    container.append(empty);
    return;
  }

  [...consumoDiario].reverse().forEach((entry) => {
    const nutrients = calcularTotaisERelatorio([entry], METAS_DIARIAS).consumido;
    const card = document.createElement("article");
    card.className = "food-entry";
    const copy = document.createElement("div");
    copy.className = "food-entry-copy";
    const top = document.createElement("div");
    top.className = "food-entry-top";
    const name = document.createElement("h3");
    name.className = "food-entry-name";
    name.textContent = formatarNome(entry.alimento);
    const grams = document.createElement("span");
    grams.className = "food-entry-grams";
    grams.textContent = `${formatNumber(entry.quantidade_g, 0)}g`;
    top.append(name, grams);
    const nutrientLine = document.createElement("p");
    nutrientLine.className = "food-entry-nutrients";
    nutrientLine.append(
      createNutrient("", nutrients.calorias, " kcal"),
      createNutrient("P", nutrients.proteina),
      createNutrient("C", nutrients.carboidrato),
      createNutrient("G", nutrients.gordura),
    );
    copy.append(top, nutrientLine);

    const removeButton = document.createElement("button");
    removeButton.type = "button";
    removeButton.className = "remove-entry";
    removeButton.setAttribute("aria-label", `Remover ${formatarNome(entry.alimento)} do diário`);
    removeButton.title = "Remover do diário";
    removeButton.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 7h16M10 11v6m4-6v6M6 7l1 13h10l1-13M9 7V4h6v3"/></svg>';
    removeButton.addEventListener("click", () => {
      removerItemConsumo(entry.id);
      const saved = saveLocalState();
      refreshDashboard();
      showToast(
        saved
          ? `${formatarNome(entry.alimento)} removido do diário.`
          : `${formatarNome(entry.alimento)} removido, mas não foi possível salvar a alteração neste navegador.`,
        saved ? "success" : "error",
      );
    });
    card.append(copy, removeButton);
    container.append(card);
  });
}

function initializeCharts() {
  if (typeof window.Chart !== "function") return;
  const chartFont = "DM Sans, sans-serif";
  caloriesChartInstance = new Chart(document.getElementById("caloriesChart"), {
    type: "doughnut",
    data: {
      labels: ["Consumido", "Restante"],
      datasets: [{ data: [0, METAS_DIARIAS.calorias_target], backgroundColor: ["#f1ae48", "rgba(255, 249, 231, .19)"], borderWidth: 0, hoverOffset: 0, spacing: 2 }],
    },
    options: { responsive: true, maintainAspectRatio: false, cutout: "81%", animation: { duration: 480 }, plugins: { legend: { display: false }, tooltip: { enabled: false } } },
  });
  macrosChartInstance = new Chart(document.getElementById("macrosChart"), {
    type: "bar",
    data: {
      labels: ["Proteína", "Carboidrato", "Gordura"],
      datasets: [
        { label: "Consumido", data: [0, 0, 0], backgroundColor: ["#de7954", "#f1ae48", "#578b9a"], borderRadius: 5, borderSkipped: false, barThickness: 11 },
        { label: "Meta", data: [METAS_DIARIAS.proteina_g, METAS_DIARIAS.carboidrato_g, METAS_DIARIAS.gordura_g], backgroundColor: "#e9e3d7", borderRadius: 5, borderSkipped: false, barThickness: 11 },
      ],
    },
    options: {
      indexAxis: "y",
      responsive: true,
      maintainAspectRatio: false,
      animation: { duration: 420 },
      interaction: { intersect: false, mode: "index" },
      plugins: { legend: { display: false }, tooltip: { backgroundColor: "#1d332d", titleFont: { family: chartFont, size: 11 }, bodyFont: { family: chartFont, size: 10 }, padding: 9, callbacks: { label: (context) => `${context.dataset.label}: ${formatNumber(context.parsed.x)}g` } } },
      scales: {
        x: { beginAtZero: true, grid: { color: "rgba(224, 218, 205, .53)", drawTicks: false }, border: { display: false }, ticks: { color: "#90958c", font: { family: chartFont, size: 9 }, maxTicksLimit: 5, padding: 6 } },
        y: { grid: { display: false }, border: { display: false }, ticks: { color: "#626e63", font: { family: chartFont, size: 10, weight: "600" }, padding: 9 } },
      },
    },
  });
}

function showToast(message, type = "success") {
  const toast = document.getElementById("alertContainer");
  toast.textContent = message;
  toast.classList.toggle("toast-error", type === "error");
  toast.hidden = false;
  window.clearTimeout(toastTimeout);
  toastTimeout = window.setTimeout(() => { toast.hidden = true; }, 4200);
}

function openDialog(id) {
  const dialog = document.getElementById(id);
  if (id === "modalMetas") {
    goalFields.forEach(([key, inputId]) => {
      document.getElementById(inputId).value = METAS_DIARIAS[key];
    });
  }
  if (!dialog.open) dialog.showModal();
}

function closeDialog(dialog) {
  if (dialog && dialog.open) dialog.close();
}

function bindEvents() {
  document.querySelectorAll("[data-open]").forEach((button) => {
    button.addEventListener("click", () => openDialog(button.dataset.open));
  });
  document.querySelectorAll("[data-close]").forEach((button) => {
    button.addEventListener("click", () => closeDialog(button.closest("dialog")));
  });
  document.querySelectorAll("dialog.app-dialog").forEach((dialog) => {
    dialog.addEventListener("click", (event) => {
      if (event.target === dialog) closeDialog(dialog);
    });
  });

  document.getElementById("formRefeicao").addEventListener("submit", (event) => {
    event.preventDefault();
    const slug = document.getElementById("selectAlimento").value;
    const grams = Number.parseFloat(document.getElementById("inputQuantidade").value);
    const result = adicionarRefeicao(slug, grams);
    if (result.ok) {
      const saved = saveLocalState();
      event.currentTarget.reset();
      refreshDashboard();
      document.getElementById("inputQuantidade").focus();
      showToast(
        saved ? result.mensagem : `${result.mensagem} Não foi possível salvar no navegador.`,
        saved ? "success" : "error",
      );
    } else {
      showToast(result.mensagem, "error");
    }
  });

  document.getElementById("formMetas").addEventListener("submit", (event) => {
    event.preventDefault();
    const updatedGoals = goalFields.map(([key, inputId]) => [key, Number.parseFloat(document.getElementById(inputId).value)]);
    if (updatedGoals.some(([, value]) => !Number.isFinite(value) || value <= 0)) {
      showToast("Use metas maiores que zero para todos os nutrientes.", "error");
      return;
    }
    updatedGoals.forEach(([key, value]) => { METAS_DIARIAS[key] = value; });
    const saved = saveLocalState();
    closeDialog(event.currentTarget.closest("dialog"));
    refreshDashboard();
    showToast(
      saved ? "Metas atualizadas. Bora no seu ritmo." : "Metas atualizadas nesta sessão, mas não foi possível salvá-las no navegador.",
      saved ? "success" : "error",
    );
  });

  document.getElementById("formNovoAlimento").addEventListener("submit", (event) => {
    event.preventDefault();
    const foodName = document.getElementById("inputNovoNome").value.trim();
    if (!foodName) {
      showToast("Digite o nome do alimento para cadastrar.", "error");
      return;
    }
    const values = {
      calorias: Number.parseFloat(document.getElementById("inputNovoCal").value),
      proteina: Number.parseFloat(document.getElementById("inputNovoProt").value),
      carboidrato: Number.parseFloat(document.getElementById("inputNovoCarb").value),
      gordura: Number.parseFloat(document.getElementById("inputNovoGord").value),
    };
    const result = cadastrarAlimento(foodName, values);
    if (!result.ok) {
      showToast(result.mensagem, "error");
      return;
    }
    populateFoodSelect(result.slug);
    const saved = saveLocalState();
    event.currentTarget.reset();
    closeDialog(event.currentTarget.closest("dialog"));
    showToast(
      saved ? result.mensagem : `${result.mensagem} Não foi possível salvar no navegador.`,
      saved ? "success" : "error",
    );
  });
}

function initializeDate() {
  const now = new Date();
  const dateElement = document.getElementById("todayDate");
  dateElement.dateTime = `${todayKey}`;
  dateElement.textContent = now.toLocaleDateString("pt-BR", { weekday: "long", day: "numeric", month: "long" });
}

document.addEventListener("DOMContentLoaded", () => {
  loadLocalState();
  initializeDate();
  populateFoodSelect();
  initializeCharts();
  bindEvents();
  refreshDashboard();
});
