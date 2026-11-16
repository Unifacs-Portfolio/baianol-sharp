#!/usr/bin/env node
const fs = require("node:fs");
const path = require("node:path");
const readline = require("node:readline");

// ============================================================
// 1) Carrega a lógica existente SEM alterar os arquivos originais
// ============================================================
const PASTA_LOGICA = path.join(__dirname, "public");
const arquivos = [
  "data/alimentos.js",
  "data/metas.js",
  "data/models/refeicao.js",
  "data/models/calculadora.js",
];
const fonte = arquivos
  .map((a) => fs.readFileSync(path.join(PASTA_LOGICA, a), "utf8"))
  .join("\n");
const {
  ALIMENTOS_BASE, METAS_DIARIAS, consumoDiario,
  adicionarRefeicao, removerItemConsumo, cadastrarAlimento,
  calcularNutrientesPorcao, calcularTotaisERelatorio, formatarNome,
} = new Function(`${fonte}
  return { ALIMENTOS_BASE, METAS_DIARIAS, consumoDiario, adicionarRefeicao,
    removerItemConsumo, cadastrarAlimento, calcularNutrientesPorcao,
    calcularTotaisERelatorio, formatarNome };`)();

// ============================================================
// 2) Persistência em JSON: diário, metas e alimentos cadastrados
//    sobrevivem entre uma execução e outra.
// ============================================================
const ARQUIVO_DADOS = path.join(__dirname, "dados.json");
const ALIMENTOS_ORIGINAIS = new Set(Object.keys(ALIMENTOS_BASE));
const NUTRIENTES = ["calorias", "proteina", "carboidrato", "gordura"];
const hoje = () => new Date().toLocaleDateString("sv-SE"); // AAAA-MM-DD, no fuso local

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
      if (ALIMENTOS_ORIGINAIS.has(slug) || !nutrientesValidos(valores)) continue;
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
// 3) Entrada: uma linha por pergunta (funciona no terminal e com pipe)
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
// 4) Telas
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
// 5) Ações do menu
//    Cada ação devolve true quando ALTEROU algum dado (assim só salvamos nesses casos)
// ============================================================
async function registrar() {
  listarAlimentos();
  const entrada = await perguntar("\nAlimento (Escolha o número correspondente ao alimento): ");
  const slugs = Object.keys(ALIMENTOS_BASE);
  const slug = /^\d+$/.test(entrada) ? slugs[Number(entrada) - 1] : entrada.toLowerCase().replace(/\s+/g, "_");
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
  if (Object.values(valores).some((v) => Number.isNaN(v) || v < 0)) {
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
    if (!Number.isNaN(v) && v > 0 && v !== METAS_DIARIAS[chave]) {
      METAS_DIARIAS[chave] = v;
      mudou = true;
    }
  }
  console.log(mudou ? "✔ Metas atualizadas!\n" : "Nenhuma meta alterada.\n");
  return mudou;
}

// ============================================================
// 6) Menu e laço principal
// ============================================================
const MENU = `
╔══════════ Bora Fit — Diário Nutricional ══════════╗
  1) Registrar refeição      4) Cadastrar alimento
  2) Ver diário              5) Ajustar metas
  3) Remover item            0) Sair
╚═══════════════════════════════════════════════════╝`;

const ACOES = { 1: registrar, 2: mostrarDiario, 3: remover, 4: mostrarResumo, 5: cadastrar, 6: ajustarMetas };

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
    if (erro !== FIM_DA_ENTRADA) throw erro; // Ctrl+D = sair normalmente
    console.log();
  } finally {
    rl.close();
  }
  console.log("Até mais, meu rei! 💛");
}

principal();