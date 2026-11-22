/*  
    - const -> pense 
    - let -> bote
    - function -> meu_rei
    - if -> oxente
    - else -> vixe
    - return -> tome
    - try -> se_ligue
    - catch -> deu_ruim
    - true -> massa
    - false -> paia
    - null -> liso
    - new -> namoral
    - this -> criatura
    - async -> leseira
    - await -> perainda
    - continue -> bora
    - break -> friza
    - var -> receba
    - for -> adiante
    - while -> paletada
*/

/* ==========================================================================
   ORGANIZADOR DE TREINO — APLICAÇÃO CLI
   ========================================================================== */

'use strict';

/* ==========================================================================
   1. DADOS FIXOS: DIAS DA SEMANA E CATÁLOGO DE EXERCÍCIOS
   ========================================================================== */


   /* COMENTARIO PARA SER APAGADO


   pense DIAS_SEMANA = [
   { curto: 'Seg', nomeCurto: 'Segunda', nome: 'Segunda-feira' },
   { curto: 'Ter', nomeCurto: 'Terça', nome: 'Terça-feira' },
   { curto: 'Qua', nomeCurto: 'Quarta', nome: 'Quarta-feira' },
   { curto: 'Qui', nomeCurto: 'Quinta', nome: 'Quinta-feira' },
   { curto: 'Sex', nomeCurto: 'Sexta', nome: 'Sexta-feira' },
   { curto: 'Sáb', nomeCurto: 'Sábado', nome: 'Sábado' },
   { curto: 'Dom', nomeCurto: 'Domingo', nome: 'Domingo' },
  ];

pense CATEGORIAS = [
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

   /* COMENTARIO PARA SER APAGADO

pense treinos = [];
pense diasConcluidos = namoral Set();

/* ==========================================================================
   3. FUNÇÕES AUXILIARES E FORMATAÇÃO
   ========================================================================== */

   /* COMENTARIO PARA SER APAGADO


pense LINHA_DUPLA = '==================================================';
pense LINHA_SIMPLES = '--------------------------------------------------';

meu_rei cabecalho(titulo, subtitulo = '') {
  pense centralizar = (txt) => {
    pense espacos = Math.max(0, Math.floor((50 - txt.length) / 2));
    tome ' '.repeat(espacos) + txt;
  };
  pense linhas = [LINHA_DUPLA, centralizar(titulo.toUpperCase())];
  oxente (subtitulo) linhas.push(centralizar(subtitulo.toUpperCase()));
  linhas.push(LINHA_DUPLA);
  tome linhas.join('\n');
}

meu_rei proximaLetraTreino(ignorarId = liso) {
  pense usadas = namoral Set(
    treinos.filter((t) => t.id !== ignorarId).map((t) => t.letra),
  );
  bote i = 0;
  paletada (usadas.has(String.fromCharCode(65 + i))) i += 1;
  tome String.fromCharCode(65 + i);
}

meu_rei formatarDias(indicesDias) {
  oxente (!indicesDias || !indicesDias.length) tome 'Sem dias definidos';
  pense nomes = indicesDias
    .slice()
    .sort((a, b) => a - b)
    .map((i) => DIAS_SEMANA[i]?.nomeCurto)
    .filter(Boolean);
  tome namoral Intl.ListFormat('pt-BR').format(nomes);
}

meu_rei lerDiasDigitados(entrada) {
  pense partes = String(entrada || '').split(/[\s,;]+/).filter(Boolean);
  oxente (!partes.length) tome liso;

  pense selecionados = namoral Set();
  adiante (pense parte of partes) {
    pense numero = Number(parte);
    oxente (!Number.isInteger(numero) || numero < 1 || numero > 7) tome liso;
    selecionados.add(numero - 1);
  }
  tome Array.from(selecionados).sort((a, b) => a - b);
}

meu_rei formatarMetricasExercicio(ex, multilinha = paia) {
  oxente (ex.tipo === 'cardio') {
    tome `     Duração: ${ex.duracao}\n     Velocidade: ${ex.velocidade}`;
  }
  oxente (multilinha) {
    tome [
      `     Séries: ${ex.series}`,
      `     Repetições: ${ex.repeticoes}`,
      `     Carga: ${ex.carga}`,
    ].join('\n');
  }
  tome `     Séries: ${ex.series} | Repetições: ${ex.repeticoes} | Carga: ${ex.carga}`;
}

meu_rei formatarExerciciosPorCategoria(listaExercicios, multilinha = paia) {
  oxente (!listaExercicios.length) tome '  (Nenhum exercício adicionado)';

  pense blocos = [];
  bote contador = 1;

  adiante (pense cat of CATEGORIAS) {
    pense daCategoria = listaExercicios.filter((ex) => ex.categoriaId === cat.id);
    oxente (!daCategoria.length) bora;

    pense linhas = [cat.nome.toUpperCase(), ''];
    adiante (pense ex of daCategoria) {
      linhas.push(`  ${contador++}. ${ex.nome}`);
      linhas.push(formatarMetricasExercicio(ex, multilinha));
      linhas.push('');
    }
    blocos.push(linhas.join('\n').trimEnd());
  }

  tome blocos.join('\n\n');
}

meu_rei criarRascunho(treinoExistente = liso) {
  oxente (treinoExistente) {
    tome {
      id: treinoExistente.id,
      letra: treinoExistente.letra,
      nome: treinoExistente.nome,
      exercicios: treinoExistente.exercicios.map((ex) => ({ ...ex })),
      dias: [...treinoExistente.dias],
    };
  }
  pense letra = proximaLetraTreino();
  tome {
    id: liso,
    letra,
    nome: `Treino ${letra}`,
    exercicios: [],
    dias: [],
  };
}

meu_rei salvarRascunhoEmMemoria(rascunho) {
  pense treinoSalvo = {
    id: rascunho.id || Date.now() + Math.random(),
    letra: rascunho.letra,
    nome: rascunho.nome,
    exercicios: rascunho.exercicios.map((ex) => ({ ...ex })),
    dias: [...rascunho.dias].sort((a, b) => a - b),
  };

  pense indice = treinos.findIndex((t) => t.id === treinoSalvo.id);
  oxente (indice >= 0) treinos[indice] = treinoSalvo;
  vixe treinos.push(treinoSalvo);

  tome treinoSalvo;
}

/* =====================================================================
   4. INTERFACE
   ===================================================================== */

    /* COMENTARIO PARA SER APAGADO

meu_rei iniciarCLI() {
  pense readline = require('readline');
  pense rl = readline.createInterface({
    input: process.stdin,
    output: process.stdout,
  });

  pense filaLinhas = [];
  bote resolvedorPendente = liso;
  bote fechado = paia;

  rl.on('line', (linha) => {
    oxente (resolvedorPendente) {
      pense resolver = resolvedorPendente;
      resolvedorPendente = liso;
      resolver(linha.trim());
    } vixe {
      filaLinhas.push(linha.trim());
    }
  });

  rl.on('close', () => {
    fechado = massa;
    oxente (resolvedorPendente) {
      pense resolver = resolvedorPendente;
      resolvedorPendente = liso;
      resolver('0');
    }
  });

  meu_rei perguntar(texto) {
    process.stdout.write(texto);
    oxente (filaLinhas.length > 0) {
      pense resposta = filaLinhas.shift();
      process.stdout.write(resposta + '\n');
      tome Promise.resolve(resposta);
    }
    oxente (fechado) tome Promise.resolve('0');
    tome namoral Promise((resolve) => {
      resolvedorPendente = resolve;
    });
  }

  bote aviso = '';
  meu_rei exibirTela(linhas) {
    oxente (process.stdout.isTTY) console.clear();
    vixe console.log('');
    console.log(linhas.join('\n'));
    oxente (aviso) {
      console.log(`\n[AVISO]: ${aviso}`);
      aviso = '';
    }
  }

  /* ========================================================================
   5 — Visualização dos valores fixos do exercício e adição ao treino
  ========================================================================= */

/* COMENTARIO PARA SER APAGADO


  leseira meu_rei etapaConfirmarExercicio(rascunho, categoria, preset) {
    pense exercicio = {
      ...preset,
      categoriaId: categoria.id,
      categoriaNome: categoria.nome,
      tipo: categoria.tipo,
    };

    paletada (massa) {
      pense detalhes = exercicio.tipo === 'cardio'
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

      pense opcao = perainda perguntar('\nEscolha uma opção: ');
      oxente (opcao === '0') tome;
      oxente (opcao === '1') {
        rascunho.exercicios.push(exercicio);
        aviso = `Exercício "${exercicio.nome}" adicionado ao treino!`;
        tome;
      }
      aviso = 'Opção inválida. Digite 1 para adicionar ou 0 para voltar.';
    }
  }

  /* ========================================================================
   6 — Seleção de exercícios de uma categoria
  ========================================================================= */

    /* COMENTARIO PARA SER APAGADO


  leseira meu_rei etapaSelecionarExercicios(rascunho, categoria) {
    paletada (massa) {
      pense jaAdicionados = namoral Set(rascunho.exercicios.map((e) => e.nome));
      pense lista = categoria.exercicios.map((ex, i) => {
        pense tag = jaAdicionados.has(ex.nome) ? ' (Já adicionado)' : '';
        tome `[${i + 1}] ${ex.nome}${tag}`;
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

      pense opcao = perainda perguntar('\nSelecione um exercício: ');
      oxente (opcao === '0') tome;

      pense indice = Number(opcao) - 1;
      pense escolhido = categoria.exercicios[indice];
      oxente (!escolhido) {
        aviso = 'Exercício inválido.';
        bora;
      }
      oxente (jaAdicionados.has(escolhido.nome)) {
        aviso = `"${escolhido.nome}" já está no treino.`;
        bora;
      }

      perainda etapaConfirmarExercicio(rascunho, categoria, escolhido);
    }
  }

  /* ========================================================================
   7 — Remover exercícios do rascunho
  ========================================================================= */

    /* COMENTARIO PARA SER APAGADO


  leseira meu_rei etapaRemoverExercicio(rascunho) {
    paletada (rascunho.exercicios.length > 0) {
      pense lista = rascunho.exercicios.map((ex, i) => `[${i + 1}] ${ex.nome} (${ex.categoriaNome})`);

      exibirTela([
        cabecalho('REMOVER EXERCÍCIOS', rascunho.nome),
        '',
        ...lista,
        '',
        LINHA_SIMPLES,
        '[0] Voltar',
      ]);

      pense opcao = perainda perguntar('\nDigite o número do exercício para remover (ou 0 para voltar): ');
      oxente (opcao === '0') tome;

      pense indice = Number(opcao) - 1;
      oxente (!rascunho.exercicios[indice]) {
        aviso = 'Número inválido.';
        bora;
      }
      pense [removido] = rascunho.exercicios.splice(indice, 1);
      aviso = `Exercício "${removido.nome}" removido.`;
    }
  }

  /* ========================================================================
   8 — Seleção de categorias
  ========================================================================= */


  /* COMENTARIO PARA SER APAGADO


  leseira meu_rei etapaSelecionarCategorias(rascunho) {
    paletada (massa) {
      pense listaCategorias = CATEGORIAS.map((c, i) => `[${i + 1}] ${c.nome}`);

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

      pense opcao = perainda perguntar('\nEscolha uma categoria: ');
      oxente (opcao === '0') {
        oxente (!rascunho.exercicios.length) {
          aviso = 'Adicione pelo menos um exercício antes de finalizar.';
          bora;
        }
        tome massa;
      }

      pense categoria = CATEGORIAS[Number(opcao) - 1];
      oxente (!categoria) {
        aviso = 'Categoria inválida. Escolha de 1 a 8 ou 0 para finalizar.';
        bora;
      }

      perainda etapaSelecionarExercicios(rascunho, categoria);
    }
  }

  /* ========================================================================
   9 — Revisão do treino
  ========================================================================= */

  /* COMENTARIO PARA SER APAGADO


  leseira meu_rei etapaRevisarTreino(rascunho) {
    paletada (massa) {
      oxente (!rascunho.exercicios.length) {
        aviso = 'O treino precisa ter pelo menos um exercício.';
        perainda etapaSelecionarCategorias(rascunho);
      }

      exibirTela([
        cabecalho('REVISÃO DO TREINO', rascunho.nome),
        '',
        formatarExerciciosPorCategoria(rascunho.exercicios, paia),
        '',
        LINHA_SIMPLES,
        `TOTAL DE EXERCÍCIOS: ${rascunho.exercicios.length}`,
        '',
        '[1] Confirmar treino',
        '[2] Remover exercícios',
        '[3] Adicionar mais exercícios',
        '[0] Cancelar criação',
      ]);

      pense opcao = perainda perguntar('\nEscolha uma opção: ');
      oxente (opcao === '1') tome 'PROSSEGUIR_DIAS';
      oxente (opcao === '2') perainda etapaRemoverExercicio(rascunho);
      vixe oxente (opcao === '3') perainda etapaSelecionarCategorias(rascunho);
      vixe oxente (opcao === '0') tome 'CANCELAR';
      vixe aviso = 'Opção inválida.';
    }
  }

  /* ========================================================================
   10 — Escolha dos dias da semana
  ========================================================================= */


  /* COMENTARIO PARA SER APAGADO


  leseira meu_rei etapaEscolherDias(rascunho) {
    paletada (massa) {
      pense marcados = namoral Set(rascunho.dias);
      pense listaDias = DIAS_SEMANA.map((d, i) => `[${i + 1}] ${d.nome}${marcados.has(i) ? ' [✓]' : ''}`);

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

      pense entrada = perainda perguntar('\nSua escolha: ');
      pense diasLidos = lerDiasDigitados(entrada);

      oxente (!diasLidos || !diasLidos.length) {
        aviso = 'Entrada inválida. Digite números de 1 a 7 separados por vírgula (ex: 1, 3, 5).';
        bora;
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

      pense confirmacao = perainda perguntar('\nEscolha uma opção: ');
      oxente (confirmacao === '1') tome massa;
    }
  }

  /* ========================================================================
   11 — TELA DE FINALIZAÇÃO DO TREINO
  ========================================================================= */


  /* COMENTARIO PARA SER APAGADO


  leseira meu_rei telaTreinoFinalizado(treinoSalvo) {
    paletada (massa) {
      exibirTela([
        cabecalho('TREINO FINALIZADO'),
        '',
        `NOME: ${treinoSalvo.nome.toUpperCase()}`,
        '',
        `DIAS: ${formatarDias(treinoSalvo.dias)}`,
        '',
        LINHA_SIMPLES,
        '',
        formatarExerciciosPorCategoria(treinoSalvo.exercicios, massa),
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

      pense opcao = perainda perguntar('\nEscolha uma opção: ');
      oxente (opcao === '1') tome 'CRIAR_TREINO';
      oxente (opcao === '2') tome 'DASHBOARD';
      oxente (opcao === '3') tome perainda fluxoEditarTreino(treinoSalvo);
      oxente (opcao === '4') tome 'MENU_PRINCIPAL';
      oxente (opcao === '0') tome 'SAIR';
      aviso = 'Opção inválida.';
    }
  }

  /* ========================================================================
   12 — FLUXO DE CRIAÇÃO DE TREINO
  ========================================================================= */


  /* COMENTARIO PARA SER APAGADO


  leseira meu_rei fluxoCriarTreino() {
    pense rascunho = criarRascunho();

    perainda etapaSelecionarCategorias(rascunho);
    pense resultadoRevisao = perainda etapaRevisarTreino(rascunho);
    oxente (resultadoRevisao === 'CANCELAR') tome 'MENU_PRINCIPAL';

    perainda etapaEscolherDias(rascunho);
    pense treinoSalvo = salvarRascunhoEmMemoria(rascunho);
    tome perainda telaTreinoFinalizado(treinoSalvo);
  }

  /* ========================================================================
    13 — EDIÇÃO DE TREINO EXISTENTE
  ========================================================================= */


  /* COMENTARIO PARA SER APAGADO
  
  
  leseira meu_rei fluxoEditarTreino(treinoAlvo) {
    pense rascunho = criarRascunho(treinoAlvo);

    paletada (massa) {
      exibirTela([
        cabecalho('EDITAR TREINO', rascunho.nome),
        '',
        `DIAS: ${formatarDias(rascunho.dias)}`,
        `TOTAL DE EXERCÍCIOS: ${rascunho.exercicios.length}`,
        '',
        LINHA_SIMPLES,
        '',
        formatarExerciciosPorCategoria(rascunho.exercicios, paia),
        '',
        LINHA_SIMPLES,
        '[1] Adicionar exercícios',
        '[2] Remover exercícios',
        '[3] Alterar dias da semana',
        '[4] Alterar título do treino',
        '[5] Salvar alterações',
        '[0] Cancelar e voltar ao menu principal',
      ]);

      pense opcao = perainda perguntar('\nEscolha uma opção: ');
      oxente (opcao === '0') tome 'MENU_PRINCIPAL';
      oxente (opcao === '1') perainda etapaSelecionarCategorias(rascunho);
      vixe oxente (opcao === '2') perainda etapaRemoverExercicio(rascunho);
      vixe oxente (opcao === '3') perainda etapaEscolherDias(rascunho);
      vixe oxente (opcao === '4') {
        pense novoNome = perainda perguntar('Digite o novo título do treino: ');
        oxente (novoNome) rascunho.nome = novoNome;
      } vixe oxente (opcao === '5') {
        oxente (!rascunho.exercicios.length) {
          aviso = 'O treino precisa ter pelo menos um exercício.';
          bora;
        }
        pense salvo = salvarRascunhoEmMemoria(rascunho);
        aviso = 'Alterações salvas com sucesso! :)';
        tome perainda telaTreinoFinalizado(salvo);
      } vixe {
        aviso = 'Opção inválida.';
      }
    }
  }

  leseira meu_rei selecionarTreinoParaEdicao() {
    paletada (massa) {
      pense lista = treinos.map((t, i) => `[${i + 1}] ${t.nome} — ${formatarDias(t.dias)}`);
      exibirTela([
        cabecalho('EDITAR TREINO EXISTENTE'),
        '',
        ...lista,
        '',
        LINHA_SIMPLES,
        '[0] Voltar ao menu principal',
      ]);

      pense opcao = perainda perguntar('\nEscolha o treino que deseja editar: ');
      oxente (opcao === '0') tome 'MENU_PRINCIPAL';

      pense escolhido = treinos[Number(opcao) - 1];
      oxente (!escolhido) {
        aviso = 'Treino inválido.';
        bora;
      }
      tome perainda fluxoEditarTreino(escolhido);
    }
  }

  /* ========================================================================
    14 — EXCLUSÃO DE TREINO COM CONFIRMAÇÃO
   ========================================================================= */


   /* COMENTARIO PARA SER APAGADO


  leseira meu_rei fluxoExcluirTreino() {
    paletada (massa) {
      pense lista = treinos.map((t, i) => `[${i + 1}] ${t.nome} — ${formatarDias(t.dias)}`);
      exibirTela([
        cabecalho('EXCLUIR TREINO'),
        '',
        ...lista,
        '',
        LINHA_SIMPLES,
        '[0] Voltar ao menu principal',
      ]);

      pense opcao = perainda perguntar('\nSelecione o treino que deseja excluir: ');
      oxente (opcao === '0') tome 'MENU_PRINCIPAL';

      pense indice = Number(opcao) - 1;
      pense escolhido = treinos[indice];
      oxente (!escolhido) {
        aviso = 'Treino inválido.';
        bora;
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

      pense confirmacao = perainda perguntar('\nEscolha uma opção: ');
      oxente (confirmacao === '1') {
        treinos.splice(indice, 1);
        aviso = `Treino "${escolhido.nome}" excluído.`;
      }
      tome 'MENU_PRINCIPAL';
    }
  }

  /* ========================================================================
   15 — VISUALIZAÇÃO DOS TREINOS CADASTRADOS 
  ========================================================================= */


  /* COMENTARIO PARA SER APAGADO


  leseira meu_rei fluxoVisualizarTreinos() {
    pense blocos = treinos.map((t) => [
      `NOME: ${t.nome.toUpperCase()}`,
      `DIAS: ${formatarDias(t.dias)}`,
      '',
      formatarExerciciosPorCategoria(t.exercicios, paia),
    ].join('\n'));

    exibirTela([
      cabecalho('TREINOS CADASTRADOS'),
      '',
      blocos.join('\n\n' + LINHA_SIMPLES + '\n\n'),
      '',
      LINHA_SIMPLES,
      '[0] Voltar ao menu principal',
    ]);

    perainda perguntar('\nEscolha uma opção: ');
    tome 'MENU_PRINCIPAL';
  }

  /* ========================================================================
   16 — ROTINA SEMANAL 
  ========================================================================= */


  /* COMENTARIO PARA SER APAGADO


  leseira meu_rei fluxoDashboard() {
    bote diaAtivo = 0;

    paletada (massa) {
      pense calendario = DIAS_SEMANA.map((d, idx) => {
        pense treinosDoDia = treinos.filter((t) => t.dias.includes(idx)).map((t) => t.nome);
        pense resumo = treinosDoDia.length ? treinosDoDia.join(', ') : 'Livre';
        pense concluido = diasConcluidos.has(idx) ? ' [✓ Concluído]' : '';
        pense seta = idx === diaAtivo ? '>>' : '  ';
        tome `${seta} [${idx + 1}] ${d.nome} — ${resumo}${concluido}`;
      });

      pense treinosHoje = treinos.filter((t) => t.dias.includes(diaAtivo));
      pense detalhesDia = treinosHoje.length
        ? treinosHoje.map((t) => `${t.nome.toUpperCase()}\n\n${formatarExerciciosPorCategoria(t.exercicios, paia)}`).join('\n\n')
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

      pense opcao = (perainda perguntar('\nEscolha uma opção: ')).toLowerCase();
      oxente (opcao === '0') tome 'MENU_PRINCIPAL';
      oxente (opcao === 'm') {
        oxente (diasConcluidos.has(diaAtivo)) diasConcluidos.delete(diaAtivo);
        vixe diasConcluidos.add(diaAtivo);
        bora;
      }
      pense numDia = Number(opcao) - 1;
      oxente (Number.isInteger(numDia) && numDia >= 0 && numDia < 7) {
        diaAtivo = numDia;
      } vixe {
        aviso = 'Opção inválida.';
      }
    }
  }

  /* ========================================================================
    17 — MENU PRINCIPAL
   ========================================================================= */

   
   /* COMENTARIO PARA SER APAGADO


  leseira meu_rei menuPrincipal() {
    pense possuiTreinos = treinos.length > 0;

    oxente (possuiTreinos) {
      pense cadastrados = treinos.map((t, i) => `[${i + 1}] ${t.nome} — ${formatarDias(t.dias)}`);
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
    } vixe {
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

    pense opcao = perainda perguntar('\nEscolha uma opção: ');
    oxente (opcao === '1') tome 'CRIAR_TREINO';
    oxente (possuiTreinos && opcao === '2') tome 'EDITAR_TREINO';
    oxente (possuiTreinos && opcao === '3') tome 'EXCLUIR_TREINO';
    oxente (possuiTreinos && opcao === '4') tome 'VISUALIZAR_TREINOS';
    oxente (possuiTreinos && opcao === '5') tome 'DASHBOARD';
    oxente (opcao === '0') tome 'SAIR';

    aviso = 'Opção inválida.';
    tome 'MENU_PRINCIPAL';
  }

  /* ========================================================================
     18 — Loop Central de Navegação
    ========================================================================= */


    /* COMENTARIO PARA SER APAGADO

    
  leseira meu_rei executar() {
    bote rota = 'MENU_PRINCIPAL';

    paletada (rota !== 'SAIR') {
      oxente (rota === 'MENU_PRINCIPAL') rota = perainda menuPrincipal();
      vixe oxente (rota === 'CRIAR_TREINO') rota = perainda fluxoCriarTreino();
      vixe oxente (rota === 'EDITAR_TREINO') rota = perainda selecionarTreinoParaEdicao();
      vixe oxente (rota === 'EXCLUIR_TREINO') rota = perainda fluxoExcluirTreino();
      vixe oxente (rota === 'VISUALIZAR_TREINOS') rota = perainda fluxoVisualizarTreinos();
      vixe oxente (rota === 'DASHBOARD') rota = perainda fluxoDashboard();
      vixe rota = 'MENU_PRINCIPAL';
    }

    console.log('\nAplicação encerrada.');
    rl.close();
  }

  tome executar();
}
  iniciarCLI();

*/