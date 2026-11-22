/* ==========================================================================
   ORGANIZADOR DE TREINO — APLICAÇÃO CLI
   ========================================================================== */

'use strict';

/* ==========================================================================
   1. DADOS FIXOS: DIAS DA SEMANA E CATÁLOGO DE EXERCÍCIOS
   ========================================================================== */

  const DIAS_SEMANA = [
   { curto: 'Seg', nomeCurto: 'Segunda', nome: 'Segunda-feira' },
   { curto: 'Ter', nomeCurto: 'Terça', nome: 'Terça-feira' },
   { curto: 'Qua', nomeCurto: 'Quarta', nome: 'Quarta-feira' },
   { curto: 'Qui', nomeCurto: 'Quinta', nome: 'Quinta-feira' },
   { curto: 'Sex', nomeCurto: 'Sexta', nome: 'Sexta-feira' },
   { curto: 'Sáb', nomeCurto: 'Sábado', nome: 'Sábado' },
   { curto: 'Dom', nomeCurto: 'Domingo', nome: 'Domingo' },
  ];

const CATEGORIAS = [
  {
    id: 'warmup',
    nome: 'Aquecimento geral',
    tipo: 'cardio',
    exercicios: [
      { nome: 'Esteira — caminhada leve', duracao: '05:00', velocidade: '4,5 km/h' },
      { nome: 'Bicicleta — ritmo leve', duracao: '05:00', velocidade: '3,0 km/h' },
      { nome: 'Elíptico — ritmo leve', duracao: '05:00', velocidade: '5,0 km/h' },
    ],
  },
  {
    id: 'mobility',
    nome: 'Mobilidade + alongamento',
    tipo: 'forca',
    exercicios: [
      { nome: 'Rotações de ombro', series: 2, repeticoes: 10, carga: '0 kg', descanso: '00:45' },
      { nome: 'Rotações de quadril', series: 2, repeticoes: 10, carga: '0 kg', descanso: '00:45' },
      { nome: 'Rotações de tornozelo', series: 2, repeticoes: 10, carga: '0 kg', descanso: '00:45' },
      { nome: 'Agachamento sem peso', series: 2, repeticoes: 12, carga: '0 kg', descanso: '00:45' },
      { nome: 'Balanços de perna', series: 2, repeticoes: 10, carga: '0 kg', descanso: '00:45' },
    ],
  },
  {
    id: 'upper-push',
    nome: 'Membros superiores — empurrar',
    tipo: 'forca',
    exercicios: [
      { nome: 'Supino reto', series: 3, repeticoes: 10, carga: '20 kg', descanso: '01:30' },
      { nome: 'Supino inclinado', series: 3, repeticoes: 10, carga: '18 kg', descanso: '01:30' },
      { nome: 'Crucifixo com halteres', series: 3, repeticoes: 12, carga: '10 kg', descanso: '01:00' },
      { nome: 'Desenvolvimento de ombros', series: 3, repeticoes: 10, carga: '12 kg', descanso: '01:30' },
      { nome: 'Elevação lateral', series: 3, repeticoes: 12, carga: '8 kg', descanso: '01:00' },
      { nome: 'Tríceps na polia', series: 3, repeticoes: 12, carga: '15 kg', descanso: '01:00' },
    ],
  },
  {
    id: 'upper-pull',
    nome: 'Membros superiores — puxar',
    tipo: 'forca',
    exercicios: [
      { nome: 'Puxada frontal', series: 3, repeticoes: 10, carga: '35 kg', descanso: '01:30' },
      { nome: 'Remada baixa', series: 3, repeticoes: 10, carga: '35 kg', descanso: '01:30' },
      { nome: 'Remada curvada', series: 3, repeticoes: 10, carga: '25 kg', descanso: '01:30' },
      { nome: 'Rosca direta', series: 3, repeticoes: 12, carga: '12 kg', descanso: '01:00' },
      { nome: 'Rosca martelo', series: 3, repeticoes: 12, carga: '10 kg', descanso: '01:00' },
    ],
  },
  {
    id: 'lower',
    nome: 'Membros inferiores',
    tipo: 'forca',
    exercicios: [
      { nome: 'Agachamento livre', series: 3, repeticoes: 10, carga: '30 kg', descanso: '01:30' },
      { nome: 'Leg press 45°', series: 3, repeticoes: 10, carga: '80 kg', descanso: '01:30' },
      { nome: 'Cadeira extensora', series: 3, repeticoes: 12, carga: '35 kg', descanso: '01:00' },
      { nome: 'Mesa flexora', series: 3, repeticoes: 12, carga: '30 kg', descanso: '01:00' },
      { nome: 'Elevação pélvica', series: 3, repeticoes: 12, carga: '40 kg', descanso: '01:30' },
      { nome: 'Panturrilha em pé', series: 4, repeticoes: 15, carga: '30 kg', descanso: '01:00' },
    ],
  },
  {
    id: 'core',
    nome: 'Core',
    tipo: 'forca',
    exercicios: [
      { nome: 'Prancha', series: 3, repeticoes: 12, carga: '0 kg', descanso: '01:00' },
      { nome: 'Ab wheel', series: 3, repeticoes: 12, carga: '0 kg', descanso: '01:00' },
      { nome: 'Pallof press', series: 3, repeticoes: 12, carga: '10 kg', descanso: '01:00' },
      { nome: 'Abdominal 90°', series: 3, repeticoes: 15, carga: '0 kg', descanso: '00:45' },
      { nome: 'Hiperextensão lombar', series: 3, repeticoes: 12, carga: '0 kg', descanso: '01:00' },
    ],
  },
  {
    id: 'cardio',
    nome: 'Cardio',
    tipo: 'cardio',
    exercicios: [
      { nome: 'Corrida na esteira', duracao: '20:00', velocidade: '7,0 km/h' },
      { nome: 'Bicicleta ergométrica', duracao: '20:00', velocidade: '5,0 km/h' },
    ],
  },
];

/* ==========================================================================
   2. ESTADO EM MEMÓRIA
   ========================================================================== */

const treinos = [];
const diasConcluidos = new Set();

/* ==========================================================================
   3. FUNÇÕES AUXILIARES E FORMATAÇÃO
   ========================================================================== */

const LINHA_DUPLA = '==================================================';
const LINHA_SIMPLES = '--------------------------------------------------';

function cabecalho(titulo, subtitulo = '') {
  const centralizar = (txt) => {
    const espacos = Math.max(0, Math.floor((50 - txt.length) / 2));
    return ' '.repeat(espacos) + txt;
  };
  const linhas = [LINHA_DUPLA, centralizar(titulo.toUpperCase())];
  if (subtitulo) linhas.push(centralizar(subtitulo.toUpperCase()));
  linhas.push(LINHA_DUPLA);
  return linhas.join('\n');
}

function proximaLetraTreino(ignorarId = null) {
  const usadas = new Set(
    treinos.filter((t) => t.id !== ignorarId).map((t) => t.letra),
  );
  let i = 0;
  while (usadas.has(String.fromCharCode(65 + i))) i += 1;
  return String.fromCharCode(65 + i);
}

function formatarDias(indicesDias) {
  if (!indicesDias || !indicesDias.length) return 'Sem dias definidos';
  const nomes = indicesDias
    .slice()
    .sort((a, b) => a - b)
    .map((i) => DIAS_SEMANA[i]?.nomeCurto)
    .filter(Boolean);
  return new Intl.ListFormat('pt-BR').format(nomes);
}

function lerDiasDigitados(entrada) {
  const partes = String(entrada || '').split(/[\s,;]+/).filter(Boolean);
  if (!partes.length) return null;

  const selecionados = new Set();
  for (const parte of partes) {
    const numero = Number(parte);
    if (!Number.isInteger(numero) || numero < 1 || numero > 7) return null;
    selecionados.add(numero - 1);
  }
  return Array.from(selecionados).sort((a, b) => a - b);
}

function formatarMetricasExercicio(ex, multilinha = false) {
  if (ex.tipo === 'cardio') {
    return `     Duração: ${ex.duracao}\n     Velocidade: ${ex.velocidade}`;
  }
  if (multilinha) {
    return [
      `     Séries: ${ex.series}`,
      `     Repetições: ${ex.repeticoes}`,
      `     Carga: ${ex.carga}`,
    ].join('\n');
  }
  return `     Séries: ${ex.series} | Repetições: ${ex.repeticoes} | Carga: ${ex.carga}`;
}

function formatarExerciciosPorCategoria(listaExercicios, multilinha = false) {
  if (!listaExercicios.length) return '  (Nenhum exercício adicionado)';

  const blocos = [];
  let contador = 1;

  for (const cat of CATEGORIAS) {
    const daCategoria = listaExercicios.filter((ex) => ex.categoriaId === cat.id);
    if (!daCategoria.length) continue;

    const linhas = [cat.nome.toUpperCase(), ''];
    for (const ex of daCategoria) {
      linhas.push(`  ${contador++}. ${ex.nome}`);
      linhas.push(formatarMetricasExercicio(ex, multilinha));
      linhas.push('');
    }
    blocos.push(linhas.join('\n').trimEnd());
  }

  return blocos.join('\n\n');
}

function criarRascunho(treinoExistente = null) {
  if (treinoExistente) {
    return {
      id: treinoExistente.id,
      letra: treinoExistente.letra,
      nome: treinoExistente.nome,
      exercicios: treinoExistente.exercicios.map((ex) => ({ ...ex })),
      dias: [...treinoExistente.dias],
    };
  }
  const letra = proximaLetraTreino();
  return {
    id: null,
    letra,
    nome: `Treino ${letra}`,
    exercicios: [],
    dias: [],
  };
}

function salvarRascunhoEmMemoria(rascunho) {
  const treinoSalvo = {
    id: rascunho.id || Date.now() + Math.random(),
    letra: rascunho.letra,
    nome: rascunho.nome,
    exercicios: rascunho.exercicios.map((ex) => ({ ...ex })),
    dias: [...rascunho.dias].sort((a, b) => a - b),
  };

  const indice = treinos.findIndex((t) => t.id === treinoSalvo.id);
  if (indice >= 0) treinos[indice] = treinoSalvo;
  else treinos.push(treinoSalvo);

  return treinoSalvo;
}

/* =====================================================================
   4. INTERFACE
   ===================================================================== */

function iniciarCLI() {
  const readline = require('readline');
  const rl = readline.createInterface({
    input: process.stdin,
    output: process.stdout,
  });

  const filaLinhas = [];
  let resolvedorPendente = null;
  let fechado = false;

  rl.on('line', (linha) => {
    if (resolvedorPendente) {
      const resolver = resolvedorPendente;
      resolvedorPendente = null;
      resolver(linha.trim());
    } else {
      filaLinhas.push(linha.trim());
    }
  });

  rl.on('close', () => {
    fechado = true;
    if (resolvedorPendente) {
      const resolver = resolvedorPendente;
      resolvedorPendente = null;
      resolver('0');
    }
  });

  function perguntar(texto) {
    process.stdout.write(texto);
    if (filaLinhas.length > 0) {
      const resposta = filaLinhas.shift();
      process.stdout.write(resposta + '\n');
      return Promise.resolve(resposta);
    }
    if (fechado) return Promise.resolve('0');
    return new Promise((resolve) => {
      resolvedorPendente = resolve;
    });
  }

  let aviso = '';
  function exibirTela(linhas) {
    if (process.stdout.isTTY) console.clear();
    else console.log('');
    console.log(linhas.join('\n'));
    if (aviso) {
      console.log(`\n[AVISO]: ${aviso}`);
      aviso = '';
    }
  }

  /* ========================================================================
   5 — Visualização dos valores fixos do exercício e adição ao treino
  ========================================================================= */
  async function etapaConfirmarExercicio(rascunho, categoria, preset) {
    const exercicio = {
      ...preset,
      categoriaId: categoria.id,
      categoriaNome: categoria.nome,
      tipo: categoria.tipo,
    };

    while (true) {
      const detalhes = exercicio.tipo === 'cardio'
        ? [`Duração: ${exercicio.duracao}`, `Velocidade: ${exercicio.velocidade}`]
        : [`Séries: ${exercicio.series}`, `Repetições: ${exercicio.repeticoes}`, `Carga: ${exercicio.carga}`];

      exibirTela([
        cabecalho('DETALHES DO EXERCÍCIO'),
        '',
        `Exercício: ${exercicio.nome}`,
        `Categoria: ${categoria.nome}`,
        '',
        ...detalhes,
        '',
        LINHA_SIMPLES,
        '',
        '[1] Adicionar ao treino',
        '[0] Voltar',
      ]);

      const opcao = await perguntar('\nEscolha uma opção: ');
      if (opcao === '0') return;
      if (opcao === '1') {
        rascunho.exercicios.push(exercicio);
        aviso = `Exercício "${exercicio.nome}" adicionado ao treino!`;
        return;
      }
      aviso = 'Opção inválida. Digite 1 para adicionar ou 0 para voltar.';
    }
  }

  /* ========================================================================
   6 — Seleção de exercícios de uma categoria
  ========================================================================= */
  async function etapaSelecionarExercicios(rascunho, categoria) {
    while (true) {
      const jaAdicionados = new Set(rascunho.exercicios.map((e) => e.nome));
      const lista = categoria.exercicios.map((ex, i) => {
        const tag = jaAdicionados.has(ex.nome) ? ' (Já adicionado)' : '';
        return `[${i + 1}] ${ex.nome}${tag}`;
      });

      exibirTela([
        cabecalho(`NOVO TREINO — ${rascunho.nome}`, `CATEGORIA: ${categoria.nome}`),
        '',
        'EXERCÍCIOS DISPONÍVEIS',
        '',
        ...lista,
        '',
        LINHA_SIMPLES,
        `EXERCÍCIOS NO TREINO: ${rascunho.exercicios.length}`,
        '',
        '[0] Voltar às categorias',
      ]);

      const opcao = await perguntar('\nSelecione um exercício: ');
      if (opcao === '0') return;

      const indice = Number(opcao) - 1;
      const escolhido = categoria.exercicios[indice];
      if (!escolhido) {
        aviso = 'Exercício inválido.';
        continue;
      }
      if (jaAdicionados.has(escolhido.nome)) {
        aviso = `"${escolhido.nome}" já está no treino.`;
        continue;
      }

      await etapaConfirmarExercicio(rascunho, categoria, escolhido);
    }
  }

  /* ========================================================================
   7 — Remover exercícios do rascunho
  ========================================================================= */
  async function etapaRemoverExercicio(rascunho) {
    while (rascunho.exercicios.length > 0) {
      const lista = rascunho.exercicios.map((ex, i) => `[${i + 1}] ${ex.nome} (${ex.categoriaNome})`);

      exibirTela([
        cabecalho('REMOVER EXERCÍCIOS', rascunho.nome),
        '',
        ...lista,
        '',
        LINHA_SIMPLES,
        '[0] Voltar',
      ]);

      const opcao = await perguntar('\nDigite o número do exercício para remover (ou 0 para voltar): ');
      if (opcao === '0') return;

      const indice = Number(opcao) - 1;
      if (!rascunho.exercicios[indice]) {
        aviso = 'Número inválido.';
        continue;
      }
      const [removido] = rascunho.exercicios.splice(indice, 1);
      aviso = `Exercício "${removido.nome}" removido.`;
    }
  }

  /* ========================================================================
   8 — Seleção de categorias
  ========================================================================= */
  async function etapaSelecionarCategorias(rascunho) {
    while (true) {
      const listaCategorias = CATEGORIAS.map((c, i) => `[${i + 1}] ${c.nome}`);

      exibirTela([
        cabecalho(`NOVO TREINO — ${rascunho.nome}`, 'ETAPA 1/5'),
        '',
        'CATEGORIAS DISPONÍVEIS',
        '',
        ...listaCategorias,
        '',
        LINHA_SIMPLES,
        `EXERCÍCIOS ADICIONADOS: ${rascunho.exercicios.length}`,
        '',
        '[0] Finalizar seleção de exercícios',
      ]);

      const opcao = await perguntar('\nEscolha uma categoria: ');
      if (opcao === '0') {
        if (!rascunho.exercicios.length) {
          aviso = 'Adicione pelo menos um exercício antes de finalizar.';
          continue;
        }
        return true;
      }

      const categoria = CATEGORIAS[Number(opcao) - 1];
      if (!categoria) {
        aviso = 'Categoria inválida. Escolha de 1 a 8 ou 0 para finalizar.';
        continue;
      }

      await etapaSelecionarExercicios(rascunho, categoria);
    }
  }

  /* ========================================================================
   9 — Revisão do treino
  ========================================================================= */
  async function etapaRevisarTreino(rascunho) {
    while (true) {
      if (!rascunho.exercicios.length) {
        aviso = 'O treino precisa ter pelo menos um exercício.';
        await etapaSelecionarCategorias(rascunho);
      }

      exibirTela([
        cabecalho('REVISÃO DO TREINO', rascunho.nome),
        '',
        formatarExerciciosPorCategoria(rascunho.exercicios, false),
        '',
        LINHA_SIMPLES,
        `TOTAL DE EXERCÍCIOS: ${rascunho.exercicios.length}`,
        '',
        '[1] Confirmar treino',
        '[2] Remover exercícios',
        '[3] Adicionar mais exercícios',
        '[0] Cancelar criação',
      ]);

      const opcao = await perguntar('\nEscolha uma opção: ');
      if (opcao === '1') return 'PROSSEGUIR_DIAS';
      if (opcao === '2') await etapaRemoverExercicio(rascunho);
      else if (opcao === '3') await etapaSelecionarCategorias(rascunho);
      else if (opcao === '0') return 'CANCELAR';
      else aviso = 'Opção inválida.';
    }
  }

  /* ========================================================================
   10 — Escolha dos dias da semana
  ========================================================================= */
  async function etapaEscolherDias(rascunho) {
    while (true) {
      const marcados = new Set(rascunho.dias);
      const listaDias = DIAS_SEMANA.map((d, i) => `[${i + 1}] ${d.nome}${marcados.has(i) ? ' [✓]' : ''}`);

      exibirTela([
        cabecalho('DIAS DA SEMANA', rascunho.nome),
        '',
        'Em quais dias você realizará este treino?',
        '',
        ...listaDias,
        '',
        LINHA_SIMPLES,
        rascunho.dias.length ? `Dias selecionados: ${formatarDias(rascunho.dias)}\n` : '',
        'Selecione os dias desejados.',
        'Exemplo: 1, 3, 5',
      ]);

      const entrada = await perguntar('\nSua escolha: ');
      const diasLidos = lerDiasDigitados(entrada);

      if (!diasLidos || !diasLidos.length) {
        aviso = 'Entrada inválida. Digite números de 1 a 7 separados por vírgula (ex: 1, 3, 5).';
        continue;
      }

      rascunho.dias = diasLidos;

      exibirTela([
        cabecalho('CONFIRMAR DIAS DA SEMANA', rascunho.nome),
        '',
        `Dias escolhidos: ${formatarDias(rascunho.dias)}`,
        '',
        LINHA_SIMPLES,
        '[1] Confirmar e finalizar',
        '[2] Alterar dias',
      ]);

      const confirmacao = await perguntar('\nEscolha uma opção: ');
      if (confirmacao === '1') return true;
    }
  }

  /* ========================================================================
   11 — TELA DE FINALIZAÇÃO DO TREINO
  ========================================================================= */
  async function telaTreinoFinalizado(treinoSalvo) {
    while (true) {
      exibirTela([
        cabecalho('TREINO FINALIZADO'),
        '',
        `NOME: ${treinoSalvo.nome.toUpperCase()}`,
        '',
        `DIAS: ${formatarDias(treinoSalvo.dias)}`,
        '',
        LINHA_SIMPLES,
        '',
        formatarExerciciosPorCategoria(treinoSalvo.exercicios, true),
        '',
        LINHA_SIMPLES,
        'O QUE DESEJA FAZER?',
        '',
        '[1] Criar próximo treino',
        '[2] Salvar e prosseguir para a rotina (Dashboard)',
        '[3] Editar este treino',
        '[4] Voltar ao menu principal',
        '[0] Sair',
      ]);

      const opcao = await perguntar('\nEscolha uma opção: ');
      if (opcao === '1') return 'CRIAR_TREINO';
      if (opcao === '2') return 'DASHBOARD';
      if (opcao === '3') return await fluxoEditarTreino(treinoSalvo);
      if (opcao === '4') return 'MENU_PRINCIPAL';
      if (opcao === '0') return 'SAIR';
      aviso = 'Opção inválida.';
    }
  }

  /* ========================================================================
   12 — FLUXO DE CRIAÇÃO DE TREINO
  ========================================================================= */
  async function fluxoCriarTreino() {
    const rascunho = criarRascunho();

    await etapaSelecionarCategorias(rascunho);
    const resultadoRevisao = await etapaRevisarTreino(rascunho);
    if (resultadoRevisao === 'CANCELAR') return 'MENU_PRINCIPAL';

    await etapaEscolherDias(rascunho);
    const treinoSalvo = salvarRascunhoEmMemoria(rascunho);
    return await telaTreinoFinalizado(treinoSalvo);
  }

  /* ========================================================================
    13 — EDIÇÃO DE TREINO EXISTENTE
  ========================================================================= */
  async function fluxoEditarTreino(treinoAlvo) {
    const rascunho = criarRascunho(treinoAlvo);

    while (true) {
      exibirTela([
        cabecalho('EDITAR TREINO', rascunho.nome),
        '',
        `DIAS: ${formatarDias(rascunho.dias)}`,
        `TOTAL DE EXERCÍCIOS: ${rascunho.exercicios.length}`,
        '',
        LINHA_SIMPLES,
        '',
        formatarExerciciosPorCategoria(rascunho.exercicios, false),
        '',
        LINHA_SIMPLES,
        '[1] Adicionar exercícios',
        '[2] Remover exercícios',
        '[3] Alterar dias da semana',
        '[4] Alterar título do treino',
        '[5] Salvar alterações',
        '[0] Cancelar e voltar ao menu principal',
      ]);

      const opcao = await perguntar('\nEscolha uma opção: ');
      if (opcao === '0') return 'MENU_PRINCIPAL';
      if (opcao === '1') await etapaSelecionarCategorias(rascunho);
      else if (opcao === '2') await etapaRemoverExercicio(rascunho);
      else if (opcao === '3') await etapaEscolherDias(rascunho);
      else if (opcao === '4') {
        const novoNome = await perguntar('Digite o novo título do treino: ');
        if (novoNome) rascunho.nome = novoNome;
      } else if (opcao === '5') {
        if (!rascunho.exercicios.length) {
          aviso = 'O treino precisa ter pelo menos um exercício.';
          continue;
        }
        const salvo = salvarRascunhoEmMemoria(rascunho);
        aviso = 'Alterações salvas com sucesso! :)';
        return await telaTreinoFinalizado(salvo);
      } else {
        aviso = 'Opção inválida.';
      }
    }
  }

  async function selecionarTreinoParaEdicao() {
    while (true) {
      const lista = treinos.map((t, i) => `[${i + 1}] ${t.nome} — ${formatarDias(t.dias)}`);
      exibirTela([
        cabecalho('EDITAR TREINO EXISTENTE'),
        '',
        ...lista,
        '',
        LINHA_SIMPLES,
        '[0] Voltar ao menu principal',
      ]);

      const opcao = await perguntar('\nEscolha o treino que deseja editar: ');
      if (opcao === '0') return 'MENU_PRINCIPAL';

      const escolhido = treinos[Number(opcao) - 1];
      if (!escolhido) {
        aviso = 'Treino inválido.';
        continue;
      }
      return await fluxoEditarTreino(escolhido);
    }
  }

  /* ========================================================================
    14 — EXCLUSÃO DE TREINO COM CONFIRMAÇÃO
   ========================================================================= */
  async function fluxoExcluirTreino() {
    while (true) {
      const lista = treinos.map((t, i) => `[${i + 1}] ${t.nome} — ${formatarDias(t.dias)}`);
      exibirTela([
        cabecalho('EXCLUIR TREINO'),
        '',
        ...lista,
        '',
        LINHA_SIMPLES,
        '[0] Voltar ao menu principal',
      ]);

      const opcao = await perguntar('\nSelecione o treino que deseja excluir: ');
      if (opcao === '0') return 'MENU_PRINCIPAL';

      const indice = Number(opcao) - 1;
      const escolhido = treinos[indice];
      if (!escolhido) {
        aviso = 'Treino inválido.';
        continue;
      }

      exibirTela([
        cabecalho('EXCLUIR TREINO'),
        '',
        `Treino selecionado: ${escolhido.nome.toUpperCase()}`,
        '',
        'Tem certeza de que deseja excluir este treino?',
        '',
        '[1] Sim, excluir',
        '[0] Cancelar',
      ]);

      const confirmacao = await perguntar('\nEscolha uma opção: ');
      if (confirmacao === '1') {
        treinos.splice(indice, 1);
        aviso = `Treino "${escolhido.nome}" excluído.`;
      }
      return 'MENU_PRINCIPAL';
    }
  }

  /* ========================================================================
   15 — VISUALIZAÇÃO DOS TREINOS CADASTRADOS 
  ========================================================================= */
  async function fluxoVisualizarTreinos() {
    const blocos = treinos.map((t) => [
      `NOME: ${t.nome.toUpperCase()}`,
      `DIAS: ${formatarDias(t.dias)}`,
      '',
      formatarExerciciosPorCategoria(t.exercicios, false),
    ].join('\n'));

    exibirTela([
      cabecalho('TREINOS CADASTRADOS'),
      '',
      blocos.join('\n\n' + LINHA_SIMPLES + '\n\n'),
      '',
      LINHA_SIMPLES,
      '[0] Voltar ao menu principal',
    ]);

    await perguntar('\nEscolha uma opção: ');
    return 'MENU_PRINCIPAL';
  }

  /* ========================================================================
   16 — ROTINA SEMANAL 
  ========================================================================= */
  async function fluxoDashboard() {
    let diaAtivo = 0;

    while (true) {
      const calendario = DIAS_SEMANA.map((d, idx) => {
        const treinosDoDia = treinos.filter((t) => t.dias.includes(idx)).map((t) => t.nome);
        const resumo = treinosDoDia.length ? treinosDoDia.join(', ') : 'Livre';
        const concluido = diasConcluidos.has(idx) ? ' [✓ Concluído]' : '';
        const seta = idx === diaAtivo ? '>>' : '  ';
        return `${seta} [${idx + 1}] ${d.nome} — ${resumo}${concluido}`;
      });

      const treinosHoje = treinos.filter((t) => t.dias.includes(diaAtivo));
      const detalhesDia = treinosHoje.length
        ? treinosHoje.map((t) => `${t.nome.toUpperCase()}\n\n${formatarExerciciosPorCategoria(t.exercicios, false)}`).join('\n\n')
        : 'Não há treino programado para este dia.';

      exibirTela([
        cabecalho('ROTINA DA SEMANA (DASHBOARD)'),
        '',
        ...calendario,
        '',
        LINHA_SIMPLES,
        `DIA SELECIONADO: ${DIAS_SEMANA[diaAtivo].nome.toUpperCase()}`,
        '',
        detalhesDia,
        '',
        LINHA_SIMPLES,
        '[1..7] Selecionar dia da semana',
        '[M] Marcar / desmarcar dia como concluído',
        '[0] Voltar ao menu principal',
      ]);

      const opcao = (await perguntar('\nEscolha uma opção: ')).toLowerCase();
      if (opcao === '0') return 'MENU_PRINCIPAL';
      if (opcao === 'm') {
        if (diasConcluidos.has(diaAtivo)) diasConcluidos.delete(diaAtivo);
        else diasConcluidos.add(diaAtivo);
        continue;
      }
      const numDia = Number(opcao) - 1;
      if (Number.isInteger(numDia) && numDia >= 0 && numDia < 7) {
        diaAtivo = numDia;
      } else {
        aviso = 'Opção inválida.';
      }
    }
  }

  /* ========================================================================
    17 — MENU PRINCIPAL
   ========================================================================= */
  async function menuPrincipal() {
    const possuiTreinos = treinos.length > 0;

    if (possuiTreinos) {
      const cadastrados = treinos.map((t, i) => `[${i + 1}] ${t.nome} — ${formatarDias(t.dias)}`);
      exibirTela([
        cabecalho('ORGANIZADOR DE TREINO'),
        '',
        'TREINOS CADASTRADOS',
        '',
        ...cadastrados,
        '',
        LINHA_SIMPLES,
        'MENU PRINCIPAL',
        '',
        '[1] Criar novo treino',
        '[2] Editar treino existente',
        '[3] Excluir treino',
        '[4] Visualizar treinos cadastrados',
        '[5] Acessar rotina (Dashboard)',
        '[0] Sair',
      ]);
    } else {
      exibirTela([
        cabecalho('ORGANIZADOR DE TREINO'),
        '',
        'Você ainda não possui treinos cadastrados.',
        '',
        LINHA_SIMPLES,
        'MENU PRINCIPAL',
        '',
        '[1] Criar primeiro treino',
        '[0] Sair',
      ]);
    }

    const opcao = await perguntar('\nEscolha uma opção: ');
    if (opcao === '1') return 'CRIAR_TREINO';
    if (possuiTreinos && opcao === '2') return 'EDITAR_TREINO';
    if (possuiTreinos && opcao === '3') return 'EXCLUIR_TREINO';
    if (possuiTreinos && opcao === '4') return 'VISUALIZAR_TREINOS';
    if (possuiTreinos && opcao === '5') return 'DASHBOARD';
    if (opcao === '0') return 'SAIR';

    aviso = 'Opção inválida.';
    return 'MENU_PRINCIPAL';
  }

  /* ========================================================================
     18 — Loop Central de Navegação
    ========================================================================= */
  async function executar() {
    let rota = 'MENU_PRINCIPAL';

    while (rota !== 'SAIR') {
      if (rota === 'MENU_PRINCIPAL') rota = await menuPrincipal();
      else if (rota === 'CRIAR_TREINO') rota = await fluxoCriarTreino();
      else if (rota === 'EDITAR_TREINO') rota = await selecionarTreinoParaEdicao();
      else if (rota === 'EXCLUIR_TREINO') rota = await fluxoExcluirTreino();
      else if (rota === 'VISUALIZAR_TREINOS') rota = await fluxoVisualizarTreinos();
      else if (rota === 'DASHBOARD') rota = await fluxoDashboard();
      else rota = 'MENU_PRINCIPAL';
    }

    console.log('\nAplicação encerrada.');
    rl.close();
  }

  return executar();
}
  iniciarCLI();