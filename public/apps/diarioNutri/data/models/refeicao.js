// ==========================================
// MODEL: REFEICAO
// Estado do consumo diario + validacao/adicao/remocao.
// Nao mexe no DOM: devolve { ok, mensagem } para a interface exibir.
// Depende de: data/alimentos.js
// ==========================================

// Caderno de consumo diario
const consumoDiario = [];

/**
 * Verifica se o alimento existe na base via `hasOwnProperty`
 */
function verificarAlimentoExistente(nomeAlimento) {
  return Object.prototype.hasOwnProperty.call(ALIMENTOS_BASE, nomeAlimento);
}

/**
 * Nome legivel a partir do identificador (ex: ovo_cozido -> Ovo Cozido)
 */
function formatarNome(slug) {
  return slug.replace(/_/g, " ").replace(/\b\w/g, (l) => l.toUpperCase());
}

/**
 * Registra um novo item de consumo com validacao
 * @returns {{ok: boolean, mensagem: string}}
 */
function adicionarRefeicao(nomeAlimento, quantidadeGramas) {
  if (!verificarAlimentoExistente(nomeAlimento)) {
    return {
      ok: false,
      mensagem: `Alimento "${nomeAlimento}" não encontrado na base de dados!`,
    };
  }

  if (isNaN(quantidadeGramas) || quantidadeGramas <= 0) {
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

/**
 * Remove um item consumido pelo ID
 */
function removerItemConsumo(id) {
  const idx = consumoDiario.findIndex((item) => item.id === id);
  if (idx !== -1) consumoDiario.splice(idx, 1);
}

/**
 * Esvazia o diario
 */
function limparConsumo() {
  consumoDiario.length = 0;
}

/**
 * Cadastra um novo alimento na base (por 100g)
 * @returns {{ok: boolean, mensagem: string, slug: string}}
 */
function cadastrarAlimento(nomeBruto, valores) {
  const slug = nomeBruto.trim().toLowerCase().replace(/\s+/g, "_");

  if (verificarAlimentoExistente(slug)) {
    return {
      ok: false,
      slug,
      mensagem: "Este alimento já existe na base de dados!",
    };
  }

  ALIMENTOS_BASE[slug] = {
    porcao_base_g: 100,
    calorias: valores.calorias,
    proteina: valores.proteina,
    carboidrato: valores.carboidrato,
    gordura: valores.gordura,
  };

  return {
    ok: true,
    slug,
    mensagem: `Alimento "${nomeBruto.trim()}" cadastrado na base!`,
  };
}
