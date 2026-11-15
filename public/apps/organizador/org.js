/* ==========================================================================
   ORGANIZADOR DE TREINO — app do Baianol
   ========================================================================== */
(() => {
  'use strict';

  /* ==========================================================================
     1. CONSTANTES E CATÁLOGO DE EXERCÍCIOS
     ========================================================================== */
  // Chave usada para guardar os dados no localStorage.
  const STORAGE_KEY = 'organizador-de-treino.data.v1';

  // Dias da semana. Índice 0 = segunda. É o mesmo índice usado em data.schedule.
  const DAYS = [
    { short: 'Seg', name: 'Segunda-feira' },
    { short: 'Ter', name: 'Terça-feira' },
    { short: 'Qua', name: 'Quarta-feira' },
    { short: 'Qui', name: 'Quinta-feira' },
    { short: 'Sex', name: 'Sexta-feira' },
    { short: 'Sáb', name: 'Sábado' },
    { short: 'Dom', name: 'Domingo' },
  ];

  // Categorias de exercícios
  const CATEGORIES = [
    {
      id: 'warmup', label: 'Aquecimento geral',
      description: 'Cardio leve (esteira, bike, elíptico) para elevar a temperatura corporal (5 min).',
      kind: 'cardio', durationSeconds: 300, speedKmh: 5,
      exercises: [
        { name: 'Esteira — caminhada leve', durationSeconds: 300, speedKmh: 4.5 },
        { name: 'Bicicleta — ritmo leve', durationSeconds: 300, speedKmh: 3 },
        { name: 'Elíptico — ritmo leve', durationSeconds: 300, speedKmh: 5 },
      ],
    },
    {
      id: 'mobility', label: 'Mobilidade articular + alongamento dinâmico',
      description: 'Rotações de ombro, quadril e tornozelo; agachamento sem peso; balanços de perna (3–5 min).',
      kind: 'strength', sets: 2, reps: 10,
      exercises: [
        { name: 'Rotações de ombro', sets: 2, reps: 10 },
        { name: 'Rotações de quadril', sets: 2, reps: 10 },
        { name: 'Rotações de tornozelo', sets: 2, reps: 10 },
        { name: 'Agachamento sem peso', sets: 2, reps: 12 },
        { name: 'Balanços de perna', sets: 2, reps: 10 },
      ],
    },
    {
      id: 'activation', label: 'Ativação específica',
      description: '1–2 séries leves do primeiro exercício principal (2–3 min).',
      kind: 'strength', sets: 2, reps: 10,
      exercises: [
        { name: 'Série leve do primeiro exercício', sets: 1, reps: 12, restSeconds: 45 },
        { name: 'Ativação do exercício principal', sets: 2, reps: 10, restSeconds: 45 },
      ],
    },
    {
      id: 'upper-push', label: 'Membros superiores – empurrar',
      description: 'Peito (supino, crucifixo), ombros (desenvolvimento, elevação lateral) e tríceps (3–4 exercícios).',
      kind: 'strength', sets: 3, reps: 10,
      exercises: [
        { name: 'Supino reto' }, { name: 'Supino inclinado' }, { name: 'Crucifixo com halteres' },
        { name: 'Desenvolvimento de ombros' }, { name: 'Elevação lateral' }, { name: 'Tríceps na polia' },
      ],
    },
    {
      id: 'upper-pull', label: 'Membros superiores – puxar',
      description: 'Costas (puxada, remada) e bíceps (rosca direta, martelo) (3–4 exercícios).',
      kind: 'strength', sets: 3, reps: 10,
      exercises: [
        { name: 'Puxada frontal' }, { name: 'Remada baixa' }, { name: 'Remada curvada' },
        { name: 'Rosca direta' }, { name: 'Rosca martelo' },
      ],
    },
    {
      id: 'lower', label: 'Membros inferiores',
      description: 'Quadríceps, posteriores, glúteos e panturrilha (4–5 exercícios).',
      kind: 'strength', sets: 3, reps: 10,
      exercises: [
        { name: 'Agachamento livre' }, { name: 'Leg press 45°' }, { name: 'Cadeira extensora' },
        { name: 'Mesa flexora' }, { name: 'Elevação pélvica' }, { name: 'Panturrilha em pé' },
      ],
    },
    {
      id: 'core', label: 'Core',
      description: 'Prancha, ab wheel, pallof press, abdominal 90° e hiperextensão lombar (2–4 séries).',
      kind: 'strength', sets: 3, reps: 12,
      exercises: [
        { name: 'Prancha' }, { name: 'Ab wheel' }, { name: 'Pallof press' },
        { name: 'Abdominal 90°' }, { name: 'Hiperextensão lombar' },
      ],
    },
    {
      id: 'cardio', label: 'Cardio / condicionamento',
      description: 'Esteira, bike, elíptico e HIIT (10–30 min).',
      kind: 'cardio', durationSeconds: 900, speedKmh: 7,
      exercises: [
        { name: 'Corrida na esteira', durationSeconds: 1200, speedKmh: 5 },
        { name: 'Bicicleta ergométrica', durationSeconds: 1200, speedKmh: 5 },
      ],
    },
  ];
  // Acesso rápido a uma categoria pelo id.
  const CATEGORY_BY_ID = new Map(CATEGORIES.map((category) => [category.id, category]));

  const LIMITS = { // [mínimo, máximo] aceitos para cada campo numérico de um exercício.
    sets: [1, 20],
    reps: [1, 200],
    weight: [0, 999],
    speedKmh: [0, 80],
    restSeconds: [5, 3600],
    durationSeconds: [10, 10800],
  };

  // Como arredondar cada campo numérico digitado pela pessoa.
  const ROUNDERS = {
    sets: Math.round,
    reps: Math.round,
    weight: (value) => Math.round(value * 2) / 2,      // passos de 0,5 kg
    speedKmh: (value) => Math.round(value * 10) / 10,  // 1 casa decimal
  };

  // Campos digitados em mm:ss (os demais são números simples).
  const TIME_FIELDS = ['restSeconds', 'durationSeconds'];

  // Grupos que aparecem no nome automático do treino, na ordem de exibição.
  const GROUPS = [
    ['Membros Superiores', ['upper-push', 'upper-pull']],
    ['Membros Inferiores', ['lower']],
    ['Core', ['core']],
    ['Cardio', ['cardio']],
  ];

  // Gráfico de progressão: quantas semanas (simuladas) e o rótulo de cada ponto.
  const WEEKS_SIMULATED = 5;
  const WEEK_LABELS = ['−4 sem.', '−3 sem.', '−2 sem.', '−1 sem.', 'Atual'];

  /* ==========================================================================
     2. UTILITÁRIOS GERAIS
     ========================================================================== */

  // ---- Texto e valores básicos ----
  function clone(value) { return JSON.parse(JSON.stringify(value)); }
  function makeId() { return window.crypto?.randomUUID?.() || `ot-${Date.now()}-${Math.random().toString(16).slice(2, 8)}`; }
  function clamp(value, minimum, maximum) { return Math.min(maximum, Math.max(minimum, value)); }
  function lower(text) { return String(text).toLocaleLowerCase('pt-BR'); }
  function plural(count, one, many) { return `${count} ${count === 1 ? one : many}`; }

  // Escapa texto para colocar com segurança dentro do HTML (também serve para atributos).
  function esc(value) {
    return String(value ?? '').replace(/[&<>"']/g, (character) => (
      { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[character]
    ));
  }

  // ---- Limites e arredondamento dos campos numéricos ----

  // Aplica o limite [min, max] do campo ao valor.
  function limit(field, value) { return clamp(value, ...LIMITS[field]); }
  // Limita e arredonda um campo numérico (sets, reps, weight, speedKmh).
  function normalizeNumber(field, value) { return ROUNDERS[field](limit(field, value)); }

  // ---- Datas ----

  // getDay(): 0 = domingo; aqui a semana começa na segunda (0 = segunda).
  function currentDayIndex() { return (new Date().getDay() + 6) % 7; }

  // Data no formato 'AAAA-MM-DD' (usado para marcar dias concluídos).
  function dateISO(date) {
    return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`;
  }
  // Segunda-feira da semana (com deslocamento em semanas). Usa 12h para evitar problemas de horário de verão.
  function mondayForWeek(offset = 0) {
    const date = new Date();
    date.setHours(12, 0, 0, 0);
    date.setDate(date.getDate() - currentDayIndex() + offset * 7);
    return date;
  }
  // Data de um dia da semana (0..6) na semana exibida (ui.weekOffset por padrão).
  function dateForDay(index, offset = ui.weekOffset) {
    const date = mondayForWeek(offset);
    date.setDate(date.getDate() + Number(index));
    return date;
  }
  function formatDate(date, options = { day: 'numeric', month: 'short' }) {
    return new Intl.DateTimeFormat('pt-BR', options).format(date).replace('.', '');
  }
  // Rótulo de uma semana (segunda a domingo) com base na data de início
  function weekLabel(start) {
    const end = new Date(start);
    end.setDate(end.getDate() + 6);
    const endOptions = { day: 'numeric', month: 'short', year: start.getFullYear() !== end.getFullYear() ? 'numeric' : undefined };
    return `${formatDate(start)} — ${formatDate(end, endOptions)}`;
  }

  // ---- Tempo: segundos -> "mm:ss" ----
  function formatDuration(totalSeconds) {
    const safeSeconds = Math.max(0, Math.floor(Number(totalSeconds) || 0));
    const minutes = Math.floor(safeSeconds / 60);
    const seconds = safeSeconds % 60;
    return `${String(minutes).padStart(2, '0')}:${String(seconds).padStart(2, '0')}`;
  }

  /* ==========================================================================
     3. MODELO DE DADOS: Como um exercício e um treino são construídos, nomeados e consultados.
     ========================================================================== */

  // ---- 3.1 Exercícios ----
  function buildExercise(raw, categoryId, id, name) {
    const category = CATEGORY_BY_ID.get(categoryId) || CATEGORIES[0];
    const speed = Number(raw.speedKmh);
    return {
      ...raw,
      id,
      name,
      categoryId: category.id,
      group: category.label,
      kind: raw.kind === 'cardio' || category.kind === 'cardio' ? 'cardio' : 'strength',
      sets: limit('sets', Math.round(Number(raw.sets) || Number(category.sets) || 3)),
      reps: limit('reps', Math.round(Number(raw.reps) || Number(category.reps) || 12)),
      weight: Math.max(0, Number(raw.weight) || 0),
      restSeconds: limit('restSeconds', Math.round(Number(raw.restSeconds) || 90)),
      durationSeconds: limit('durationSeconds', Math.round(Number(raw.durationSeconds) || Number(category.durationSeconds) || 300)),
      speedKmh: limit('speedKmh', speed > 0 ? speed : Number(category.speedKmh) || 5),
    };
  }
  // Exercício vindo do localStorage (pode estar incompleto ou em formato antigo)
  function normalizeExercise(exercise, workoutId, index) {
    const raw = exercise && typeof exercise === 'object' ? exercise : {};
    return buildExercise(
      raw,
      CATEGORY_BY_ID.has(raw.categoryId) ? raw.categoryId : raw.kind === 'cardio' ? 'cardio' : 'mobility',
      String(raw.id || `migrated-${workoutId}-${index + 1}`),
      String(raw.name || 'Exercício'),
    );
  }
  // Exercício novo, criado a partir de um preset do catálogo ou digitado à mão
  function makeExercise(name, categoryId, preset = {}) {
    return buildExercise(preset, categoryId, makeId(), name.trim());
  }

  function isCardio(exercise) { return exercise.kind === 'cardio'; }

  // ---- 3.2 Nome automático do treino ----
  // 0 -> A, 25 -> Z, 26 -> AA ...
  const lettersForIndex = i => (i >= 26 ? lettersForIndex(~~(i / 26) - 1) : '') + String.fromCharCode(65 + i % 26);

  // Extrai a letra do nome (ex: "Treino B - ...")
  const letterFromName = name => name?.match(/^Treino\s+([A-Z]+)\s+-/)?.[1] || '';

  // Primeira letra ainda não usada por outro treino
  const nextAvailableLetter = (excId = '') => {
    const used = new Set(data.workouts.filter(w => w.id !== excId).map(w => letterFromName(w.name)));
    let i = 0; while (used.has(lettersForIndex(i))) i++;
    return lettersForIndex(i);
  };

  // Letra de um treino: mantém a existente ou pega a próxima livre
  const letterForWorkout = id => (id && letterFromName(findWorkout(id)?.name)) || nextAvailableLetter(id);

  // Gera o nome "Treino A - Membros Superiores e Core"
  const automaticWorkoutName = (letter, exercises) => {
    const present = new Set(exercises.map(e => e.categoryId));
    const groups = GROUPS.filter(([, ids]) => ids.some(id => present.has(id))).map(([name]) => name);
    return `Treino ${letter} - ${new Intl.ListFormat('pt-BR').format(groups.length ? groups : ['Corpo Inteiro'])}`;
  };

  // Nome mostrado no título do formulário no modo rascunho
  const previewWorkoutName = () => {
    const { id, exercises } = ui.draft;
    const letter = letterForWorkout(id);
    return exercises.length ? automaticWorkoutName(letter, exercises) : `Treino ${letter} - escolha os exercícios`;
  };
  // ---- 3.3 Treinos ----

  // Treino vindo do localStorage: garante id, exercícios válidos e nome automático
  function normalizeWorkout(workout, workoutIndex) {
    const safeWorkout = workout && typeof workout === 'object' ? workout : {};
    const id = String(safeWorkout.id || `migrated-workout-${workoutIndex + 1}`);
    const exercises = Array.isArray(safeWorkout.exercises)
      ? safeWorkout.exercises.map((exercise, index) => normalizeExercise(exercise, id, index))
      : [];
    const letter = letterFromName(safeWorkout.name) || lettersForIndex(workoutIndex);
    return { ...safeWorkout, id, name: automaticWorkoutName(letter, exercises), exercises };
  }

  // ---- 3.4 Buscas nos dados salvos ----

  function findWorkout(workoutId) { return data.workouts.find((workout) => workout.id === workoutId); }
  function findExercise(workoutId, exerciseId) {
    return findWorkout(workoutId)?.exercises.find((exercise) => exercise.id === exerciseId);
  }
  // Procura o exercício em qualquer treino (usado pelo cronômetro)
  function findExerciseById(exerciseId) {
    for (const workout of data.workouts) {
      const exercise = workout.exercises.find((item) => item.id === exerciseId);
      if (exercise) return exercise;
    }
    return null;
  }
  // Ids dos treinos de um dia
  function scheduledIds(dayIndex) {
    const ids = data.schedule[dayIndex];
    return Array.isArray(ids) ? ids : [];
  }
  function workoutsForDay(dayIndex) {
    return scheduledIds(dayIndex).map(findWorkout).filter(Boolean);
  }
  // Índices dos dias em que um treino está marcado
  function daysOfWorkout(workoutId) {
    return DAYS.map((_, index) => index).filter((index) => scheduledIds(index).includes(workoutId));
  }
  // Algum treino (exceto exceptId) está marcado em algum dia?
  function hasScheduledWorkout(exceptId = null) {
    return Object.values(data.schedule).some((ids) => Array.isArray(ids) && ids.some((id) => id !== exceptId));
  }
  // Categoria aberta no seletor da tela de montagem.
  function activeCategory() { return CATEGORY_BY_ID.get(ui.categoryId) || CATEGORIES[0]; }

  /* ==========================================================================
     4. PERSISTÊNCIA (localStorage)
     ========================================================================== */

  function createEmptyData() { return { workouts: [], schedule: {}, completedDates: [], hasPlan: false }; }

  // Lê e valida o que está no localStorage. Qualquer erro devolve dados vazios
  function loadData() {
    try {
      const saved = JSON.parse(localStorage.getItem(STORAGE_KEY) || 'null');
      if (!saved || typeof saved !== 'object') return createEmptyData();
      return {
        ...createEmptyData(),
        ...saved,
        workouts: Array.isArray(saved.workouts) ? saved.workouts.map(normalizeWorkout) : [],
        schedule: saved.schedule && typeof saved.schedule === 'object' ? saved.schedule : {},
        completedDates: Array.isArray(saved.completedDates) ? saved.completedDates.filter((date) => typeof date === 'string') : [],
      };
    } catch (_) {
      return createEmptyData();
    }
  }

  // Texto do aviso de armazenamento exibido no rodapé
  function storageMessage() {
    return ui.persistenceWarning
      ? 'Armazenamento local indisponível; evite atualizar ou fechar esta aba.'
      : 'Seus dados ficam salvos neste dispositivo.';
  }

  // Salva tudo e atualiza o aviso de armazenamento na tela. Devolve true se deu certo
  function persist() {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
      ui.persistenceWarning = false;
    } catch (_) {
      ui.persistenceWarning = true;
    }
    const status = root?.querySelector('#persistence-status');
    if (status) {
      status.textContent = storageMessage();
      status.classList.toggle('is-error', ui.persistenceWarning);
    }
    return !ui.persistenceWarning;
  }

  /* ==========================================================================
     5. ESTADO DA APLICAÇÃO: dados salvos (data), estado só da interface (ui) e cronômetro.
     ========================================================================== */

  // Elemento onde todo o app é desenhado.
  const root = document.getElementById('app');

  // Dados que vão para o localStorage (treinos, dias marcados e datas concluídas).
  const data = loadData();

  // Rascunho vazio do treino em edição na tela de montagem.
  function makeDraft() { return { id: null, exercises: [], days: [] }; }

  // Estado só da interface.
  const ui = {
    screen: data.hasPlan ? 'dashboard' : 'setup', // 'setup' (montar treino) | 'dashboard' (rotina)
    draft: makeDraft(),        // treino em edição na tela de montagem
    saveError: '',             // erro ao salvar (mostrado perto dos botões)
    error: '',                 // erro de validação do formulário
    categoryId: 'warmup',      // categoria aberta no seletor
    activeDay: currentDayIndex(),
    weekOffset: 0,             // 0 = semana atual, -1 = anterior, +1 = próxima
    progressSel: {},           // { [workoutId]: exerciseId } escolhido no gráfico
    persistenceWarning: false, // true se o localStorage falhou
  };

  // Cronômetro: só um exercício conta por vez.
  const EMPTY_TIMER = { exerciseId: null, duration: 0, remaining: 0, running: false };
  let timer = { ...EMPTY_TIMER };
  let timerInterval = null;

  /* ==========================================================================
     6. RENDERIZAÇÃO
     ========================================================================== */

  // Desenha a tela atual.
  function render() {
    root.innerHTML = ui.screen === 'dashboard' ? renderDashboard() : renderSetup();
  }

  /* ---------- 6.1 Estrutura comum e campos de edição ---------- */

  // Todo conteúdo ganha o aviso de armazenamento no rodapé
  function appFrame(content) {
    const stateClass = ui.persistenceWarning ? 'is-error' : '';
    return `${content}<p class="storage-note ${stateClass}" id="persistence-status" role="status">${esc(storageMessage())}</p>`;
  }
  // Atributos que ligam um input/botão ao exercício que ele edita
  function dataAttrs(source, workoutId, exerciseId) {
    return `data-source="${source}" ${source === 'draft' ? '' : `data-workout-id="${esc(workoutId)}"`} data-exercise-id="${esc(exerciseId)}"`;
  }
  // Campo de tempo (mm:ss) com label e placeholder
  const durationField = (ex, field, src, wId, lbl, ph) => 
  `<label class="field"><span>${lbl} <small>mm:ss</small></span><input class="duration-input" type="text" inputmode="numeric" maxlength="6" pattern="[0-9]{1,3}:[0-5][0-9]" placeholder="${ph}" value="${formatDuration(ex[field])}" ${dataAttrs(src, wId, ex.id)} data-field="${field}" aria-label="${lbl} de ${esc(ex.name)}, em minutos e segundos" /></label>`;

  // Formata o resumo de um exercício de cardio: "05:00 · 4,5 km/h"
  const cardioSummary = (dur, spd) => `${formatDuration(dur)} · ${(+spd).toLocaleString('pt-BR')} km/h`;
  function speedField(exercise, source, workoutId) {
    const [min, max] = LIMITS.speedKmh;
    return `<label class="field"><span>Velocidade <small>km/h</small></span><input type="number" min="${min}" max="${max}" step="0.1" value="${Number(exercise.speedKmh) || 0}" ${dataAttrs(source, workoutId, exercise.id)} data-field="speedKmh" aria-label="Velocidade em quilômetros por hora de ${esc(exercise.name)}" /></label>`;
  }
  function numberField(exercise, field, label, fallback, source, workoutId) {
    const [min, max] = LIMITS[field];
    return `<label class="field"><span>${label}</span><input type="number" min="${min}" max="${max}" step="1" value="${limit(field, Number(exercise[field]) || fallback)}" ${dataAttrs(source, workoutId, exercise.id)} data-field="${field}" aria-label="${label} de ${esc(exercise.name)}" /></label>`;
  }
  // Carga em kg com botões − / +.
  function loadField(exercise, source, workoutId) {
    const attrs = dataAttrs(source, workoutId, exercise.id);
    const [min, max] = LIMITS.weight;
    return `<div class="field"><span>Carga <small>kg</small></span><div class="num-ctl"><button type="button" data-adjust="weight" data-delta="-1" ${attrs} aria-label="Diminuir carga de ${esc(exercise.name)}">−</button><input type="number" min="${min}" max="${max}" step="0.5" value="${Math.max(0, Number(exercise.weight) || 0)}" ${attrs} data-field="weight" aria-label="Carga em quilogramas de ${esc(exercise.name)}" /><button type="button" data-adjust="weight" data-delta="1" ${attrs} aria-label="Aumentar carga de ${esc(exercise.name)}">+</button></div></div>`;
  }
  
  /* ---------- 6.2 Tela de montagem do treino (setup) ---------- */

  // Botões das categorias de exercícios.
  function renderCategoryPicker() {
    const active = activeCategory();
    const chips = CATEGORIES.map((category) => `<button class="chip" type="button" data-category="${category.id}" aria-pressed="${category.id === active.id}" title="${esc(category.description)}">${esc(category.label)}</button>`);
    return `<div class="chips" role="group" aria-label="Categorias de exercícios">${chips.join('')}</div>`;
  }

  // Botões com os exercícios predefinidos da categoria aberta.
  function renderCatalog() {
    const category = activeCategory();
    if (!category.exercises.length) return `<p class="empty">Não há exercícios predefinidos nesta categoria.</p>`;
    const chosen = new Set(ui.draft.exercises.map((exercise) => lower(exercise.name)));
    const cardio = category.kind === 'cardio';
    return category.exercises.map((exercise, index) => {
      const added = chosen.has(lower(exercise.name));
      const summary = cardio
        ? cardioSummary(exercise.durationSeconds || category.durationSeconds, exercise.speedKmh || category.speedKmh)
        : `${exercise.sets || category.sets || 3}×${exercise.reps || category.reps || 12}`;
      return `<button class="pick" type="button" data-add-exercise="${index}" data-category-id="${category.id}" aria-pressed="${added}" aria-label="${added ? 'Remover' : 'Adicionar'} ${esc(exercise.name)}"><span class="pick-name">${esc(exercise.name)}</span><small>${esc(summary)}</small><span class="pick-mark" aria-hidden="true">${added ? '✓' : '+'}</span></button>`;
    }).join('');
  }

  // Cartão de um exercício do treino em montagem (cardio: tempo + velocidade | força: séries, reps, carga, descanso).
  function renderExerciseEditor(exercise, index) {
    const source = 'draft';
    const category = CATEGORY_BY_ID.get(exercise.categoryId) || activeCategory();
    const cardio = isCardio(exercise);
    const removeButton = `<button class="icon-btn" type="button" data-remove-exercise="${esc(exercise.id)}" aria-label="Remover ${esc(exercise.name)}">×</button>`;
    const fields = cardio
      ? `<div class="ex-fields ex-cardio">${durationField(exercise, 'durationSeconds', source, '', 'Tempo de cardio', '05:00')}${speedField(exercise, source, '')}</div>`
      : `<div class="ex-fields ex-strength">${numberField(exercise, 'sets', 'Séries', 3, source, '')}${numberField(exercise, 'reps', 'Repetições', 12, source, '')}${loadField(exercise, source, '')}${durationField(exercise, 'restSeconds', source, '', 'Descanso', '01:30')}</div>`;
    return `<article class="ex ${cardio ? 'is-cardio' : ''}"><div class="ex-top"><span class="ex-n">${String(index + 1).padStart(2, '0')}</span><div class="ex-id"><strong>${esc(exercise.name)}</strong><small>${esc(category.label)}${cardio ? ' · por tempo' : ''}</small></div>${removeButton}</div>${fields}</article>`;
  }

  // Lista lateral de treinos já salvos (com Editar / Excluir).
  function renderSavedWorkoutList() {
    if (!data.workouts.length) return `<p class="empty">Seus treinos salvos aparecerão aqui para você conferir ou editar.</p>`;
    const items = data.workouts.map((workout) => {
      const days = daysOfWorkout(workout.id);
      const daysText = days.length ? days.map((day) => DAYS[day].short).join(', ') : 'sem dia definido';
      const exerciseItems = workout.exercises.map((exercise) => {
        const detail = isCardio(exercise) ? cardioSummary(exercise.durationSeconds, exercise.speedKmh) : `${exercise.sets}×${exercise.reps}`;
        return `<li>${esc(exercise.name)} <small>${detail}</small></li>`;
      }).join('');
      return `<details class="saved">
      <summary><span><strong>${esc(workout.name)}</strong><small>${plural(workout.exercises.length, 'exercício', 'exercícios')} · ${daysText}</small></span><svg viewBox="0 0 24 24" aria-hidden="true"><path d="m6 9 6 6 6-6"/></svg></summary>
      <ul>${exerciseItems}</ul>
      <div class="saved-actions"><button type="button" data-action="edit-workout" data-workout-id="${esc(workout.id)}">Editar</button><button type="button" class="btn-danger" data-action="delete-workout" data-workout-id="${esc(workout.id)}">Excluir</button></div>
    </details>`;
    });
    return `<div class="saved-list">${items.join('')}</div>`;
  }

  // Tela completa de montagem: formulário à esquerda, treinos salvos à direita.
  function renderSetup() {
    const draft = ui.draft;
    const chosenCount = draft.exercises.length;
    const errorText = ui.error ? `<p class="msg-error" role="alert">${esc(ui.error)}</p>` : '';
    const backButton = data.hasPlan ? `<button type="button" data-action="cancel-setup">Voltar à rotina</button>` : '';
    const saveErrorText = ui.saveError ? `<p class="msg-error save-error" role="alert">${esc(ui.saveError)}</p>` : '';
    const exerciseList = chosenCount
      ? draft.exercises.map((exercise, index) => renderExerciseEditor(exercise, index)).join('')
      : `<p class="empty">Sua lista está esperando pelo primeiro exercício.</p>`;
    const dayChips = DAYS.map((day, index) => `<button type="button" class="chip day-chip" data-draft-day="${index}" aria-pressed="${draft.days.includes(index)}" aria-label="${day.name}">${day.short}</button>`).join('');
    return appFrame(`<div class="org-top"><div class="org-title"><div><h1>Monte seu treino</h1><p class="subtitle">Escolha a categoria, toque nos exercícios, marque os dias da semana e salve. O nome do treino é gerado sozinho.</p></div>${backButton}</div></div>
      <div class="org-grid"><section class="card builder" aria-labelledby="builder-title">
        <header class="card-head"><span class="kicker">${draft.id ? 'Editando treino salvo' : 'Novo treino'}</span><h2 id="builder-title">${esc(previewWorkoutName())}</h2></header>
        <form id="workout-form" novalidate>
          <div class="picker">${renderCategoryPicker()}<div class="picks" id="catalog-list">${renderCatalog()}</div>
            <div class="manual"><input id="manual-exercise-name" type="text" maxlength="60" placeholder="Outro exercício? Digite o nome" autocomplete="off" aria-label="Nome do exercício manual" /><button type="button" data-action="add-manual">Adicionar</button></div></div>
          ${errorText}
          <h3 class="sub-head">Exercícios do treino <small>${plural(chosenCount, 'exercício', 'exercícios')}</small></h3>
          <div class="ex-list">${exerciseList}</div>
          <h3 class="sub-head">Dias da semana <small>Em quais dias você faz este treino?</small></h3>
          <div class="week-pick" role="group" aria-label="Dias da semana deste treino">${dayChips}</div>
          ${saveErrorText}
          <div class="form-actions"><button type="button" data-action="save-add">Criar próximo treino</button><button type="submit" class="btn-primary">Salvar e prosseguir para o treino <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 12h14M13 6l6 6-6 6"/></svg></button></div>
        </form></section>
        <aside class="card side" aria-labelledby="saved-title"><header class="card-head"><span class="kicker">${plural(data.workouts.length, 'treino pronto', 'treinos prontos')}</span><h2 id="saved-title">Treinos já salvos</h2></header>${renderSavedWorkoutList()}</aside></div>`);
  }

  /* ---------- 6.3 Tela da rotina (dashboard) ---------- */

  // Duração usada pelo cronômetro: cardio conta o tempo previsto; força conta o descanso entre séries.
  function timerDurationFor(exercise) {
    return isCardio(exercise) ? Number(exercise.durationSeconds) || 300 : Number(exercise.restSeconds) || 90;
  }
  // Se este exercício é o que está no cronômetro, usa o estado ao vivo; senão, o valor inicial.
  function timerValues(exercise) {
    const isCurrent = timer.exerciseId === exercise.id;
    const duration = isCurrent ? timer.duration : timerDurationFor(exercise);
    const remaining = isCurrent ? timer.remaining : duration;
    const progressPercent = duration > 0 ? clamp(((duration - remaining) / duration) * 100, 0, 100) : 0;
    return { isCurrent, duration, remaining, progressPercent };
  }
  // Texto do botão principal do cronômetro.
  function timerLabel(values, isRunning) {
    if (values.isCurrent && values.remaining === 0) return 'Concluído';
    if (isRunning) return 'Pausar';
    if (values.isCurrent && values.remaining !== values.duration) return 'Continuar';
    return 'Iniciar';
  }

  // Cartão de um exercício na sessão do dia: métricas editáveis + cronômetro.
  function renderSessionExercise(exercise, index, workoutId) {
    const category = CATEGORY_BY_ID.get(exercise.categoryId) || CATEGORIES[0];
    const cardio = isCardio(exercise);
    const values = timerValues(exercise);
    const running = values.isCurrent && timer.running;
    const ids = `data-workout-id="${esc(workoutId)}" data-exercise-id="${esc(exercise.id)}"`;
    const restEditor = cardio ? '' : durationField(exercise, 'restSeconds', 'saved', workoutId, 'Descanso', '01:30');
    const prescription = cardio
      ? `<div class="ex-fields ex-cardio">${durationField(exercise, 'durationSeconds', 'saved', workoutId, 'Tempo do cardio', '05:00')}${speedField(exercise, 'saved', workoutId)}</div>`
      : `<div class="ex-fields ex-load">${loadField(exercise, 'saved', workoutId)}</div>`;
    const summary = cardio
      ? `${esc(category.label)} · ${cardioSummary(exercise.durationSeconds, exercise.speedKmh)}`
      : `${plural(Number(exercise.sets) || 3, 'série', 'séries')} · ${plural(Number(exercise.reps) || 12, 'repetição', 'repetições')} · ${esc(category.label)}`;
    return `<article class="ex ${cardio ? 'is-cardio' : ''}"><div class="ex-top"><span class="ex-n">${String(index + 1).padStart(2, '0')}</span><div class="ex-id"><strong>${esc(exercise.name)}</strong><small>${summary}</small></div></div>${prescription}
      <div class="timer ${running ? 'running' : ''}"><div class="timer-read"><strong>${cardio ? 'Cronômetro do cardio' : 'Descanso entre séries'}</strong><span class="timer-digits" data-timer-text="${esc(exercise.id)}">${formatDuration(values.remaining)}</span><small class="timer-note">${formatDuration(values.duration)} · ${cardio ? 'tempo previsto' : 'ajustável'}</small></div><progress max="100" value="${values.progressPercent}" data-timer-bar="${esc(exercise.id)}" aria-label="Progresso do cronômetro de ${esc(exercise.name)}"></progress>${restEditor}<div class="timer-btns"><button type="button" class="btn-primary" data-action="timer-toggle" ${ids}>${timerLabel(values, running)}</button><button type="button" data-action="timer-reset" ${ids}>Zerar</button></div></div></article>`;
  }

  // Um dia do calendário semanal (botão + lista de treinos mostrada no hover).
  function renderCalendarDay(day, index) {
    const date = dateForDay(index);
    const names = workoutsForDay(index).map((workout) => workout.name);
    const completed = data.completedDates.includes(dateISO(date));
    const isActive = ui.activeDay === index;
    const namesForLabel = names.length ? names.join(', ') : 'sem treino programado';
    const meta = names.length ? `<b>${names.length}</b><span> ${names.length === 1 ? 'treino' : 'treinos'}</span>` : `<span>Livre</span>`;
    const label = `${day.name}, ${formatDate(date, { day: 'numeric', month: 'long' })}, ${namesForLabel}${completed ? ', treino concluído' : ''}`;
    const nameList = names.length
      ? `<ul class="day-names" aria-hidden="true">${names.map((name, nameIndex) => `<li style="--i:${nameIndex}">${esc(name)}</li>`).join('')}</ul>`
      : '';
    return `<div class="day ${isActive ? 'active' : ''} ${completed ? 'completed' : ''}"><button type="button" class="day-btn" data-day="${index}" aria-pressed="${isActive}" aria-label="${esc(label)}"><span class="day-name">${day.short}</span><span class="day-num">${date.getDate()}</span><span class="day-meta">${meta}</span><span class="day-check" aria-hidden="true">${completed ? '✓' : ''}</span></button>${nameList}</div>`;
  }

  // Treinos do dia selecionado (ou o estado "dia livre").
  function renderSessions(workouts, done) {
    if (!workouts.length) {
      return `<div class="empty-box"><div><h3>Um espaço para respirar.</h3><p>Não há treino programado para ${lower(DAYS[ui.activeDay].name)} nesta semana.</p></div><button type="button" data-action="manage-workouts">Organizar treinos</button></div>`;
    }
    const cards = workouts.map((workout, workoutIndex) => `<section class="card session"><header class="card-head"><span class="kicker">${workouts.length > 1 ? `Treino ${workoutIndex + 1} do dia · ` : ''}${plural(workout.exercises.length, 'exercício', 'exercícios')}</span><h3>${esc(workout.name)}</h3><p class="hint">Ajuste as métricas e use o cronômetro de cada exercício.</p></header><div class="ex-list">${workout.exercises.map((exercise, index) => renderSessionExercise(exercise, index, workout.id)).join('')}</div></section>`);
    return `<div class="sessions">${cards.join('')}</div>
      <div class="complete-row"><p>${done ? 'Sessão concluída. Você pode desfazer se marcou por engano.' : 'Quando terminar os treinos deste dia, marque a sessão como concluída.'}</p><button type="button" class="${done ? 'is-done' : 'btn-primary'}" data-action="toggle-complete">${done ? 'Desfazer' : 'Marcar dia como concluído ✓'}</button></div>`;
  }

  // Tela completa da rotina: calendário + treino do dia + gráfico de progressão.
  function renderDashboard() {
    const weekStart = mondayForWeek(ui.weekOffset);
    const activeDate = dateForDay(ui.activeDay);
    const done = data.completedDates.includes(dateISO(activeDate));
    const dayName = lower(DAYS[ui.activeDay].name);
    return appFrame(`<div class="org-top"><div class="org-title"><div><h1>Sua rotina da semana</h1><p class="subtitle">Escolha um dia, acompanhe o treino e registre a sessão concluída.</p></div><div class="head-actions"><button type="button" data-action="manage-workouts">Editar treinos</button><button type="button" class="btn-primary" data-action="new-workout">+ Novo treino</button></div></div></div>
      <section class="card calendar" aria-labelledby="calendar-title"><header class="cal-head"><div><h2 id="calendar-title">Calendário de treino</h2><p class="hint">${weekLabel(weekStart)}${ui.weekOffset === 0 ? ' · Semana atual' : ''}</p></div><div class="cal-nav"><button type="button" data-action="week-prev" aria-label="Semana anterior">←</button><button type="button" data-action="week-current" aria-label="Voltar à semana atual">•</button><button type="button" data-action="week-next" aria-label="Próxima semana">→</button></div></header><div class="days" role="group" aria-label="Selecionar dia da semana">${DAYS.map(renderCalendarDay).join('')}</div><p class="hint cal-tip">Passe o mouse sobre um dia para ver os treinos programados.</p></section>
      <section class="today" aria-labelledby="today-title"><div class="sec-head"><div><span class="kicker">${formatDate(activeDate, { weekday: 'long', day: 'numeric', month: 'long' })}</span><h2 id="today-title">Treino de ${dayName}</h2></div></div>${renderSessions(workoutsForDay(ui.activeDay), done)}</section>
      ${renderProgressionPanel()}`);
  }

  /* ---------- 6.4 Gráfico de progressão (valores SIMULADOS, não é histórico real) ---------- */

  // Gera um hash numérico a partir de uma string (FNV-1a 32 bits).
  function hashString(text) {
    let hash = 2166136261;
    for (let index = 0; index < text.length; index += 1) {
      hash ^= text.charCodeAt(index);
      hash = Math.imul(hash, 16777619);
    }
    return hash >>> 0;
  }

  // Gera uma lista de valores simulados para o gráfico de progressão, com base no exercício e no seu valor atual.
  function progressionValues(exercise) {
    const cardio = isCardio(exercise);
    const seed = hashString(`${exercise.id}|${exercise.name}`);
    const current = cardio ? Number(exercise.speedKmh) : Number(exercise.weight);
    // Sem valor atual, inventa uma base plausível a partir do seed.
    const baseline = current > 0 ? current : cardio ? 5 + (seed % 6) * 0.7 : 15 + (seed % 8) * 5;
    const step = cardio ? Math.max(0.3, baseline * 0.05) : Math.max(1, baseline * 0.06);
    // Piso e arredondamento: cardio em décimos (mín. 1), carga em meios quilos (mín. 0,5).
    const tidy = (value) => {
      const safe = Math.max(cardio ? 1 : 0.5, value);
      return cardio ? Math.round(safe * 10) / 10 : Math.round(safe * 2) / 2;
    };
    const values = Array.from({ length: WEEKS_SIMULATED }, (_, week) => {
      if (week === WEEKS_SIMULATED - 1) return tidy(baseline); // última semana = valor real
      const jitter = (((seed >> (week * 4)) & 15) / 15 - 0.5) * step * 0.9;
      return tidy(baseline - step * (WEEKS_SIMULATED - 1 - week) + jitter);
    });
    return { values, unit: cardio ? 'km/h' : 'kg', metric: cardio ? 'Velocidade' : 'Carga' };
  }

  function formatMetric(value, unit) {
    const number = Number(value).toLocaleString('pt-BR', { minimumFractionDigits: unit === 'km/h' ? 1 : 0, maximumFractionDigits: 1 });
    return `${number} ${unit}`;
  }

  // Monta o gráfico de linha em SVG (+ os 3 indicadores acima dele).
  function renderChartBody(exercise, animate) {
    const { values, unit, metric } = progressionValues(exercise);
    const round1 = (number) => Math.round(number * 10) / 10;
    const width = 960, height = 260, left = 46, right = 18, top = 18, bottom = 34;

    // Escala vertical com uma folga de 18% acima e abaixo.
    const minRaw = Math.min(...values), maxRaw = Math.max(...values);
    const pad = (maxRaw - minRaw || 1) * 0.18;
    const minValue = Math.max(0, minRaw - pad), maxValue = maxRaw + pad;
    const x = (index) => left + (index * (width - left - right)) / (values.length - 1);
    const y = (value) => round1(top + (1 - (value - minValue) / (maxValue - minValue || 1)) * (height - top - bottom));

    // Geometria: pontos, linha, área preenchida e marcas do eixo vertical.
    const points = values.map((value, index) => ({ x: round1(x(index)), y: y(value) }));
    const line = points.map((point, index) => `${index ? 'L' : 'M'}${point.x} ${point.y}`).join(' ');
    const area = `${line} L${points[points.length - 1].x} ${height - bottom} L${points[0].x} ${height - bottom} Z`;
    const ticks = [0, 1, 2, 3].map((tick) => minValue + ((maxValue - minValue) * tick) / 3);

    // Variação entre a primeira e a última semana.
    const first = values[0], last = values[values.length - 1];
    const delta = last - first;
    const percent = first > 0 ? Math.round((delta / first) * 100) : 0;
    const sign = delta > 0 ? '+' : delta < 0 ? '−' : '';
    const deltaText = `${sign}${formatMetric(Math.abs(delta), unit)} (${sign}${Math.abs(percent)}%)`;
    const ariaPoints = values.map((value, index) => `${WEEK_LABELS[index]}: ${formatMetric(value, unit)}`).join('; ');

    // Peças do SVG: grade com rótulos do eixo vertical e pontos com rótulos das semanas.
    const grid = ticks.map((tick) => `<line class="grid" x1="${left}" x2="${width - right}" y1="${y(tick)}" y2="${y(tick)}"></line><text class="axis" x="${left - 8}" y="${y(tick) + 3}" text-anchor="end">${Number(tick).toLocaleString('pt-BR', { maximumFractionDigits: unit === 'km/h' ? 1 : 0 })}</text>`).join('');
    const dots = points.map((point, index) => `<g class="dot" style="--i:${index}"><circle cx="${point.x}" cy="${point.y}" r="5"></circle><title>${WEEK_LABELS[index]}: ${formatMetric(values[index], unit)}</title></g><text class="axis" x="${point.x}" y="${height - 10}" text-anchor="middle">${WEEK_LABELS[index]}</text>`).join('');

    return `<div class="chart ${animate ? 'animate' : ''}">
      <ul class="kpis"><li><small>Há 4 semanas</small><strong>${formatMetric(first, unit)}</strong></li><li><small>Atual</small><strong>${formatMetric(last, unit)}</strong></li><li><small>Variação</small><strong class="${delta >= 0 ? 'up' : 'down'}">${deltaText}</strong></li></ul>
      <svg viewBox="0 0 ${width} ${height}" role="img" aria-label="${esc(`${metric} simulada de ${exercise.name} nas últimas ${WEEKS_SIMULATED} semanas, em ${unit}. ${ariaPoints}`)}">
        ${grid}
        <text class="axis axis-unit" x="${left}" y="10">${unit}</text>
        <path class="area" d="${area}"></path>
        <path class="line" d="${line}" pathLength="1" fill="none"></path>
        ${dots}
      </svg></div>`;
  }

  // Exercício exibido no gráfico de um treino (o escolhido no select, ou o primeiro).
  function selectedExercise(workout) {
    const wanted = ui.progressSel[workout.id];
    return workout.exercises.find((exercise) => exercise.id === wanted) || workout.exercises[0] || null;
  }

  // Bloco de estatísticas de um treino: select de exercício + gráfico.
  function renderStatsBlock(workout, index) {
    const exercise = selectedExercise(workout);
    const dayName = lower(DAYS[ui.activeDay].name);
    const options = workout.exercises
      .map((item) => `<option value="${esc(item.id)}" ${exercise && item.id === exercise.id ? 'selected' : ''}>${esc(item.name)}</option>`)
      .join('');
    const select = exercise
      ? `<label class="field stats-select"><span>Exercício</span><select data-progress-select data-workout-id="${esc(workout.id)}" aria-label="Exercício exibido no gráfico de ${esc(workout.name)}">${options}</select></label>`
      : '';
    const chart = exercise ? renderChartBody(exercise, false) : `<p class="empty">Este treino ainda não tem exercícios.</p>`;
    return `<article class="card stats" data-stats="${esc(workout.id)}"><header class="stats-head"><div><span class="kicker">${esc(workout.name)} · ${dayName}</span><h3>Estatísticas do Treino ${index + 1}</h3></div>
      ${select}</header>
      <div class="chart-host" data-chart data-workout-id="${esc(workout.id)}">${chart}</div></article>`;
  }

  // Seção de progressão: um bloco de estatísticas por treino do dia selecionado.
  function renderProgressionPanel() {
    const workouts = workoutsForDay(ui.activeDay);
    const dayName = lower(DAYS[ui.activeDay].name);
    const blocks = workouts.length
      ? workouts.map(renderStatsBlock).join('')
      : `<p class="empty-box">Não há treino em ${dayName}. Escolha, no calendário, um dia com treino para ver as estatísticas.</p>`;
    return `<section class="progression" aria-labelledby="progression-title"><div class="sec-head"><div><span class="kicker">Últimas ${WEEKS_SIMULATED} semanas · ${DAYS[ui.activeDay].name}</span><h2 id="progression-title">Progressão de carga</h2></div></div>
      <div class="stats-list">${blocks}</div><p class="hint">Valores demonstrativos, não são um histórico real de treinos. Exercícios de cardio mostram velocidade em km/h; os demais, carga em kg.</p></section>`;
  }

  /* ==========================================================================
     7. AÇÕES
     ========================================================================== */

  /* ---------- 7.1 Montagem e gerenciamento de treinos ---------- */

  // Clique num preset do catálogo: adiciona ao treino ou, se já estiver lá, remove
  function addPreset(preset, categoryId) {
    const key = lower(preset.name);
    const existing = ui.draft.exercises.find((exercise) => lower(exercise.name) === key);
    if (existing) ui.draft.exercises = ui.draft.exercises.filter((exercise) => exercise.id !== existing.id);
    else ui.draft.exercises.push(makeExercise(preset.name, categoryId, preset));
    ui.error = '';
    render();
  }

  // Adiciona um exercício digitado à mão (usa a categoria aberta no seletor)
  function addManual() {
    const name = document.getElementById('manual-exercise-name')?.value.trim() || '';
    if (!name) {
      ui.error = 'Digite somente o nome do exercício para adicioná-lo.';
      render();
      document.getElementById('manual-exercise-name')?.focus();
      return;
    }
    if (ui.draft.exercises.some((exercise) => lower(exercise.name) === lower(name))) {
      ui.error = 'Esse exercício já está nesta lista.';
      render();
      return;
    }
    ui.draft.exercises.push(makeExercise(name, ui.categoryId));
    ui.error = '';
    render();
  }

  // Marca/desmarca um dia da semana no rascunho
  function toggleDraftDay(day, button) {
    const days = new Set(ui.draft.days || []);
    if (days.has(day)) days.delete(day); else days.add(day);
    ui.draft.days = Array.from(days).sort((a, b) => a - b);
    button.setAttribute('aria-pressed', String(days.has(day)));
    ui.saveError = '';
    root.querySelector('.save-error')?.remove();
  }

  // Grava o rascunho em data.workouts e atualiza o calendário (data.schedule)
  function commitDraft() {
    const id = ui.draft.id || makeId();
    const workout = {
      id,
      name: automaticWorkoutName(letterForWorkout(id), ui.draft.exercises),
      exercises: clone(ui.draft.exercises),
    };
    const existing = data.workouts.findIndex((item) => item.id === id);
    if (existing >= 0) data.workouts[existing] = workout;
    else data.workouts.push(workout);

    // Em cada dia: tira o treino e coloca de volta só nos dias marcados
    const days = new Set((ui.draft.days || []).map(Number));
    DAYS.forEach((_, index) => {
      const ids = scheduledIds(index).filter((item) => item !== id);
      if (days.has(index)) ids.push(id);
      data.schedule[index] = ids;
    });
    persist();
    return workout;
  }

  // Mostra um erro de salvamento perto dos botões
  function showSaveError(message) {
    ui.error = '';
    ui.saveError = message;
    render();
    root.querySelector('.save-error')?.scrollIntoView({ block: 'center', behavior: 'smooth' });
  }

  // Confirma a rotina e vai para o dashboard, já no dia mais útil
  function goToRoutine() {
    data.hasPlan = true;
    persist();
    stopTimer();
    Object.assign(ui, { draft: makeDraft(), screen: 'dashboard', weekOffset: 0, error: '', saveError: '' });
    // Se não houver treino hoje, vai para o primeiro dia da semana que tiver treino
    const today = currentDayIndex();
    const firstWithWorkouts = DAYS.findIndex((_, index) => workoutsForDay(index).length);
    ui.activeDay = workoutsForDay(today).length || firstWithWorkouts < 0 ? today : firstWithWorkouts;
    render();
    window.scrollTo(0, 0);
  }

  // Salva o treino atual e decide se vai para o próximo treino ou para a rotina
  function saveWorkout(next) {
    const hasContent = ui.draft.exercises.length > 0;
    ui.saveError = '';
    ui.error = '';

    if (next === 'add') {
      if (!hasContent) return showSaveError('Adicione pelo menos um exercício para criar o próximo treino.');
      commitDraft();
      ui.draft = makeDraft();
      render();
      document.querySelector('.builder')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
      return;
    }

    if (!hasContent) { // só "prosseguir" com o que já está salvo
      if (!data.workouts.length) return showSaveError('Monte pelo menos um treino para prosseguir.');
      if (!hasScheduledWorkout()) return showSaveError('Seus treinos salvos ainda não têm dias marcados. Edite um treino e escolha os dias da semana.');
      return goToRoutine();
    }

    // Precisa de ao menos um dia: neste treino ou em outro treino já agendado
    if (!ui.draft.days.length && !hasScheduledWorkout(ui.draft.id)) {
      return showSaveError('Marque pelo menos um dia da semana para este treino.');
    }
    commitDraft();
    goToRoutine();
  }

  // Carrega um treino salvo no formulário para edição
  function editWorkout(workoutId) {
    const workout = findWorkout(workoutId);
    if (!workout) return;
    ui.draft = { ...clone(workout), days: daysOfWorkout(workout.id) };
    ui.categoryId = workout.exercises[0]?.categoryId || 'warmup';
    ui.saveError = '';
    ui.error = '';
    ui.screen = 'setup';
    render();
    window.scrollTo(0, 0);
  }

  // Mostra um diálogo de confirmação
  function confirmDialog({ title, message, confirmLabel, cancelLabel }) {
    return new Promise((resolve) => {
      const dialog = document.createElement('dialog');
      dialog.className = 'confirm-dialog';
      dialog.innerHTML = `<form method="dialog" class="confirm-box"><h2 class="confirm-title">${esc(title)}</h2><p class="confirm-text">${esc(message)}</p><div class="confirm-actions"><button type="submit" value="cancel">${esc(cancelLabel)}</button><button type="submit" value="ok" class="btn-danger">${esc(confirmLabel)}</button></div></form>`;
      dialog.addEventListener('close', () => { resolve(dialog.returnValue === 'ok'); dialog.remove(); });
      dialog.addEventListener('click', (event) => { if (event.target === dialog) dialog.close('cancel'); });
      document.body.appendChild(dialog);
      dialog.showModal();
    });
  }

  // Exclui um treino (e o remove de todos os dias planejados), depois de confirmar
  async function removeWorkout(workoutId) {
    const workout = findWorkout(workoutId);
    if (!workout) return;
    const confirmed = await confirmDialog({
      title: 'Excluir treino?',
      message: `“${workout.name}” será excluído e também removido dos dias planejados.`,
      confirmLabel: 'Excluir',
      cancelLabel: 'Cancelar',
    });
    if (!confirmed) return;
    // Se o cronômetro era de um exercício deste treino, zera
    if (workout.exercises.some((exercise) => exercise.id === timer.exerciseId)) {
      stopTimer();
      timer = { ...EMPTY_TIMER };
    }
    data.workouts = data.workouts.filter((item) => item.id !== workoutId);
    for (const day of Object.keys(data.schedule)) {
      data.schedule[day] = scheduledIds(day).filter((id) => id !== workoutId);
    }
    ui.error = '';
    persist();
    render();
  }

  // Abre a tela de montagem com um rascunho em branco.
  function goToSetup() {
    stopTimer();
    ui.draft = makeDraft();
    ui.error = '';
    ui.screen = 'setup';
    render();
    window.scrollTo(0, 0);
  }

  // Marca/desmarca o dia selecionado como concluído.
  function toggleCompleteDay() {
    const key = dateISO(dateForDay(ui.activeDay));
    data.completedDates = data.completedDates.includes(key)
      ? data.completedDates.filter((date) => date !== key)
      : [...data.completedDates, key];
    persist();
    render();
  }

  /* ---------- 7.2 Edição dos campos dos exercícios (inputs) ---------- */

  // Acha o exercício ligado ao input/botão pelos atributos data-*.
  function findExerciseFromTarget(target) {
    const { exerciseId, source, workoutId } = target.dataset;
    if (!exerciseId) return null;
    if (source === 'draft') return ui.draft.exercises.find((item) => item.id === exerciseId) || null;
    return findExercise(workoutId, exerciseId) || null;
  }

  // Tempo: "mm:ss" dentro dos limites. Número: inválido vira o mínimo; depois limita e arredonda.
  function readField(field, text) {
    if (TIME_FIELDS.includes(field)) {
      const match = String(text).trim().match(/^(\d{1,3}):([0-5]\d)$/);
      const seconds = match ? Number(match[1]) * 60 + Number(match[2]) : null;
      return seconds !== null && seconds >= LIMITS[field][0] && seconds <= LIMITS[field][1] ? seconds : null;
    }
    const typed = Number(text);
    return normalizeNumber(field, Number.isFinite(typed) ? typed : LIMITS[field][0]);
  }

  // Chamado quando a pessoa termina de editar um campo (evento "change")
  function updateExerciseField(target) {
    const exercise = findExerciseFromTarget(target);
    const field = target.dataset.field;
    if (!exercise || !field) return;
    const isTime = TIME_FIELDS.includes(field);
    const value = readField(field, target.value);

    if (value === null) { // tempo inválido: mostra o erro e volta ao valor anterior
      ui.error = 'Informe o tempo no formato mm:ss (minutos:segundos).';
      render();
      return;
    }
    exercise[field] = value;
    target.value = isTime ? formatDuration(value) : String(value);
    ui.error = '';

    const isSaved = target.dataset.source === 'saved';
    if (isSaved) persist();

    // Mudou o tempo que o cronômetro está usando: reinicia o cronômetro com o novo valor.
    const timeField = isCardio(exercise) ? 'durationSeconds' : 'restSeconds';
    if (field === timeField && timer.exerciseId === exercise.id) {
      stopTimer();
      timer.duration = value;
      timer.remaining = value;
      syncTimerUI();
    }
    // Carga/velocidade alimentam o gráfico, então ele é redesenhado.
    if (isSaved && (field === 'weight' || field === 'speedKmh')) refreshProgressionChart();
  }

  // Botões − / + da carga (passo de 1 kg, arredondado a 0,5).
  function adjustWeight(button) {
    const exercise = findExerciseFromTarget(button);
    if (!exercise) return;
    exercise.weight = normalizeNumber('weight', (Number(exercise.weight) || 0) + Number(button.dataset.delta));
    if (button.dataset.source === 'saved') {
      persist();
      const field = elementByData('[data-field="weight"]', 'exerciseId', exercise.id);
      if (field) field.value = String(exercise.weight);
      refreshProgressionChart();
    } else {
      render();
    }
  }

  /* ---------- 7.3 Cronômetro ---------- */

  // Acha um elemento pelo seletor e pelo valor de um atributo data-*.
  function elementByData(selector, key, value) {
    return Array.from(root.querySelectorAll(selector)).find((element) => element.dataset[key] === value) || null;
  }

  function stopTimer() {
    if (timerInterval) window.clearInterval(timerInterval);
    timerInterval = null;
    timer.running = false;
  }
  // Estado inicial do cronômetro para um exercício.
  function newTimer(exercise) {
    const duration = timerDurationFor(exercise);
    return { exerciseId: exercise.id, duration, remaining: duration, running: false };
  }
  // Liga (ou só para) o intervalo que desconta 1 segundo por vez.
  function beginTimer(shouldRun) {
    stopTimer();
    if (!shouldRun) return;
    timer.running = true;
    timerInterval = window.setInterval(() => {
      timer.remaining = Math.max(0, timer.remaining - 1);
      if (timer.remaining === 0) stopTimer();
      syncTimerUI();
    }, 1000);
  }
  // Iniciar / Pausar / Continuar. Troca de exercício ou terminou -> recomeça do zero.
  function toggleTimer(exerciseId, workoutId) {
    const exercise = findExercise(workoutId, exerciseId);
    if (!exercise) return;
    const restart = timer.exerciseId !== exerciseId || timer.remaining <= 0;
    if (restart) timer = newTimer(exercise);
    beginTimer(restart || !timer.running);
    syncTimerUI();
  }
  function resetTimer(exerciseId, workoutId) {
    const exercise = findExercise(workoutId, exerciseId);
    if (!exercise) return;
    stopTimer();
    timer = newTimer(exercise);
    syncTimerUI();
  }
  // Atualiza só os elementos do cronômetro na tela (sem re-renderizar tudo a cada segundo).
  function syncTimerUI() {
    const exercise = timer.exerciseId ? findExerciseById(timer.exerciseId) : null;
    if (!exercise) return;
    const bar = elementByData('[data-timer-bar]', 'timerBar', exercise.id);
    const text = elementByData('[data-timer-text]', 'timerText', exercise.id);
    if (!bar || !text) return;
    const values = timerValues(exercise);
    const box = bar.closest('.timer');
    bar.value = values.progressPercent;
    box?.classList.toggle('running', timer.running);
    text.textContent = formatDuration(timer.remaining);
    const button = elementByData('[data-action="timer-toggle"]', 'exerciseId', exercise.id);
    if (button) button.textContent = timerLabel(values, timer.running);
    const note = box?.querySelector('.timer-note');
    if (note) note.textContent = `${formatDuration(timer.duration)} · ${isCardio(exercise) ? 'tempo previsto' : 'ajustável'}`;
  }

  /* ---------- 7.4 Gráfico ---------- */

  // Redesenha todos os gráficos visíveis (depois de mudar carga/velocidade).
  function refreshProgressionChart() {
    root.querySelectorAll('[data-chart]').forEach((host) => {
      const workout = findWorkout(host.dataset.workoutId);
      const exercise = workout ? selectedExercise(workout) : null;
      if (exercise) host.innerHTML = renderChartBody(exercise, false);
    });
  }
  // Troca o exercício mostrado no gráfico (com animação).
  function changeProgressExercise(select) {
    const workoutId = select.dataset.workoutId;
    const exercise = findExercise(workoutId, select.value);
    const host = Array.from(root.querySelectorAll('[data-chart]')).find((element) => element.dataset.workoutId === workoutId);
    if (!exercise || !host) return;
    ui.progressSel[workoutId] = exercise.id;
    host.innerHTML = renderChartBody(exercise, true);
  }

  /* ==========================================================================
     8. EVENTOS: click, change e submit.
     ========================================================================== */

  // Tabela de ações para os botões com data-action. Cada ação recebe o botão clicado como argumento.
  const ACTIONS = {
    'new-workout': goToSetup,
    'manage-workouts': goToSetup,
    'cancel-setup': () => { ui.screen = 'dashboard'; ui.error = ''; render(); },
    'save-add': () => saveWorkout('add'),
    'add-manual': addManual,
    'toggle-complete': toggleCompleteDay,
    'week-prev': () => { ui.weekOffset -= 1; render(); },
    'week-next': () => { ui.weekOffset += 1; render(); },
    'week-current': () => { ui.weekOffset = 0; render(); },
    'timer-toggle': (button) => toggleTimer(button.dataset.exerciseId, button.dataset.workoutId),
    'timer-reset': (button) => resetTimer(button.dataset.exerciseId, button.dataset.workoutId),
    'edit-workout': (button) => editWorkout(button.dataset.workoutId),
    'delete-workout': (button) => removeWorkout(button.dataset.workoutId),
  };

  // Um único listener de clique para o app inteiro.
  root.addEventListener('click', (event) => {
    const button = event.target.closest('button');
    if (!button) return;
    const { action, draftDay, day, category, addExercise, removeExercise, adjust } = button.dataset;

    // Marcar/desmarcar dia no formulário.
    if (draftDay !== undefined) return toggleDraftDay(Number(draftDay), button);

    // Se não for uma ação conhecida, tenta interpretar o clique como navegação no calendário ou no seletor de categoria.
    if (action !== 'save-add') ui.saveError = '';
    if (ACTIONS[action]) return ACTIONS[action](button);

    if (day !== undefined) { // dia do calendário
      ui.activeDay = Number(day);
      return render();
    }
    if (category !== undefined) { // categoria do seletor
      ui.categoryId = category;
      ui.error = '';
      return render();
    }
    if (addExercise !== undefined) { // preset do catálogo
      const categoryId = button.dataset.categoryId;
      const preset = CATEGORY_BY_ID.get(categoryId)?.exercises[Number(addExercise)];
      if (preset) addPreset(preset, categoryId);
      return;
    }
    if (removeExercise !== undefined) { // × no exercício do rascunho
      ui.draft.exercises = ui.draft.exercises.filter((item) => item.id !== removeExercise);
      ui.error = '';
      return render();
    }
    if (adjust === 'weight') adjustWeight(button); // botões − / + da carga
  });

  // Campos editados (change) e troca do exercício do gráfico.
  root.addEventListener('change', (event) => {
    const target = event.target;
    if (target.matches('[data-progress-select]')) return changeProgressExercise(target);
    if (target.matches('[data-field][data-exercise-id]')) updateExerciseField(target);
  });

  // Submissão do formulário de treino (botão "Salvar e prosseguir" ou Enter).
  root.addEventListener('submit', (event) => {
    if (event.target.id !== 'workout-form') return;
    event.preventDefault();
    saveWorkout('proceed');
  });

  /* ==========================================================================
     9. INICIALIZAÇÃO
     ========================================================================== */
  render();
})();