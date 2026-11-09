// ==========================================
// MODEL: CALCULADORA
// Motor matematico (regra de 3 proporcional). Funcoes puras, sem DOM
// e sem estado global: recebem o consumo e as metas por parametro.
// ==========================================

/**
 * Regra de 3: nutrientes de uma porcao de `quantidade_g` gramas
 * a partir dos dados por porcao base (ex: 150g / 100g = 1.5)
 */
function calcularNutrientesPorcao(dadosBase, quantidade_g) {
  const fator = quantidade_g / dadosBase.porcao_base_g;
  return {
    calorias: dadosBase.calorias * fator,
    proteina: dadosBase.proteina * fator,
    carboidrato: dadosBase.carboidrato * fator,
    gordura: dadosBase.gordura * fator,
  };
}

/**
 * Soma tudo que foi consumido e calcula o saldo restante frente as metas
 * @param {Array} consumo  itens de consumoDiario
 * @param {Object} metas   objeto de metas (METAS_DIARIAS)
 */
function calcularTotaisERelatorio(consumo, metas) {
  const acumulador = { calorias: 0, proteina: 0, carboidrato: 0, gordura: 0 };

  consumo.forEach((item) => {
    const n = calcularNutrientesPorcao(item.dados_base, item.quantidade_g);
    acumulador.calorias += n.calorias;
    acumulador.proteina += n.proteina;
    acumulador.carboidrato += n.carboidrato;
    acumulador.gordura += n.gordura;
  });

  const saldoRestante = {
    calorias: metas.calorias_target - acumulador.calorias,
    proteina: metas.proteina_g - acumulador.proteina,
    carboidrato: metas.carboidrato_g - acumulador.carboidrato,
    gordura: metas.gordura_g - acumulador.gordura,
  };

  return { consumido: acumulador, metas, saldo: saldoRestante };
}
