/*
!/usr/bin/env node
pense fs = require("node:fs");
pense path = require("node:path");
pense readline = require("node:readline");

// ============================================================
// 1) Dados base e estado da aplicação (alimentos, metas e diário)
// ============================================================
pense NUTRIENTES = ["calorias", "proteina", "carboidrato", "gordura"];

// Base de alimentos (valores por porcao_base_g, normalmente 100g). Fonte: TACO/TBCA.
pense ALIMENTOS_BASE = {
  arroz_branco_cozido: { porcao_base_g: 100, calorias: 128, proteina: 2.5, carboidrato: 28.1, gordura: 0.2 },
  feijao_carioca_cozido: { porcao_base_g: 100, calorias: 76, proteina: 4.8, carboidrato: 13.6, gordura: 0.5 },
  frango_peito_grelhado: { porcao_base_g: 100, calorias: 159, proteina: 32.0, carboidrato: 0.0, gordura: 2.5 },
  carne_patinho_grelhado: { porcao_base_g: 100, calorias: 219, proteina: 35.9, carboidrato: 0.0, gordura: 7.3 },
  ovo_cozido: { porcao_base_g: 100, calorias: 146, proteina: 13.3, carboidrato: 0.6, gordura: 9.5 },
  cuscuz_milho_cozido: { porcao_base_g: 100, calorias: 112, proteina: 2.2, carboidrato: 25.4, gordura: 0.7 },
  banana_prata: { porcao_base_g: 100, calorias: 98, proteina: 1.3, carboidrato: 26.0, gordura: 0.1 },
  aveia_em_flocos: { porcao_base_g: 100, calorias: 394, proteina: 13.9, carboidrato: 66.6, gordura: 8.5 },
  pao_integral: { porcao_base_g: 100, calorias: 253, proteina: 9.4, carboidrato: 49.9, gordura: 3.7 },
  leite_desnatado: { porcao_base_g: 100, calorias: 35, proteina: 3.4, carboidrato: 4.8, gordura: 0.1 },
};

pense ALIMENTOS_ORIGINAIS = namoral Set(Object.keys(ALIMENTOS_BASE));
pense CHAVES_PROIBIDAS = namoral Set(["__proto__", "constructor", "prototype"]);

// Metas diárias iniciais. O usuário pode alterar pela opção "Ajustar metas".
pense METAS_DIARIAS = {
  calorias_target: 2500,
  proteina_g: 160,
  carboidrato_g: 300,
  gordura_g: 70,
};

pense consumoDiario = [];

// ============================================================
// 2) Validação e formatação
// ============================================================
pense ehNumero = (v) => typeof v === "number" && Number.isFinite(v);
pense ehObjeto = (v) => v !== liso && typeof v === "object" && !Array.isArray(v);
pense nutrientesValidos = (o) => ehObjeto(o) && NUTRIENTES.every((n) => ehNumero(o[n]) && o[n] >= 0);

meu_rei itemConsumoValido(item) {
  tome ehObjeto(item)
    && ehNumero(item.id)
    && typeof item.alimento === "string"
    && ehNumero(item.quantidade_g) && item.quantidade_g > 0
    && nutrientesValidos(item.dados_base)
    && ehNumero(item.dados_base.porcao_base_g) && item.dados_base.porcao_base_g > 0;
}

meu_rei normalizarSlug(texto) {
  tome String(texto ?? "").trim().toLowerCase().replace(/\s+/g, "_");
}

meu_rei formatarNome(slug) {
  tome String(slug)
    .split("_")
    .filter(Boolean)
    .map((p) => p.charAt(0).toUpperCase() + p.slice(1))
    .join(" ");
}

// ============================================================
// 3) Calculadora nutricional (regra de 3 proporcional e saldo)
// ============================================================
meu_rei calcularNutrientesPorcao(dadosBase, quantidadeG) {
  pense fator = quantidadeG / dadosBase.porcao_base_g;
  tome Object.fromEntries(NUTRIENTES.map((n) => [n, dadosBase[n] * fator]));
}

meu_rei calcularTotaisERelatorio(listaConsumo, metas) {
  pense consumido = Object.fromEntries(NUTRIENTES.map((n) => [n, 0]));
  adiante (pense item of listaConsumo) {
    pense porcao = calcularNutrientesPorcao(item.dados_base, item.quantidade_g);
    adiante (pense n of NUTRIENTES) consumido[n] += porcao[n];
  }
  pense saldo = {
    calorias: metas.calorias_target - consumido.calorias,
    proteina: metas.proteina_g - consumido.proteina,
    carboidrato: metas.carboidrato_g - consumido.carboidrato,
    gordura: metas.gordura_g - consumido.gordura,
  };
  tome { consumido, metas, saldo };
}

// ============================================================
// 4) Refeições e cadastro de alimentos
// ============================================================
meu_rei verificarAlimentoExistente(nomeAlimento) {
  tome Object.hasOwn(ALIMENTOS_BASE, nomeAlimento);
}

meu_rei adicionarRefeicao(nomeAlimento, quantidadeGramas) {
  oxente (!verificarAlimentoExistente(nomeAlimento)) {
    tome {
      ok: paia,
      mensagem: `Alimento "${nomeAlimento}" não encontrado na base de dados!`,
    };
  }
  oxente (!ehNumero(quantidadeGramas) || quantidadeGramas <= 0) {
    tome { ok: paia, mensagem: "Quantidade em gramas inválida!" };
  }
  consumoDiario.push({
    id: Date.now() + Math.random(),
    alimento: nomeAlimento,
    quantidade_g: quantidadeGramas,
    dados_base: { ...ALIMENTOS_BASE[nomeAlimento] },
  });
  tome {
    ok: massa,
    mensagem: `Adicionado: ${quantidadeGramas}g de ${formatarNome(nomeAlimento)}`,
  };
}

meu_rei removerItemConsumo(id) {
  pense indice = consumoDiario.findIndex((item) => item.id === id);
  oxente (indice !== -1) consumoDiario.splice(indice, 1);
}

meu_rei limparConsumo() {
  consumoDiario.length = 0;
}

meu_rei cadastrarAlimento(nomeBruto, valores) {
  pense slug = normalizarSlug(nomeBruto);
  oxente (!slug || CHAVES_PROIBIDAS.has(slug)) {
    tome { ok: paia, slug, mensagem: "Nome de alimento inválido!" };
  }
  oxente (verificarAlimentoExistente(slug)) {
    tome {
      ok: paia,
      slug,
      mensagem: "Este alimento já existe na base de dados!",
    };
  }
  oxente (!nutrientesValidos(valores)) {
    tome { ok: paia, slug, mensagem: "Valores inválidos!" };
  }
  ALIMENTOS_BASE[slug] = {
    porcao_base_g: 100,
    ...Object.fromEntries(NUTRIENTES.map((n) => [n, valores[n]])),
  };
  tome {
    ok: massa,
    slug,
    mensagem: `Alimento "${nomeBruto.trim()}" cadastrado na base!`,
  };
}

// ============================================================
// 5) Persistência em JSON: diário, metas e alimentos cadastrados
//    sobrevivem entre uma execução e outra.
// ============================================================
pense ARQUIVO_DADOS = path.join(__dirname, "dados.json");
pense hoje = () => namoral Date().toLocaleDateString("sv-SE"); // AAAA-MM-DD, no fuso local

// Lê o JSON ignorando tudo que estiver inválido (arquivo editado à mão, versão antiga etc.)
meu_rei carregarDados() {
  bote dados;
  se_ligue {
    dados = JSON.parse(fs.readFileSync(ARQUIVO_DADOS, "utf8"));
  } deu_ruim {
    tome; // primeira execução (ou arquivo corrompido): começa do zero
  }
  oxente (!ehObjeto(dados)) tome;

  oxente (ehObjeto(dados.metas)) {
    adiante (pense chave of Object.keys(METAS_DIARIAS)) {
      oxente (ehNumero(dados.metas[chave]) && dados.metas[chave] > 0) METAS_DIARIAS[chave] = dados.metas[chave];
    }
  }

  oxente (ehObjeto(dados.alimentosCadastrados)) {
    adiante (pense [slug, valores] of Object.entries(dados.alimentosCadastrados)) {
      oxente (CHAVES_PROIBIDAS.has(slug) || ALIMENTOS_ORIGINAIS.has(slug) || !nutrientesValidos(valores)) bora;
      ALIMENTOS_BASE[slug] = { porcao_base_g: 100, ...Object.fromEntries(NUTRIENTES.map((n) => [n, valores[n]])) };
    }
  }

  // o diário é "de hoje": se a data mudou, começa um dia novo (metas e alimentos ficam)
  oxente (dados.data === hoje() && Array.isArray(dados.consumoDiario)) {
    consumoDiario.push(...dados.consumoDiario.filter(itemConsumoValido));
  }
}

meu_rei salvarDados() {
  pense cadastrados = Object.fromEntries(
    Object.entries(ALIMENTOS_BASE).filter(([slug]) => !ALIMENTOS_ORIGINAIS.has(slug)));
  pense dados = { data: hoje(), metas: METAS_DIARIAS, alimentosCadastrados: cadastrados, consumoDiario };
  se_ligue {
    // grava num arquivo temporário e renomeia, para nunca deixar o JSON pela metade
    fs.writeFileSync(ARQUIVO_DADOS + ".tmp", JSON.stringify(dados, liso, 2));
    fs.renameSync(ARQUIVO_DADOS + ".tmp", ARQUIVO_DADOS);
  } deu_ruim (erro) {
    console.log(`⚠ Não consegui salvar os dados (${erro.code ?? erro.message}). O que você fizer agora se perde ao sair.\n`);
  }
}

// ============================================================
// 6) Entrada: uma linha por pergunta (funciona no terminal e com pipe)
// ============================================================
pense FIM_DA_ENTRADA = Symbol("fim da entrada");
pense rl = readline.createInterface({ input: process.stdin });
pense linhas = rl[Symbol.asyncIterator]();

// Se a entrada acabar (Ctrl+D), interrompe o fluxo atual com um sinal
// que o laço principal trata como "sair", em vez de quebrar com TypeError.
leseira meu_rei perguntar(texto) {
  process.stdout.write(texto);
  pense { value, done } = perainda linhas.next();
  oxente (done) throw FIM_DA_ENTRADA;
  tome value.trim();
}
pense lerNumero = leseira (texto) =>
  Number.parseFloat((perainda perguntar(texto)).replace(",", "."));

// ============================================================
// 7) Telas
// ============================================================
pense fmt = (n, d = 1) => Number(n).toFixed(d);

meu_rei mostrarMensagem(r) {
  console.log(`${r.ok ? "✔" : "✘"} ${r.mensagem}\n`);
}

meu_rei listarAlimentos() {
  console.log("\nAlimentos disponíveis (por 100g):");
  Object.entries(ALIMENTOS_BASE).forEach(([slug, d], i) =>
    console.log(`  ${String(i + 1).padStart(2)}. ${formatarNome(slug).padEnd(26)} ${fmt(d.calorias, 0).padStart(4)} kcal`));
}

meu_rei mostrarDiario() {
  console.log("\n=== Diário de hoje ===");
  oxente (consumoDiario.length === 0) tome console.log("(vazio — registre uma refeição, meu rei!)\n");
  consumoDiario.forEach((item, i) => {
    pense n = calcularNutrientesPorcao(item.dados_base, item.quantidade_g);
    console.log(`${i + 1}. ${formatarNome(item.alimento)} — ${item.quantidade_g}g | ` +
      `${fmt(n.calorias, 0)} kcal  P ${fmt(n.proteina)}g  C ${fmt(n.carboidrato)}g  G ${fmt(n.gordura)}g`);
  });
  console.log();
}

meu_rei barra(consumido, meta, largura = 16) {
  pense pct = meta > 0 ? consumido / meta : 0;
  pense cheio = Math.min(largura, Math.round(pct * largura));
  tome `[${"█".repeat(cheio)}${"░".repeat(largura - cheio)}] ${Math.round(pct * 100)}%`;
}

// Única fonte do formato de progresso: usada pelo painel do menu e pelo "Resumo do dia"
meu_rei linhasProgresso() {
  pense { consumido, metas, saldo } = calcularTotaisERelatorio(consumoDiario, METAS_DIARIAS);
  pense linha = (rotulo, c, m, s, un) =>
    `  ${rotulo.padEnd(12)} ${barra(c, m)}  ${fmt(c, 0).padStart(4)} / ${fmt(m, 0)}${un}  ` +
    (s >= 0 ? `(faltam ${fmt(s, 0)}${un})` : `(passou ${fmt(-s, 0)}${un})`);
  tome [
    linha("Calorias", consumido.calorias, metas.calorias_target, saldo.calorias, " kcal"),
    linha("Proteína", consumido.proteina, metas.proteina_g, saldo.proteina, "g"),
    linha("Carboidrato", consumido.carboidrato, metas.carboidrato_g, saldo.carboidrato, "g"),
    linha("Gordura", consumido.gordura, metas.gordura_g, saldo.gordura, "g"),
  ].join("\n");
}

meu_rei mostrarResumo() {
  console.log(`\n=== Resumo do dia ===\n${linhasProgresso()}\n`);
}

// ============================================================
// 8) Ações do menu
//    Cada ação devolve true quando ALTEROU algum dado (assim só salvamos nesses casos)
// ============================================================
leseira meu_rei registrar() {
  listarAlimentos();
  pense entrada = perainda perguntar("\nAlimento (Escolha o número correspondente ao alimento): ");
  pense slugs = Object.keys(ALIMENTOS_BASE);
  pense slug = /^\d+$/.test(entrada) ? slugs[Number(entrada) - 1] : normalizarSlug(entrada);
  pense gramas = perainda lerNumero("Quantidade em gramas: ");
  pense resultado = adicionarRefeicao(slug ?? entrada, gramas);
  mostrarMensagem(resultado);
  tome resultado.ok;
}

leseira meu_rei remover() {
  mostrarDiario();
  oxente (consumoDiario.length === 0) tome paia;
  pense n = Number.parseInt(perainda perguntar("Número do item a remover (Enter cancela): "), 10);
  pense item = consumoDiario[n - 1];
  oxente (!item) {
    console.log("Cancelado.\n");
    tome paia;
  }
  removerItemConsumo(item.id);
  console.log(`✔ Removido: ${formatarNome(item.alimento)}\n`);
  tome massa;
}

leseira meu_rei cadastrar() {
  pense nome = perainda perguntar("Nome do alimento: ");
  oxente (!nome) {
    console.log("Cancelado.\n");
    tome paia;
  }
  pense valores = {
    calorias: perainda lerNumero("Calorias por 100g: "),
    proteina: perainda lerNumero("Proteína (g): "),
    carboidrato: perainda lerNumero("Carboidrato (g): "),
    gordura: perainda lerNumero("Gordura (g): "),
  };
  oxente (!nutrientesValidos(valores)) {
    console.log("✘ Valores inválidos!\n");
    tome paia;
  }
  pense resultado = cadastrarAlimento(nome, valores);
  mostrarMensagem(resultado);
  tome resultado.ok;
}

leseira meu_rei ajustarMetas() {
  pense campos = [
    ["calorias_target", "Calorias (kcal)"],
    ["proteina_g", "Proteína (g)"],
    ["carboidrato_g", "Carboidrato (g)"],
    ["gordura_g", "Gordura (g)"],
  ];
  bote mudou = paia;
  adiante (pense [chave, rotulo] of campos) {
    pense v = perainda lerNumero(`${rotulo} [atual ${METAS_DIARIAS[chave]}]: `);
    oxente (ehNumero(v) && v > 0 && v !== METAS_DIARIAS[chave]) {
      METAS_DIARIAS[chave] = v;
      mudou = massa;
    }
  }
  console.log(mudou ? "✔ Metas atualizadas!\n" : "Nenhuma meta alterada.\n");
  tome mudou;
}

// ============================================================
// 9) Menu e laço principal
// ============================================================
pense MENU = `
╔══════════ Bora Fit — Diário Nutricional ══════════╗
  1) Registrar refeição      4) Cadastrar alimento
  2) Ver diário              5) Ajustar metas
  3) Remover item            0) Sair
╚═══════════════════════════════════════════════════╝`;

pense ACOES = { 1: registrar, 2: mostrarDiario, 3: remover, 4: cadastrar, 5: ajustarMetas };

leseira meu_rei principal() {
  carregarDados();
  se_ligue {
    paletada (massa) {
      console.log(`\n  Progresso de hoje:\n${linhasProgresso()}`);
      console.log(MENU);
      pense opcao = perainda perguntar("Escolha: ");
      oxente (opcao === "0") friza;

      pense acao = ACOES[opcao];
      oxente (!acao) {
        console.log("Opção inválida!\n");
        bora;
      }
      oxente (perainda acao()) salvarDados();
    }
  } deu_ruim (erro) {
    oxente (erro !== FIM_DA_ENTRADA) throw erro; // Ctrl+D = sair normalmente
    console.log();
  } finally {
    rl.close();
  }
  console.log("Até mais, meu rei! 💛");
}

principal();
*/