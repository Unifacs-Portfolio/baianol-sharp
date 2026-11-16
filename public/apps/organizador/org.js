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

  const templateContent = (id) => document.getElementById(id).content;

  const DAYS = Array.from(templateContent('org-days').querySelectorAll('li'), (item) => ({
    short: item.dataset.short,
    name: item.textContent.trim(),
  }));

  const CATALOG_NUMBERS = ['sets', 'reps', 'restSeconds', 'durationSeconds', 'speedKmh'];
  function readCatalogNumbers(element) {
    return Object.fromEntries(
      CATALOG_NUMBERS.filter((key) => key in element.dataset).map((key) => [key, Number(element.dataset[key])]),
    );
  }

  const CATEGORIES = Array.from(templateContent('org-catalog').querySelectorAll('section'), (section) => ({
    id: section.dataset.id,
    label: section.querySelector('h3').textContent.trim(),
    description: section.querySelector('p').textContent.trim(),
    kind: section.dataset.kind,
    ...readCatalogNumbers(section),
    exercises: Array.from(section.querySelectorAll('li'), (item) => ({
      name: item.textContent.trim(),
      ...readCatalogNumbers(item),
    })),
  }));

  const CATEGORY_BY_ID = new Map(CATEGORIES.map((category) => [category.id, category]));

  const GROUPS = Array.from(templateContent('org-groups').querySelectorAll('li'), (item) => [
    item.textContent.trim(),
    item.dataset.categories.split(' '),
  ]);

  const WEEK_LABELS = Array.from(templateContent('org-week-labels').querySelectorAll('li'), (item) => item.textContent.trim());

  const TEXTS = Object.fromEntries(
    Array.from(templateContent('org-texts').querySelectorAll('[data-text]'), (item) => [item.dataset.text, item.textContent]),
  );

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

  const TIME_FIELDS = ['restSeconds', 'durationSeconds'];// Campos digitados em mm:ss 
  const WEEKS_SIMULATED = 5; // Gráfico de progressão: quantas semanas (simuladas).

  /* ==========================================================================
     2. UTILITÁRIOS GERAIS
     ========================================================================== */

  // ---- Texto e valores básicos ----
  function clone(value) { return JSON.parse(JSON.stringify(value)); }
  function makeId() { return window.crypto?.randomUUID?.() || `ot-${Date.now()}-${Math.random().toString(16).slice(2, 8)}`; }
  function clamp(value, minimum, maximum) { return Math.min(maximum, Math.max(minimum, value)); }
  function lower(text) { return String(text).toLocaleLowerCase('pt-BR'); }

  // ---- Textos e templates (o conteúdo vem do index.html) ----

  // Troca cada {{chave}} do texto pelo valor correspondente.
  function interpolate(source, values, origin) {
    return source.replace(/\{\{(\w+)\}\}/g, (_, key) => {
      if (!(key in values)) {
        console.warn(`index.html (${origin}): falta o valor de {{${key}}}`);
        return '';
      }
      return String(values[key] ?? '');
    });
  }

  // Texto do dicionário do index.html (<template id="org-texts">).
  function msg(key, values = {}) {
    if (!(key in TEXTS)) console.warn(`index.html: texto "${key}" não encontrado`);
    return interpolate(TEXTS[key] ?? '', values, key);
  }

  // "3 exercícios": usa as chaves "<chave>.one" e "<chave>.many" do dicionário.
  function plural(count, key) { return msg(`${key}.${count === 1 ? 'one' : 'many'}`, { count }); }

  function build(id, values = {}, slots = {}) {
    const template = document.getElementById(id);
    if (!template) throw new Error(`Template "${id}" não encontrado no index.html`);
    const fragment = document.importNode(template.content, true);
    // Quebras de linha e recuos soltos nas pontas do modelo não fazem parte do conteúdo.
    for (const edge of ['firstChild', 'lastChild']) {
      while (fragment[edge]?.nodeType === Node.TEXT_NODE && !fragment[edge].nodeValue.trim()) fragment[edge].remove();
    }

    const emptyTexts = [];
    const walker = document.createTreeWalker(fragment, NodeFilter.SHOW_ELEMENT | NodeFilter.SHOW_TEXT);
    for (let node = walker.nextNode(); node; node = walker.nextNode()) {
      if (node.nodeType === Node.TEXT_NODE) {
        if (!node.nodeValue.includes('{{')) continue;
        node.nodeValue = interpolate(node.nodeValue, values, id);
        if (!node.nodeValue) emptyTexts.push(node);
        continue;
      }
      for (const attribute of Array.from(node.attributes)) {
        if (attribute.name.startsWith(':')) { // ":x" no modelo vira o atributo "x" (ver comentário no index.html)
          node.setAttribute(attribute.name.slice(1), interpolate(attribute.value, values, id));
          node.removeAttribute(attribute.name);
          continue;
        }
        const optional = attribute.value.match(/^\{\{(\w+)\?\}\}$/);
        if (optional) {
          const value = values[optional[1]];
          if (value === undefined || value === null || value === false || value === '') node.removeAttribute(attribute.name);
          else attribute.value = String(value);
        } else if (attribute.value.includes('{{')) {
          attribute.value = interpolate(attribute.value, values, id);
        }
      }
    }
    emptyTexts.forEach((node) => node.remove());

    fragment.querySelectorAll('slot[name]').forEach((slot) => {
      const content = slots[slot.getAttribute('name')];
      slot.replaceWith(...(content === undefined || content === null || content === false ? [] : [].concat(content)));
    });
    return fragment;
  }
  // Para modelos com um único elemento na raiz.
  function buildElement(id, values, slots) { return build(id, values, slots).firstElementChild; }
  // Para modelos de SVG (o <svg> do modelo é só um embrulho): devolve os nós de dentro dele.
  function buildSvgParts(id, values) { return Array.from(buildElement(id, values).childNodes); }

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
    return msg('week-range', { start: formatDate(start), end: formatDate(end, endOptions) });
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
      ? msg('storage-error')
      : msg('storage-ok');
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
  const root = document.getElementById('app'); // vou beber agua ja volto by erick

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
    root.replaceChildren(ui.screen === 'dashboard' ? renderDashboard() : renderSetup());
  }

  /* ---------- 6.1 Estrutura comum e campos de edição ---------- */

  // Todo conteúdo ganha o aviso de armazenamento no rodapé
  function appFrame(content) {
    const note = buildElement('tpl-storage-note', { message: storageMessage() });
    note.classList.toggle('is-error', ui.persistenceWarning);
    content.append(note);
    return content;
  }
  // Valores que ligam um input/botão ao exercício que ele edita (data-source, data-workout-id, data-exercise-id)
  function exerciseRef(exercise, source, workoutId) {
    return { source, workoutId: source === 'draft' ? '' : workoutId, exerciseId: exercise.id, name: exercise.name };
  }
  // Campo de tempo (mm:ss)
  const durationField = (templateId, exercise, field, source, workoutId) =>
    build(templateId, { ...exerciseRef(exercise, source, workoutId), value: formatDuration(exercise[field]) });

  // Formata o resumo de um exercício de cardio: "05:00 · 4,5 km/h"
  const cardioSummary = (dur, spd) => msg('cardio-summary', { duration: formatDuration(dur), speed: (+spd).toLocaleString('pt-BR') });
  function speedField(exercise, source, workoutId) {
    const [min, max] = LIMITS.speedKmh;
    return build('tpl-field-speed', { ...exerciseRef(exercise, source, workoutId), min, max, value: Number(exercise.speedKmh) || 0 });
  }
  function numberField(templateId, exercise, field, fallback, source, workoutId) {
    const [min, max] = LIMITS[field];
    return build(templateId, { ...exerciseRef(exercise, source, workoutId), min, max, value: limit(field, Number(exercise[field]) || fallback) });
  }
  // Carga em kg com botões − / +.
  function loadField(exercise, source, workoutId) {
    const [min, max] = LIMITS.weight;
    return build('tpl-field-load', { ...exerciseRef(exercise, source, workoutId), min, max, value: Math.max(0, Number(exercise.weight) || 0) });
  }

  /* ---------- 6.2 Tela de montagem do treino (setup) ---------- */

  // Botões das categorias de exercícios.
  function renderCategoryPicker() {
    const active = activeCategory();
    const chips = CATEGORIES.map((category) => build('tpl-category-chip', {
      id: category.id, pressed: category.id === active.id, description: category.description, label: category.label,
    }));
    return build('tpl-category-picker', {}, { chips });
  }

  // Botões com os exercícios predefinidos da categoria aberta.
  function renderCatalog() {
    const category = activeCategory();
    if (!category.exercises.length) return build('tpl-empty-catalog');
    const chosen = new Set(ui.draft.exercises.map((exercise) => lower(exercise.name)));
    const cardio = category.kind === 'cardio';
    return category.exercises.map((exercise, index) => {
      const added = chosen.has(lower(exercise.name));
      const summary = cardio
        ? cardioSummary(exercise.durationSeconds || category.durationSeconds, exercise.speedKmh || category.speedKmh)
        : msg('sets-reps', { sets: exercise.sets || category.sets || 3, reps: exercise.reps || category.reps || 12 });
      return build('tpl-pick', {
        index,
        categoryId: category.id,
        pressed: added,
        ariaLabel: msg(added ? 'pick-aria-remove' : 'pick-aria-add', { name: exercise.name }),
        name: exercise.name,
        summary,
        mark: msg(added ? 'pick-mark-on' : 'pick-mark-off'),
      });
    });
  }

  // Cartão de um exercício do treino em montagem (cardio: tempo + velocidade | força: séries, reps, carga, descanso).
  function renderExerciseEditor(exercise, index) {
    const source = 'draft';
    const category = CATEGORY_BY_ID.get(exercise.categoryId) || activeCategory();
    const cardio = isCardio(exercise);
    const fields = cardio
      ? build('tpl-fields-cardio', {}, {
        duration: durationField('tpl-field-cardio-time-setup', exercise, 'durationSeconds', source, ''),
        speed: speedField(exercise, source, ''),
      })
      : build('tpl-fields-strength', {}, {
        sets: numberField('tpl-field-sets', exercise, 'sets', 3, source, ''),
        reps: numberField('tpl-field-reps', exercise, 'reps', 12, source, ''),
        load: loadField(exercise, source, ''),
        rest: durationField('tpl-field-rest', exercise, 'restSeconds', source, ''),
      });
    const card = buildElement('tpl-exercise-editor', {
      n: String(index + 1).padStart(2, '0'),
      id: exercise.id,
      name: exercise.name,
      meta: cardio ? msg('exercise-meta-timed', { category: category.label }) : category.label,
    }, { fields });
    card.classList.toggle('is-cardio', cardio);
    return card;
  }

  // Lista lateral de treinos já salvos (com Editar / Excluir).
  function renderSavedWorkoutList() {
    if (!data.workouts.length) return build('tpl-empty-saved');
    const items = data.workouts.map((workout) => {
      const days = daysOfWorkout(workout.id);
      const daysText = days.length ? days.map((day) => DAYS[day].short).join(', ') : msg('saved-no-days');
      const exerciseItems = workout.exercises.map((exercise) => build('tpl-saved-exercise', {
        name: exercise.name,
        detail: isCardio(exercise)
          ? cardioSummary(exercise.durationSeconds, exercise.speedKmh)
          : msg('sets-reps', { sets: exercise.sets, reps: exercise.reps }),
      }));
      return build('tpl-saved-workout', {
        id: workout.id,
        name: workout.name,
        meta: msg('saved-meta', { exercises: plural(workout.exercises.length, 'count-exercises'), days: daysText }),
      }, { exercises: exerciseItems });
    });
    return build('tpl-saved-list', {}, { items });
  }

  // Tela completa de montagem: formulário à esquerda, treinos salvos à direita.
  function renderSetup() {
    const draft = ui.draft;
    const chosenCount = draft.exercises.length;
    const dayChips = DAYS.map((day, index) => build('tpl-day-chip', {
      index, pressed: draft.days.includes(index), name: day.name, short: day.short,
    }));
    return appFrame(build('tpl-setup', {
      kicker: msg(draft.id ? 'kicker-editing' : 'kicker-new'),
      title: previewWorkoutName(),
      exerciseCount: plural(chosenCount, 'count-exercises'),
      savedCount: plural(data.workouts.length, 'count-ready'),
    }, {
      back: data.hasPlan ? build('tpl-back-button') : null,
      categories: renderCategoryPicker(),
      catalog: renderCatalog(),
      error: ui.error ? build('tpl-error', { message: ui.error }) : null,
      exercises: chosenCount ? draft.exercises.map(renderExerciseEditor) : build('tpl-empty-exercises'),
      days: dayChips,
      'save-error': ui.saveError ? build('tpl-save-error', { message: ui.saveError }) : null,
      saved: renderSavedWorkoutList(),
    }));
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
    if (values.isCurrent && values.remaining === 0) return msg('timer-done');
    if (isRunning) return msg('timer-pause');
    if (values.isCurrent && values.remaining !== values.duration) return msg('timer-resume');
    return msg('timer-start');
  }
  // Nota abaixo dos dígitos do cronômetro: "05:00 · tempo previsto".
  function timerNote(exercise, duration) {
    return msg(isCardio(exercise) ? 'timer-note-cardio' : 'timer-note-rest', { duration: formatDuration(duration) });
  }

  // Cartão de um exercício na sessão do dia: métricas editáveis + cronômetro.
  function renderSessionExercise(exercise, index, workoutId) {
    const category = CATEGORY_BY_ID.get(exercise.categoryId) || CATEGORIES[0];
    const cardio = isCardio(exercise);
    const values = timerValues(exercise);
    const running = values.isCurrent && timer.running;
    const rest = cardio ? null : durationField('tpl-field-rest', exercise, 'restSeconds', 'saved', workoutId);
    const prescription = cardio
      ? build('tpl-fields-cardio', {}, {
        duration: durationField('tpl-field-cardio-time-session', exercise, 'durationSeconds', 'saved', workoutId),
        speed: speedField(exercise, 'saved', workoutId),
      })
      : build('tpl-fields-load', {}, { load: loadField(exercise, 'saved', workoutId) });
    const summary = cardio
      ? msg('session-summary-cardio', { category: category.label, summary: cardioSummary(exercise.durationSeconds, exercise.speedKmh) })
      : msg('session-summary-strength', {
        sets: plural(Number(exercise.sets) || 3, 'count-sets'),
        reps: plural(Number(exercise.reps) || 12, 'count-reps'),
        category: category.label,
      });
    const card = buildElement('tpl-session-exercise', {
      n: String(index + 1).padStart(2, '0'),
      id: exercise.id,
      workoutId,
      name: exercise.name,
      summary,
      timerTitle: msg(cardio ? 'timer-title-cardio' : 'timer-title-rest'),
      remaining: formatDuration(values.remaining),
      note: timerNote(exercise, values.duration),
      progress: values.progressPercent,
      toggleLabel: timerLabel(values, running),
    }, { prescription, rest });
    card.classList.toggle('is-cardio', cardio);
    card.querySelector('.timer').classList.toggle('running', running);
    return card;
  }

  // Um dia do calendário semanal (botão + lista de treinos mostrada no hover).
  function renderCalendarDay(day, index) {
    const date = dateForDay(index);
    const names = workoutsForDay(index).map((workout) => workout.name);
    const completed = data.completedDates.includes(dateISO(date));
    const isActive = ui.activeDay === index;
    const meta = names.length
      ? build('tpl-day-meta-count', { count: names.length, noun: msg(`day-noun.${names.length === 1 ? 'one' : 'many'}`) })
      : build('tpl-day-meta-free');
    const nameList = names.length
      ? build('tpl-day-names', {}, { items: names.map((name, nameIndex) => build('tpl-day-name', { i: nameIndex, name })) })
      : null;
    const label = msg(completed ? 'day-aria-completed' : 'day-aria', {
      day: day.name,
      date: formatDate(date, { day: 'numeric', month: 'long' }),
      workouts: names.length ? names.join(', ') : msg('day-aria-free'),
    });
    const element = buildElement('tpl-calendar-day', {
      index, active: isActive, label, short: day.short, number: date.getDate(), check: completed ? msg('day-check') : '',
    }, { meta, names: nameList });
    element.classList.toggle('active', isActive);
    element.classList.toggle('completed', completed);
    return element;
  }

  // Treinos do dia selecionado (ou o estado "dia livre").
  function renderSessions(workouts, done) {
    if (!workouts.length) return build('tpl-sessions-empty', { day: lower(DAYS[ui.activeDay].name) });
    const cards = workouts.map((workout, workoutIndex) => {
      const count = plural(workout.exercises.length, 'count-exercises');
      return build('tpl-session', {
        kicker: workouts.length > 1 ? msg('session-kicker-multi', { n: workoutIndex + 1, count }) : count,
        name: workout.name,
      }, { exercises: workout.exercises.map((exercise, index) => renderSessionExercise(exercise, index, workout.id)) });
    });
    return [build('tpl-sessions', {}, { cards }), build(done ? 'tpl-complete-done' : 'tpl-complete-open')];
  }

  // Tela completa da rotina: calendário + treino do dia + gráfico de progressão.
  function renderDashboard() {
    const weekStart = mondayForWeek(ui.weekOffset);
    const activeDate = dateForDay(ui.activeDay);
    const done = data.completedDates.includes(dateISO(activeDate));
    const range = weekLabel(weekStart);
    return appFrame(build('tpl-dashboard', {
      weekHint: ui.weekOffset === 0 ? msg('week-hint-current', { range }) : range,
      date: formatDate(activeDate, { weekday: 'long', day: 'numeric', month: 'long' }),
      day: lower(DAYS[ui.activeDay].name),
    }, {
      days: DAYS.map(renderCalendarDay),
      sessions: renderSessions(workoutsForDay(ui.activeDay), done),
      progression: renderProgressionPanel(),
    }));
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
    return { values, unit: msg(cardio ? 'unit-speed' : 'unit-load'), metric: msg(cardio ? 'metric-speed' : 'metric-load') };
  }

  function formatMetric(value, unit) {
    const number = Number(value).toLocaleString('pt-BR', { minimumFractionDigits: unit === msg('unit-speed') ? 1 : 0, maximumFractionDigits: 1 });
    return msg('metric-value', { number, unit });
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
    const deltaText = msg('chart-delta', { sign, value: formatMetric(Math.abs(delta), unit), percent: Math.abs(percent) });
    const ariaPoints = values.map((value, index) => msg('chart-point', { label: WEEK_LABELS[index], value: formatMetric(value, unit) })).join('; ');

    // Peças do SVG: grade com rótulos do eixo vertical e pontos com rótulos das semanas.
    const grid = ticks.flatMap((tick) => buildSvgParts('tpl-chart-grid', {
      x1: left,
      x2: width - right,
      y: y(tick),
      labelX: left - 8,
      labelY: y(tick) + 3,
      label: Number(tick).toLocaleString('pt-BR', { maximumFractionDigits: unit === msg('unit-speed') ? 1 : 0 }),
    }));
    const dots = points.flatMap((point, index) => buildSvgParts('tpl-chart-dot', {
      i: index,
      x: point.x,
      y: point.y,
      labelY: height - 10,
      label: WEEK_LABELS[index],
      value: formatMetric(values[index], unit),
    }));

    const chart = buildElement('tpl-chart', {
      first: formatMetric(first, unit),
      last: formatMetric(last, unit),
      deltaClass: delta >= 0 ? 'up' : 'down',
      delta: deltaText,
      width,
      height,
      left,
      unit,
      ariaLabel: msg('chart-aria', { metric, name: exercise.name, weeks: WEEKS_SIMULATED, unit, points: ariaPoints }),
      area,
      line,
    }, { grid, dots });
    chart.querySelector('svg').setAttribute('viewBox', `0 0 ${width} ${height}`);
    chart.classList.toggle('animate', animate);
    return chart;
  }

  // Exercício exibido no gráfico de um treino (o escolhido no select, ou o primeiro).
  function selectedExercise(workout) {
    const wanted = ui.progressSel[workout.id];
    return workout.exercises.find((exercise) => exercise.id === wanted) || workout.exercises[0] || null;
  }

  // Select com os exercícios do treino (o escolhido fica marcado).
  function renderStatsSelect(workout, exercise) {
    const label = buildElement('tpl-stats-select', { id: workout.id, name: workout.name });
    label.querySelector('select').append(...workout.exercises.map((item) => {
      const option = buildElement('tpl-stats-option', { id: item.id, name: item.name });
      if (item.id === exercise.id) option.setAttribute('selected', '');
      return option;
    }));
    return label;
  }

  // Bloco de estatísticas de um treino: select de exercício + gráfico.
  function renderStatsBlock(workout, index) {
    const exercise = selectedExercise(workout);
    return build('tpl-stats', {
      id: workout.id,
      workoutName: workout.name,
      day: lower(DAYS[ui.activeDay].name),
      n: index + 1,
    }, {
      select: exercise ? renderStatsSelect(workout, exercise) : null,
      chart: exercise ? renderChartBody(exercise, false) : build('tpl-stats-empty'),
    });
  }

  // Seção de progressão: um bloco de estatísticas por treino do dia selecionado.
  function renderProgressionPanel() {
    const workouts = workoutsForDay(ui.activeDay);
    const dayName = lower(DAYS[ui.activeDay].name);
    return build('tpl-progression', { weeks: WEEKS_SIMULATED, day: DAYS[ui.activeDay].name }, {
      blocks: workouts.length ? workouts.map(renderStatsBlock) : build('tpl-progression-empty', { day: dayName }),
    });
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
      ui.error = msg('error-manual-empty');
      render();
      document.getElementById('manual-exercise-name')?.focus();
      return;
    }
    if (ui.draft.exercises.some((exercise) => lower(exercise.name) === lower(name))) {
      ui.error = msg('error-manual-duplicate');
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
      if (!hasContent) return showSaveError(msg('error-save-add-empty'));
      commitDraft();
      ui.draft = makeDraft();
      render();
      document.querySelector('.builder')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
      return;
    }

    if (!hasContent) { // só "prosseguir" com o que já está salvo
      if (!data.workouts.length) return showSaveError(msg('error-no-workouts'));
      if (!hasScheduledWorkout()) return showSaveError(msg('error-no-schedule'));
      return goToRoutine();
    }

    // Precisa de ao menos um dia: neste treino ou em outro treino já agendado
    if (!ui.draft.days.length && !hasScheduledWorkout(ui.draft.id)) {
      return showSaveError(msg('error-no-day'));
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

  // Mostra um diálogo de confirmação (modelo do index.html) e resolve com true se a pessoa confirmar
  function confirmDialog(templateId, values) {
    return new Promise((resolve) => {
      const dialog = buildElement(templateId, values);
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
    const confirmed = await confirmDialog('tpl-delete-dialog', { name: workout.name });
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
      ui.error = msg('error-time-format');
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
      if (exercise) host.replaceChildren(renderChartBody(exercise, false));
    });
  }
  // Troca o exercício mostrado no gráfico (com animação).
  function changeProgressExercise(select) {
    const workoutId = select.dataset.workoutId;
    const exercise = findExercise(workoutId, select.value);
    const host = Array.from(root.querySelectorAll('[data-chart]')).find((element) => element.dataset.workoutId === workoutId);
    if (!exercise || !host) return;
    ui.progressSel[workoutId] = exercise.id;
    host.replaceChildren(renderChartBody(exercise, true));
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