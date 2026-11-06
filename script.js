// Estamos usando: const | let | if | else | function | return | try | catch


document.addEventListener('DOMContentLoaded', () => {
  const btnOrganizar = document.getElementById('btn-avancar');

  btnOrganizar.addEventListener('click', () => {
    document.getElementById('area-treinos').scrollIntoView({ behavior: 'smooth' });
  });
});

document.addEventListener('DOMContentLoaded', () => {
  const hoje = new Date().getDay();

  const cardsDias = document.querySelectorAll('.day-card');

  cardsDias.forEach(card => {
    const diaCard = parseInt(card.getAttribute('data-dia'));

    if (diaCard === hoje) {
      card.classList.add('active');
    } else {
      card.classList.remove('active');
    }
  });
});


//AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA

const DIAS = ['Domingo','Segunda','Terça','Quarta','Quinta','Sexta','Sábado'];
const CURTO = ['Dom','Seg','Ter','Qua','Qui','Sex','Sáb'];
const PLANO = ['-','A','B','A','B','A','-'];
const TREINOS = {
  A: { nome: 'Peito, ombro e tríceps', ex: [
    ['Supino reto', 4, 10, 40], ['Supino inclinado com halteres', 3, 12, 16],
    ['Crucifixo', 3, 12, 12], ['Desenvolvimento', 3, 10, 14], ['Tríceps corda', 3, 12, 20] ] },
  B: { nome: 'Costas, bíceps e pernas', ex: [
    ['Puxada frontal', 4, 10, 40], ['Remada curvada', 3, 10, 30],
    ['Rosca direta', 3, 12, 15], ['Agachamento', 4, 10, 50], ['Leg press', 3, 12, 100] ] },
};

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
 
// Treino A/B aparecem como "Treino A – nome"; os criados aparecem só com o nome
function tituloTreino(t) {
  const T = TREINOS[t];
  return T.custom ? T.nome : 'Treino ' + t + ' – ' + T.nome;
}
function siglaTreino(t) {
  return TREINOS[t].custom ? TREINOS[t].nome : t;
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
let cargas = ler('gs-cargas', {});                // {"A|Supino reto": 42.5}
let feitos = ler('gs-feitos-' + SEMANA, {});      // {"1|Supino reto|2": true}
let override = ler('gs-treino-' + SEMANA, {});    // {dia: 'A'|'B'|'-'}
 
  function treinoDoDia(d) {
    const t = override[d] || PLANO[d];
    return t === '-' || TREINOS[t] ? t : '-';
  }
 
/* ---------- dias da semana ---------- */
function renderDias() {
  const box = document.getElementById('dias');
  box.innerHTML = '';
  for (let i = 0; i < 7; i++) {
    const b = document.createElement('button');
    const t = treinoDoDia(i);
    b.textContent = (i === diaSel ? '▶ ' : '') + CURTO[i] + (concluidos[i] ? ' ✅' : '');
    b.onclick = () => { diaSel = i; renderTudo(); };
    box.appendChild(b);
    box.appendChild(document.createTextNode(' '));
  }
  const lista = DIAS.filter((_, i) => concluidos[i]).map(n => n);
  document.getElementById('resumo').textContent = lista.length
    ? 'Treinos concluídos nesta semana: ' + lista.join(', ') + ' (' + lista.length + ')'
    : 'Nenhum treino concluído nesta semana ainda.';
}
 
/* ---------- treino do dia ---------- */

function preencherSelect() {
  const sel = document.getElementById('selTreino');
  sel.innerHTML = '';
  Object.keys(TREINOS).forEach(k => {
    sel.add(new Option(TREINOS[k].custom ? TREINOS[k].nome : 'Treino ' + k, k));
  });
  sel.add(new Option('Descanso', '-'));
  sel.add(new Option('Novo treino', '__novo__'));
}
 
function renderTreino() {
  const t = treinoDoDia(diaSel);
  preencherSelect();
  formNovo.hidden = true; 
  document.getElementById('tituloDia').textContent = 'Treino de ' + DIAS[diaSel] + (diaSel === new Date().getDay() ? ' (hoje)' : '');
  document.getElementById('selTreino').value = t;
  const lista = document.getElementById('lista');
  lista.innerHTML = '';
  const btn = document.getElementById('btnConcluir');
 
  document.getElementById('btnApagarTreino').hidden = !(t !== '-' && TREINOS[t].custom);

  if (t === '-') {
    document.getElementById('nomeTreino').textContent = 'Dia de descanso ';
    btn.hidden = false; // Descanso pode ser concluído
    return;
  }
  btn.hidden = false;
  btn.textContent = concluidos[diaSel] ? 'Desmarcar treino como concluído' : 'Concluir treino ';
  btn.onclick = () => {
    concluidos[diaSel] = !concluidos[diaSel];
    if (!concluidos[diaSel]) delete concluidos[diaSel];
    gravar('gs-concl-' + SEMANA, concluidos);
    renderTudo();
  };
 
  const T = TREINOS[t];
  document.getElementById('nomeTreino').textContent = tituloTreino(t);
 
  T.ex.forEach(([nome, series, reps, cargaPadrao]) => {
    const chave = t + '|' + nome;
    if (cargas[chave] === undefined) cargas[chave] = cargaPadrao;
 
    const fs = document.createElement('fieldset');
    const lg = document.createElement('legend');
    lg.textContent = nome;
    fs.appendChild(lg);
 
    const p = document.createElement('p');
    p.textContent = series + ' séries × ' + reps + ' repetições';
    fs.appendChild(p);
 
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
        if (cb.checked) { feitos[k] = true; iniciarTimer(); } else delete feitos[k];
        gravar('gs-feitos-' + SEMANA, feitos);
      };
      lb.appendChild(cb);
      lb.appendChild(document.createTextNode(' ' + s + '  '));
      ps.appendChild(lb);
    }
    fs.appendChild(ps);
 
    /* contador de carga editável */
    const pc = document.createElement('p');
    pc.appendChild(document.createTextNode('Carga (kg): '));
    const menos = document.createElement('button'); menos.textContent = '−';
    const mais = document.createElement('button'); mais.textContent = '+';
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
    fs.appendChild(pc);
 
    lista.appendChild(fs);
  });
  gravar('gs-cargas', cargas);
}
 
document.getElementById('selTreino').onchange = e => {
  if (e.target.value === '__novo__') { abrirFormNovo(); return; }
  override[diaSel] = e.target.value;
  gravar('gs-treino-' + SEMANA, override);
  renderTudo();
};

/* ======= criar novo treino ======= */
const formNovo = document.getElementById('formNovoTreino');
const novoNome = document.getElementById('novoNome');
const novoMsg = document.getElementById('novoMsg');
const exNome = document.getElementById('exNome');
const exSeries = document.getElementById('exSeries');
const exReps = document.getElementById('exReps');
const exCarga = document.getElementById('exCarga');
let exerciciosNovos = []; 
 
function abrirFormNovo() {
  exerciciosNovos = [];
  novoNome.value = '';
  novoMsg.textContent = '';
  document.getElementById('tituloNovo').textContent = 'Novo treino para ' + DIAS[diaSel];
  renderNovosEx();
  formNovo.hidden = false;
  novoNome.focus();
}
 
function fecharFormNovo() {
  formNovo.hidden = true;
  document.getElementById('selTreino').value = treinoDoDia(diaSel); 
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
 
  override[diaSel] = id;
  gravar('gs-treino-' + SEMANA, override);
  renderTudo();
};
 
document.getElementById('btnCancelarTreino').onclick = fecharFormNovo;

document.getElementById('btnApagarTreino').onclick = () => {
  const t = treinoDoDia(diaSel);
  if (t === '-' || !TREINOS[t] || !TREINOS[t].custom) return;
  if (!confirm('Apagar o treino "' + TREINOS[t].nome + '"?')) return;

  // remove o treino
  delete customs[t];
  delete TREINOS[t];
  gravar('gs-treinos-custom', customs);

  // remove as cargas salvas desse treino
  Object.keys(cargas).forEach(k => { if (k.startsWith(t + '|')) delete cargas[k]; });
  gravar('gs-cargas', cargas);

  // os dias da semana que usavam esse treino viram descanso
  for (let d = 0; d < 7; d++) {
    if (override[d] === t) { override[d] = '-'; delete concluidos[d]; }
  }
  gravar('gs-treino-' + SEMANA, override);
  gravar('gs-concl-' + SEMANA, concluidos);

};

function renderTudo() { renderDias(); renderTreino(); }

/* ======= resumo da semana ======= */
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
 
function renderTudo() { renderDias(); renderTreino(); renderResumoSemana(); }


/* ---------- timer de descanso ---------- */
const barra = document.getElementById('barra');
const rotulo = document.getElementById('restante');
const status = document.getElementById('statusTimer');
const campo = document.getElementById('tempo');
let duracao = 60000, restanteMs = 60000, fim = 0, rodando = false, raf = 0;
 
function duracaoCampo() {
  const s = Math.min(600, Math.max(5, parseInt(campo.value, 10) || 60));
  return s * 1000;
}
function desenhar() {
  barra.value = (duracao - restanteMs) / duracao;
  rotulo.textContent = Math.ceil(restanteMs / 1000) + 's';
}
function quadro() {
  restanteMs = Math.max(0, fim - Date.now());
  desenhar();
  if (restanteMs <= 0) { terminar(); return; }
  raf = requestAnimationFrame(quadro);
}
function iniciarTimer() {
  cancelAnimationFrame(raf);
  duracao = duracaoCampo();
  restanteMs = duracao;
  fim = Date.now() + duracao;
  rodando = true;
  status.textContent = 'Descansando…';
  quadro();
}
function pausar() {
  if (rodando) {
    cancelAnimationFrame(raf);
    rodando = false;
    status.textContent = 'Pausado.';
  } else if (restanteMs > 0 && restanteMs < duracao) {
    fim = Date.now() + restanteMs;
    rodando = true;
    status.textContent = 'Descansando…';
    quadro();
  }
}
function zerar() {
  cancelAnimationFrame(raf);
  rodando = false;
  duracao = duracaoCampo();
  restanteMs = duracao;
  desenhar();
  status.textContent = 'Pronto para descansar.';
}
function terminar() {
  rodando = false;
  status.textContent = 'Descanso finalizado! Próxima série ';
  try { if (navigator.vibrate) navigator.vibrate([200, 100, 200]); } catch (e) {}
  try {
    const ctx = new (window.AudioContext || window.webkitAudioContext)();
    const o = ctx.createOscillator();
    o.frequency.value = 880; o.connect(ctx.destination);
    o.start(); o.stop(ctx.currentTime + 0.35);
  } catch (e) {}
}
campo.onchange = () => { if (!rodando) zerar(); };
document.getElementById('btnIniciar').onclick = iniciarTimer;
document.getElementById('btnPausar').onclick = pausar;
document.getElementById('btnZerar').onclick = zerar;
 
renderTudo();
zerar();