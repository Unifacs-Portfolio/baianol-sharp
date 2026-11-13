// Estamos usando: const | let | if | else | function | return | try | catch

const telaCriacao = document.getElementById('tela-criacao');
const telaSemana = document.getElementById('tela-semana');

const DIAS = ['Domingo','Segunda','Terça','Quarta','Quinta','Sexta','Sábado'];
const CURTO = ['Dom','Seg','Ter','Qua','Qui','Sex','Sáb'];
const TREINOS = {};   // sem treinos pré-prontos: só existem os que o usuário criar

/* ---------- armazenamento ---------- */
const mem = {};
function ler(k, padrao) {
  try { const v = localStorage.getItem(k); if (v !== null) return JSON.parse(v); } catch (e) {}
  return k in mem ? mem[k] : padrao;
}
function gravar(k, v) {
  mem[k] = v;
  try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) {}
}

/* ---------- treinos criados pelo usuário ---------- */
const customs = ler('gs-treinos-custom', {});
Object.assign(TREINOS, customs);

function tituloTreino(t) {
  return TREINOS[t].nome;
}

/* ---------- semana atual ---------- */
function chaveSemana() {
  const d = new Date();
  d.setDate(d.getDate() - d.getDay());
  return d.getFullYear() + '-' + (d.getMonth() + 1) + '-' + d.getDate();
}
const SEMANA = chaveSemana();
let diaSel = new Date().getDay();
let concluidos = ler('gs-concl-' + SEMANA, {});   // {0..6: true}
let cargas = ler('gs-cargas', {});                // {"id|Supino reto": 42.5}
let feitos = ler('gs-feitos-' + SEMANA, {});      // {"1|Supino reto|2": true}
// Plano da semana: montado uma vez e vale para todas as semanas
let plano = ler('gs-plano', {});                  // {dia: id do treino | '-' (descanso)}

function diaSalvo(d) {
  const t = plano[d];
  return t === '-' || (t !== undefined && !!TREINOS[t]);
}
function planoCompleto() {
  return DIAS.every((_, d) => diaSalvo(d));
}
function treinoDoDia(d) {
  return diaSalvo(d) ? plano[d] : '-';
}
// Próximo dia (depois de "de") que ainda não foi salvo
function proximoNaoSalvo(de) {
  for (let k = 1; k <= 7; k++) {
    const d = (de + k) % 7;
    if (!diaSalvo(d)) return d;
  }
  return de;
}
if (!planoCompleto() && diaSalvo(diaSel)) diaSel = proximoNaoSalvo(diaSel);

/* ---------- telas ---------- */
// Tela de criação enquanto faltar algum dia salvo (ou ao pedir para editar);
// com todos os dias salvos, abre direto a página principal da semana.
let telaAtual = null;
function aplicarTela() {
  const criando = !planoCompleto() || location.hash === '#criar';
  const nova = criando ? 'criacao' : 'semana';
  telaCriacao.hidden = !criando;
  telaSemana.hidden = criando;
  if (nova !== telaAtual) { telaAtual = nova; window.scrollTo(0, 0); }
}

/* ======= TELA DE CRIAÇÃO ======= */
function renderDias() {
  const box = document.getElementById('dias');
  box.innerHTML = '';
  for (let i = 0; i < 7; i++) {
    const b = document.createElement('button');
    b.type = 'button';
    b.textContent = (i === diaSel ? '▶ ' : '') + CURTO[i] + (diaSalvo(i) ? ' ✅' : '');
    b.onclick = () => { diaSel = i; limparForm(); renderTudo(); };
    box.appendChild(b);
    box.appendChild(document.createTextNode(' '));
  }
  const salvos = DIAS.filter((_, i) => diaSalvo(i)).length;
  document.getElementById('resumoCriacao').textContent = salvos === 7
    ? 'Todos os dias estão salvos.'
    : salvos + ' de 7 dias salvos. Salve todos para ver a semana de treino.';
  document.getElementById('btn-ver-semana').hidden = !planoCompleto();
}

function preencherSelect() {
  const sel = document.getElementById('selTreino');
  sel.innerHTML = '';
  sel.add(new Option('Escolher…', ''));
  const ids = Object.keys(TREINOS);
  ids.forEach(k => sel.add(new Option(TREINOS[k].nome, k)));
  sel.value = '';
  document.getElementById('campoReusar').hidden = !ids.length;
}

function renderCriacao() {
  document.getElementById('tituloDiaCriacao').textContent = 'Treino de ' + DIAS[diaSel] + (diaSel === new Date().getDay() ? ' (hoje)' : '');
  document.getElementById('tituloNovo').textContent = 'Novo treino para ' + DIAS[diaSel];
  const t = plano[diaSel];
  document.getElementById('statusDia').textContent = diaSalvo(diaSel)
    ? 'Salvo: ' + (t === '-' ? 'Descanso' : tituloTreino(t)) + '. Salvar de novo substitui.'
    : 'Ainda não salvo.';
  preencherSelect();
}

// Grava o treino (ou descanso) do dia selecionado e avança
function salvarDia(id) {
  plano[diaSel] = id;
  gravar('gs-plano', plano);

  // o dia mudou de treino: zera o que tinha sido marcado nele
  delete concluidos[diaSel];
  gravar('gs-concl-' + SEMANA, concluidos);
  Object.keys(feitos).forEach(k => { if (k.startsWith(diaSel + '|')) delete feitos[k]; });
  gravar('gs-feitos-' + SEMANA, feitos);

  limparForm();
  if (planoCompleto()) {
    diaSel = new Date().getDay();   // a semana abre no treino de hoje
    location.hash = 'semana';       // montagem finalizada -> página principal
  } else {
    diaSel = proximoNaoSalvo(diaSel);
  }
  renderTudo();
}

document.getElementById('selTreino').onchange = e => {
  if (e.target.value) salvarDia(e.target.value);
};
document.getElementById('btnDescanso').onclick = () => salvarDia('-');

/* ======= criar novo treino ======= */
const novoNome = document.getElementById('novoNome');
const novoMsg = document.getElementById('novoMsg');
const exNome = document.getElementById('exNome');
const exSeries = document.getElementById('exSeries');
const exReps = document.getElementById('exReps');
const exCarga = document.getElementById('exCarga');
let exerciciosNovos = [];

function limparForm() {
  exerciciosNovos = [];
  novoNome.value = '';
  exNome.value = '';
  novoMsg.textContent = '';
  renderNovosEx();
}

function renderNovosEx() {
  const ul = document.getElementById('novoLista');
  ul.innerHTML = '';
  exerciciosNovos.forEach(([nome, series, reps, carga], idx) => {
    const li = document.createElement('li');
    li.textContent = nome + ' – ' + series + ' × ' + reps + ' – ' + carga + ' kg ';
    const x = document.createElement('button');
    x.type = 'button';
    x.textContent = '✕';
    x.onclick = () => { exerciciosNovos.splice(idx, 1); renderNovosEx(); };
    li.appendChild(x);
    ul.appendChild(li);
  });
}

document.getElementById('btnAddEx').onclick = () => {
  const nome = exNome.value.trim();
  if (!nome) { exNome.focus(); return; }
  const series = Math.max(1, parseInt(exSeries.value, 10) || 1);
  const reps = Math.max(1, parseInt(exReps.value, 10) || 1);
  const carga = Math.max(0, parseFloat(exCarga.value) || 0);
  exerciciosNovos.push([nome, series, reps, carga]);
  exNome.value = '';
  novoMsg.textContent = '';
  renderNovosEx();
  exNome.focus();
};

exNome.onkeydown = e => {
  if (e.key === 'Enter') { e.preventDefault(); document.getElementById('btnAddEx').click(); }
};

document.getElementById('btnSalvarTreino').onclick = () => {
  const nome = novoNome.value.trim();
  if (!nome) { novoMsg.textContent = 'Dê um nome ao treino.'; novoNome.focus(); return; }
  if (!exerciciosNovos.length) { novoMsg.textContent = 'Adicione pelo menos um exercício.'; exNome.focus(); return; }

  const id = 'C' + Date.now();
  customs[id] = { nome, custom: true, ex: exerciciosNovos };
  TREINOS[id] = customs[id];
  gravar('gs-treinos-custom', customs);

  salvarDia(id);
};

document.getElementById('btn-ver-semana').onclick = () => {
  location.hash = 'semana';
};

/* ======= TELA PRINCIPAL: SEMANA ======= */
const ORDEM_SEMANA = [1, 2, 3, 4, 5, 6, 0];

function renderResumoSemana() {
  const ul = document.getElementById('resumoSemana');
  const hoje = new Date().getDay();
  ul.innerHTML = '';

  ORDEM_SEMANA.forEach(i => {
    const t = treinoDoDia(i);
    const treino = t === '-' ? 'Descanso' : tituloTreino(t);

    const li = document.createElement('li');
    const b = document.createElement('button');
    b.type = 'button';
    b.className = 'resumo-item' + (i === hoje ? ' hoje' : '');
    b.setAttribute('aria-pressed', String(i === diaSel));
    b.textContent = DIAS[i] + ' → ' + treino + (i === hoje ? ' (hoje)' : '') + (concluidos[i] ? ' ✅' : '');
    b.onclick = () => {
      diaSel = i;
      renderTudo();
      document.getElementById('tituloDia').scrollIntoView({ behavior: 'smooth' });
    };
    li.appendChild(b);
    ul.appendChild(li);
  });
}

function renderResumo() {
  const lista = DIAS.filter((_, i) => concluidos[i]);
  document.getElementById('resumo').textContent = lista.length
    ? 'Treinos concluídos nesta semana: ' + lista.join(', ') + ' (' + lista.length + ')'
    : 'Nenhum treino concluído nesta semana ainda.';
}

// Botão "Concluir treino": texto e visual de acordo com o dia selecionado.
// Atualiza só o botão e os resumos (sem redesenhar os exercícios).
function atualizarConclusao() {
  const t = treinoDoDia(diaSel);
  const feito = !!concluidos[diaSel];
  const btn = document.getElementById('btnConcluir');
  const nome = t === '-' ? 'descanso' : 'treino';
  btn.textContent = feito ? 'Desmarcar ' + nome + ' como concluído' : 'Concluir ' + nome;
  btn.classList.toggle('concluido', feito);
  btn.setAttribute('aria-pressed', String(feito));
  renderResumoSemana();
  renderResumo();
}

document.getElementById('btnConcluir').onclick = () => {
  if (concluidos[diaSel]) delete concluidos[diaSel]; else concluidos[diaSel] = true;
  gravar('gs-concl-' + SEMANA, concluidos);
  atualizarConclusao();
};

/* ---------- treino do dia ---------- */
function renderTreino() {
  const t = treinoDoDia(diaSel);
  document.getElementById('tituloDia').textContent = 'Treino de ' + DIAS[diaSel] + (diaSel === new Date().getDay() ? ' (hoje)' : '');
  const lista = document.getElementById('lista');
  lista.innerHTML = '';

  document.getElementById('btnApagarTreino').hidden = t === '-';
  atualizarConclusao();

  if (t === '-') {
    document.getElementById('nomeTreino').textContent = 'Dia de descanso ';
    return;
  }

  const T = TREINOS[t];
  document.getElementById('nomeTreino').textContent = tituloTreino(t);

  T.ex.forEach(([nome, series, reps, cargaPadrao]) => {
    const chave = t + '|' + nome;
    if (cargas[chave] === undefined) cargas[chave] = cargaPadrao;

    const fs = document.createElement('fieldset');
    const lg = document.createElement('legend');
    lg.textContent = nome;
    fs.appendChild(lg);

    // Esquerda: dados do exercício | Direita: timer de descanso deste exercício
    const caixa = document.createElement('div');
    caixa.className = 'exercicio-caixa';
    const corpo = document.createElement('div');
    corpo.className = 'exercicio-corpo';
    const m = criarTimerExercicio(chave);
    caixa.append(corpo, m.el);
    fs.appendChild(caixa);

    const p = document.createElement('p');
    p.textContent = series + ' séries × ' + reps + ' repetições';
    corpo.appendChild(p);

    /* séries concluídas */
    const ps = document.createElement('p');
    ps.appendChild(document.createTextNode('Séries: '));
    for (let s = 1; s <= series; s++) {
      const k = diaSel + '|' + nome + '|' + s;
      const lb = document.createElement('label');
      const cb = document.createElement('input');
      cb.type = 'checkbox';
      cb.checked = !!feitos[k];
      cb.onchange = () => {
        if (cb.checked) { feitos[k] = true; iniciarTimer(chave, m); } else delete feitos[k];
        gravar('gs-feitos-' + SEMANA, feitos);
      };
      lb.appendChild(cb);
      lb.appendChild(document.createTextNode(' ' + s + '  '));
      ps.appendChild(lb);
    }
    corpo.appendChild(ps);

    /* contador de carga editável */
    const pc = document.createElement('p');
    pc.appendChild(document.createTextNode('Carga (kg): '));
    const menos = document.createElement('button'); menos.type = 'button'; menos.textContent = '−';
    const mais = document.createElement('button'); mais.type = 'button'; mais.textContent = '+';
    const inp = document.createElement('input');
    inp.type = 'number'; inp.step = '0.5'; inp.min = '0'; inp.value = cargas[chave];
    const salvar = v => {
      v = Math.max(0, Math.round((parseFloat(v) || 0) * 10) / 10);
      cargas[chave] = v; inp.value = v; gravar('gs-cargas', cargas);
    };
    menos.onclick = () => salvar(cargas[chave] - 2.5);
    mais.onclick = () => salvar(cargas[chave] + 2.5);
    inp.onchange = () => salvar(inp.value);
    pc.append(menos, ' ', inp, ' ', mais);
    corpo.appendChild(pc);

    lista.appendChild(fs);
  });
  gravar('gs-cargas', cargas);
}

document.getElementById('btnApagarTreino').onclick = () => {
  const t = treinoDoDia(diaSel);
  if (t === '-' || !TREINOS[t]) return;
  if (!confirm('Apagar o treino "' + TREINOS[t].nome + '"?')) return;

  // remove o treino
  delete customs[t];
  delete TREINOS[t];
  gravar('gs-treinos-custom', customs);

  // remove as cargas salvas desse treino
  Object.keys(cargas).forEach(k => { if (k.startsWith(t + '|')) delete cargas[k]; });
  gravar('gs-cargas', cargas);

  // os dias que usavam esse treino voltam a "não salvo" (o app volta para a criação)
  for (let d = 0; d < 7; d++) {
    if (plano[d] === t) { delete plano[d]; delete concluidos[d]; }
  }
  gravar('gs-plano', plano);
  gravar('gs-concl-' + SEMANA, concluidos);
  renderTudo();
};

document.getElementById('btn-editar').onclick = () => {
  limparForm();
  location.hash = 'criar';
};

function renderTudo() {
  aplicarTela();
  if (telaAtual === 'criacao') {
    renderDias();
    renderCriacao();
  } else {
    renderResumoSemana();
    renderTreino();
  }
}

/* ---------- timer de descanso ---------- */
const campo = document.getElementById('tempo');
let duracao = 60000, restanteMs = 60000, fim = 0, rodando = false, raf = 0;

// O timer é um só (descansa-se de um exercício por vez). Quem mostra a contagem
// é o "mostrador" do exercício que iniciou o descanso; os outros ficam parados.
let mostrador = null;     // { el, barra, rotulo, status } do exercício ativo
let chaveAtiva = null;    // qual exercício está usando o timer
let textoStatus = 'Pronto para descansar.';

function setStatus(txt) {
  textoStatus = txt;
  if (mostrador) mostrador.status.textContent = txt;
}

// Passa o timer para outro exercício; o anterior volta ao estado parado
function trocarMostrador(chave, m) {
  if (mostrador && mostrador !== m) {
    mostrador.barra.value = 0;
    mostrador.rotulo.textContent = '—';
    mostrador.status.textContent = 'Pronto para descansar.';
  }
  chaveAtiva = chave;
  mostrador = m;
}

// Monta o quadro do timer que aparece à direita de cada exercício
function criarTimerExercicio(chave) {
  const el = document.createElement('div');
  el.className = 'exercicio-timer';

  const titulo = document.createElement('strong');
  titulo.textContent = 'Descanso';

  const barraEl = document.createElement('progress');
  barraEl.max = 1;
  barraEl.value = 0;

  const rotuloEl = document.createElement('strong');
  rotuloEl.textContent = '—';

  const statusEl = document.createElement('small');
  statusEl.textContent = 'Pronto para descansar.';

  const m = { el, barra: barraEl, rotulo: rotuloEl, status: statusEl };

  const botoes = document.createElement('div');
  botoes.className = 'botoes';
  [
    ['Iniciar', () => iniciarTimer(chave, m)],
    ['Pausar',  () => { if (chaveAtiva === chave) pausar(); }],
    ['Zerar',   () => { if (chaveAtiva === chave) zerar(); }]
  ].forEach(([texto, acao]) => {
    const b = document.createElement('button');
    b.type = 'button';
    b.textContent = texto;
    b.onclick = acao;
    botoes.appendChild(b);
  });

  const linha = document.createElement('div');
  linha.append(barraEl, ' ', rotuloEl);

  el.append(titulo, botoes, linha, statusEl);

  // Se a tela foi redesenhada com o timer rodando neste exercício, continua mostrando a contagem
  if (chaveAtiva === chave) {
    mostrador = m;
    desenhar();
    statusEl.textContent = textoStatus;
  }
  return m;
}

function duracaoCampo() {
  const s = Math.min(600, Math.max(5, parseInt(campo.value, 10) || 60));
  return s * 1000;
}
function desenhar() {
  if (!mostrador) return;
  mostrador.barra.value = (duracao - restanteMs) / duracao;
  mostrador.rotulo.textContent = Math.ceil(restanteMs / 1000) + 's';
}
function quadro() {
  restanteMs = Math.max(0, fim - Date.now());
  desenhar();
  if (restanteMs <= 0) { terminar(); return; }
  raf = requestAnimationFrame(quadro);
}
function iniciarTimer(chave, m) {
  trocarMostrador(chave, m);
  cancelAnimationFrame(raf);
  duracao = duracaoCampo();
  restanteMs = duracao;
  fim = Date.now() + duracao;
  rodando = true;
  setStatus('Descansando…');
  quadro();
}
function pausar() {
  if (rodando) {
    cancelAnimationFrame(raf);
    rodando = false;
    setStatus('Pausado.');
  } else if (restanteMs > 0 && restanteMs < duracao) {
    fim = Date.now() + restanteMs;
    rodando = true;
    setStatus('Descansando…');
    quadro();
  }
}
function zerar() {
  cancelAnimationFrame(raf);
  rodando = false;
  duracao = duracaoCampo();
  restanteMs = duracao;
  desenhar();
  setStatus('Pronto para descansar.');
}
function terminar() {
  rodando = false;
  setStatus('Descanso finalizado! Próxima série ');
  try { if (navigator.vibrate) navigator.vibrate([200, 100, 200]); } catch (e) {}
  try {
    const ctx = new (window.AudioContext || window.webkitAudioContext)();
    const o = ctx.createOscillator();
    o.frequency.value = 880; o.connect(ctx.destination);
    o.start(); o.stop(ctx.currentTime + 0.35);
  } catch (e) {}
}
campo.onchange = () => { if (!rodando) zerar(); };

window.addEventListener('hashchange', renderTudo);
renderTudo();
zerar();
