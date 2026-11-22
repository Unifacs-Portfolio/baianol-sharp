#!/usr/bin/env node
const fs = require("node:fs");
const path = require("node:path");
const readline = require("node:readline");

// ============================================================
// 1) Dados base e estado da aplicação (alimentos, metas e diário)
// ============================================================
const NUTRIENTES = ["calorias", "proteina", "carboidrato", "gordura"];

// Base de alimentos (valores por porcao_base_g, normalmente 100g). Fonte: TACO/TBCA.
const ALIMENTOS_BASE = {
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

const ALIMENTOS_ORIGINAIS = new Set(Object.keys(ALIMENTOS_BASE));
const CHAVES_PROIBIDAS = new Set(["__proto__", "constructor", "prototype"]);

// Metas diárias iniciais. O usuário pode alterar pela opção "Ajustar metas".
const METAS_DIARIAS = {
  calorias_target: 2500,
  proteina_g: 160,
  carboidrato_g: 300,
  gordura_g: 70,
};

const consumoDiario = [];

// ============================================================
// 2) Validação e formatação
// ============================================================
const ehNumero = (v) => typeof v === "number" && Number.isFinite(v);
const ehObjeto = (v) => v !== null && typeof v === "object" && !Array.isArray(v);
const nutrientesValidos = (o) => ehObjeto(o) && NUTRIENTES.every((n) => ehNumero(o[n]) && o[n] >= 0);

function itemConsumoValido(item) {
  return ehObjeto(item)
    && ehNumero(item.id)
    && typeof item.alimento === "string"
    && ehNumero(item.quantidade_g) && item.quantidade_g > 0
    && nutrientesValidos(item.dados_base)
    && ehNumero(item.dados_base.porcao_base_g) && item.dados_base.porcao_base_g > 0;
}

function normalizarSlug(texto) {
  return String(texto ?? "").trim().toLowerCase().replace(/\s+/g, "_");
}

function formatarNome(slug) {
  return String(slug)
    .split("_")
    .filter(Boolean)
    .map((p) => p.charAt(0).toUpperCase() + p.slice(1))
    .join(" ");
}

// ============================================================
// 3) Calculadora nutricional (regra de 3 proporcional e saldo)
// ============================================================
function calcularNutrientesPorcao(dadosBase, quantidadeG) {
  const fator = quantidadeG / dadosBase.porcao_base_g;
  return Object.fromEntries(NUTRIENTES.map((n) => [n, dadosBase[n] * fator]));
}

function calcularTotaisERelatorio(listaConsumo, metas) {
  const consumido = Object.fromEntries(NUTRIENTES.map((n) => [n, 0]));
  for (const item of listaConsumo) {
    const porcao = calcularNutrientesPorcao(item.dados_base, item.quantidade_g);
    for (const n of NUTRIENTES) consumido[n] += porcao[n];
  }
  const saldo = {
    calorias: metas.calorias_target - consumido.calorias,
    proteina: metas.proteina_g - consumido.proteina,
    carboidrato: metas.carboidrato_g - consumido.carboidrato,
    gordura: metas.gordura_g - consumido.gordura,
  };
  return { consumido, metas, saldo };
}

// ============================================================
// 4) Refeições e cadastro de alimentos
// ============================================================
function verificarAlimentoExistente(nomeAlimento) {
  return Object.hasOwn(ALIMENTOS_BASE, nomeAlimento);
}

function adicionarRefeicao(nomeAlimento, quantidadeGramas) {
  if (!verificarAlimentoExistente(nomeAlimento)) {
    return {
      ok: false,
      mensagem: `Alimento "${nomeAlimento}" não encontrado na base de dados!`,
    };
  }
  if (!ehNumero(quantidadeGramas) || quantidadeGramas <= 0) {
    return { ok: false, mensagem: "Quantidade em gramas inválida!" };
  }
  consumoDiario.push({
    id: Date.now() + Math.random(),
    alimento: nomeAlimento,
    quantidade_g: quantidadeGramas,
    dados_base: { ...ALIMENTOS_BASE[nomeAlimento] },
  });
  return {
    ok: true,
    mensagem: `Adicionado: ${quantidadeGramas}g de ${formatarNome(nomeAlimento)}`,
  };
}

function removerItemConsumo(id) {
  const indice = consumoDiario.findIndex((item) => item.id === id);
  if (indice !== -1) consumoDiario.splice(indice, 1);
}

function limparConsumo() {
  consumoDiario.length = 0;
}

function cadastrarAlimento(nomeBruto, valores) {
  const slug = normalizarSlug(nomeBruto);
  if (!slug || CHAVES_PROIBIDAS.has(slug)) {
    return { ok: false, slug, mensagem: "Nome de alimento inválido!" };
  }
  if (verificarAlimentoExistente(slug)) {
    return {
      ok: false,
      slug,
      mensagem: "Este alimento já existe na base de dados!",
    };
  }
  if (!nutrientesValidos(valores)) {
    return { ok: false, slug, mensagem: "Valores inválidos!" };
  }
  ALIMENTOS_BASE[slug] = {
    porcao_base_g: 100,
    ...Object.fromEntries(NUTRIENTES.map((n) => [n, valores[n]])),
  };
  return {
    ok: true,
    slug,
    mensagem: `Alimento "${nomeBruto.trim()}" cadastrado na base!`,
  };
}

// ============================================================
// 5) diário, metas e alimentos cadastrados
//    sobrevivem entre uma execução e outra.
// ============================================================
const ARQUIVO_DADOS = path.join(__dirname, "dados.json");
const hoje = () => new Date().toLocaleDateString("sv-SE"); // AAAA-MM-DD, no fuso local

// Lê o JSON ignorando tudo que estiver inválido (arquivo editado à mão, versão antiga etc.)
function carregarDados() {
  let dados;
  try {
    dados = JSON.parse(fs.readFileSync(ARQUIVO_DADOS, "utf8"));
  } catch {
    return; // primeira execução (ou arquivo corrompido): começa do zero
  }
  if (!ehObjeto(dados)) return;

  if (ehObjeto(dados.metas)) {
    for (const chave of Object.keys(METAS_DIARIAS)) {
      if (ehNumero(dados.metas[chave]) && dados.metas[chave] > 0) METAS_DIARIAS[chave] = dados.metas[chave];
    }
  }

  if (ehObjeto(dados.alimentosCadastrados)) {
    for (const [slug, valores] of Object.entries(dados.alimentosCadastrados)) {
      if (CHAVES_PROIBIDAS.has(slug) || ALIMENTOS_ORIGINAIS.has(slug) || !nutrientesValidos(valores)) continue;
      ALIMENTOS_BASE[slug] = { porcao_base_g: 100, ...Object.fromEntries(NUTRIENTES.map((n) => [n, valores[n]])) };
    }
  }

  // o diário é "de hoje": se a data mudou, começa um dia novo (metas e alimentos ficam)
  if (dados.data === hoje() && Array.isArray(dados.consumoDiario)) {
    consumoDiario.push(...dados.consumoDiario.filter(itemConsumoValido));
  }
}

function salvarDados() {
  const cadastrados = Object.fromEntries(
    Object.entries(ALIMENTOS_BASE).filter(([slug]) => !ALIMENTOS_ORIGINAIS.has(slug)));
  const dados = { data: hoje(), metas: METAS_DIARIAS, alimentosCadastrados: cadastrados, consumoDiario };
  try {
    // grava num arquivo temporário e renomeia, para nunca deixar o JSON pela metade
    fs.writeFileSync(ARQUIVO_DADOS + ".tmp", JSON.stringify(dados, null, 2));
    fs.renameSync(ARQUIVO_DADOS + ".tmp", ARQUIVO_DADOS);
  } catch (erro) {
    console.log(`⚠ Não consegui salvar os dados (${erro.code ?? erro.message}). O que você fizer agora se perde ao sair.\n`);
  }
}

// ============================================================
// 6) Entrada: uma linha por pergunta (funciona no terminal e com pipe)
// ============================================================
const FIM_DA_ENTRADA = Symbol("fim da entrada");
const rl = readline.createInterface({ input: process.stdin });
const linhas = rl[Symbol.asyncIterator]();

// Se a entrada acabar (Ctrl+D), interrompe o fluxo atual com um sinal
// que o laço principal trata como "sair", em vez de quebrar com TypeError.
async function perguntar(texto) {
  process.stdout.write(texto);
  const { value, done } = await linhas.next();
  if (done) throw FIM_DA_ENTRADA;
  return value.trim();
}
const lerNumero = async (texto) =>
  Number.parseFloat((await perguntar(texto)).replace(",", "."));

// ============================================================
// 7) Telas
// ============================================================
const fmt = (n, d = 1) => Number(n).toFixed(d);

function mostrarMensagem(r) {
  console.log(`${r.ok ? "✔" : "✘"} ${r.mensagem}\n`);
}

function listarAlimentos() {
  console.log("\nAlimentos disponíveis (por 100g):");
  Object.entries(ALIMENTOS_BASE).forEach(([slug, d], i) =>
    console.log(`  ${String(i + 1).padStart(2)}. ${formatarNome(slug).padEnd(26)} ${fmt(d.calorias, 0).padStart(4)} kcal`));
}

function mostrarDiario() {
  console.log("\n=== Diário de hoje ===");
  if (consumoDiario.length === 0) return console.log("(vazio — registre uma refeição, meu rei!)\n");
  consumoDiario.forEach((item, i) => {
    const n = calcularNutrientesPorcao(item.dados_base, item.quantidade_g);
    console.log(`${i + 1}. ${formatarNome(item.alimento)} — ${item.quantidade_g}g | ` +
      `${fmt(n.calorias, 0)} kcal  P ${fmt(n.proteina)}g  C ${fmt(n.carboidrato)}g  G ${fmt(n.gordura)}g`);
  });
  console.log();
}

function barra(consumido, meta, largura = 16) {
  const pct = meta > 0 ? consumido / meta : 0;
  const cheio = Math.min(largura, Math.round(pct * largura));
  return `[${"█".repeat(cheio)}${"░".repeat(largura - cheio)}] ${Math.round(pct * 100)}%`;
}

// Única fonte do formato de progresso: usada pelo painel do menu e pelo "Resumo do dia"
function linhasProgresso() {
  const { consumido, metas, saldo } = calcularTotaisERelatorio(consumoDiario, METAS_DIARIAS);
  const linha = (rotulo, c, m, s, un) =>
    `  ${rotulo.padEnd(12)} ${barra(c, m)}  ${fmt(c, 0).padStart(4)} / ${fmt(m, 0)}${un}  ` +
    (s >= 0 ? `(faltam ${fmt(s, 0)}${un})` : `(passou ${fmt(-s, 0)}${un})`);
  return [
    linha("Calorias", consumido.calorias, metas.calorias_target, saldo.calorias, " kcal"),
    linha("Proteína", consumido.proteina, metas.proteina_g, saldo.proteina, "g"),
    linha("Carboidrato", consumido.carboidrato, metas.carboidrato_g, saldo.carboidrato, "g"),
    linha("Gordura", consumido.gordura, metas.gordura_g, saldo.gordura, "g"),
  ].join("\n");
}

function mostrarResumo() {
  console.log(`\n=== Resumo do dia ===\n${linhasProgresso()}\n`);
}

// ============================================================
// 8) Ações do menu
//    Cada ação devolve true quando ALTEROU algum dado
// ============================================================
async function registrar() {
  listarAlimentos();
  const entrada = await perguntar("\nAlimento (Escolha o número correspondente ao alimento): ");
  const slugs = Object.keys(ALIMENTOS_BASE);
  const slug = /^\d+$/.test(entrada) ? slugs[Number(entrada) - 1] : normalizarSlug(entrada);
  const gramas = await lerNumero("Quantidade em gramas: ");
  const resultado = adicionarRefeicao(slug ?? entrada, gramas);
  mostrarMensagem(resultado);
  return resultado.ok;
}

async function remover() {
  mostrarDiario();
  if (consumoDiario.length === 0) return false;
  const n = Number.parseInt(await perguntar("Número do item a remover (Enter cancela): "), 10);
  const item = consumoDiario[n - 1];
  if (!item) {
    console.log("Cancelado.\n");
    return false;
  }
  removerItemConsumo(item.id);
  console.log(`✔ Removido: ${formatarNome(item.alimento)}\n`);
  return true;
}

async function cadastrar() {
  const nome = await perguntar("Nome do alimento: ");
  if (!nome) {
    console.log("Cancelado.\n");
    return false;
  }
  const valores = {
    calorias: await lerNumero("Calorias por 100g: "),
    proteina: await lerNumero("Proteína (g): "),
    carboidrato: await lerNumero("Carboidrato (g): "),
    gordura: await lerNumero("Gordura (g): "),
  };
  if (!nutrientesValidos(valores)) {
    console.log("✘ Valores inválidos!\n");
    return false;
  }
  const resultado = cadastrarAlimento(nome, valores);
  mostrarMensagem(resultado);
  return resultado.ok;
}

async function ajustarMetas() {
  const campos = [
    ["calorias_target", "Calorias (kcal)"],
    ["proteina_g", "Proteína (g)"],
    ["carboidrato_g", "Carboidrato (g)"],
    ["gordura_g", "Gordura (g)"],
  ];
  let mudou = false;
  for (const [chave, rotulo] of campos) {
    const v = await lerNumero(`${rotulo} [atual ${METAS_DIARIAS[chave]}]: `);
    if (ehNumero(v) && v > 0 && v !== METAS_DIARIAS[chave]) {
      METAS_DIARIAS[chave] = v;
      mudou = true;
    }
  }
  console.log(mudou ? "✔ Metas atualizadas!\n" : "Nenhuma meta alterada.\n");
  return mudou;
}

// ============================================================
// 9) Menu e laço principal
// ============================================================
const MENU = `
╔══════════ Bora Fit — Diário Nutricional ══════════╗
  1) Registrar refeição      4) Cadastrar alimento
  2) Ver diário              5) Ajustar metas
  3) Remover item            0) Sair
╚═══════════════════════════════════════════════════╝`;

const ACOES = { 1: registrar, 2: mostrarDiario, 3: remover, 4: cadastrar, 5: ajustarMetas };

async function principal() {
  carregarDados();
  try {
    while (true) {
      console.log(`\n  Progresso de hoje:\n${linhasProgresso()}`);
      console.log(MENU);
      const opcao = await perguntar("Escolha: ");
      if (opcao === "0") break;

      const acao = ACOES[opcao];
      if (!acao) {
        console.log("Opção inválida!\n");
        continue;
      }
      if (await acao()) salvarDados();
    }
  } catch (erro) {
    if (erro !== FIM_DA_ENTRADA) throw erro; 
    console.log();
  } finally {
    rl.close();
  }
  console.log("Até mais, meu rei! 💛");
}

principal();