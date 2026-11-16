// URL do servidor que vai receber o arquivo JSON (POST multipart, campo "arquivo").
// Deixe vazio ('') para apenas salvar no navegador e baixar o arquivo.
const URL_ENVIO_JSON = '';

const CHAVE_HISTORICO = 'calculadoraMacro.registros';

/**
 * Pega as informações informadas pelo usuário (e o resultado do cálculo),
 * salva no navegador (localStorage), gera um arquivo .json para download
 * e, se URL_ENVIO_JSON estiver configurada, envia esse arquivo ao servidor.
 *
 * @param {{altura:number, peso:number, objetivo:string}} entrada
 * @param {{proteina:number, carbo:number, gordura:number, agua:string, descricaoObjetivo:string}} resultado
 * @returns {Promise<{registro:object, arquivo:File, enviado:boolean}>}
 */
async function salvarDadosUsuario(entrada, resultado) {
    const agora = new Date();

    const registro = {
        id: `${agora.getTime()}`,
        dataRegistro: agora.toISOString(),
        usuario: {
            alturaCm: entrada.altura,
            pesoKg: entrada.peso,
            objetivo: entrada.objetivo,
        },
        resultado: {
            objetivo: resultado.descricaoObjetivo,
            proteinaG: resultado.proteina,
            carboidratoG: resultado.carbo,
            gorduraG: resultado.gordura,
            aguaL: Number(resultado.agua),
        },
    };

    // 1) Salvar no navegador (histórico de registros)
    try {
        const historico = JSON.parse(localStorage.getItem(CHAVE_HISTORICO) || '[]');
        historico.push(registro);
        localStorage.setItem(CHAVE_HISTORICO, JSON.stringify(historico));
    } catch (e) {
        console.warn('Não foi possível salvar no localStorage:', e);
    }

    // 2) Gerar o arquivo JSON
    const conteudo = JSON.stringify(registro, null, 2);
    const carimbo = agora.toISOString().slice(0, 19).replace(/[:T]/g, '-');
    const nomeArquivo = `dados-macro-${carimbo}.json`;
    const arquivo = new File([conteudo], nomeArquivo, { type: 'application/json' });

    // 3) Baixar o arquivo
    const url = URL.createObjectURL(arquivo);
    const link = document.createElement('a');
    link.href = url;
    link.download = nomeArquivo;
    document.body.appendChild(link);
    link.click();
    link.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1000);

    // 4) Enviar o arquivo ao servidor (opcional)
    let enviado = false;
    if (URL_ENVIO_JSON) {
        const formulario = new FormData();
        formulario.append('arquivo', arquivo, nomeArquivo);

        const resposta = await fetch(URL_ENVIO_JSON, { method: 'POST', body: formulario });
        if (!resposta.ok) {
            throw new Error(`Falha no envio (HTTP ${resposta.status})`);
        }
        enviado = true;
    }

    return { registro, arquivo, enviado };
}

document.addEventListener('DOMContentLoaded', () => {
    const passo1 = document.getElementById('step-1');
    const passo2 = document.getElementById('step-2');
    const resultado = document.getElementById('result');
    const mensagemDeErro = document.getElementById('error-message');

    const inputAltura = document.getElementById('height');
    const inputPeso = document.getElementById('weight');
    const inputObjetivo = document.getElementById('goal');

    const continueBtn = document.getElementById('continue-btn');
    const calcularBtn = document.getElementById('calculate-btn');
    const salvarBtn = document.getElementById('save-btn');
    const statusSalvar = document.getElementById('save-status');

    let ultimoCalculo = null;

    function Erro(mensagem) {
        mensagemDeErro.textContent = mensagem;
        mensagemDeErro.classList.add('visible');
    }

    function limparErro() {
        mensagemDeErro.textContent = '';
        mensagemDeErro.classList.remove('visible');
    }

    function mostrarPasso(numeroPasso) {
        passo1.classList.toggle('active', numeroPasso === 1);
        passo2.classList.toggle('active', numeroPasso === 2);
    }

    continueBtn.addEventListener('click', () => {
        const altura = Number(inputAltura.value);
        const peso = Number(inputPeso.value);

        if (!altura || altura < 100 || altura > 250) {
            Erro('Digite uma altura válida entre 100 e 250 cm.');
            return;
        }

        if (!peso || peso < 20 || peso > 300) {
            Erro('Digite um peso válido entre 20 e 300 kg.');
            return;
        }

        limparErro();
        mostrarPasso(2);
    });

    calcularBtn.addEventListener('click', () => {
        const peso = Number(inputPeso.value);
        const altura = Number(inputAltura.value);
        const objetivo = inputObjetivo.value;

        if (!objetivo) {
            Erro('Selecione o seu objetivo antes de calcular.');
            return;
        }

        const resultadoObjetivo = calcularMacro(peso, altura, objetivo);

        document.getElementById('protein-value').textContent = `${resultadoObjetivo.proteina} g`;
        document.getElementById('carb-value').textContent = `${resultadoObjetivo.carbo} g`;
        document.getElementById('fat-value').textContent = `${resultadoObjetivo.gordura} g`;
        document.getElementById('water-value').textContent = `${resultadoObjetivo.agua} L`;
        document.getElementById('summary-text').textContent = `Com ${peso} kg e ${altura} cm, sua meta é ${resultadoObjetivo.descricaoObjetivo}. Essa distribuição ajuda a atingir seu objetivo de forma simples e prática.`;

        ultimoCalculo = {
            entrada: { altura, peso, objetivo },
            resultado: resultadoObjetivo,
        };
        statusSalvar.textContent = '';

        limparErro();
        resultado.classList.add('visible');
    });

    salvarBtn.addEventListener('click', async () => {
        if (!ultimoCalculo) {
            Erro('Calcule seu plano antes de salvar os dados.');
            return;
        }

        salvarBtn.disabled = true;
        statusSalvar.textContent = 'Salvando...';

        try {
            const { enviado } = await salvarDadosUsuario(ultimoCalculo.entrada, ultimoCalculo.resultado);
            statusSalvar.textContent = enviado
                ? 'Dados salvos e arquivo JSON enviado com sucesso.'
                : 'Dados salvos e arquivo JSON baixado.';
            limparErro();
        } catch (e) {
            statusSalvar.textContent = '';
            Erro(`Não foi possível enviar os dados: ${e.message}`);
        } finally {
            salvarBtn.disabled = false;
        }
    });

    function calcularMacro(altura, peso, objetivo) {
        const caloriasBase = altura * 30;
        const mapaObjetivo = {
            perda: {
                caloriaAlvo: Math.max(1200, caloriasBase - 300),
                descricao: 'perda de peso',
                macros: { proteina: 0.30, carbo: 0.45, gordura: 0.25 },
                agua: altura * 0.035,
            },
            manutencao: {
                caloriaAlvo: caloriasBase,
                descricao: 'manutenção de peso',
                macros: { proteina: 0.30, carbo: 0.45, gordura: 0.25 },
                agua: altura * 0.035,
            },
            ganho: {
                caloriaAlvo: caloriasBase + 300,
                descricao: 'ganho de peso',
                macros: { proteina: 0.25, carbo: 0.55, gordura: 0.20 },
                agua: altura * 0.04,
            }
        };

        const ObjetivoEscolhido = mapaObjetivo[objetivo];
        const { proteina: proteina, carbo: carbo, gordura: gordura } = calcularMacroGramas(ObjetivoEscolhido.caloriaAlvo, ObjetivoEscolhido.macros);

        return {
            proteina: Math.round(proteina),
            carbo: Math.round(carbo),
            gordura: Math.round(gordura),
            agua: (ObjetivoEscolhido.agua).toFixed(1),
            descricaoObjetivo: ObjetivoEscolhido.descricao,
        };
    }

    function calcularMacroGramas(caloriaObjetivo, porcentagemMacro) {
        const proteinaCal = caloriaObjetivo * porcentagemMacro.proteina;
        const carboidratoCal = caloriaObjetivo * porcentagemMacro.carbo;
        const gorduraCal = caloriaObjetivo * porcentagemMacro.gordura;

        return {
            proteina: proteinaCal / 4,
            carbo: carboidratoCal / 4,
            gordura: gorduraCal / 9,
        };
    }
});
